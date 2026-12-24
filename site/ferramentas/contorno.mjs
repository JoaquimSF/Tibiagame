// O que os geradores de itens e de criaturas têm em comum: contorno do GIF, comparação e texto das dicas.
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
