// Gera outfits.js: os outfits do Tibia e os exclusivos do RubinOT, com os dois addons, de frente.
// Uso: node gerar-outfits.mjs pasta [--conferencia]. A pasta tem recortes.json (como em gerar-rubinot.mjs, com tibia__ID__M|F.gif e
// outfit__ID.png) e outfits-tibia.json (tabela outfit do banco v6.0.0 de github.com/Galarzaa90/tibiawiki-sql, com as quests).
import { readFileSync, writeFileSync } from 'node:fs';
import { entrega } from './contorno.mjs';
const pasta = process.argv[2], ler = f => JSON.parse(readFileSync(`${pasta}/${f}`, 'utf8')), recortes = ler('recortes.json');
const diferenca = (a, b) => a.reduce((s, c, i) => s + Math.abs(c - b[i]), 0) / a.length, PARECIDO = 14;

// ---------- Tibia ----------
const FAMOSOS = ['Golden', 'Demon', 'Festive', 'Retro Citizen', 'Retro Knight'];
const numero = v => { const [a, b] = v.split('.'); return +a + b.slice(0, 2) / 100; };
const tibia = ler('outfits-tibia.json').map((o, n) => {
  const v = numero(o.versao), versao = o.versao.match(/^\d+\.\d+/)[0], quest = o.quests?.split('|').find(q => !/Outfits Quest/.test(q));
  const tipo = /^Retro/.test(o.nome) ? 'retro' : v < 8.5 ? 'classico' : o.loja ? 'loja' : 'quest';
  const frases = [o.preco && `Vem da Store, por ${o.preco} Tibia Coins.`, o.loja && 'Vem da Store.', quest && `Tem a ver com ${quest.replace(/ Quest$/, '')}.`, o.tipo === 'Basic' && 'Todo personagem já nasce com ele.', o.tipo === 'Premium' && 'É de conta premium.', 'Vem de missão ou evento.'];
  return { nome: o.nome, tipo, fama: v < 8.7 || FAMOSOS.includes(o.nome) ? 1 : v < 11 ? 2 : 3, dica: `${frases.find(f => f && !entrega(f, o.nome))} No jogo desde a versão ${versao}.`, arte: [`tibia__${o.id}__${n % 2 ? 'F' : 'M'}.gif`] };
});

// ---------- RubinOT ----------
// [número na wiki, nome, fama, dica]. Os nomes que só mudam na arma ou na vocação entram uma vez.
const unicos = [
  [2502, 'Demonic Kid', 1, 'Outfit de criança com asas escuras.'], [2501, 'Angelical Kid', 1, 'Outfit de criança com asas brancas e auréola.'],
  [2504, 'Gladiator', 1, 'É prêmio lendário do Castelo.'], [2506, 'King', 1, 'Fica vinculado à conta e leva o R nas costas.'], [2505, 'Queen', 1, 'Fica vinculado à conta e leva o R nas costas.'],
  [2512, "Dukoth's Physique", 1, 'Homenagem a um influenciador que também tem mochila e boneco.'], [2536, 'Buozzi', 1, 'Homenagem a um influenciador que também tem mochila e boneco.'],
  [2557, "Brino's Magician", 1, 'Homenagem a um influenciador que também tem mochila e boneco.'], [2555, 'Nordic Santa', 1, 'Roupa para usar no Natal.'],
  [2560, 'Flame Reaper', 1, 'O Rubini Toy com essa roupa é da Season 01 do Battle Pass.'], [2609, 'Draconic', 1, 'O Rubini Toy com essa roupa é da Season 02 do Battle Pass.'],
  [2673, 'Royal Vanguard', 1, 'O Rubini Toy com essa roupa é da Season 03 do Battle Pass.'], [2675, 'King Highlord', 1, 'O Rubini Toy com essa roupa é da Season 03 do Battle Pass.'], [2676, 'Queen Highlady', 1, 'O Rubini Toy com essa roupa é da Season 03 do Battle Pass.'],
  [2604, 'Frostbringer', 1, 'O Rubini Toy com essa roupa é da Season 04 do Battle Pass.'], [2607, 'Flamebringer', 1, 'O Rubini Toy com essa roupa é da Season 04 do Battle Pass.'],
  [2769, 'Poisonbringer', 1, 'O Rubini Toy com essa roupa é da Season 05 do Battle Pass.'], [2772, 'Energybringer', 1, 'O Rubini Toy com essa roupa é da Season 05 do Battle Pass.'],
  [2638, 'Bloodbreaker', 1, 'Veio das missões do Halloween de 2025.'], [2665, 'Saintblade', 1, 'Veio das missões do Natal de 2025, na versão masculina.'], [2666, 'Saintbloom', 1, 'Veio das missões do Natal de 2025, na versão feminina.'],
  [2718, 'Eclipse Priest', 1, 'Veio do Aniversário de 2026, e um addon muda com a vocação.'], [2719, 'Eclipse Priestess', 1, 'Veio do Aniversário de 2026, e um addon muda com a vocação.'],
  [2516, 'Abyssal Archmage', 2, 'Só existe na versão masculina.'], [2524, 'Illuminated Witch', 2, 'Só existe na versão feminina.'], [2517, 'Nightshade Shaman', 2, 'Só existe na versão masculina.'], [2522, 'Divine Dawn', 2, 'Só existe na versão feminina.'],
  [2518, 'Darkness Sentinel', 2, 'Só existe na versão masculina.'], [2523, 'Celestial Protector', 2, 'Só existe na versão feminina.'],
  [2519, 'Darklight Guardian', 2, 'Só existe na versão masculina, com machado, clava ou espada.'], [2525, 'Twilight Guardian', 2, 'Só existe na versão feminina, com machado, clava ou espada.'],
].map(([id, nome, fama, dica]) => ({ nome, tipo: 'unico', fama, dica, arte: [`outfit__${id}.png`] }));
// Dez outfits clássicos refeitos: a versão especial e mais uma por elemento. Na wiki vão em pares: masculino, feminino.
const ELEMENTOS = { especial: ['', 'sem elemento'], morte: ['Death', 'de morte'], energia: ['Energy', 'de energia'], sagrado: ['Holy', 'sagrada'], gelo: ['Ice', 'de gelo'], terra: ['Earth', 'de terra'], fogo: ['Fire', 'de fogo'] };
const FAMILIAS = [['Citizen', 2564, 2], ['Warrior', 2578, 2], ['Wizard', 2610, 2], ['Hunter', 2624, 2], ['Assassin', 2677, 3], ['Barbarian', 2691, 3], ['Knight', 2737, 3], ['Oriental', 2751, 3], ['Brotherhood', 2773, 3], ['Nightmare', 2787, 3]];
const elementais = FAMILIAS.flatMap(([familia, inicio, fama], f) => Object.entries(ELEMENTOS).map(([tipo, [ingles, dica]], e) => ({
  nome: `${f < 4 || !ingles ? 'Special ' : ''}${familia}${ingles && ` ${ingles}`}`, tipo, fama,
  dica: `É a versão ${dica} de um outfit clássico do Tibia.`, arte: [`outfit__${inicio + e * 2 + (f + e) % 2}.png`],
})));

function montar(lista) {
  const l = lista.flatMap(({ arte: [arte], ...o }) => { const r = recortes[arte]; if (!r?.img) { console.warn('sem imagem:', o.nome, arte); return []; } return { ...o, img: r.img, cores: r.cores }; });
  l.forEach((o, n) => { o.id = n + 1; });
  for (const a of l) a.parecidos = l.filter(b => b !== a && diferenca(a.cores, b.cores) < PARECIDO).map(b => b.id);
  console.log(l.length, 'por fama', [1, 2, 3].map(f => l.filter(o => o.fama === f).length).join(' '), JSON.stringify(Object.fromEntries([...new Set(l.map(o => o.tipo))].map(t => [t, l.filter(o => o.tipo === t).length]))), 'pares parecidos', l.reduce((s, o) => s + o.parecidos.length, 0) / 2);
  return l;
}
const listas = { OUTFITS: montar(tibia), OUTFITS_RUBINOT: montar([...unicos, ...elementais]) };
writeFileSync(new URL('../outfits.js', import.meta.url), `// Gerado por ferramentas/gerar-outfits.mjs. Imagens: TibiaWiki (CipSoft GmbH) e RubinOT Wiki (D'FATO GAMES).\n${Object.entries(listas).map(([n, l]) => `const ${n} = [\n${l.map(({ cores, id, ...o }) => JSON.stringify({ id, ...o })).join(',\n')}\n];\n`).join('')}`);

if (process.argv.includes('--conferencia')) writeFileSync(`${pasta}/conferencia.html`, `<!doctype html><meta charset=utf-8><style>body{background:#bbb;font:10px sans-serif;display:flex;flex-wrap:wrap;gap:3px}div{width:128px;background:#ddd;padding:2px}img{height:80px;image-rendering:pixelated}small{color:#a00}</style>${
  Object.values(listas).map(l => l.map(o => `<div><img src="${o.img}"><br><b>${o.nome}</b> ${o.fama}<br>${o.dica}<br><small>${o.parecidos.map(id => l[id - 1].nome).join(', ')}</small></div>`).join('')).join('<hr style="width:100%">')}`);
