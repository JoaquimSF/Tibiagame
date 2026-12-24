// Gera criaturas.js com as imagens embutidas, a partir do mesmo banco do gerar-itens.mjs.
// Uso: node gerar-criaturas.mjs caminho/tibiawiki.db
import { writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { IGUAL, contorno, entrega, numero, parecido, semelhanca } from './contorno.mjs';

// tipo é a família visual: [muito famosas, conhecidas, raras], uma por linha com os dois fatos da dica.
// Fatos: =item que derruba, "fala, ~barulho, @região, +imune a, -sofre mais com, vida. Tudo é conferido no banco.
const LISTA = {
  dragao: [`
    Dragon | =Serpent Sword | vida
    Dragon Lord | "YOU WILL BURN! | =Royal Helmet
    Hydra | =Medusa Shield | vida
    Wyvern | ~Shriiiek | =Wand of Inferno
    Serpent Spawn | "Sssssouls for the one | =Crown Armor`, `
    Frost Dragon | "I am so cool. | =Ice Rapier
    Undead Dragon | "FEEEED MY ETERNAL HUNGER! | =Golden Armor
    Demodras | "I WILL PROTECT MY BROOD! | vida
    Dragon Hatchling | ~Fchu? | vida`, `
    Sea Serpent | =Leviathan's Amulet | vida
    Wyrm | =Wand of Draconia | +energy
    Ghastly Dragon | "EMBRACE MY GIFTS! | =Zaoan Helmet`],
  reptil: ['', `
    Medusa | "You will make sssuch a fine ssstatue! | vida
    Snake | ~Zzzzzzt | vida
    Cobra | ~Fsssss | +earth
    Crocodile | @Port Hope | vida
    Tortoise | @Laguna Islands | =Turtle Shell`, `
    Lizard Templar | @Chor | =Salamander Shield
    Lizard Snakecharmer | "I smeeeel warm blood! | =Terra Rod
    Lizard High Guard | "Engage zze aggrezzor! | =Zaoan Legs
    Draken Warmaster | "Attack aggrezzively! Dezztroy zze intruderzz! | =Zaoan Halberd
    Draken Spellweaver | "Kazzzzzzuuum! | =Ring of the Sky`],
  inseto: [`
    Spider | vida | -fire
    Giant Spider | =Platinum Amulet | vida
    Rotworm | =Lump of Dirt | vida
    Scorpion | @Jakundaf Desert | vida
    Bug | =Cherry | vida`, `
    The Old Widow | =Spool of Yarn | vida
    Poison Spider | vida | +earth
    Tarantula | @Tiquanda | vida
    Wasp | ~Bssssss | =Honeycomb
    Carrion Worm | =Coal | vida
    Ancient Scarab | @Ankrahmun | =Magic Light Wand`, `
    Crystal Spider | ~Screeech! | =Sapphire Hammer
    Terramite | ~Zrp zrp! | vida
    Crawler | =Grasshopper Legs | vida`],
  morto: [`
    Skeleton | =Viking Helmet | vida
    Ghoul | =Life Ring | vida
    Vampire | "Let me kiss your neck | =Spike Sword
    Lich | "Doomed be the living! | =Blue Robe
    Demon Skeleton | =Guardian Shield | vida`, `
    Mummy | "I will ssswallow your sssoul! | =Strange Talisman
    Ghost | ~Buuuuuh | +physical
    Banshee | "Are you ready to rock? | =Wedding Ring
    Grim Reaper | "The end is near! | =Nightmare Blade
    Crypt Shambler | ~Uhhhhhhh! | =Bone Sword`, `
    Bonebeast | ~Knooorrrrr! | vida
    Lost Soul | "Forgive Meee! | =Titan Axe
    Betrayed Wraith | =Golden Figurine | vida
    Blightwalker | "I can see you decaying! | =Amulet of Loss`],
  orc: [`
    Troll | "Hmmm, dogs | =Rope
    Goblin | "Me green, me mean! | vida
    Orc | "Grak brrretz! | =Studded Armor
    Orc Warrior | =Copper Shield | vida
    Orc Warlord | "Ikem rambo zambo! | =Crusader Helmet`, `
    Swamp Troll | "Me strong! Me ate spinach! | =Fishing Rod
    Frost Troll | ~Brrr | @Svargrond
    Orc Spearman | "Ugaar! | =Machete
    Orc Shaman | "Huumans stinkk! | =Wand of Decay
    Orc Berserker | "KRAK ORRRRRRK! | =Battle Axe
    Orc Leader | "Ulderek futgyr human! | =Warrior Helmet`, `
    Orc Rider | =Wolf Tooth Chain | vida
    Goblin Assassin | "Me green menace! | =Dagger
    Orc Marauder | =Silkweaver Bow | vida`],
  minotauro: [`
    Minotaur | "Kaplar! | =Bronze Amulet
    Minotaur Archer | "Ruan Wihmpy! | =Crossbow
    Minotaur Guard | "Kirrl Karrrl! | =Double Axe
    Minotaur Mage | "Learrn tha secrret uf deathhh! | =Carrot`, `
    The Horned Fox | "Catch me, if you can! | =Nose Ring
    Mooh'Tah Warrior | ~Ommm! | =Cowtana`, `
    Minotaur Hunter | "This time the prey is you! | =Royal Spear
    Moohtant | =Giant Pacifier | vida
    Execowtioner | "Your sentence is death! | =Titan Axe`],
  humano: [`
    Amazon | "Yeeee ha! | =Crystal Necklace
    Hero | "Have you seen princess Lumelia? | =Fire Sword
    Black Knight | "By Bolg's blood! | =Dragon Lance
    Warlock | "Even a rat is a better mage than you! | =Golden Armor
    Necromancer | "Your corpse will be mine. | =Clerical Mace
    Ferumbras | "NO ONE WILL STOP ME THIS TIME! | vida`, `
    Valkyrie | "Another head for me! | =Red Apple
    Hunter | "You'll make a nice trophy! | =Dragon Necklace
    Witch | "Herba budinia ex! | =Cookie
    Assassin | "You are on my deathlist! | =Leopard Armor
    Stalker | =Throwing Knife | vida
    Monk | "Repent Heretic! | =Bread
    Dark Monk | "You are no match to us! | =Rope Belt
    Pirate Marauder | "Plundeeeeer! | =Eye Patch`, `
    Pirate Corsair | =Hook | vida
    Barbarian Skullhunter | "You will become my trophy. | =Ragnir Helmet
    Ice Witch | "So you think you are cool? | =Diamond Sceptre`],
  anao: [`
    Dwarf | "Hail Durin! | =Pick
    Dwarf Guard | =Battle Hammer | vida
    Dwarf Geomancer | "Dust to dust. | =Terra Boots
    Elf Scout | "Feel the sting of my arrows! | =Grapes
    Elf Arcanist | "I'll bring balance upon you! | =Holy Orchid`, `
    Dwarf Soldier | =Crossbow | =Shovel
    Elf | "Bahaha aka! | =Longsword
    Dworc Voodoomaster | =Tribal Mask | vida`, `
    Dworc Fleshhunter | "Prek tars, dekklep zurk. | =Ripper Lance
    Chakoya Tribewarden | "Achuq! jinuma! | =Mammoth Whopper
    Corym Charlatan | "Beware! Me hexing you! | =Cheese
    Corym Vanguard | "Gimme! Gimme! | =Spike Shield`],
  demonio: [`
    Demon | "CHAMEK ATH UTHUL ARAK! | =Magic Plate Armor
    Orshabaal | "PRAISED BE MY MASTERS, THE RUTHLESS SEVEN! | vida
    Hellhound | ~GROOOOWL! | vida
    Juggernaut | =Mastermind Shield | vida
    Fire Devil | "Hot, eh? | =Small Pitchfork
    Morgaroth | "THE TRIANGLE OF TERROR WILL RISE! | =The Devileye`, `
    Ghazbaran | "FLAWLESS VICTORY! | vida
    Blue Djinn | "Simsalabim | =Carrot
    Green Djinn | "I grant you a deathwish! | =Cheese
    Nightmare | "Close your eyes... I want to show you something. | =Boots of Haste
    Plaguesmith | ~Hachoo! | =Hammer of Wrath
    Diabolic Imp | ~He he he. | =Pitchfork`, `
    Dark Torturer | "It's party time! | =Golden Legs
    Destroyer | "COME HERE AND DIE! | =Steel Boots
    Hand of Cursed Fate | =Abyss Hammer | vida
    Fury | "Caaarnaaage! | =Jalapeno Pepper
    Hellspawn | "Your fragile bones are like toothpicks to me. | =Spiked Squelcher
    Grimeleech | "Death... Taste! | =Rift Bow
    Hellflayer | "You should consider bargaining for your life! | vida`],
  animal: [`
    Rat | =Cheese | vida
    Cave Rat | ~Meeeeep! | =Cookie
    Wolf | ~Yoooohhuuuu! | vida
    Bear | ~Groar | =Honeycomb
    Rabbit | =Carrot | vida
    Chicken | ~Gokgoooook | =Egg`, `
    Deer | =Antlers | vida
    War Wolf | @Orc Fort | vida
    Lion | ~Groarrr! | @Jakundaf Desert
    Tiger | =Striped Fur | @Tiquanda
    Panda | =Bamboo Stick | @Port Hope
    Bat | ~Flap! Flap! | vida`, `
    Elephant | ~Tooooot! | =Tusk
    Mammoth | =Thick Fur | =Furry Club
    Parrot | "Neeewbiiieee! | "BR? PL? SWE?`],
  gigante: [`
    Cyclops | "Human, uh whil dyh! | vida
    Behemoth | "You're so little! | =Steel Boots
    Stone Golem | =Power Ring | vida
    Cyclops Smith | "Whack da humy! | =Battle Axe`, `
    Frost Giant | "Hmm Humansoup! | =Norse Shield
    Yeti | ~Yooodelaaahooohooo | =Bunnyslippers
    Gargoyle | "Stone sweet stone. | =Potato`, `
    Ice Golem | ~Chrrr. | =Crystal Sword
    Ogre Brute | "You so juicy! | =Bonebreaker
    War Golem | "Threat level processed. | =Jade Hammer`],
  elemental: [`
    Fire Elemental | vida | -ice
    Slime | ~Blubb | vida
    Bonelord | "Eye for eye! | =Morning Star
    Earth Elemental | ~Stomp. | =Clay Lump`, `
    Elder Bonelord | "659978 54764! | =Giant Eye
    Gazer | "Mommy!? | =Small Flask of Eyedrops
    Energy Elemental | =Crystal Sword | vida
    Water Elemental | ~Splish splash | =Fish`, `
    Carniphila | @Tiquanda | =Dark Mushroom
    Haunted Treeling | ~Knarrrz | =Red Mushroom
    Bog Raider | ~Slurp! | =Paladin Armor
    Braindeath | "You have disturbed my thoughts! | =Haunted Blade
    Massive Fire Elemental | =Magma Legs | vida`],
  aquatico: ['', `
    Crab | =Fish | vida
    Quara Constrictor | ~Boohaa! | =Longsword
    Quara Hydromancer | ~Blubber. | =Knight Armor
    Quara Predator | ~Rraaar! | =Relic Sword`, `
    Blood Crab | @Laguna Islands | =Brass Legs
    Quara Mantassin | "Zuerk Pachak! | =Stealth Ring
    Quara Pincher | ~Clank! Clank! | =Crown Armor
    Deepling Scout | "Begjone, intrjuder!! | =Heavy Trident`],
};
// Acréscimos entram por data e no fim da lista: assim os desafios de um dia já publicado não mudam.
const NOVOS = {
  '2026-12-25': {
    dragao: ['', '', `
      Elder Wyrm | =Lightning Legs | vida
      Draptor | ~EEHEEHEEHEEH | vida
      Bashmu | =Violet Gem | vida`],
    reptil: ['', `
      Thornback Tortoise | =White Pearl | vida
      Lizard Sentinel | ~Tssss! | =Halberd`, `
      Killer Caiman | =Crocodile Boots | vida
      Lizard Chosen | ~Grzzzzzzz! | =Cursed Shoulder Spikes
      Draken Elite | "For ze emperor! | =Twiceslicer`],
    inseto: ['', `
      Larva | @Ankrahmun | vida
      Scarab | =Daramian Mace | vida
      Centipede | vida | +earth`, `
      Ladybug | ~Nee Pah! | vida
      Brimstone Bug | ~Chrrr! | =Sulphurous Stone
      Spitter | ~Spotz! | =Time Ring
      Lancer Beetle | ~Crump! | vida`],
    morto: ['', `
      Zombie | =Half-Eaten Brain | vida
      Pirate Skeleton | =Bone Club | vida`, `
      Undead Gladiator | "Bring it! | =Scimitar
      Vampire Bride | "Dead is the new alive. | =Moonlight Rod
      Nightstalker | "The sunlight is so depressing. | =Haunted Blade
      Spectre | "Revenge ... is so ... sweet. | =Lyre
      Gozzler | ~Huhuhuhuuu! | =Clerical Mace`],
    orc: ['', `
      Island Troll | "Hmmm, turtles | =Rope
      Goblin Scavenger | "Shiny, shiny! | =Small Axe
      Troll Champion | "Meee maity! | =Silver Amulet`],
    minotauro: ['', '', `
      Worm Priestess | =Purple Robe | =Taurus Mace
      Minotaur Amazon | "I'll protect the herd! | =Cowbell`],
    humano: ['', `
      Pirate Buccaneer | =Sabre | =Battle Shield`, `
      Barbarian Brutetamer | "To me, creatures of the wild! | =Fur Boots
      Barbarian Bloodwalker | "CARNAGE! | =Beastslayer Axe
      Crazed Beggar | "Hehehe! | =Rolling Pin
      Dark Magician | "Killing you gets expensive! | =Necrotic Rod
      Renegade Knight | "Feel my steel! | =Crown Legs`],
    anao: ['', '', `
      Dworc Venomsniper | "Grow truk grrrrr. | =Poison Dagger
      Corym Skirmisher | ~Squeak! Squeak! | =Cheese Cutter`],
    demonio: ['', `
      Efreet | "Good wishes are for fairytales | =Heavy Machete
      Werewolf | ~GRROARR | =Stone Skin Amulet`, `
      Nightmare Scion | "Peak a boo, I killed you! | =Crown Helmet
      Hellfire Fighter | =Fiery Heart | =Burnt Scroll
      Demon Outcast | "Back in the evil business! | =Assassin Star
      Defiler | =Glob of Acid Slime | vida
      Vexclaw | "Power is miiiiine! | =Fire Mushroom
      Gravedigger | "High Five! | =Safety Pin
      Choking Fear | "Ah, sweet air... don't you miss it? | =Dead Weight`],
    animal: [`
      Polar Bear | ~GROARRR! | vida
      Sheep | ~Maeh | =Wool
      Dog | ~Wuff wuff | vida
      Cat | ~Mew! | vida
      Pig | ~Oink oink | vida`, `
      Penguin | =Rainbow Trout | vida
      Hyaena | ~Hou hou hou! | vida
      Skunk | =Bulb of Garlic | vida
      Boar | ~Grunt! Grunt! | vida
      Squirrel | ~Chchch | =Walnut
      Flamingo | =Downy Feather | vida
      Terror Bird | ~Carrah! Carrah! | =Feather Headdress
      Kongra | ~Hugah! | =Ape Fur
      Merlkin | "Holy banana! | =Banana Sash`, `
      Badger | =Beetroot | =Acorn
      Sibang | ~Eeeeek! Eeeeek! | =Coconut
      Mutated Tiger | =Sabretooth | =Angelic Axe
      Midnight Panther | ~MEOW | vida
      Toad | ~Ribbit! Ribbit! | =War Hammer`],
    gigante: ['', `
      Cyclops Drone | "Fee! Fie! Foe! Fum! | =Club Ring`, `
      Ogre Shaman | "The spirits hunger! | =Skull Fetish
      Orger | =Combat Knife | vida
      Crystalcrusher | ~Creak! | vida
      Orclops Doomhauler | "Me mash! | =Bone Toothpick
      Glooth Golem | ~*slosh* | =Rubber Cap`],
    elemental: ['', '', `
      Leaf Golem | =Fir Cone | =Dowser
      Lava Golem | =Blazing Bone | vida
      Spit Nettle | =Grave Flower | vida
      Magma Crawler | ~Crrroak! | =Fiery Heart`],
    aquatico: ['', '', `
      Deepling Guard | =Ornate Crossbow | vida
      Crustacea Gigantica | ~Klonklonk | =Giant Crab Pincer`],
  },
};
// Ficam pouco abaixo do limite da conta do contorno, mas o olho confunde.
const CONFUNDEM = [['Bonelord', 'Elder Bonelord'], ['Elder Bonelord', 'Braindeath'], ['Bonelord', 'Braindeath'], ['Rotworm', 'Carrion Worm'], ['Elephant', 'Mammoth'], ['Rat', 'Cave Rat']];
const ELEMENTOS = { physical: 'dano físico', fire: 'fogo', ice: 'gelo', energy: 'energia', earth: 'terra' };

const db = new DatabaseSync(process.argv[2], { readOnly: true });
const buscaCriatura = db.prepare('SELECT * FROM creature WHERE title = ?');
const buscaDrop = db.prepare('SELECT 1 FROM creature_drop d JOIN item i ON i.article_id = d.item_id WHERE d.creature_id = ? AND i.title = ? AND d.chance > 0');
const buscaFala = db.prepare('SELECT 1 FROM creature_sound WHERE creature_id = ? AND trim(content) = ?');

function escreverFato(fato, r) {
  const valor = fato.slice(1), fala = valor.replace(/\.$/, '');
  const [vale, texto] = {
    '=': () => [buscaDrop.get(r.article_id, valor), `Pode derrubar ${valor}`],
    '"': () => [buscaFala.get(r.article_id, valor), `Diz "${fala}"`],
    '~': () => [buscaFala.get(r.article_id, valor), `Faz "${fala}"`],
    '@': () => [r.location?.includes(valor), `Aparece na região de ${valor}`],
    '+': () => [r[`modifier_${valor}`] === 0, `É imune a ${ELEMENTOS[valor]}`],
    '-': () => [r[`modifier_${valor}`] > 100, `Sofre mais com ${ELEMENTOS[valor]}`],
    v: () => [r.hitpoints > 0, `Tem ${numero(r.hitpoints)} de vida`],
  }[fato[0]]();
  if (!vale) throw new Error(`${r.title}: o banco não confirma ${fato}`);
  return texto;
}

const criaturas = [];
for (const [desde, lista] of [[undefined, LISTA], ...Object.entries(NOVOS)]) for (const [tipo, niveis] of Object.entries(lista)) niveis.forEach((linhas, i) => {
  for (const linha of linhas.split('\n').filter(l => l.trim())) {
    const [nome, ...fatos] = linha.split('|').map(p => p.trim());
    const r = buscaCriatura.get(nome);
    if (!r?.image) throw new Error(`sem imagem: ${nome}`);
    const gif = Buffer.from(r.image);
    criaturas.push({ id: r.article_id, nome: r.title, tipo, img: `data:image/gif;base64,${gif.toString('base64')}`, vida: r.hitpoints, fama: i + 1, dica: `${fatos.map(f => escreverFato(f, r)).join('. ')}.`, desde, forma: contorno(gif) });
  }
});
const confundem = (a, b) => CONFUNDEM.some(p => p.includes(a.nome) && p.includes(b.nome)) || parecido(a.forma, b.forma);
for (const a of criaturas) {
  const outras = criaturas.filter(b => b !== a);
  const parecidas = outras.filter(b => confundem(a, b)), iguais = parecidas.filter(b => semelhanca(a.forma, b.forma) >= IGUAL);
  a.parecidos = parecidas.map(b => b.id);
  if (iguais.length) a.iguais = iguais.map(b => b.id);
  for (const b of [a, ...parecidas]) if (entrega(a.dica, b.nome)) console.warn(`dica de ${a.nome} entrega ${b.nome}: ${a.dica}`);
}
const saida = criaturas.map(({ forma, ...c }) => c);
writeFileSync(new URL('../criaturas.js', import.meta.url), `const CRIATURAS = [\n${saida.map(c => JSON.stringify(c)).join(',\n')}\n];\n`);
console.log(criaturas.length, 'criaturas; por fama:', [1, 2, 3].map(f => criaturas.filter(c => c.fama === f).length).join(' '));
