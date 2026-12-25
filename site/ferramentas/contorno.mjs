// O que os geradores de itens e de criaturas têm em comum: contorno do GIF, comparação e texto das dicas.
import { inflateSync } from 'node:zlib';
export const IGUAL = 0.97, PARECIDO = 0.85;
export const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const entrega = (texto, nome) => simples(nome).split(/[^a-z]+/).some(p => p.length > 2 && !['the', 'and'].includes(p) && simples(texto).includes(p));
export const numero = n => Number(n).toLocaleString('pt-BR');

// Decodifica só o primeiro quadro do GIF e devolve o contorno (1 = pixel visível).
export function contorno(gif) {
  const tabela = b => (b & 0x80 ? 3 << ((b & 7) + 1) : 0);
  let p = 13 + tabela(gif[10]), transparente = -1;
  while (gif[p] === 0x21) {
    if (gif[p + 1] === 0xf9 && gif[p + 3] & 1) transparente = gif[p + 6];
    p += 2;
    while (gif[p]) p += gif[p] + 1;
    p++;
  }
  const [x0, y0, w, h] = [1, 3, 5, 7].map(d => gif.readUInt16LE(p + d));
  const entrelacado = gif[p + 9] & 0x40;
  p += 10 + tabela(gif[p + 9]);
  const minimo = gif[p++], blocos = [];
  while (gif[p]) { blocos.push(gif.subarray(p + 1, p + 1 + gif[p])); p += gif[p] + 1; }
  const dados = Buffer.concat(blocos), limpar = 1 << minimo, cores = [];
  let dic, bits, anterior, pos = 0;
  const reiniciar = () => { dic = Array.from({ length: limpar + 2 }, (_, i) => [i]); bits = minimo + 1; anterior = null; };
  reiniciar();
  while (pos + bits <= dados.length * 8) {
    let codigo = 0;
    for (let i = 0; i < bits; i++, pos++) codigo |= ((dados[pos >> 3] >> (pos & 7)) & 1) << i;
    if (codigo === limpar) { reiniciar(); continue; }
    if (codigo === limpar + 1) break;
    const trecho = dic[codigo] ?? [...anterior, anterior[0]];
    cores.push(...trecho);
    if (anterior && dic.length < 4096) dic.push([...anterior, trecho[0]]);
    if (dic.length === 1 << bits && bits < 12) bits++;
    anterior = trecho;
  }
  const linhas = entrelacado ? [[0, 8], [4, 8], [2, 4], [1, 2]].flatMap(([i, s]) => { const l = []; for (; i < h; i += s) l.push(i); return l; }) : [...Array(h).keys()];
  const pixels = [];
  cores.forEach((c, i) => { if (c !== transparente) pixels.push([x0 + i % w, y0 + linhas[Math.floor(i / w)]]); });
  const xs = pixels.map(q => q[0]), ys = pixels.map(q => q[1]), mx = Math.min(...xs), my = Math.min(...ys);
  // Encostado no canto, para dois desenhos iguais em posições diferentes contarem como iguais.
  return new Set(pixels.map(([x, y]) => (x - mx) * 100 + y - my));
}
// O mesmo desenho em outro tamanho também confunde, então compara de novo os dois esticados para uma grade igual.
export function naGrade(forma, lado = 24) {
  const p = [...forma], w = Math.max(...p.map(q => Math.floor(q / 100))) + 1, h = Math.max(...p.map(q => q % 100)) + 1, grade = new Set();
  for (let x = 0; x < lado; x++) for (let y = 0; y < lado; y++) if (forma.has(Math.floor(x * w / lado) * 100 + Math.floor(y * h / lado))) grade.add(x * 100 + y);
  return { grade, proporcao: w / h };
}
export function parecido(a, b) {
  if (semelhanca(a, b) >= PARECIDO) return true;
  const x = naGrade(a), y = naGrade(b), razao = x.proporcao / y.proporcao;
  return razao > 0.85 && razao < 1 / 0.85 && semelhanca(x.grade, y.grade) >= PARECIDO;
}
export function semelhanca(a, b) {
  let melhor = 0;
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    let comuns = 0;
    for (const q of a) if (b.has(q + dx * 100 + dy)) comuns++;
    melhor = Math.max(melhor, comuns / (a.size + b.size - comuns));
  }
  return melhor;
}
// O mesmo contorno, para PNG de 8 bits com transparência, como o navegador salva.
export function contornoPng(png) {
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20), partes = [];
  if (String([...png.subarray(24, 29)]) !== '8,6,0,0,0') throw new Error('PNG fora do formato esperado');
  for (let p = 8; p < png.length; p += 12 + png.readUInt32BE(p)) if (png.toString('latin1', p + 4, p + 8) === 'IDAT') partes.push(png.subarray(p + 8, p + 8 + png.readUInt32BE(p)));
  const d = inflateSync(Buffer.concat(partes)), passo = w * 4 + 1, pixels = [];
  for (let y = 0; y < h; y++) for (let i = 1; i < passo; i++) {
    const k = y * passo + i, a = i > 4 ? d[k - 4] : 0, b = y ? d[k - passo] : 0, c = i > 4 && y ? d[k - passo - 4] : 0;
    const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
    d[k] += [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][d[y * passo]];
    if (i % 4 === 0 && d[k] > 95) pixels.push([i / 4 - 1, y]);
  }
  const mx = Math.min(...pixels.map(q => q[0])), my = Math.min(...pixels.map(q => q[1]));
  return new Set(pixels.map(([x, y]) => (x - mx) * 100 + y - my));
}
// Quem confunde na sombra (parecidos, não caem juntos nas opções) e quem tem a mesma sombra (iguais, vale escrever qualquer um).
export function marcarSombras(itens) {
  const formas = new Map(itens.map(i => [i, contornoPng(Buffer.from(i.img.split(',')[1], 'base64'))]));
  for (const a of itens) {
    const p = itens.filter(b => b !== a && parecido(formas.get(a), formas.get(b))), iguais = p.filter(b => semelhanca(formas.get(a), formas.get(b)) >= IGUAL);
    a.parecidos = p.map(b => b.id); delete a.iguais; if (iguais.length) a.iguais = iguais.map(b => b.id);
  }
}
