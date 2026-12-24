// node teste-criaturas.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import { IGUAL, contorno, entrega, semelhanca } from './ferramentas/contorno.mjs';
const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { CRIATURAS, criarPartida, conferirNome } = new Function(`${ler('itens.js')}${ler('criaturas.js')}${ler('rubinot.js')}${ler('outfits.js')}${ler('rubinot-perguntas.js')}${ler('regras.js')}return { CRIATURAS, criarPartida, conferirNome }`)();
const porId = new Map(CRIATURAS.map(c => [c.id, c])), porNome = new Map(CRIATURAS.map(c => [c.nome, c]));

// Acervo
assert(CRIATURAS.length >= 240);
assert.equal(porId.size, CRIATURAS.length); assert.equal(porNome.size, CRIATURAS.length);
assert.equal(new Set(CRIATURAS.map(c => c.dica)).size, CRIATURAS.length, 'dicas repetidas');
for (const f of [1, 2, 3]) assert(CRIATURAS.filter(c => c.fama === f).length >= 40);
const DO_PROTOTIPO = 'Rat,Cave Rat,Spider,Troll,Orc,Orc Warlord,Minotaur,Minotaur Mage,Skeleton,Ghoul,Dwarf Guard,Amazon,Wolf,Bear,Cyclops,Bonelord,Dragon,Dragon Lord,Giant Spider,Vampire,Necromancer,Hero,Black Knight,Warlock,Behemoth,Demon,Hydra,Serpent Spawn,Medusa,Grim Reaper,Hellhound,Juggernaut,Frost Dragon,Undead Dragon,Lich,Fire Elemental,Orshabaal,Ferumbras,Morgaroth,Ghazbaran,The Old Widow,Demodras,Rotworm,Slime,Banshee,Blue Djinn,Green Djinn,Wyvern,Rabbit,Chicken';
for (const n of DO_PROTOTIPO.split(',')) assert(porNome.has(n), `falta ${n}`);
for (const c of CRIATURAS) {
  assert(c.img.startsWith('data:image/gif;base64,') && [1, 2, 3].includes(c.fama) && c.vida > 0 && c.tipo, c.nome);
  // Desenho no primeiro quadro: nem vazio nem com fundo opaco.
  const gif = Buffer.from(c.img.split(',')[1], 'base64'), forma = contorno(gif), area = gif.readUInt16LE(6) * gif.readUInt16LE(8);
  assert(forma.size >= 120 && forma.size < area * 0.8, `${c.nome}: ${forma.size} de ${area} pixels`);
  // Dica: dois fatos, sem entregar o nome dela nem o de uma parecida.
  assert(c.dica.length > 20 && !/undefined|NaN|null|[—–]/.test(c.dica), c.dica);
  for (const id of [c.id, ...c.parecidos]) assert(!entrega(c.dica, porId.get(id).nome), `${c.nome}: ${c.dica}`);
  assert(!c.parecidos.includes(c.id));
  for (const id of c.parecidos) assert(porId.get(id).parecidos.includes(c.id));
  const iguais = CRIATURAS.filter(o => o !== c && semelhanca(forma, contorno(Buffer.from(o.img.split(',')[1], 'base64'))) >= IGUAL).map(o => o.id);
  assert.deepEqual(c.iguais ?? [], iguais, c.nome);
  assert(iguais.length <= 2 && iguais.every(id => c.parecidos.includes(id)), c.nome);
}

// Sempre quatro opções do mesmo tipo: nenhuma escolha de até três delas pode bloquear todas as outras.
const grupo = (c, lista) => lista.filter(o => o.tipo === c.tipo && o !== c && !c.parecidos.includes(o.id));
const trava = (c, lista) => {
  const livres = grupo(c, lista), junto = (a, b) => a !== b && !a.parecidos.includes(b.id);
  return livres.length < 3 || livres.some(a => { const resto = livres.filter(b => junto(a, b)); return !resto.length || resto.some(b => !resto.some(d => junto(b, d))); });
};
const presas = [1, 2, 3].map(fama => { const nivel = CRIATURAS.filter(c => c.fama <= fama); return nivel.filter(c => trava(c, nivel)).map(c => c.nome); });
assert.deepEqual(CRIATURAS.filter(c => trava(c, CRIATURAS)).map(c => c.nome), [], 'tipo sem quatro contornos diferentes');
if (process.argv.includes('--niveis')) console.log('buscam opção mais rara que o nível:', presas);

for (const [dificuldade, fama] of [['facil', 1], ['medio', 2], ['dificil', 3]]) {
  const p = criarPartida({ jogo: 'criatura', modo: 'sobrevivencia', dificuldade }), vistas = new Set();
  for (let n = 0; n < 5000; n++) {
    p.proxima().responder(p.item.nome); vistas.add(p.item);
    const ops = p.opcoes.map(o => porNome.get(o));
    assert.equal(new Set(ops).size, 4); assert(ops.includes(p.item) && p.item.fama <= fama);
    assert(ops.every(o => o.tipo === p.item.tipo), `${p.item.nome}: ${p.opcoes}`);
    for (const a of ops) for (const b of ops) assert(!a.parecidos.includes(b.id), `${a.nome} e ${b.nome}`);
    if (!presas[fama - 1].includes(p.item.nome)) assert(ops.every(o => o.fama <= fama), `${p.item.nome}: ${p.opcoes}`);
  }
  assert.equal(vistas.size, CRIATURAS.filter(c => c.fama <= fama).length);
}

// Nomes: só vale o da própria criatura ou o de uma de contorno idêntico
for (const a of CRIATURAS) for (const b of CRIATURAS)
  assert.equal(conferirNome(a.nome, b, CRIATURAS), a === b || b.iguais?.includes(a.id) ? 'certo' : 'errado', `${a.nome} / ${b.nome}`);
console.log('ok');
