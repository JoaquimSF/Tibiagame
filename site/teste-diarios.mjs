// node teste-diarios.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const memoria = new Map(), localStorage = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, String(v)) };
const { RUBINOT, ITENS, CRIATURAS, FICHAS, LIGACOES, Diarios } = new Function('localStorage', `${['itens', 'criaturas', 'lugares', 'rubinot', 'outfits', 'rubinot-perguntas', 'regras', 'diarios-dados', 'diarios-regras'].map(f => readFileSync(new URL(`${f}.js`, import.meta.url), 'utf8')).join('\n')}
return { RUBINOT, ITENS, CRIATURAS, FICHAS, LIGACOES, Diarios }`)(localStorage);
const data = n => new Date(Date.UTC(2026, 11, 24 + n)).toISOString().slice(0, 10), abrir = (t, n) => Diarios.abrir(t, data(n));

assert.equal(Diarios.edicao('2026-12-24'), 1); assert.equal(Diarios.edicao('2027-01-01'), 9);
assert(CRIATURAS.every(c => FICHAS[c.id]?.length === 3)); assert(LIGACOES.length > 30);

// Um ano de desafios: todos se resolvem, e a mesma data dá sempre o mesmo
const vistos = { monstro: [], lugar: [], grupos: [], fila: [], reliquia: [], bau: [], tempo: [], prova: [] };
for (let n = -3; n < 365; n++) {
  memoria.clear();
  for (const t of Diarios.TIPOS) {
    const p = abrir(t, n); assert.equal(JSON.stringify(p.certo), JSON.stringify(abrir(t, n).certo));
    vistos[t].push(JSON.stringify(p.certo.id ?? p.certo.npc ?? p.certo.map(x => x.id ?? x.nome)));
    if (t === 'grupos') {
      assert.equal(new Set(p.mesa).size, 16);
      // Cada item serve em um grupo só: a solução é única.
      const donos = p.certo.map(g => LIGACOES.find(l => l[1] === g.nome)[2]);
      p.certo.forEach((g, i) => g.ids.forEach(id => assert.deepEqual(donos.flatMap((d, k) => d.includes(id) ? [k] : []), [i], g.nome)));
      p.certo.forEach(g => p.jogar(g.ids));
    }
    if (t === 'fila') { const v = p.certo.map(p.pergunta.valor); assert(v.length === 6 && v.every((x, i) => !i || x / v[i - 1] >= 1.25), String(v)); p.jogar(p.certo.map(c => c.id)); }
    if (t === 'bau') { assert.equal(new Set(p.mesa).size, 16); const cabe = (nome, id) => { const i = RUBINOT.find(x => x.id === id), g = p.certo.find(x => x.nome === nome); return i.origem === nome || (!nome.match(/\d|Linked/) && RUBINOT.find(x => x.id === g.ids[0]).tipo === i.tipo); };
      p.certo.forEach(g => g.ids.forEach(id => assert.deepEqual(p.certo.filter(o => cabe(o.nome, id)).map(o => o.nome), [g.nome]))); p.certo.forEach(g => p.jogar(g.ids)); }
    if (t === 'tempo') { const v = p.certo.map(p.pergunta.valor); assert(v.length === 6 && v.every((x, i) => !i || x - v[i - 1] >= 45), String(v)); p.jogar(p.certo.map(c => c.id)); }
    if (t === 'reliquia') p.jogar(p.certo.nome);
    if (t === 'prova') { assert.equal(new Set(p.certo.map(q => q.id)).size, 5); p.certo.forEach(q => { assert.equal(new Set(q.opcoes).size, 4); p.jogar(q.nome); }); }
    if (t === 'monstro') { assert.equal(CRIATURAS.filter(c => abrir(t, n).avaliar(c.id).marca === 'vvvvv').length, 1, p.certo.nome); p.jogar(p.certo.id); }
    if (t === 'lugar') p.jogar([p.certo.x + 20, p.certo.y - 20]);
    assert(p.acabou && p.acertou, `${t} ${n}`);
    assert(abrir(t, n).acabou, 'reabrir não dá outra chance'); assert.equal(abrir(t, n).jogar(p.jogadas[0]), null);
  }
}
assert(new Set(vistos.monstro.slice(4, 104)).size >= 99); assert.equal(new Set(vistos.lugar.slice(4, 60)).size >= 50, true); assert(new Set(vistos.grupos).size > 350);

// Acervo novo não muda desafio já publicado
{ const de = t => { const c = Diarios.abrir(t, '2026-12-24').certo; return c.id ?? c.npc ?? c.map(x => x.id ?? x.ids); }; memoria.clear();
  assert.deepEqual(Diarios.TIPOS.slice(0, 4).map(de), [1541, 'Golem Guardian', [[19915, 4974, 1743, 36722], [2306, 2310, 2330, 2553], [2541, 2305, 1756, 4950], [19812, 2410, 8640, 4937]], [1116, 1501, 1244, 8472, 4546, 25390]]); }

// Monstro: cores, setas, repetido, oito chutes
memoria.clear();
const id = nome => CRIATURAS.find(c => c.nome === nome).id;
let n = 0; while (abrir('monstro', n).certo.nome !== 'Dragon Lord') n++;
let p = abrir('monstro', n);
assert.equal(p.jogar(id('Cyclops')).marca, 'ccccc'); assert.equal(p.jogar(id('Cyclops')), null); assert.equal(p.jogar('x'), null);
const hidra = p.jogar(id('Hydra')); assert.equal(hidra.marca, 'vavcv'); assert.equal(hidra.colunas[1].seta, -1);
p = abrir('monstro', n); assert.equal(p.chutes.length, 2, 'volta de onde parou');
assert.equal(p.jogar(id('Dragon Lord')).venceu, true); assert(p.acabou);
assert(Diarios.texto(p).includes('3 de 8\n⬜⬜⬜⬜⬜\n🟩🟨🟩⬜🟩\n🟩🟩🟩🟩🟩')); assert(!Diarios.texto(p).includes('Dragon'));
p = abrir('monstro', n + 1); for (const c of CRIATURAS.filter(c => c !== p.certo).slice(0, 8)) p.jogar(c.id);
assert(p.acabou && !p.acertou && Diarios.texto(p).includes('não foi em 8'));

// Lugar: distância e rumo a partir do palpite
p = abrir('lugar', 0); let r = p.jogar([p.certo.x + 500, p.certo.y]);
assert.deepEqual([r.sqm, r.rumo, r.venceu, p.respondida], [500, 'oeste', false, false]); assert.equal(p.jogar([p.certo.x, p.certo.y - 100]).rumo, 'sul');
assert.equal(p.jogar([NaN, 1]), null); assert(p.jogar([p.certo.x - 40, p.certo.y]).venceu); assert(p.respondida);

// Grupos: falta um, repetido, quatro erros
p = abrir('grupos', 0); const [a, b] = p.certo;
r = p.jogar([...a.ids.slice(0, 3), b.ids[0]]); assert(r.faltaUm && r.grupo === -1 && p.erros === 1);
assert.equal(p.jogar([b.ids[0], ...a.ids.slice(0, 3).reverse()]), null, 'mesma tentativa não gasta chance');
r = p.jogar([...a.ids.slice(0, 2), ...b.ids.slice(0, 2)]); assert(!r.faltaUm); assert.equal(p.jogar(a.ids).grupo, 0); assert.equal(p.jogar([a.ids[0], ...b.ids.slice(1)]), null);
p.jogar([...b.ids.slice(0, 3), p.certo[2].ids[0]]); p.jogar([...b.ids.slice(0, 3), p.certo[2].ids[1]]); assert(p.acabou && !p.acertou);

// Fila: o que acertou não sai do lugar
p = abrir('fila', 0); const c = p.certo.map(x => x.id);
p.jogar([c[0], c[1], c[3], c[2], c[4], c[5]]); assert.deepEqual(p.presos, [0, 1, 4, 5]); assert.equal(p.jogar([c[1], c[0], c[2], c[3], c[4], c[5]]), null);
assert.equal(p.jogar(p.ordem), null, 'igual à anterior'); assert(p.jogar(c).venceu);

// Mexer na lista depois de jogar não muda o que ficou guardado
memoria.clear(); p = abrir('fila', 0);
{ const l = p.certo.map(x => x.id).reverse(); for (let i = 0; i < 4; i++) { assert(p.jogar(l)); const [a, b] = [0, 1, 2, 3, 4, 5].filter(x => !p.presos.includes(x)); [l[a], l[b]] = [l[b], l[a]]; } }
assert(p.acabou); assert.deepEqual(abrir('fila', 0).jogadas, p.jogadas); assert(abrir('fila', 0).acabou);

// Dias seguidos: um por dia, e pular um dia zera
memoria.clear();
const vencer = (t, n) => { const p = abrir(t, n); p.jogar(p.certo.id); };
assert.equal(Diarios.seguidos(data(0)), 0); vencer('monstro', 0); assert.equal(Diarios.seguidos(data(0)), 1);
{ const f = abrir('fila', 0); f.jogar(f.certo.map(x => x.id)); } assert.equal(Diarios.seguidos(data(0)), 1);
vencer('monstro', 1); assert.equal(Diarios.seguidos(data(1)), 2); assert.equal(Diarios.seguidos(data(2)), 2); assert.equal(Diarios.seguidos(data(3)), 0);
vencer('monstro', 3); assert.equal(Diarios.seguidos(data(3)), 1);
// Terminar o de ontem depois da meia-noite não apaga o de hoje
const ontem = abrir('monstro', 4); vencer('monstro', 5); ontem.jogar(ontem.certo.id); assert(abrir('monstro', 5).acabou);

// Relíquia: cada erro solta uma dica, e seis erros encerram
memoria.clear(); p = abrir('reliquia', 0); assert.equal(p.dicas.length, 0);
{ const outros = p.lista.filter(x => x !== p.certo && x.nome !== p.certo.nome).slice(0, 6); outros.forEach((x, k) => { assert(p.jogar(x.nome)); assert.equal(p.jogar(x.nome), null); assert.equal(p.dicas.length, Math.min(4, k + 1)); }); }
assert(p.acabou && !p.acertou && abrir('reliquia', 0).acabou); assert(!p.dicas[1][1].includes(p.certo.nome));
// Prova: três certas passam, duas não, e cada certa vale 20
for (const [certas, passou] of [[3, true], [2, false]]) { memoria.clear(); p = abrir('prova', 0); assert.equal(p.jogar('x'), null);
  p.certo.forEach((q, k) => { assert.equal(p.acabou, false); p.jogar(k < certas ? q.nome : q.erradas[0]); if (k === 1) p = abrir('prova', 0); });
  assert.deepEqual([p.acabou, p.acertou, Diarios.notas(data(0)).prova, Diarios.numeros('prova', data(0)).vezes], [true, passou, certas * 20, passou ? [0, 0, 1] : [0, 0, 0]]); }

// Nota do placar: cheia de primeira, zero para quem não acertou
memoria.clear(); assert.deepEqual(Diarios.notas(data(0)), {}); vencer('monstro', 0);
{ const f = abrir('fila', 0), l = f.certo.map(x => x.id).reverse(); f.jogar(l); f.jogar(f.certo.map(x => x.id)); }
{ const g = abrir('grupos', 0); for (let k = 0; k < 4; k++) g.jogar(g.certo.map(x => x.ids[k])); }
assert.deepEqual(Diarios.notas(data(0)), { monstro: 100, grupos: 0, fila: 75 });

// Estatísticas: uma vez por dia, sequência só com dias colados, e quem jogou antes delas existirem entra
memoria.clear(); vencer('monstro', 0); assert.deepEqual(Diarios.numeros('monstro', data(0)), { jogos: 1, vitorias: 1, seguidas: 1, melhor: 1, vezes: [1, 0, 0, 0, 0, 0, 0, 0] });
memoria.delete('qiee:diarios-numeros'); assert.equal(Diarios.numeros('monstro', data(0)).jogos, 1); assert.equal(Diarios.numeros('monstro', data(0)).jogos, 1);
{ const p = abrir('monstro', 1); p.jogar(CRIATURAS.find(c => c !== p.certo).id); p.jogar(p.certo.id); } { const s = Diarios.numeros('monstro', data(1)); assert.deepEqual([s.jogos, s.seguidas, s.vezes[1]], [2, 2, 1]); }
vencer('monstro', 3); { const s = Diarios.numeros('monstro', data(3)); assert.deepEqual([s.jogos, s.vitorias, s.seguidas, s.melhor], [3, 3, 1, 2]); } assert.equal(Diarios.numeros('monstro', data(5)).seguidas, 0);
{ const p = abrir('monstro', 4); for (const c of CRIATURAS.filter(c => c !== p.certo).slice(0, 8)) p.jogar(c.id); } { const s = Diarios.numeros('monstro', data(4)); assert.deepEqual([s.jogos, s.vitorias, s.seguidas, s.melhor], [4, 3, 0, 2]); }
{ const g = abrir('grupos', 4); g.jogar(g.certo.map(x => x.ids[0])); g.certo.forEach(x => g.jogar(x.ids)); } assert.deepEqual(Diarios.numeros('grupos', data(4)).vezes, [0, 1, 0, 0]);

// Dado estragado
for (const lixo of ['{', 'null', '[]', '7', JSON.stringify({ data: data(0), jogadas: { monstro: [null, 'x'], lugar: 'a', grupos: [[1]], fila: [{}] } })]) {
  memoria.set('qiee:diarios', lixo); memoria.set('qiee:diarios-seguidos', lixo); memoria.set('qiee:diarios-numeros', lixo);
  for (const t of Diarios.TIPOS) assert.equal(abrir(t, 0).jogadas.length, 0); assert.equal(Diarios.seguidos(data(0)), 0); assert.equal(Diarios.numeros('fila', data(0)).jogos, 0);
}
console.log('ok');
