// node teste-rubinot.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import { entrega } from './ferramentas/contorno.mjs';
const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { RUBINOT, OUTFITS, OUTFITS_RUBINOT, PERGUNTAS, criarPartida, conferirNome } = new Function(`${['itens', 'criaturas', 'rubinot', 'outfits', 'rubinot-perguntas', 'regras'].map(f => ler(`${f}.js`)).join('')}return { RUBINOT, OUTFITS, OUTFITS_RUBINOT, PERGUNTAS, criarPartida, conferirNome }`)();
const png = i => i.img?.startsWith('data:image/png;base64,');

// Relíquias e outfits
for (const [jogo, lista, minimo] of [['rubinot', RUBINOT, 300], ['outfit', OUTFITS, 100], ['outfitrubinot', OUTFITS_RUBINOT, 90]]) {
  const porNome = new Map(lista.map(i => [i.nome, i]));
  assert(lista.length >= minimo, jogo); assert.equal(porNome.size, lista.length); assert.equal(new Set(lista.map(i => i.id)).size, lista.length);
  for (const i of lista) {
    assert(png(i) && [1, 2, 3].includes(i.fama) && i.tipo && i.dica.length > 20 && !/undefined|NaN|null|[—–]/.test(i.dica), i.nome);
    assert(!entrega(i.dica, i.nome), `${i.nome}: ${i.dica}`);
    assert.equal(conferirNome(i.nome, i, lista), 'certo');
  }
  for (const [dificuldade, fama] of [['facil', 1], ['medio', 2], ['dificil', 3]]) {
    const p = criarPartida({ jogo, modo: 'sobrevivencia', dificuldade });
    for (let n = 0; n < 1500; n++) {
      p.proxima().responder(p.item.nome);
      const ops = p.opcoes.map(o => porNome.get(o));
      assert.equal(new Set(ops).size, 4); assert(ops.includes(p.item) && p.item.fama <= fama);
      for (const a of ops) for (const b of ops) assert(!a.parecidos.includes(b.id), `${a.nome} e ${b.nome}`);
    }
  }
}

// Relíquia começa na sombra: com sombra igual vale qualquer um dos nomes
for (const a of RUBINOT) for (const id of a.iguais ?? []) {
  const b = RUBINOT.find(i => i.id === id);
  assert(a.parecidos.includes(id) && b.iguais.includes(a.id), a.nome); assert.equal(conferirNome(b.nome, a, RUBINOT), 'certo');
}
assert(RUBINOT.find(i => i.nome === 'Dark Horse').iguais.length);

// Perguntas: quatro respostas diferentes, figura que não entrega a resposta, níveis com pergunta de sobra
assert.equal(new Set(PERGUNTAS.map(q => q.pergunta)).size, PERGUNTAS.length); assert.equal(new Set(PERGUNTAS.map(q => q.id)).size, PERGUNTAS.length);
for (const q of PERGUNTAS) {
  assert(png(q), `sem figura: ${q.pergunta} (${q.figura})`);
  assert.equal(new Set([q.nome, ...q.erradas]).size, 4, q.pergunta); assert(![q.nome, ...q.erradas, q.dica].some(t => !t || /undefined|[—–]/.test(t)), q.pergunta);
  assert(!q.pergunta.toLowerCase().includes(q.nome.toLowerCase()) || /^\d+$/.test(q.nome), q.pergunta);
}
for (const f of [1, 2, 3]) assert(PERGUNTAS.filter(q => q.fama <= f).length >= 15);
const p = criarPartida({ jogo: 'quiz', resposta: 'escrever', ajudas: true }).proxima();
assert.equal(p.resumo().resposta, 'escolher'); assert.deepEqual([p.opcoes.length, p.ajudasRestantes], [4, { cortar: 1, letra: 0, espiar: 0 }]);
assert(p.opcoes.includes(p.item.nome)); assert.equal(p.usarAjuda('cortar').removidas.length, 2); assert.equal(p.responder(p.item.nome).ganho, 50);

// As regras do banco aceitam exatamente as páginas que o site grava
const regra = new RegExp(ler('../firestore.rules').match(/tabela\.matches\('(\^.*?\$)'\)/)[1]);
for (const t of ['rubinot_classico_facil_escrever', 'quiz_sobrevivencia_dificil_escolher', 'outfit_classico_facil_escrever', 'outfitrubinot_sobrevivencia_medio_escolher', 'item_classico_facil_escolher', 'mapa_classico_medio_escolher']) assert(regra.test(t), t);
for (const t of ['quiz_classico_facil_escrever', 'rubinot_classico_facil', 'mapa_sobrevivencia_medio_escolher']) assert(!regra.test(t), t);
console.log('ok');
