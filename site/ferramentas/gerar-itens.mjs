// Gera itens.js com as imagens embutidas, a partir do banco publicado em
// github.com/Galarzaa90/tibiawiki-sql/releases (v6.0.0, tibiawiki.db).
// Uso: node gerar-itens.mjs caminho/tibiawiki.db [--conferencia]
import { writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { IGUAL, contorno, entrega, numero, parecido, semelhanca } from './contorno.mjs';

// tipo: [muito famosos, conhecidos, raros]
// Ficaram de fora os que viram mancha sem forma (Parcel, Phoenix Shield, Divine Plate) e os anéis
// clássicos (Energy, Life, Might...), que têm todos o mesmo contorno.
const LISTA = {
  espada: ['Magic Sword,Fire Sword,Giant Sword,Bright Sword,Serpent Sword,Spike Sword,Two Handed Sword,Katana',
    'Ice Rapier,Warlord Sword,Bone Sword,Scimitar,Wyvern Fang,Haunted Blade,Djinn Blade',
    'Demonrage Sword,Assassin Dagger,Nightmare Blade,The Avenger'],
  machado: ['Stonecutter Axe,Fire Axe,Dragon Lance,Knight Axe,Halberd,Double Axe',
    'Guardian Halberd,Dwarven Axe,Great Axe,Barbarian Axe,Naginata,Orcish Axe,Battle Axe',
    "Ravager's Axe,Angelic Axe,Hellforged Axe,Demonwing Axe"],
  clava: ['War Hammer,Dragon Hammer,Skull Staff,Clerical Mace,Thunder Hammer,Morning Star',
    'Crystal Mace,Hammer of Wrath,Banana Staff,Spiked Squelcher',
    "Arcane Staff,Cranial Basher,Queen's Sceptre,Abyss Hammer,Lunar Staff"],
  distancia: ['Bow,Crossbow,Spear,Assassin Star,Arbalest',
    'Hunting Spear,Elvish Bow,Royal Crossbow,Throwing Knife',
    'Warsinger Bow,Chain Bolter,Silkweaver Bow,The Devileye,Composite Hornbow'],
  varinha: ['Wand of Vortex,Snakebite Rod,Wand of Inferno,Hailstorm Rod',
    'Wand of Decay,Wand of Cosmic Energy,Wand of Draconia,Necrotic Rod,Springsprout Rod,Underworld Rod,Northwind Rod',
    'Wand of Everblazing,Muck Rod'],
  capacete: ['Golden Helmet,Demon Helmet,Royal Helmet,Warrior Helmet,Crusader Helmet,Horned Helmet,Steel Helmet,Devil Helmet,Crown Helmet',
    'Winged Helmet,Viking Helmet,Dark Helmet,Mystic Turban,Hat of the Mad,Amazon Helmet,Helmet of the Ancients,Tribal Mask,Skull Helmet',
    'Yalahari Mask,Cobra Crown,Bonelord Helmet,Batwing Hat'],
  armadura: ['Magic Plate Armor,Golden Armor,Demon Armor,Dragon Scale Mail,Crown Armor,Knight Armor,Plate Armor,Blue Robe',
    'Noble Armor,Dwarven Armor,Leopard Armor,Leather Armor,Amazon Armor,Glacier Robe,Zaoan Armor',
    'Skullcracker Armor,Royal Scale Robe,Elite Draken Mail'],
  calca: ['Golden Legs,Crown Legs,Knight Legs,Plate Legs,Demon Legs',
    'Dwarven Legs,Blue Legs,Brass Legs,Glacier Kilt,Bast Skirt',
    'Mammoth Fur Shorts,Grasshopper Legs,Ornate Legs'],
  bota: ['Boots of Haste,Golden Boots,Steel Boots,Leather Boots,Soft Boots',
    'Crocodile Boots,Pirate Boots,Sandals,Glacier Shoes,Terra Boots',
    'Draken Boots,Bunnyslippers,Winged Boots'],
  escudo: ['Mastermind Shield,Demon Shield,Blessed Shield,Great Shield,Vampire Shield,Medusa Shield,Tower Shield,Dragon Shield,Guardian Shield,Crown Shield',
    'Amazon Shield,Castle Shield,Bone Shield,Scarab Shield,Tortoise Shield',
    'Necromancer Shield,Rainbow Shield,Spellbook of Mind Control,Spellbook of Warding'],
  amuleto: ['Amulet of Loss,Stone Skin Amulet,Platinum Amulet,Dragon Necklace,Garlic Necklace',
    'Protection Amulet,Strange Talisman,Golden Amulet,Scarf,Wolf Tooth Chain',
    "Foxtail Amulet,Leviathan's Amulet,Gill Necklace,Werewolf Amulet,Shrunken Head Necklace"],
  anel: ['', 'Wedding Ring,Gold Ring,Death Ring,Crystal Ring', 'Prismatic Ring,Star Ring'],
  avulso: ['Backpack,Rope,Shovel,Torch,Pick,Fishing Rod,Brown Mushroom',
    'Blessed Ankh,Magic Light Wand,Scythe,Behemoth Claw,Demon Horn,Teddy Bear,Lyre,Lute,Red Rose',
    "Voodoo Doll,Ferumbras' Hat"],
};
// Acréscimos entram por data e no fim da lista: assim os desafios de um dia já publicado não mudam.
const NOVOS = {
  '2026-12-25': {
    espada: ['Longsword,Sword,Carlin Sword,Sabre,Crystal Sword', 'Machete,Rapier,Pharaoh Sword,Relic Sword,Broadsword,Epee,Poison Dagger', 'Twiceslicer,Berserker,Runed Sword,Zaoan Sword,Mystic Blade'],
    machado: ['Hatchet,Axe', 'Sickle,Obsidian Lance,Beastslayer Axe,Headchopper,Daramian Waraxe,Titan Axe', 'Vile Axe,Twin Axe,Heroic Axe,Executioner'],
    clava: ['Mace,Battle Hammer', 'Taurus Mace,Daramian Mace,Crowbar,Furry Club,Diamond Sceptre,Dragonbone Staff', 'Onyx Flail,Blessed Sceptre,Jade Hammer,Chaos Mace,Cowtana'],
    distancia: ['', 'Modified Crossbow,Ornate Crossbow', "Yol's Bow,Rift Bow,Umbral Bow"],
    varinha: ['Moonlight Rod', 'Terra Rod,Wand of Dragonbreath,Wand of Voodoo,Wand of Starstorm', 'Glacial Rod,Wand of Defiance,Ogre Scepta'],
    capacete: ['Brass Helmet,Chain Helmet,Santa Hat', "Iron Helmet,Strange Helmet,Pirate Hat,Party Hat,Witch Hat,Zaoan Helmet,Post Officer's Hat,Bandana", 'Jester Hat,Ragnir Helmet,Krimhorn Helmet,Horseman Helmet'],
    armadura: ['Paladin Armor,Chain Armor', "Doublet,Jacket,Magician's Robe,Pirate Shirt", "Ranger's Cloak,Swamplair Armor"],
    calca: ['', 'Pirate Knee Breeches,Magma Legs,Zaoan Legs', 'Dragon Scale Legs'],
    bota: ['', 'Fur Boots,Lightning Boots,Magma Boots,Coconut Shoes', 'Metal Spats,Depth Calcei,Oriental Shoes,Yetislippers,Guardian Boots'],
    escudo: ['Plate Shield,Dwarven Shield', 'Steel Shield,Battle Shield,Norse Shield,Rose Shield,Eagle Shield', "Nightmare Shield,Tusk Shield,Snake God's Wristguard,Spellscroll of Prophecies"],
    amuleto: ['Crystal Necklace', 'Bronze Amulet,Elven Amulet,Ruby Necklace,Star Amulet', 'Magma Amulet,Glacier Amulet,Lightning Pendant,Sacred Tree Amulet,Beetle Necklace,Bonfire Amulet'],
    avulso: ['Fish,Meat,Grapes,Banana,Carrot', 'Cherry,Pineapple,Candelabrum,Panda Teddy,Santa Doll,Saw,Cleaver,Rolling Pin,Vial,Watch,Kitchen Knife', 'Stuffed Dragon,Dragon Claw'],
  },
};
const TITULO_NO_BANCO = { 'Soft Boots': 'Pair of Soft Boots' };

const db = new DatabaseSync(process.argv[2], { readOnly: true });
const buscaItem = db.prepare('SELECT * FROM item WHERE title = ?');
const buscaAtributos = db.prepare('SELECT name, value FROM item_attribute WHERE item_id = ?');
const buscaDrops = db.prepare('SELECT c.title, c.boss FROM creature_drop d JOIN creature c ON c.article_id = d.creature_id WHERE d.item_id = ? AND d.chance > 0 ORDER BY d.chance DESC');
const buscaQuests = db.prepare('SELECT DISTINCT q.title FROM quest_reward r JOIN quest q ON q.article_id = r.quest_id WHERE r.item_id = ?');
// Gnomission é serviço de troca, não NPC de loja que o jogador reconheça.
const buscaPreco = lado => db.prepare(`SELECT n.title, o.value FROM npc_offer_${lado} o JOIN npc n ON n.article_id = o.npc_id JOIN item g ON g.article_id = o.currency_id
  WHERE o.item_id = ? AND g.title = 'Gold Coin' AND n.title <> 'Gnomission' ORDER BY o.value ${lado === 'buy' ? 'DESC' : 'ASC'}, n.title LIMIT 1`);
const npcCompra = buscaPreco('buy'), npcVende = buscaPreco('sell');

// Criaturas e quests que qualquer jogador antigo conhece rendem dica melhor que um boss obscuro.
const CRIATURAS = ['Demon', 'Dragon Lord', 'Dragon', 'Black Knight', 'Hero', 'Warlock', 'Behemoth', 'Giant Spider', 'Hydra', 'Serpent Spawn', 'Necromancer', 'Vampire', 'Lich', 'Frost Dragon', 'Medusa', 'Grim Reaper', 'Juggernaut', 'Hellhound', 'Orc Warlord', 'Orc Berserker', 'Cyclops', 'Minotaur Guard', 'Minotaur', 'Dwarf Guard', 'Dwarf Soldier', 'Dwarf Geomancer', 'Amazon', 'Valkyrie', 'Elf Arcanist', 'Elf Scout', 'Mummy', 'Ghoul', 'Demon Skeleton', 'Wyvern', 'Banshee', 'Beholder', 'Bonelord', 'Rotworm', 'Orc', 'Troll', 'Rat', 'Stalker', 'Assassin', 'Yeti'];
const QUESTS = ['The Annihilator Quest', 'The Pits of Inferno Quest', 'The Inquisition Quest', 'The Demon Oak Quest', 'Demon Helmet Quest', 'The Queen of the Banshees Quest', 'Behemoth Quest', 'Black Knight Quest', 'Orc Fortress Quest', 'Deeper Fibula Quest', 'The Paradox Tower Quest', "Dreamer's Challenge Quest", 'In Service of Yalahar Quest', 'Wrath of the Emperor Quest', 'The Ancient Tombs Quest', 'Mad Mage Room Quest', 'Draconia Quest', 'The Postman Missions Quest'];
const ELEMENTOS = { physical: 'dano físico', fire: 'fogo', ice: 'gelo', energy: 'energia', earth: 'terra', death: 'morte', holy: 'dano sagrado', 'life drain': 'dreno de vida', 'mana drain': 'dreno de mana' };
const VOCACOES = { knights: 'knights', paladins: 'paladins', sorcerers: 'sorcerers', druids: 'druids', 'knights+paladins': 'knights e paladins', 'sorcerers+druids': 'sorcerers e druids' };
const BONUS = { speed: 'velocidade', magic: 'magic level', sword: 'sword fighting', axe: 'axe fighting', club: 'club fighting', fist: 'fist fighting', distance: 'distance fighting' };
const CATEGORIA = { Tools: 'É ferramenta', Food: 'É comida', 'Light Sources': 'Serve para iluminar', Containers: 'Serve para carregar outras coisas', 'Dolls and Bears': 'É peça de coleção', 'Musical Instruments': 'É instrumento musical', 'Creature Products': 'É produto de criatura', 'Plants and Herbs': 'É planta', Valuables: 'É item de valor', 'Fluid Containers': 'Serve para guardar líquido', 'Magical Items': 'É item mágico', Decorations: 'É decoração', 'Quest Items': 'É item de quest' };

const semQuest = q => q.replace(/ Quest$/, '');
const junta = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0];

// O NPC que paga mais, para o jogo "Qual vale mais?". Sem comprador, o item fica sem preço e fora desse jogo.
const quemPaga = id => { const c = npcCompra.get(id); return c && { preco: c.value, npc: c.title }; };

function escreverDica(r, nome) {
  const a = Object.fromEntries(buscaAtributos.all(r.article_id).map(x => [x.name, x.value]));
  const frase = l => { const f = l.filter(Boolean); if (f.length) { const t = junta(f); return t[0].toUpperCase() + t.slice(1); } };
  const elemento = Object.keys(ELEMENTOS).filter(e => Number(a[`${e}%`]) > 0);
  const protecao = elemento.length > 3 ? `protege contra ${elemento.length} tipos de dano` : elemento.length ? `protege ${a[`${elemento[0]}%`]}% contra ${ELEMENTOS[elemento[0]]}` : '';
  const bonus = Object.keys(BONUS).find(b => /^\+/.test(a[b]));
  const arma = Number(a.attack) > 0;
  const numeros = frase([
    Number(a.level) && `pede level ${a.level}`,
    a.damage_range ? `causa de ${a.damage_range.replace('-', ' a ')} de dano de ${ELEMENTOS[a.damage_type.toLowerCase()]}` : arma && `tem ataque ${a.attack}`,
    arma && !Number(a.level) && Number(a.defense) > 0 && `defesa ${a.defense}`,
    !arma && Number(a.defense) > 0 && `tem defesa ${a.defense}`,
    Number(a.armor) > 0 && `tem Arm ${a.armor}`,
    !arma && a.range && !a.damage_range && `alcança ${a.range} sqm`,
    protecao,
    bonus && `dá ${a[bonus]} de ${BONUS[bonus]}`,
    !protecao && !bonus && a.regeneration && 'acelera a regeneração',
    a.duration && `dura ${a.duration.replace('minutes', 'minutos').replace('.', ',')}`,
    a.charges && `vem com ${a.charges} cargas`,
  ].filter(Boolean).slice(0, 3));
  const drops = buscaDrops.all(r.article_id), quests = buscaQuests.all(r.article_id).map(q => q.title);
  const compra = npcCompra.get(r.article_id), vende = npcVende.get(r.article_id);
  const criatura = CRIATURAS.find(c => drops.some(d => d.title === c) && !entrega(c, nome));
  const quest = QUESTS.find(q => quests.includes(q) && !entrega(q, nome));
  const fatos = [
    !numeros && CATEGORIA[r.item_type],
    numeros,
    quest && `É recompensa da quest ${semQuest(quest)}`,
    criatura && `Pode cair de ${criatura}`,
    vende && `${vende.title} vende por ${numero(vende.value)} gp`,
    compra && `${compra.title} compra por ${numero(compra.value)} gp`,
    ...drops.filter(d => !d.boss).slice(0, 3).map(d => `Pode cair de ${d.title}`),
    ...quests.map(q => `É recompensa da quest ${semQuest(q)}`),
    VOCACOES[a.vocation] && `É só para ${VOCACOES[a.vocation]}`,
    `Pesa ${numero(r.weight)} oz`,
  ].filter(f => f && !entrega(f, nome));
  return `${[...new Set(fatos)].slice(0, 2).join('. ')}.`;
}

const itens = [];
for (const [desde, lista] of [[undefined, LISTA], ...Object.entries(NOVOS)]) for (const [tipo, niveis] of Object.entries(lista)) niveis.forEach((nomes, i) => {
  for (const nome of nomes.split(',').filter(Boolean)) {
    const r = buscaItem.get(TITULO_NO_BANCO[nome] ?? nome);
    if (!r?.image) { console.warn('sem imagem:', nome); continue; }
    const gif = Buffer.from(r.image), forma = contorno(gif);
    // Os famosos vêm antes, então entre dois contornos iguais fica o mais conhecido.
    const igual = itens.find(o => semelhanca(o.forma, forma) >= IGUAL);
    if (igual) { console.warn(`contorno igual: ${nome} sai, fica ${igual.nome}`); continue; }
    itens.push({ id: r.article_id, nome, tipo, img: `data:image/gif;base64,${gif.toString('base64')}`, fama: i + 1, dica: escreverDica(r, nome), ...quemPaga(r.article_id), desde, forma });
  }
});
for (const a of itens) a.parecidos = itens.filter(b => b !== a && parecido(a.forma, b.forma)).map(b => b.id);
const saida = itens.map(({ forma, ...i }) => i);
writeFileSync(new URL('../itens.js', import.meta.url), `const ITENS = [\n${saida.map(i => JSON.stringify(i)).join(',\n')}\n];\n`);
console.log(itens.length, 'itens; por fama:', [1, 2, 3].map(f => itens.filter(i => i.fama === f).length).join(' '));

if (process.argv.includes('--conferencia')) {
  const nomeDe = id => itens.find(i => i.id === id).nome;
  writeFileSync(new URL('conferencia.html', import.meta.url), `<!doctype html><meta charset=utf-8><style>body{background:#999;font:11px sans-serif;display:flex;flex-wrap:wrap;gap:3px}div{width:118px;background:#ccc;padding:2px}img{width:56px;height:56px;object-fit:contain;image-rendering:pixelated}.s{filter:brightness(0)}small{color:#a00}</style>${
    itens.map(i => `<div><img src="${i.img}"><img class=s src="${i.img}"><br><b>${i.nome}</b> ${i.fama}<br><small>${i.parecidos.map(nomeDe).join(', ')}</small></div>`).join('')}`);
}
