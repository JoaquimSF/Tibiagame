// node teste.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const memoria = new Map();
let bloqueado = false;
const localStorage = {
  getItem(k) { if (bloqueado) throw new Error('bloqueado'); return memoria.get(k) ?? null; },
  setItem(k, v) { if (bloqueado) throw new Error('bloqueado'); memoria.set(k, String(v)); },
};
const { ITENS, CRIATURAS, DIFICULDADES, criarPartida, conferirNome, Ranking, Colecao, Feedback, Preferencias, Util } = new Function('localStorage',
  `${ler('itens.js')}${ler('criaturas.js')}${ler('rubinot.js')}${ler('outfits.js')}${ler('rubinot-perguntas.js')}${ler('regras.js')}return { ITENS, CRIATURAS, DIFICULDADES, criarPartida, conferirNome, Ranking, Colecao, Feedback, Preferencias, Util }`)(localStorage);
const item = nome => ITENS.find(i => i.nome === nome) ?? assert.fail(`falta ${nome}`);
const acertar = p => p.proxima().responder(p.item.nome);
const jogarTudo = (p, acerta = () => true) => { while (!p.acabou) { p.proxima(); p.responder(acerta(p.rodada) ? p.item.nome : null); } return p; };

// Semana do ranking: de segunda a domingo, inclusive na virada do ano
assert.deepEqual(['2026-12-21', '2026-12-24', '2026-12-27', '2026-12-28', '2027-01-01'].map(d => Util.segunda(d)), ['2026-12-21', '2026-12-21', '2026-12-21', '2026-12-28', '2026-12-28']);

// Itens
assert(ITENS.length >= 300);
assert.equal(new Set(ITENS.map(i => i.id)).size, ITENS.length);
assert.equal(new Set(ITENS.map(i => i.nome)).size, ITENS.length);
for (const i of ITENS) {
  assert(i.img.startsWith('data:image/gif;base64,') && [1, 2, 3].includes(i.fama) && i.dica.length > 10, i.nome);
  for (const p of i.nome.toLowerCase().split(/[^a-z]+/)) if (p.length > 2 && p !== 'the') assert(!i.dica.toLowerCase().includes(p), `${i.nome}: ${i.dica}`);
  assert(!/undefined|NaN|null/.test(i.dica), i.dica);
  for (const id of i.parecidos) assert(ITENS.find(o => o.id === id).parecidos.includes(i.id));
}
const famosos = ITENS.filter(i => i.fama === 1);
assert(famosos.length >= 40 && new Set(famosos.map(i => i.tipo)).size >= 8);

// Opções e dificuldades
for (const [dificuldade, fama] of [['facil', 1], ['medio', 2], ['dificil', 3]]) {
  const p = criarPartida({ modo: 'sobrevivencia', dificuldade });
  assert.equal(p.tempo, DIFICULDADES[dificuldade].tempo);
  assert.equal(criarPartida({ dificuldade, resposta: 'escrever' }).tempo, DIFICULDADES[dificuldade].tempo * 2);
  for (let n = 0, antes; n < 1500; n++) {
    acertar(p);
    assert.notEqual(p.item, antes); antes = p.item;
    const ops = p.opcoes.map(item), tipos = new Set(ops.map(o => o.tipo)).size;
    assert.equal(new Set(p.opcoes).size, 4); assert(ops.includes(p.item)); assert(p.item.fama <= fama);
    assert.equal(tipos, 1, `${p.item.nome}: ${p.opcoes}`);
    for (const a of ops) for (const b of ops) assert(!a.parecidos.includes(b.id), `${a.nome} e ${b.nome}`);
  }
}

// Clássico: pontos, sequência, fim
let p = criarPartida({ dificuldade: 'facil' });
assert.deepEqual([p.total, p.vidas, p.tentativas, p.responder('x')], [10, null, null, null]);
assert.equal(p.proxima().responder(null).ganho, 0);
assert.deepEqual(acertar(p), { acertou: true, quase: false, ganho: 100, tentarDeNovo: false });
assert.equal(p.responder(p.item.nome), null);
assert.equal(acertar(p).ganho, 110);
assert.equal(p.proxima().responder('x').ganho, -50); assert.equal(p.sequencia, 0); assert.equal(p.melhor, 2);
const aberta = p.proxima().item; assert.equal(p.proxima().item, aberta); assert.equal(p.rodada, 5);
jogarTudo((p.responder(null), p));
assert.equal(p.rodada, 10); assert.equal(p.historico.length, 10); assert.equal(p.proxima().rodada, 10);
assert.equal(new Set(p.historico.map(h => h.item.id)).size, 10);
assert.equal(acertar(criarPartida({ dificuldade: 'medio' })).ganho, 150);
assert.equal(acertar(criarPartida({ dificuldade: 'dificil' })).ganho, 200);

// Sobrevivência: só erro tira vida, acaba na terceira
p = criarPartida({ modo: 'sobrevivencia' }); assert.equal(p.total, null);
for (let n = 0; n < 12; n++) acertar(p);
p.proxima().responder(null); p.proxima().responder('x'); assert.deepEqual([p.vidas, p.acabou], [1, false]);
acertar(p); p.proxima().responder(null); assert.deepEqual([p.vidas, p.acabou, p.resumo().rodadas], [0, true, 16]);

// Ajudas
p = criarPartida({ ajudas: true }).proxima();
assert.deepEqual(p.ajudasRestantes, { cortar: 1, letra: 0, espiar: 1 }); assert.equal(p.usarAjuda('letra'), null);
const { removidas } = p.usarAjuda('cortar');
assert.equal(new Set(removidas).size, 2); assert(!removidas.includes(p.item.nome)); assert(removidas.every(n => p.opcoes.includes(n)));
assert.equal(p.usarAjuda('cortar'), null); assert.equal(p.usarAjuda('espiar').dica, p.item.dica);
assert.equal(p.responder(p.item.nome).ganho, 50, 'duas ajudas cortam pela metade uma vez só');
assert.equal(p.usarAjuda('espiar'), null); assert.equal(acertar(p).ganho, 110, 'a próxima rodada volta ao valor cheio');
assert.equal(criarPartida({ ajudas: false }).proxima().usarAjuda('espiar'), null);
p = criarPartida({ ajudas: true, resposta: 'escrever' }).proxima(); assert.equal(p.usarAjuda('cortar'), null);
p.item = item('Magic Sword'); assert.equal(p.usarAjuda('letra').texto, 'M____ S____');
p = criarPartida({ ajudas: true, resposta: 'escrever' }).proxima(); p.item = item("Queen's Sceptre"); assert.equal(p.usarAjuda('letra').texto, "Q____'_ S______");

// Escrever: três tentativas, campo vazio não gasta
p = criarPartida({ resposta: 'escrever' }); acertar(p); p.proxima();
assert.deepEqual([p.opcoes, p.tentativas, p.responder('  ')], [[], 3, null]);
const errou = { acertou: false, quase: false, ganho: 0, tentarDeNovo: true };
assert.deepEqual(p.responder('zzzz'), errou); assert.deepEqual(p.responder('zzzz'), errou);
assert.deepEqual([p.tentativas, p.pontos, p.sequencia, p.respondida, p.historico.length], [1, 100, 1, false, 1]);
assert.deepEqual(p.responder('zzzz'), { acertou: false, quase: false, ganho: -50, tentarDeNovo: false });
p.proxima(); assert.equal(p.tentativas, 3); p.responder('zzzz'); assert.equal(p.responder(p.item.nome).acertou, true);
p.proxima(); assert.equal(p.responder(null).tentarDeNovo, false); assert.equal(p.respondida, true);

// Nomes
const nota = (t, n) => conferirNome(t, item(n));
for (const [t, n] of [['magic sword', 'Magic Sword'], ['  MÁGIC-sword ', 'Magic Sword'], ['magicsword', 'Magic Sword'], ['queens sceptre', "Queen's Sceptre"], ['queen’s sceptre', "Queen's Sceptre"], ['avenger', 'The Avenger'], ['bow', 'Bow']]) assert.equal(nota(t, n), 'certo', t);
for (const [t, n] of [['magic sord', 'Magic Sword'], ['Magc Sword', 'Magic Sword'], ['magic swrod', 'Magic Sword'], ['boots of hast', 'Boots of Haste'], ['kinght axe', 'Knight Axe'], ['ropee', 'Rope'], ['stoncutter ax', 'Stonecutter Axe'], ['wand of cosmik enery', 'Wand of Cosmic Energy']]) assert.equal(nota(t, n), 'quase', t);
for (const [t, n] of [['fire sword', 'Fire Axe'], ['demon', 'Demon Armor'], ['armor', 'Demon Armor'], ['demon helmet', 'Demon Armor'], ['magic', 'Magic Sword'], ['magic plate', 'Magic Plate Armor'], ['stone shield', 'Bone Shield'], ['bow', 'Rope'], ['box', 'Bow'], ['crossbow', 'Bow'], ['golden legs', 'Golden Boots'], ['', 'Bow'], ['wand of', 'Wand of Decay']]) assert.equal(nota(t, n), 'errado', `${t} / ${n}`);
assert.equal(conferirNome(null, item('Bow')), 'errado');
for (const a of ITENS) {
  assert.equal(conferirNome(a.nome, a), 'certo');
  for (const b of ITENS) if (a !== b) assert.equal(conferirNome(a.nome, b), 'errado', `${a.nome} / ${b.nome}`);
  for (const w of a.nome.split(' ')) if (a.nome.includes(' ') && a.nome !== `The ${w}`) assert.equal(conferirNome(w, a), 'errado', `${w} / ${a.nome}`);
}

// Ranking
const base = criarPartida().resumo(), com = (pontos, extra) => ({ ...base, pontos, ...extra });
assert.equal(Ranking.salvar('Ana', com(300)), 1); assert.equal(Ranking.salvar('Bia', com(500)), 1); assert.equal(Ranking.salvar(' Caio ', com(400)), 2);
assert.deepEqual(Ranking.listar(base).map(r => r.apelido), ['Bia', 'Caio', 'Ana']);
assert.equal(Ranking.salvar('', com(900)), null); assert.equal(Ranking.salvar('Zero', com(0)), null);
assert.equal(Ranking.salvar('Dani', com(100, { dificuldade: 'dificil' })), 1); assert.equal(Ranking.listar(base).length, 3); assert.equal(Ranking.listar().length, 4);
for (let n = 0; n < 9; n++) Ranking.salvar('Eva', com(1000 + n));
assert.equal(Ranking.listar(base).length, 10); assert.equal(Ranking.salvar('Fim', com(10)), null);

// Coleção, recados, preferências
Colecao.registrar(ITENS[0].id); Colecao.registrar(ITENS[0].id); Colecao.registrar(-1); assert.deepEqual(Colecao.lista(), [ITENS[0].id]);
assert.deepEqual(Feedback.salvar({ tipo: 'bug', texto: ' O relógio travou ', contato: 'ana' }), { ok: true });
for (const f of [{ tipo: 'x', texto: 'texto bom' }, { tipo: 'bug', texto: '  ' }, { tipo: 'bug', texto: 'a'.repeat(1001) }, undefined]) { const r = Feedback.salvar(f); assert(!r.ok && r.erro); }
assert.equal(Feedback.lista().length, 1); assert(Feedback.comoTexto(Feedback.lista()[0]).startsWith('[Bug] O relógio travou\nContato: ana'));
assert.equal(Preferencias.ler().modo, 'classico');
Preferencias.salvar({ modo: 'diario' }); assert.equal(Preferencias.ler().modo, 'classico', 'modo antigo salvo');
Preferencias.salvar({ modo: 'sobrevivencia', apelido: 'Ana' }); Preferencias.salvar({ ajudas: false });
assert.deepEqual(Preferencias.ler(), { apelido: 'Ana', jogo: 'rubinot', modo: 'sobrevivencia', dificuldade: 'facil', resposta: 'escolher', ajudas: false });

// Jogos separados: ranking e coleção de um não mexem nos do outro
memoria.clear();
const monstro = jogarTudo(criarPartida({ jogo: 'criatura' }));
assert(monstro.historico.every(h => CRIATURAS.includes(h.item)));
assert.equal(Ranking.salvar('Ana', monstro.resumo()), 1); assert.equal(Ranking.salvar('Ana', jogarTudo(criarPartida()).resumo()), 1);
assert.deepEqual([Ranking.listar({ jogo: 'criatura' }).length, Ranking.listar({ jogo: 'item' }).length], [1, 1]);
Colecao.registrar(CRIATURAS[0].id, 'criatura'); assert.deepEqual([Colecao.lista('criatura'), Colecao.lista()], [[CRIATURAS[0].id], []]);
const { jogo, ...antigo } = base; memoria.set('qiee:ranking', JSON.stringify([{ ...antigo, pontos: 7, apelido: 'Velho' }]));
assert.equal(Ranking.listar({ jogo: 'item' }).length, 1); assert.equal(Ranking.listar({ jogo: 'criatura' }).length, 0);

// Qual vale mais: três itens, um único mais caro, na folga da dificuldade
const comPreco = ITENS.filter(i => i.preco); assert(comPreco.length >= 150 && comPreco.every(i => Number.isInteger(i.preco) && i.preco > 0 && i.npc));
for (const [dificuldade, min, max] of [['facil', 4, Infinity], ['medio', 1.6, 8], ['dificil', 1.1, 2.5]]) {
  const q = criarPartida({ jogo: 'preco', modo: 'sobrevivencia', dificuldade, resposta: 'escrever', ajudas: true }), certos = new Set();
  for (let n = 0; n < 1500; n++) {
    acertar(q); certos.add(q.item.id);
    const ops = q.opcoes.map(item); assert.equal(new Set(q.opcoes).size, 3); assert(ops.includes(q.item));
    for (const o of ops) if (o !== q.item) assert(q.item.preco >= o.preco * min && q.item.preco <= o.preco * max, `${q.item.nome} e ${o.nome}`);
  }
  assert(certos.size >= 40, `${dificuldade}: só ${certos.size} respostas`); assert.deepEqual([q.resumo().resposta, q.resumo().ajudas], ['escolher', false]);
}

// Dado estragado e navegador que bloqueia
const chaves = ['ranking', 'colecao', 'recados', 'preferencias'];
for (const lixo of ['{', 'null', '5', '"x"', '[null,1,{"pontos":"9"}]', '{"a":1}']) {
  for (const c of chaves) memoria.set(`qiee:${c}`, lixo);
  assert.deepEqual([Ranking.listar(), Colecao.lista(), Feedback.lista(), Preferencias.ler().modo], [[], [], [], 'classico'], lixo);
  assert.equal(Ranking.salvar('Ana', com(5)), 1);
}
bloqueado = true;
assert.equal(Ranking.salvar('Ana', com(5)), null); assert.equal(Feedback.salvar({ tipo: 'bug', texto: 'texto bom' }).ok, false);
Colecao.registrar(ITENS[0].id); Preferencias.salvar({ modo: 'sobrevivencia' }); assert.equal(Preferencias.ler().modo, 'classico');
console.log('ok');
