// Perguntas sobre o RubinOT, escritas à mão a partir da RubinOT Wiki (24/12/2026). Usa RUBINOT de rubinot.js.
// Pergunta nova entra no fim da lista: o número dela é a posição, e a Prova do dia é sorteada por ela.
// [nível, pergunta, certa, três erradas, o que contar depois, item da figura]
const PERGUNTAS = (() => {
  const LISTA = [
    // datas e aniversários
    [1, 'Em que dia começou o primeiro evento de aniversário?', '13/05/2024', ['10/04/2025', '16/04/2026', '23/03/2023'], 'Foi o evento das mochilas dos elementais, como Celestius e Infernatus.', "01's Birthday Cake"],
    [1, 'Qual boss foi a estrela do segundo aniversário?', "Sol'zarith", ['Nocturnia', 'Crimsonevil', 'Frostbell'], 'O deus do sol apareceu em 10/04/2025.', "02's Birthday Cake"],
    [2, 'Em que dia começou o segundo aniversário?', '10/04/2025', ['13/05/2024', '16/04/2026', '31/10/2025'], "Foi o aniversário do Sol'zarith.", "Sol'Zarith Backpack"],
    [2, 'Em que dia começou o terceiro aniversário?', '16/04/2026', ['10/04/2025', '13/05/2024', '14/05/2026'], 'Trouxe Necrolune e Nocturnia, e foi até 12/05/2026.', "03's Birthday Cake"],
    [1, 'Qual era o tema do terceiro aniversário?', 'A lua', ['O sol', 'O gelo', 'O circo'], 'Nocturnia, Necrolune e um labirinto lunar: tudo girava em volta da lua.', "03's Birthday Cake"],
    [1, 'Em que ano saiu a primeira temporada do sistema de drops?', '2023', ['2021', '2024', '2025'], 'Começou em 23/03/2023.', 'Skeleton Backpack'],
    [3, 'Em que dia começou a primeira temporada do sistema de drops?', '23/03/2023', ['07/09/2023', '23/10/2023', '01/04/2024'], 'A sétima veio em 16/04/2026, junto com o terceiro aniversário.', 'Roulette Coin'],
    [1, 'A sétima temporada do sistema de drops chegou junto com qual evento?', 'O terceiro aniversário', ['O Halloween de 2025', 'O Natal de 2025', 'O segundo aniversário'], 'Os dois começaram em 16/04/2026.', 'Roulette Coin'],
    [3, 'Quando estreou a Season 01 do Battle Pass?', '11/06/2025', ['04/09/2025', '15/01/2026', '10/04/2025'], 'Foi a temporada do Flame Reaper.', 'Flame Reaper Backpack'],
    [3, 'Quando estreou a Season 05 do Battle Pass?', '04/09/2026', ['14/05/2026', '15/01/2026', '29/10/2026'], 'Belzareth e Zalkanor vieram nela.', "Belzareth's Backpack"],

    // Halloween e Natal
    [1, 'Qual foi o tema do Halloween de 2026?', 'Um circo', ['Um castelo de vampiro', 'Um navio fantasma', 'Uma fazenda'], 'As tendas ficaram no cemitério ao norte de Thais.', 'Plushie of Crankbane'],
    [1, 'Quem comandava o circo do Halloween de 2026?', 'Master Bloodrictus', ['Hollowstalker', 'Crimsonevil', 'Soulstealer Santa'], 'O grupo para enfrentar o dono do circo tinha 8 jogadores.', 'Plushie of Bloodrictus'],
    [1, 'Que tipo de criatura é o Crimsonevil?', 'Vampiro', ['Dragão', 'Lobisomem', 'Espantalho'], 'Foi o chefe do Halloween de 2025.', 'Plushie of Crimsonevil'],
    [1, 'Hollowstalker foi o boss de qual Halloween?', '2024', ['2023', '2025', '2026'], 'O evento começou em 31/10/2024.', 'Hollowstalker Backpack'],
    [2, 'Quantos jogadores precisava para enfrentar o Archon Crimsonevil?', '13', ['5', '8', '10'], 'E era preciso ter pelo menos level 500.', 'Crimsonevil Coin'],
    [1, 'Quantas vidas você tinha na luta contra o Crankbane?', '5', ['1', '3', '7'], 'Era uma luta individual: cada acerto dele custava uma vida.', 'Plushie of Crankbane'],
    [3, 'Que moeda valia na loja do circo de 2026?', 'Freakshow Coin', ['Crimsonevil Coin', 'Halloween Coin', 'Castle Coin'], 'Ela caía nos bosses, nos camarins e na raid.', 'Grim Fortune Machine'],
    [2, 'O que fazia o Cursed Garlic no Halloween de 2025?', 'Dava gostosura ou travessura', ['Reiniciava as tasks', 'Abria o castelo', 'Protegia do vampiro'], 'Podia dar bônus de experiência ou matar você na hora.', 'Halloween Feast'],
    [3, 'Qual NPC dava as missões do Halloween de 2025?', 'Van Rubelsing', ['Grinchbini', 'Festive Rubini', "Santa's Helper"], 'Ficava no último andar do templo de Thais.', 'Crimsonevil Backpack'],
    [1, 'Quem era o boss do Natal de 2024?', 'Soulstealer Santa', ['Frostbell', 'Hollowstalker', 'Crankbane'], 'Um Papai Noel ladrão de almas, para 13 jogadores.', 'Chillspirit Backpack'],
    [1, 'O boss Frostbell apareceu em qual evento?', 'Natal de 2025', ['Natal de 2023', 'Natal de 2024', 'Aniversário de 2026'], 'O evento começou em 18/12/2025.', 'Plushie of Frostbell'],
    [2, 'Qual é a forma mais forte do Frostbell?', 'Frostreaper', ['Glacialon', 'Necrolune', 'Soulstealer'], 'Pedia level 600 e um grupo de 10.', 'Frostbell Backpack'],
    [3, 'Qual NPC vendia o Maze Ticket no Natal de 2025?', 'Grinchbini', ['Van Rubelsing', 'Gravemonger', 'Festive Rubini'], 'Com o bilhete dava para atravessar o labirinto congelado sem se perder.', 'Frost Coin'],
    [3, 'Que moeda era do Natal de 2024?', 'Santa Coin', ['Christmas Coin', 'Frost Coin', 'Wayfarer Coin'], 'A Christmas Coin é de 2023, e a Frost Coin, de 2025.', 'Big Gingerbread'],
    [2, 'Onde ficava a entrada dos bosses do Natal de 2025?', 'No topo do templo de Thais', ['No depot de Venore', 'No barco de Carlin', 'Na ilha de Vega'], 'Um teleport levava à masmorra congelada.', 'Frozen Throne'],
    [1, 'Onde ficou o circo do Halloween de 2026?', 'No cemitério ao norte de Thais', ['Na praia de Liberty Bay', 'No deserto de Darashia', 'Na praça de Venore'], 'Havia uma tenda para a raid e outra para os bosses.', 'Freakshow Coin'],

    // aniversários por dentro
    [2, 'Quantas missões tinha o segundo aniversário?', '9', ['6', '12', '15'], 'Eram pegas com o NPC Festive Rubini.', "Plushie of Sol'zarith"],
    [2, 'Qual NPC cuidava das missões do segundo aniversário?', 'Festive Rubini', ['Grinchbini', 'Van Rubelsing', 'Gravemonger'], 'Ele ficava no +2 do templo de Thais.', "02's Birthday Cake"],
    [3, "Em que construção ficava a arena do Sol'zarith?", 'Uma pirâmide', ['Um vulcão', 'Um farol', 'Uma catedral'], 'Era no topo, acima de um labirinto.', "Plushie of Sol'zarith"],
    [3, 'Quantos jogadores enfrentavam o Necrolune juntos?', '2', ['5', '8', '10'], 'Todo mundo lutava no level 300.', 'Plushie of Necrolune'],
    [3, "O que se tentava com um frasco vazio no corpo do Sol'zarith?", 'Capturar a alma dele', ['Fazer uma poção de cura', 'Pintar a mochila de azul', 'Apagar o fogo da sala'], 'A alma mudava a mochila ou virava uma aura.', "Sol'Zarith Backpack"],
    [3, 'Quais elementais ganharam mochila no primeiro aniversário?', 'Glacialon e Terramorfo', ['Morzakal e Velradon', 'Belzareth e Zalkanor', 'Bloodrictus e Crankbane'], 'Também teve Celestius, Infernatus, Necroshade e Voltagor.', "01's Birthday Cake"],

    // sistemas
    [1, 'Como se chama a moeda da loja do RubinOT?', 'Rubini Coin', ['Tibia Coin', 'Roulette Coin', 'Castle Coin'], 'É com ela que se paga a transferência de mundo, por exemplo.', "Rubini's Doll"],
    [1, 'O que você ganha jogando o Castelo?', 'Castle Coins', ['Santa Coins', 'Live Coins', 'Frost Coins'], 'São 2 para quem vence e 1 para quem perde.', 'Castle Coin'],
    [1, 'Quais são os dois times do Castelo?', 'Alliance e Horde', ['Sol e Lua', 'Knights e Mages', 'Thais e Carlin'], 'Azul contra vermelho.', 'Castle Coin'],
    [2, 'A que horas começa o Castelo?', '20:00', ['10:00', '15:00', '22:30'], 'Uma vez por semana em cada mundo.', 'Castle Coin'],
    [2, 'Em que dia tem Castelo nos mundos Optional PvP?', 'Quarta-feira', ['Segunda-feira', 'Sexta-feira', 'Domingo'], 'Open PvP é na segunda, e Retro PvP, no domingo.', 'Castle Coin'],
    [2, 'Qual é o level mínimo para entrar no Castelo?', '400', ['100', '250', '600'], 'Também tem uma taxa em gold.', 'Castle Coin'],
    [3, 'Quantos inimigos o time precisa matar para o Castle Crystal ficar vulnerável?', '250', ['50', '100', '500'], 'As Crystal Towers abrem antes, com 100.', 'Castle Coin'],
    [1, 'Quantas salas tem o sistema novo de Linked Tasks?', '5', ['3', '7', '10'], 'Wayfarer, Trailblazer, Veteran, Conqueror e Paragon, com 110 tasks no total.', 'Wayfarer Coin'],
    [2, 'Qual é a última sala das Linked Tasks novas?', 'Paragon', ['Wayfarer', 'Veteran', 'Conqueror'], 'A primeira é a Wayfarer.', 'Trailblazer Coin'],
    [3, 'Qual destas era uma sala antiga das Linked Tasks?', 'Morgul', ['Paragon', 'Veteran', 'Wayfarer'], "Antes eram Corrupted, Morgul e N'Zoth.", 'Corrupted Backpack'],
    [1, 'Para que serve o Obelisk do templo?', 'Zerar o cooldown dos bosses', ['Encher a stamina', 'Trocar de mundo', 'Guardar itens'], 'Ele aparece quando o servidor cai por um problema interno.', 'Voidwalker Backpack'],
    [3, 'De quantos em quantos dias o Mini Obelisk que não gasta pode ser usado?', '7', ['1', '3', '30'], 'A outra versão some depois de um uso.', 'Voidwalker Backpack'],
    [1, 'O que rende Live Coins?', 'Assistir a lives', ['Matar bosses', 'Vencer duelos', 'Vender no market'], 'São 10 Live Coins a cada 5 minutos, com o personagem online.', 'Cateroid Backpack'],
    [2, 'O que o streamer precisa escrever no título para a live render Live Coins?', '!rubinot', ['!live', '#rubini', '!coins'], 'E a sua conta da Twitch tem de estar ligada à do jogo.', "Cateroid's Doll"],
    [2, 'Para onde você viaja de barco quando quer mudar de mundo?', 'Travora', ['Dawnport', 'Rookgaard', 'Vega'], 'Lá é só abrir a Store e procurar World Transfer.', "Rubini's Doll"],
    [2, 'Qual é o level mínimo da Prestige Arena?', '300', ['100', '500', '800'], 'São duelos de um contra um.', 'Draconic Prestige Orb'],
    [2, 'Quantas vitórias decidem um duelo na Prestige Arena?', '2', ['1', '3', '5'], 'E quem morre lá dentro não perde experiência.', 'Crimsonevil Prestige Orb'],
    [3, 'O que acontece a cada 60 segundos de luta na Prestige Arena?', 'Os monstros batem mais forte', ['O mapa muda', 'A vida volta a encher', 'Os dois trocam de lugar'], 'O dano sobe até alguém cair.', 'Spectral Prestige Orb'],
    [3, 'Quantos bônus uma guild recebe em cada Season do Guild Ascension?', '6', ['3', '5', '10'], 'Cada um evolui em 5 Perks.', 'Ascension Tapestry'],
    [3, 'Quantos dias coletados abrem o Baú de Ouro do Daily Reward?', '85', ['50', '60', '90'], 'O calendário tem 90 dias, então dá para perder até 5.', 'Paragon Reward Shrine'],
    [3, 'Em qual evento o Cosmetic Card foi vendido?', 'Natal de 2025', ['Halloween de 2023', 'Aniversário de 2024', 'Natal de 2023'], 'Ele guarda uma outfit ou montaria exclusiva para você negociar.', 'Radiant Bell'],
    [3, 'O que é preciso para entrar numa instância?', 'Ter 5 bênçãos', ['Ser level 500', 'Pagar Rubini Coins', 'Estar em party'], 'A conta gratuita tem 2 horas por dia, e a Plus ou VIP, 3.', 'Voltagor Backpack'],
    [1, 'Quanto custa usar o Huntfinder?', 'Nada, é de graça', ['10 Rubini Coins', '1 milhão de gold', 'Só com VIP'], 'Ele sugere hunts pelo seu level e pela sua classe.', 'Guild Bank Backpack'],

    // mundos
    [1, 'Qual destes é um mundo do RubinOT?', 'Elysian', ['Antica', 'Secura', 'Bona'], 'É um mundo Optional PvP.', 'Rubini Backpack'],
    [2, 'Qual destes mundos é Retro PvP?', 'Bellum', ['Auroria', 'Lunarian', 'Elysian'], 'Os outros são Cellenium, Glorium e Tenebrium.', 'Rubini Skull'],
    [2, 'Qual destes mundos é Open PvP?', 'Auroria', ['Solarian', 'Tenebrium', 'Mystian'], 'Também são Open: Belaria, Valmoria e Vesperia.', 'Rubini Skull'],
    [3, 'Qual destes mundos é Optional PvP?', 'Obsidian', ['Vesperia', 'Glorium', 'Belaria'], 'Asterian, Eldrian, Lunarian e Solarian também.', 'Rubini Backpack'],

    // itens e gente
    [1, 'Quem aparece nas 39 miniaturas da coleção de brinquedos do servidor?', 'Rubini', ['Bubble', 'Cateroid', 'Buozzi'], 'Cada miniatura veste uma fantasia diferente.', 'Mage Rubini'],
    [1, 'Qual é a miniatura número 1 dos Rubini Toys?', 'Mage Rubini', ['King Rubini', 'Birthday Rubini', 'Gladiator Rubini'], 'Saiu em 11/06/2025.', 'Gamemaster Rubini'],
    [2, 'Que boneco de treino veio no pacote do Buozzi?', 'Tahm Frog', ['Shieldbearer', 'Twin Lords', 'Grinning'], 'O pacote saiu em 06/06/2024.', "Buozzi's Doll"],
    [2, 'Qual destes influenciadores ganhou boneco primeiro?', 'Dukoth', ['Brino', 'Buozzi', 'Cateroid'], 'Foi em 04/07/2023.', "Dukoth's Doll"],
    [3, 'Que montaria saiu no Halloween de 2024?', 'Grimfeather', ['Tombmarch', 'Emberwyrm', 'Rudolph'], 'Ela vinha do Grimfeather Skull.', 'Hollowstalker Coin'],
    [3, 'De que Season do Battle Pass são as montarias Stonehorn?', 'Season 03', ['Season 01', 'Season 02', 'Season 05'], 'A temporada dos anões começou em 15/01/2026.', 'Crimson Stonehorn'],
    [2, 'Que mochila só saiu em sorteio na live do Rubini?', 'Instagram Backpack', ['Skeleton Backpack', 'Serene Backpack', 'Paragon Backpack'], 'A Social Backpack também, em agosto de 2025.', "Rubini's Doll"],
  ];
  const figura = nome => RUBINOT.find(i => i.nome === nome)?.img;
  const perguntas = LISTA.map(([fama, pergunta, nome, erradas, dica, item], n) => ({ id: n + 1, tipo: 'pergunta', fama, pergunta, nome, erradas, dica, figura: item, img: figura(item) }));

  // Estas se escrevem sozinhas: de que evento ou temporada veio o item. Fica de fora quem entrega a resposta no nome.
  const origens = [...new Set(RUBINOT.map(i => i.origem).filter(Boolean))];
  RUBINOT.filter(i => i.origem && ['mochila', 'montaria', 'boneco', 'treino', 'trono', 'chefe'].includes(i.tipo) && !/christmas|halloween|santa|birthday/i.test(i.nome)).forEach((i, n) => {
    const outras = origens.filter(o => o !== i.origem);
    perguntas.push({ id: 1000 + n, tipo: 'pergunta', fama: ['boneco', 'chefe'].includes(i.tipo) ? i.fama : Math.min(3, i.fama + 1), pergunta: `De onde veio: ${i.nome}?`, nome: i.origem, erradas: [0, 1, 2].map(k => outras[(n * 5 + k * 4) % outras.length]), dica: i.dica, figura: i.nome, img: i.img });
  });
  return perguntas;
})();
