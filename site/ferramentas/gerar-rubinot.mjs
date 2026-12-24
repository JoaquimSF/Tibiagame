// Gera rubinot.js com os itens, montarias e chefes exclusivos do RubinOT, já recortados e embutidos.
// Uso: node gerar-rubinot.mjs pasta [--conferencia]. A pasta tem linhas.json (tabelas da RubinOT Wiki: l, nome, desc, data, imgs)
// e recortes.json (arquivo -> { w, h, cores, img }): o primeiro quadro de cada imagem recortado num navegador e a média [r, g, b, a] de uma grade 8x8.
import { readFileSync, writeFileSync } from 'node:fs';
import { entrega } from './contorno.mjs';
const pasta = process.argv[2], ler = f => JSON.parse(readFileSync(`${pasta}/${f}`, 'utf8'));
const linhas = ler('linhas.json'), recortes = ler('recortes.json');

// lista da wiki: [tipo no álbum, como a dica chama, fama]
const TIPO = {
  backpacks: ['mochila', 'Mochila', 2], coins: ['moeda', 'Moeda', 2], plushies: ['boneco', 'Bicho de pelúcia', 1], 'influencer-dolls': ['boneco', 'Boneco de influenciador', 1],
  montarias: ['montaria', 'Montaria', 1], 'rubini-toys': ['miniatura', 'Miniatura de coleção', 2], dummies: ['treino', 'Boneco de treino', 2], foods: ['comida', 'Comida', 2],
  thrones: ['trono', 'Trono', 2], chests: ['bau', 'Baú de prêmio', 2], containers: ['guarda', 'Baú de casa', 3], 'reward-chests': ['guarda', 'Baú de recompensas de boss', 3],
  lockers: ['movel', 'Armário para guardar itens', 3], mailboxes: ['movel', 'Caixa de correio', 3], dustbins: ['movel', 'Lixeira', 3],
  'imbuing-shrines': ['altar', 'Altar de imbuement', 3], 'daily-rewards': ['altar', 'Altar de recompensa diária', 3], pedestals: ['altar', 'Suporte para expor item', 3], orbs: ['altar', 'Esfera para ver duelos', 3],
  'house-others': ['enfeite', 'Enfeite de casa', 3],
};
// Bem mais lembradas que o resto da lista delas.
const FAMOSOS = "Sol'Zarith Backpack,Crimsonevil Backpack,Bloodrictus Backpack,Crankbane Backpack,Frostbell Backpack,Hollowstalker Backpack,Halloween Backpack,Christmas Backpack,Rubini Backpack,Skeleton Backpack,Flame Reaper Backpack,Draconic Backpack,Castle Coin,Roulette Coin,Santa Coin,Halloween Coin,01's Birthday Cake,02's Birthday Cake,03's Birthday Cake,Pizza,Rubini Exercise Dummy,Dragon Exercise Dummy,Tahm Frog Exercise Dummy,Mage Rubini,King Rubini,Gamemaster Rubini,Birthday Rubini,Frozen Throne,Skeleton Throne,Celestial Throne,Elysara Throne".split(',');
// Versões repetidas, nomes que são de item comum do Tibia e souvenirs de criatura.
const FORA = /\((day|night|enchanced|weighted|corrupted's|morgul's|n'zoth's)|^social bag$|display|^chicken$|^piece of ham$|carpet|'s box$|souvenir/i;

const CHEFES = [ // [arquivo, nome, origem, data, o que a dica conta, fama]
  ['birthday-2025__boss__solzarith.gif', "Sol'zarith", 'Aniversário de 2025', '10/04/2025', 'Deus do sol que mora numa pirâmide', 1],
  ['birthday-2026__bosses__necrolune.gif', 'Necrolune', 'Aniversário de 2026', '16/04/2026', 'Boss da lua, para enfrentar em dupla', 1],
  ['birthday-2026__bosses__nocturnia.gif', 'Nocturnia', 'Aniversário de 2026', '16/04/2026', 'Boss da lua, para grupo de 10', 1],
  ['christmas-2024__boss__soulstealer-santa.gif', 'Soulstealer Santa', 'Natal de 2024', '16/12/2024', 'Boss para grupo de 13 no level 400', 1],
  ['christmas-2025__bosses__frostbell.apng', 'Frostbell', 'Natal de 2025', '18/12/2025', 'Boss gelado, para enfrentar em dupla', 1],
  ['halloween-2025__bosses__unbound-crimsonevil.gif', 'Unbound Crimsonevil', 'Halloween de 2025', '31/10/2025', 'Vampiro para enfrentar em dupla', 1],
  ['halloween-2025__bosses__archon-crimsonevil.gif', 'Archon Crimsonevil', 'Halloween de 2025', '31/10/2025', 'Vampiro para grupo de 13', 1],
  ['halloween-2026__bosses__crankbane.gif', 'Crankbane', 'Halloween de 2026', '29/10/2026', 'Boss individual, em que você tem 5 vidas', 1],
  ['halloween-2026__bosses__master-bloodrictus.gif', 'Master Bloodrictus', 'Halloween de 2026', '29/10/2026', 'Dono do circo, para grupo de 8', 1],
  ['halloween-2026__bosses__bloodtulle.gif', 'Bloodtulle', 'Halloween de 2026', '29/10/2026', 'Fica no camarim sudoeste do circo', 2],
  ['halloween-2026__bosses__bloodstained.gif', 'Bloodstained', 'Halloween de 2026', '29/10/2026', 'Fica no camarim sudeste do circo', 2],
  ['vesperon-bloodrictus.apng', 'Vesperon Bloodrictus', 'Halloween de 2026', '29/10/2026', 'Boss da raid do circo', 2],
  ['rictusborn.apng', 'Rictusborn', 'Halloween de 2026', '29/10/2026', 'Criatura da raid do circo', 3],
  ...['Circus Behemoth', 'Circus Demon', 'Circus Rhindeer', 'Circus Weeper', 'Circus Defiler', 'Circus Silencer'].map(n => [, n, 'Halloween de 2026', '29/10/2026', 'Criatura fantasiada', 3]),
  ...['Wicked Cyclops', 'Pumpkin Guzzlemaw', 'Infernal Hero', 'Haunted Hydra', 'Grave Minotaur', 'Plague Rotworm', 'Creepy Wyrm', 'Abyssal Medusa', 'Demoniac Werebear', 'Devil Diremaw', 'Dread Scout'].map(n => [, n, 'Halloween de 2025', '31/10/2025', 'Criatura amaldiçoada', 2]),
  ...['Sweetstriker', 'Jinglecrusher', 'Christmas Soul', 'Savior of Christmas'].map(n => [, n, 'Natal de 2024', '16/12/2024', 'Criatura da raid', 2]),
  ...['Frostmaw Overlord', 'Frostmaw Sentinel'].map(n => [, n, 'Natal de 2025', '18/12/2025', 'Criatura da raid', 3]),
];
const arquivo = src => src.split('?')[0].slice(1).replaceAll('/', '__');

const ORDINAIS = ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta', 'Sexta', 'Sétima'], ANO = { primeiro: 2024, segundo: 2025, terceiro: 2026 };
// O evento ou a temporada, sempre escrito do mesmo jeito, para servir de resposta.
function origem(desc, data) {
  let m;
  // A wiki marca a mochila de 14/05/2026 como Season 02, mas a data e os outros itens do dia são da 04.
  if ((m = desc.match(/Season (\d\d)/))) return `Season ${data === '14/05/2026' ? '04' : m[1]} do Battle Pass`;
  if ((m = desc.match(/(\S+) temporada do sistema de drops/))) { const n = ORDINAIS.findIndex(o => o.toLowerCase() === m[1].toLowerCase()); if (n >= 0) return `${n + 1}ª temporada de drops`; }
  if ((m = desc.match(/(primeiro|segundo|terceiro) evento de aniversário/))) return `Aniversário de ${ANO[m[1]]}`;
  if ((m = desc.match(/(Natal|Halloween|Aniversário) (?:de )?(20\d\d)/i))) return `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()} de ${m[2]}`;
  if (/antigas salas|primeira versão de Lin/.test(desc)) return 'Linked Tasks antigas';
  if (/sala \w+ de Linked Tasks/.test(desc)) return 'Linked Tasks novas';
  if (/Live Store/.test(desc)) return 'Live Store';
}
function detalhe({ l, desc }) {
  let m;
  if ((m = desc.match(/pacote (\w+)/))) return `do pacote ${m[1]}`;
  if (/sorteio/.test(desc)) return 'de sorteio na live do Rubini';
  if (/Castle/.test(desc)) return 'de quem joga o evento semanal de Alliance contra Horde';
  if (/Guild Ascension/.test(desc)) return 'do sistema em que a guild evolui junta';
  if (/store/i.test(desc)) return 'da Store';
  if ((m = desc.match(/dropped by (?:the (?:creature |boss )?)?(?:boss )?(.+?)\.?$/))) return `com um item raro de ${m[1].replace(/^main bosses of the (.+)/, 'um boss da quest $1')}`;
  if (l === 'montarias') return 'que vem de um item de invocação';
}
const dePara = { Natal: 'do', Halloween: 'do', 'Aniversário': 'do', Season: 'da', Linked: 'das', Live: 'da' };
function escreverDica(chama, de, conta, data, nome) {
  // A wiki tem algumas datas de outro ano que o do evento: nessas, a dica fica sem data.
  const ano = de?.match(/20\d\d$/)?.[0], certa = !(ano && !data.endsWith(ano)) && !(/Season 04/.test(de) && !data.endsWith('2026'));
  const quando = data && certa ? ` Chegou em ${data}.` : '';
  const frases = [de && `${chama} ${dePara[de.split(' ')[0]] ?? 'da'} ${de}.`, conta && `${chama} ${conta}.`, data && `${chama} do RubinOT.`, 'Peça que só existe no RubinOT.'];
  return frases.find(f => f && !entrega(f, nome)) + quando;
}

// Aqui o item aparece colorido e embaçado, então quem confunde é a cor, não o contorno.
const diferenca = (a, b) => a.reduce((s, c, i) => s + Math.abs(c - b[i]), 0) / a.length, PARECIDO = 16;
const itens = [];
function por(o, r) {
  if (!r?.img) return console.warn('sem imagem:', o.nome);
  const igual = itens.find(i => i.nome === o.nome || diferenca(i.cores, r.cores) < 5);
  if (igual) return igual.nome !== o.nome && console.warn(`desenho igual: ${o.nome} sai, fica ${igual.nome}`);
  itens.push({ ...o, img: r.img, cores: r.cores });
}
// A moeda da roleta mais nova é a que está valendo: de trás para a frente ela chega primeiro.
const ordem = linhas.filter(x => TIPO[x.l] && x.imgs[0]).map(x => ({ ...x, nome: x.nome.replace(/^#\d+ /, '') }));
const roleta = ordem.filter(x => x.nome === 'Roulette Coin').at(-1);
for (const x of ordem) {
  if (FORA.test(x.nome) || (x.nome === 'Roulette Coin' && x !== roleta)) continue;
  const [tipo, chama, fama] = TIPO[x.l], de = origem(x.desc, x.data);
  por({ nome: x.nome, tipo, fama: FAMOSOS.includes(x.nome) ? 1 : fama, dica: escreverDica(chama, de, detalhe(x), x.data, x.nome), origem: de }, recortes[arquivo(x.imgs[0])]);
}
for (const [f, nome, de, data, conta, fama] of CHEFES)
  por({ nome, tipo: 'chefe', fama, dica: [`${conta}, no evento de ${de}.`, `${conta}, em um evento de ${data.slice(6)}.`, `Criatura de um evento que começou em ${data}.`].find(t => !entrega(t, nome)), origem: de },
    recortes[f ? f.includes('__') ? `annual-events__${f}` : `monsters__rubinot__${f}` : `monsters__rubinot__${nome.toLowerCase().replaceAll(' ', '-')}.gif`]);

// A moeda do servidor não está nas tabelas da wiki. Entra no fim para não trocar o número das outras figurinhas.
por({ nome: 'Rubini Coin', tipo: 'moeda', fama: 1, dica: 'Moeda azul, usada na Store e negociada no market.' }, recortes['items__rubinot__rubini-coins.png']);

itens.forEach((i, n) => { i.id = n + 1; });
for (const a of itens) a.parecidos = itens.filter(b => b !== a && diferenca(a.cores, b.cores) < PARECIDO).map(b => b.id);
writeFileSync(new URL('../rubinot.js', import.meta.url), `// Gerado por ferramentas/gerar-rubinot.mjs. Dados e imagens: RubinOT Wiki (wiki.rubinot.com), RubinOT da D'FATO GAMES.\nconst RUBINOT = [\n${itens.map(({ cores, ...i }) => JSON.stringify({ id: i.id, ...i })).join(',\n')}\n];\n`);
console.log(itens.length, 'itens; por fama:', [1, 2, 3].map(f => itens.filter(i => i.fama === f).length).join(' '), JSON.stringify(Object.groupBy(itens, i => i.tipo), (k, v) => Array.isArray(v) ? v.length : v));

if (process.argv.includes('--conferencia')) {
  const nomeDe = id => itens[id - 1].nome;
  writeFileSync(`${pasta}/conferencia.html`, `<!doctype html><meta charset=utf-8><style>body{background:#bbb;font:10px sans-serif;display:flex;flex-wrap:wrap;gap:3px}div{width:150px;background:#ddd;padding:2px}img{width:64px;height:64px;object-fit:contain;image-rendering:pixelated}.s{filter:brightness(0)}small{color:#a00}</style>${
    itens.map(i => `<div><img src="${i.img}"><img class=s src="${i.img}"><br><b>${i.nome}</b> ${i.fama}<br>${i.dica}<br><small>${i.parecidos.map(nomeDe).join(', ')}</small></div>`).join('')}`);
}
