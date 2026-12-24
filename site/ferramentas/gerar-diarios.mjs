// Gera diarios-dados.js: a ficha de cada monstro e o que liga os itens entre si. Rode depois de gerar itens e criaturas.
// Uso: node gerar-diarios.mjs caminho/tibiawiki.db
import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const ler = (f, nome) => new Function(`${readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')}return ${nome}`)();
const ITENS = ler('itens.js', 'ITENS'), CRIATURAS = ler('criaturas.js', 'CRIATURAS');
const db = new DatabaseSync(process.argv[2], { readOnly: true }), daLista = new Set(ITENS.map(i => i.id));

const GOLPES = { physical: 'Físico', earth: 'Terra', fire: 'Fogo', ice: 'Gelo', energy: 'Energia', death: 'Morte', holy: 'Sagrado' };
// Sem nível no bestiário, da nossa lista, só os chefes.
const NIVEL = { Harmless: 0, Trivial: 0, Easy: 1, Medium: 2, Hard: 3 }, CHEFE = 4;
const ficha = db.prepare('SELECT * FROM creature WHERE article_id = ?');
const fichas = CRIATURAS.map(c => {
  const f = ficha.get(c.id);
  if (f.bestiary_level && !(f.bestiary_level in NIVEL)) throw new Error(`nível novo: ${f.bestiary_level}`);
  return [c.id, [f.experience, Object.keys(GOLPES).filter(g => f[`modifier_${g}`] > 100).map(g => GOLPES[g]), NIVEL[f.bestiary_level] ?? CHEFE]];
});

const ids = (sql, ...v) => [...new Set(db.prepare(sql).all(...v).map(r => r.i))].filter(i => daLista.has(i));
const TIPOS = { espada: 'São espadas', machado: 'São machados', clava: 'São clavas', distancia: 'São armas de distância', varinha: 'São varinhas', escudo: 'São escudos', capacete: 'São capacetes', armadura: 'São armaduras', calca: 'São calças', bota: 'São botas', amuleto: 'São amuletos', anel: 'São anéis' };
const ligacoes = [
  ...Object.entries(TIPOS).map(([t, nome]) => ['jeito', nome, ITENS.filter(i => i.tipo === t).map(i => i.id)]),
  ['jeito', 'Usam as duas mãos', ids("SELECT item_id i FROM item_attribute WHERE name = 'hands' AND value = 'Two'")],
  ['jeito', 'Pedem level 80 ou mais', ids("SELECT item_id i FROM item_attribute WHERE name = 'level' AND CAST(value AS INTEGER) >= 80")],
  ...['Rashid', "Nah'Bob", 'Alesar', 'Haroun', 'Yaman', 'H.L.', 'Esrik'].map(n => ['compra', `${n} compra`, ids('SELECT o.item_id i FROM npc_offer_buy o JOIN npc n ON n.article_id = o.npc_id WHERE n.title = ?', n)]),
  // Só monstro famoso: ninguém decora o que cai de Plaguesmith.
  ...CRIATURAS.filter(c => c.fama === 1).map(c => ['cai', `Caem de ${c.nome}`, ids('SELECT item_id i FROM creature_drop WHERE creature_id = ?', c.id), ...(c.desde ? [c.desde] : [])]),
].filter(([, , l]) => l.filter(id => ITENS.find(i => i.id === id).fama <= 2).length >= 4);

writeFileSync(new URL('../diarios-dados.js', import.meta.url), `// Gerado por ferramentas/gerar-diarios.mjs. Ficha: [experiência, sofre mais com, dificuldade]. Ligação: [jeito, nome, itens, desde].
const FICHAS = ${JSON.stringify(Object.fromEntries(fichas))};
const LIGACOES = [\n${ligacoes.map(l => JSON.stringify(l)).join(',\n')}\n];\n`);
console.log(fichas.length, 'fichas;', ligacoes.length, 'ligações');
