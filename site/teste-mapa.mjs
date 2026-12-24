import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const { LUGARES, criarPartidaMapa, pontosDoPalpite, pedacosAbertos } = new Function(
  readFileSync('lugares.js', 'utf8') + readFileSync('mapa-regras.js', 'utf8') + 'return { LUGARES, criarPartidaMapa, pontosDoPalpite, pedacosAbertos }')();
for (const l of LUGARES) assert(l.x > 0 && l.x < 2560 && l.y > 0 && l.y < 2048 && l.img.startsWith('data:image/gif'), l.npc);
for (const nivel of ['facil', 'medio', 'dificil']) for (let n = 0; n < 200; n++) {
  const p = criarPartidaMapa(nivel);
  while (!p.acabou) {
    p.proxima(); const l = p.lugar; p.proxima(); assert.equal(p.lugar, l);
    if (nivel !== 'dificil') assert(l.facil);
    p.responder({ x: l.x, y: l.y }, 1); assert.equal(p.responder(null, 1), null);
  }
  assert.equal(p.pontos, 5000); assert.deepEqual([p.resumo().acertos, p.resumo().melhor, p.resumo().dificuldade], [5, 5, nivel]); assert.equal(new Set(p.historico.map(h => h.lugar.cidade)).size, 5);
}
const p = criarPartidaMapa('facil').proxima(); assert.deepEqual(p.responder(null, 0), { sqm: null, ganho: 0, acertou: false });
assert.equal(pontosDoPalpite(20, 1), 1000); assert.equal(pontosDoPalpite(0, 0), 500);
assert(pontosDoPalpite(100, 1) > pontosDoPalpite(300, 1)); assert(pontosDoPalpite(2500, 1) < 5);
assert.deepEqual(pedacosAbertos(1), [{ x: -9, y: -7, w: 18, h: 14 }]); assert.equal(pedacosAbertos(99).length, 40);
console.log('ok');
