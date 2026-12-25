// A mesa da lan house: tudo o que aparece. As regras ficam em regras.js; o jogo do mapa, em mapa.js.
(() => {
  const $ = (s, em = document) => em.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  // Texto do jogador nunca entra em HTML: o molde marca o lugar com data-t e o texto vai por textContent, na ordem.
  const preencher = (em, textos) => em.querySelectorAll('[data-t]').forEach((e, n) => { e.textContent = textos[n]; });
  const raiz = document.documentElement, mundo = $('#mundo'), tela = $('#tela'), imagem = $('#imagem'), frente = $('#frente'), folha = $('#folha');
  const mov = new URLSearchParams(location.search).has('movimento') || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  raiz.classList.toggle('mov', mov);

  // nome: na escolha. um: na contagem da rodada. capa: título em duas linhas.
  const JOGO = {
    item: { nome: 'Item', um: 'Item', capa: 'Que item<br>é esse?', campo: 'Nome do item, em inglês' },
    criatura: { nome: 'Monstro', um: 'Monstro', capa: 'Que monstro<br>é esse?', campo: 'Nome do monstro, em inglês' },
    preco: { nome: 'Preço', um: 'Rodada', capa: 'Qual vale<br>mais?' },
    outfit: { nome: 'Outfit', um: 'Outfit', capa: 'Que outfit<br>é esse?', campo: 'Nome do outfit, em inglês' },
    mapa: { nome: 'Mapa', um: 'Lugar', capa: 'Onde você<br>está?' },
    rubinot: { nome: 'Relíquias', um: 'Relíquia', capa: 'Que relíquia<br>é essa?', campo: 'Nome da relíquia, em inglês' },
    outfitrubinot: { nome: 'Outfits', um: 'Outfit', capa: 'Que outfit<br>é esse?', campo: 'Nome do outfit, em inglês' },
    quiz: { nome: 'Perguntas', um: 'Pergunta', capa: 'Você conhece<br>o Rubinot?' },
  };
  const doGrupo = sim => Object.fromEntries(Object.entries(JOGO).filter(([k]) => doRubi(k) === sim));
  const MODOS = {
    classico: { nome: 'Clássico', descricao: '10 rodadas. Errar custa 50 pontos.' },
    sobrevivencia: { nome: 'Sobrevivência', descricao: 'Sem fim. Errou três, acabou.' },
  };
  const RESPOSTAS = {
    escolher: { nome: 'Escolher', descricao: 'Quatro nomes, teclas 1 a 4.' },
    escrever: { nome: 'Escrever', descricao: 'Digite o nome em inglês: tempo em dobro, 3 tentativas, errinho de digitação passa.' },
  };
  const FICHAS = { facil: 'Corujão', medio: 'Meia hora', dificil: '15 minutos' };
  const AJUDAS = { cortar: 'Cortar 2', letra: 'Iniciais', espiar: 'Dica' };
  const TIPOS = { item: { espada: 'Espadas', machado: 'Machados', clava: 'Clavas', distancia: 'Distância', varinha: 'Varinhas', escudo: 'Escudos', capacete: 'Capacetes', armadura: 'Armaduras', calca: 'Calças', bota: 'Botas', amuleto: 'Amuletos', anel: 'Anéis', avulso: 'Outros' }, criatura: { dragao: 'Dragões', reptil: 'Répteis', inseto: 'Insetos', morto: 'Mortos', orc: 'Orcs', minotauro: 'Minotauros', humano: 'Humanos', anao: 'Anões', demonio: 'Demônios', animal: 'Animais', gigante: 'Gigantes', elemental: 'Elementais', aquatico: 'Aquáticos' }, rubinot: { chefe: 'Criaturas', mochila: 'Mochilas', montaria: 'Montarias', boneco: 'Bonecos', miniatura: 'Rubini Toys', moeda: 'Moedas', comida: 'Comidas', treino: 'Treino', trono: 'Tronos', bau: 'Prêmios', guarda: 'Baús', movel: 'Móveis', altar: 'Altares', enfeite: 'Enfeites' }, outfit: { classico: 'Clássicos', quest: 'Missões e eventos', loja: 'Da Store', retro: 'Retrô' }, outfitrubinot: { unico: 'Únicos', especial: 'Especiais', fogo: 'Fogo', gelo: 'Gelo', terra: 'Terra', energia: 'Energia', sagrado: 'Sagrado', morte: 'Morte' } };
  const ALBUNS = { item: 'Itens', criatura: 'Monstros', outfit: 'Outfits', rubinot: 'Rubinot', outfitrubinot: 'Outfits Rubinot' };
  const PERIODOS = { semana: { nome: 'Esta semana' }, sempre: { nome: 'Desde sempre' } };
  const RECADOS = { bug: 'Bug', sugestao: 'Sugestão', jogo: 'Jogo novo' };

  let config = Preferencias.ler(), partida = null, diario = null, vista = 'mesa', S = 1;
  let relogio = null, resta = 0, respondeuEm = 0, saindo = false, esperas = [];
  const depois = (ms, f) => esperas.push(setTimeout(f, ms));
  const limparEsperas = () => { esperas.forEach(clearTimeout); esperas = []; clearInterval(relogio); };
  const avisar = t => { $('#aviso').textContent = t; };
  const noMapa = () => config.jogo === 'mapa';
  const noPreco = () => config.jogo === 'preco', noQuiz = () => config.jogo === 'quiz', embacado = () => /outfit/.test(config.jogo), noPortal = () => /rubinot|outfit/.test(config.jogo), doRubi = j => /rubinot|quiz/.test(j), semEscrita = () => noMapa() || noPreco() || noQuiz();
  const escrevendo = () => config.resposta === 'escrever' && !semEscrita();
  const gp = n => `${n.toLocaleString('pt-BR')} gp`;

  // ---------- arte ----------
  // Recorta a sobra transparente, para o item ocupar a tela toda em escala inteira.
  const prontas = new Map();
  function carregar(src) {
    if (!prontas.has(src)) prontas.set(src, new Promise((ok, falha) => {
      const i = new Image();
      i.onload = () => {
        const c = document.createElement('canvas'), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(i, 0, 0);
        const d = x.getImageData(0, 0, w, h).data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] > 40) { const a = p % w, b = p / w | 0; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
        ok({ c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
      };
      i.onerror = falha; i.src = src;
    }));
    return prontas.get(src);
  }
  function pintar(a, z, sombra) {
    const c = document.createElement('canvas'); c.width = a.w; c.height = a.h;
    c.style.width = `${a.w * z}px`; c.style.height = `${a.h * z}px`;
    const x = c.getContext('2d'); x.drawImage(a.c, -a.x, -a.y);
    if (sombra) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0a1122'; x.fillRect(0, 0, a.w, a.h); x.globalCompositeOperation = 'source-over'; }
    return c;
  }
  // Outfits começam em quadradões, que vão afinando: muitos têm a mesma sombra. nitidez vai de 0 (6 quadrados) a 1 (o desenho inteiro).
  function embacar(c, a, nitidez) {
    const cheio = Math.max(a.w, a.h), n = Math.round(6 * (cheio / 6) ** nitidez), k = n / cheio, w = Math.max(1, Math.round(a.w * k)), h = Math.max(1, Math.round(a.h * k));
    if (c.dataset.n === String(n)) return;
    c.dataset.n = n;
    if (nitidez >= 1) { const y = c.getContext('2d'); y.clearRect(0, 0, c.width, c.height); y.drawImage(a.c, -a.x, -a.y); return; }
    const p = document.createElement('canvas'), x = p.getContext('2d'), y = c.getContext('2d'); p.width = w; p.height = h;
    x.imageSmoothingQuality = 'high'; x.drawImage(a.c, a.x, a.y, a.w, a.h, 0, 0, w, h);
    // Borda meio transparente vira quadrado cheio ou some, como no pixel de verdade.
    const d = x.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 95 ? 255 : 0; x.putImageData(d, 0, 0);
    y.clearRect(0, 0, c.width, c.height); y.imageSmoothingEnabled = false; y.drawImage(p, 0, 0, c.width, c.height);
  }
  // Relíquias começam na sombra e vão acendendo pixels coloridos, espalhados e sempre na mesma ordem. parte: quanto do desenho já acendeu.
  function colorir(c, a, parte) {
    const n = parte.toFixed(2); if (c.dataset.n === n) return;
    c.dataset.n = n;
    // Desenho grande acende em blocos, senão vira chuvisco.
    const x = c.getContext('2d'), lado = Math.max(1, Math.round(Math.max(a.w, a.h) / 32));
    x.clearRect(0, 0, a.w, a.h); x.drawImage(a.c, -a.x, -a.y);
    const d = x.getImageData(0, 0, a.w, a.h);
    for (let i = 0; i < a.w * a.h; i++) {
      const sorte = Math.sin(Math.floor(i % a.w / lado) * 12.9898 + Math.floor(i / a.w / lado) * 78.233) * 43758.5453;
      if (sorte - Math.floor(sorte) >= parte) d.data.set([10, 17, 34], i * 4);
    }
    x.putImageData(d, 0, 0);
  }
  const cabe = (a, w, h, max = 20) => Math.max(1, Math.min(max, Math.floor(Math.min(w / a.w, h / a.h))));
  async function por(em, src, w, h, sombra, max) { const a = await carregar(src); em.append(pintar(a, cabe(a, w, h, max), sombra)); }

  // Uma figura só, do tamanho do lugar: acendendo as cores (relíquia) ou com a nitidez de embacar (outfit).
  async function retrato(em, src, nitidez, cores) {
    const a = await carregar(src), c = pintar(a, cabe(a, em.clientWidth * .72, em.clientHeight * .74, 18)); if (cores) colorir(c, a, nitidez * CORES.facil); else embacar(c, a, nitidez); em.replaceChildren(c);
  }

  // ---------- câmera ----------
  const VIDRO = { x: 545, y: 78, w: 830, h: 594 };
  function camera(nova = vista) {
    vista = nova;
    const W = raiz.clientWidth, alto = raiz.clientHeight, empe = W / alto < 1.1, jogo = vista !== 'mesa', H = alto - (jogo || empe ? 0 : 24);
    raiz.classList.toggle('empe', empe); raiz.classList.toggle('jogando', jogo); raiz.classList.toggle('rubinot', diario ? Diarios.RUBINOT.includes(diario) : doRubi(config.jogo)); $('#parede').inert = jogo;
    let v = { mesa: [96, 0, 1728, 1080], jogo: [500, 50, 920, 730], escrever: [500, 48, 920, 900], mapa: [530, 64, 860, 622] }[vista], alvo = VIDRO;
    if (empe) v = [494, 0, 932, 900];
    S = Math.min(W / v[2], H / v[3]);
    let tx = Math.round(W / 2 - (v[0] + v[2] / 2) * S), ty = Math.round((empe ? 0 : (H - v[3] * S) / 2) - v[1] * S);
    if (empe && jogo) alvo = { x: -tx / S, y: -ty / S, w: W / S, h: alto / S };
    mundo.style.transform = `translate(${tx}px,${ty}px) scale(${S})`;
    for (const e of [tela, frente]) Object.assign(e.style, { left: `${alvo.x}px`, top: `${alvo.y}px`, width: `${Math.round(alvo.w * S)}px`, height: `${Math.round(alvo.h * S)}px`, transform: `scale(${1 / S})`, borderRadius: empe && jogo ? '0' : '' });
  }
  const estadoTela = (...c) => { tela.className = c.join(' '); raiz.dataset.luz = c[0] ?? ''; Som.tocar(c[0]); };

  // ---------- teclado ----------
  const FILEIRAS = [
    ['Esc:1.3', '_:.5', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), '_:.4', 'Prt', 'Scr', 'Pau'],
    ["'", '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '←:2', '_:.4', 'Ins', 'Hom', 'PgU'],
    ['Tab:1.5', ...'QWERTYUIOP´[', 'Enter:1.5', '_:.4', 'Del', 'End', 'PgD'],
    ['Caps:1.8', ...'ASDFGHJKLÇ~]', '_:1.2', '_:.4', '_', '_', '_'],
    ['Shift:1.3', '\\', ...'ZXCVBNM,.;/', 'Shift:2.7', '_:.4', '_', '↑', '_'],
    ['Ctrl:1.4', 'Win:1.2', 'Alt:1.2', ' :6.4', 'Alt:1.2', 'Win:1.2', 'Ctrl:1.4', '_:.4', '←', '↓', '→'],
  ];
  $('#teclado').innerHTML = FILEIRAS.map(f => `<div>${f.map(k => {
    const [t, l = 1] = k.length > 1 ? k.split(':') : [k];
    return `<i class="${t === '_' ? 'vao' : t.length > 1 || '←↑↓→'.includes(t) ? 'func' : ''}" data-k="${esc(t.toLowerCase())}" style="--l:${l}">${t === '_' ? '' : esc(t)}</i>`;
  }).join('')}</div>`).join('');
  const tecla = k => [...document.querySelectorAll('#teclado i')].find(i => i.dataset.k === k);
  function acender(...ks) {
    document.querySelectorAll('#teclado .acesa').forEach(i => i.classList.remove('acesa'));
    ks.forEach(k => tecla(k)?.classList.add('acesa'));
  }
  function acenderCerto() {
    if (!partida) return acender('enter', ...(noMapa() ? [] : noPreco() ? '123' : escrevendo() ? 'qwertyuiopasdfghjklzxcvbnm' : '1234'));
    if (partida.respondida) return acender('enter');
    const vale = [...tela.querySelectorAll('[data-op]:not(:disabled)')].map(b => String(+b.dataset.op + 1));
    acender(...vale, ...minhasAjudas().map((a, n) => partida.ajudasRestantes[a] ? `f${n + 1}` : ''), ...(escrevendo() ? ['enter'] : []));
  }
  $('#teclado').onclick = e => {
    const k = e.target.dataset.k; if (!k || vista === 'mapa') return;
    if (partida) apertar(k); else if (!semEscrita()) { config.resposta = 'escrever'; guardarEscolhas(); inicio(); }
  };
  $('#mouse').onclick = () => { if (!partida && !semEscrita()) { config.resposta = 'escolher'; guardarEscolhas(); inicio(); } };

  // ---------- parede e mesa ----------
  function arrumarMesa() {
    const r = $('#mini-ranking'), qual = r.dataset.tabela = Rede.tabela(config);
    const mini = l => preencher(r, Array.from({ length: 8 }, (_, n) => l[n] ? [l[n].apelido, l[n].pontos] : ['', '']).flat());
    r.innerHTML = `<small>${JOGOS[config.jogo].titulo}</small>${Array.from({ length: 8 }, (_, n) => `<span><i>${n + 1}.</i><b data-t></b><u data-t style="text-decoration:none"></u></span>`).join('')}`;
    mini(Ranking.listar({ jogo: config.jogo }));
    if (Rede.ligada) Rede.listar(config).then(l => { if (r.dataset.tabela === qual) mini(l); }, () => {});
    $('#mini-colecao').textContent = `${Object.keys(ALBUNS).reduce((s, j) => s + Colecao.lista(j).length, 0)} de ${Object.keys(ALBUNS).reduce((s, j) => s + JOGOS[j].lista.length, 0)} figurinhas`;
    $('#mini-jornal').textContent = `${JogoDiario.feitos()} de 8 feitos hoje`;
  }
  const criatura = n => CRIATURAS.find(c => c.nome === n).img;
  const porNome = n => ITENS.find(i => i.nome === n);
  por($('#fig-criatura'), criatura('Demon'), 150, 92, true);
  por($('#fig-preco'), porNome('Golden Legs').img, 68, 84).then(() => { $('#fig-preco').append('×'); return por($('#fig-preco'), porNome('Magic Plate Armor').img, 68, 84); });
  const doRubinot = n => RUBINOT.find(i => i.nome === n);
  por($('#fig-rubinot'), doRubinot('Master Bloodrictus').img, 118, 92).then(() => por($('#fig-rubinot'), doRubinot("Sol'zarith").img, 118, 92));
  por($('#fig-album'), doRubinot('Rubini Backpack').img, 210, 180);
  const outfitRubi = n => OUTFITS_RUBINOT.find(o => o.nome === n);
  por($('#fig-outfit'), OUTFITS.find(o => o.nome === 'Knight').img, 78, 88).then(() => por($('#fig-outfit'), outfitRubi('Flame Reaper').img, 78, 88));
  // Os bonecos dos influenciadores, os balões do aniversário e as moedas do servidor, espalhados pela lan house.
  for (const [nome, classe, lado] of [["Rubini's Doll", 'rubini', 100], ["Dukoth's Doll", 'dukoth', 84], ["Buozzi's Doll", 'buozzi', 84], ["Brino's Doll", 'brino', 84], ["Cateroid's Doll", 'cateroid', 84],
    ['Rubini Balloon', 'balao', 130], ['Rubinot Balloon', 'balao2', 130], ['Rubini Coin', 'moeda', 64], ['Rubini Coin', 'moeda2', 64], ['Rubini Coin', 'moeda3', 64]]) {
    const e = document.createElement('span'); e.className = classe; $('#mascotes').append(e); por(e, doRubinot(nome).img, lado, lado);
  }
  // A imagem do NPC traz o nome e a vida nos 18 pixels de cima: mostra só o corpo.
  async function soCorpo(src) {
    const { c } = await carregar(src), corpo = document.createElement('canvas'); corpo.width = c.width; corpo.height = c.height - 18;
    corpo.getContext('2d').drawImage(c, 0, -18);
    return corpo.toDataURL();
  }

  // ---------- início ----------
  const guardarEscolhas = () => Preferencias.salvar({ jogo: config.jogo, modo: config.modo, dificuldade: config.dificuldade, resposta: config.resposta, ajudas: config.ajudas });
  const opcoes = (nome, lista, atual) => Object.entries(lista).map(([v, o]) =>
    `<label class="op"><input type="radio" name="${nome}" value="${v}" ${v === atual ? 'checked' : ''}>${o.nome}</label>`).join('');

  function desenharFichas() {
    const vezes = escrevendo() ? 2 : 1;
    $('#fichas').innerHTML = `<legend class="oculto">Dificuldade</legend>${Object.entries(noMapa() ? NIVEIS_MAPA : DIFICULDADES).map(([v, o]) =>
      `<label class="ficha" data-n="${FICHAS[v]}"><input type="radio" name="dificuldade" value="${v}" ${v === config.dificuldade ? 'checked' : ''}><b>${o.nome}</b><span>${o.tempo * vezes / 1000} s por ${JOGO[config.jogo].um.toLowerCase()}</span></label>`).join('')}`;
  }
  $('#fichas').onchange = e => {
    config.dificuldade = e.target.value; guardarEscolhas(); desenharFichas(); explicar();
    $(`#fichas [value=${config.dificuldade}]`).focus();
    // Depois de uma partida, trocar a ficha já deixa a revanche pronta naquela dificuldade.
    const f = $('.fecho .mudou'); if (f) f.textContent = `Próxima no ${DIFICULDADES[config.dificuldade].nome.toLowerCase()}.`;
  };
  function explicar() {
    const e = $('.explica'); if (!e) return;
    if (noMapa()) { e.textContent = `Cinco lugares por partida. O mapa em volta de você vai abrindo: marque no mapa do mundo onde é. ${NIVEIS_MAPA[config.dificuldade].descricao}`; return; }
    if (noPreco()) { e.textContent = `Três itens, e um vale mais que os outros. O valor é o do NPC que paga melhor. ${MODOS[config.modo].descricao}`; return; }
    if (noQuiz()) { e.textContent = `Eventos, datas, bosses, sistemas e itens do RubinOT. ${MODOS[config.modo].descricao}${config.ajudas ? ' Ajuda usada corta os pontos pela metade.' : ''}`; return; }
    e.textContent = [config.jogo === 'outfitrubinot' && 'Só outfits do RubinOT.', config.jogo === 'rubinot' && 'Só o que existe no RubinOT. Começa na sombra e as cores vão acendendo.', embacado() && `A imagem começa borrada e ${{ facil: 'fica nítida antes do fim.', medio: 'clareia quase toda.', dificil: 'só clareia um pouco.' }[config.dificuldade]}`, MODOS[config.modo].descricao, RESPOSTAS[config.resposta].descricao, config.ajudas && 'Ajuda usada corta os pontos pela metade.'].filter(Boolean).join(' ');
  }

  function inicio() {
    limparEsperas(); JogoMapa.parar(); partida = diario = null;
    $('#figurinhas').innerHTML = ''; frente.innerHTML = ''; $('#luz').style.opacity = 1;
    estadoTela(); camera('mesa'); arrumarMesa(); desenharFichas();
    const j = JOGO[config.jogo], caixa = `<label class="op caixa"><input type="checkbox" name="ajudas" ${config.ajudas ? 'checked' : ''}>Com ajudas</label>`;
    document.title = JOGOS[config.jogo].titulo;
    imagem.innerHTML = `<form class="capa"><div class="amostra" aria-hidden="true"></div>
      <div class="lado"><h1 class="t-${config.jogo}">${j.capa}</h1><button class="b jogar" data-foco>Jogar</button></div>
      <div class="escolhas">
        <fieldset class="do-rubinot"><legend>Rubinot</legend><div class="linha">${opcoes('jogo', doGrupo(true), config.jogo)}${noQuiz() ? caixa : ''}</div></fieldset>
        <fieldset><legend>Tibia</legend><div class="linha">${opcoes('jogo', doGrupo(false), config.jogo)}</div></fieldset>
        ${noMapa() ? '' : `<fieldset><legend>Modo</legend><div class="linha">${opcoes('modo', MODOS, config.modo)}</div></fieldset>
        ${semEscrita() ? '' : `<fieldset><legend>Resposta</legend><div class="linha">${opcoes('resposta', RESPOSTAS, config.resposta)}${caixa}</div></fieldset>`}`}
        <p class="explica" aria-live="polite"></p></div></form>`;
    explicar(); acenderCerto(); amostra();
    const f = $('.capa');
    f.onchange = e => {
      const { name, value, checked, type } = e.target;
      config[name] = type === 'checkbox' ? checked : value;
      guardarEscolhas(); inicio();
      $(type === 'checkbox' ? `[name=${name}]` : `[name=${name}][value=${value}]`, tela).focus({ preventScroll: true });
    };
    f.onsubmit = e => { e.preventDefault(); comecar(); };
  }
  // A própria capa ensina o jogo: a sombra vira item, sem dizer o nome.
  const vitrines = { item: ['Magic Sword', 'Mastermind Shield', 'Golden Legs', 'Teddy Bear', 'Boots of Haste', 'Dragon Lance', 'Horned Helmet', 'Crossbow'].map(porNome),
    preco: ['Magic Plate Armor', 'Magic Sword', 'Boots of Haste', 'Demon Helmet', 'Mastermind Shield', 'Demon Armor', 'Golden Legs', 'Giant Sword'].map(porNome),
    rubinot: ["Sol'Zarith Backpack", 'Master Bloodrictus', 'Crankbane Backpack', 'Frozen Vulpes', "Rubini's Doll", 'Halloween Coin', 'Dark Horse', 'Necrolune'].map(doRubinot),
    criatura: ['Dragon', 'Demon', 'Giant Spider', 'Cyclops', 'Hydra', 'Behemoth', 'Bonelord', 'Rotworm'].map(n => CRIATURAS.find(c => c.nome === n)) };
  vitrines.quiz = vitrines.rubinot;
  vitrines.outfit = ['Citizen', 'Knight', 'Mage', 'Hunter', 'Demon Hunter', 'Golden', 'Pirate', 'Assassin'].map(n => OUTFITS.find(o => o.nome === n));
  vitrines.outfitrubinot = ['King', 'Flame Reaper', 'Demonic Kid', 'Bloodbreaker', 'Frostbringer', 'Queen', 'Draconic', 'Nordic Santa'].map(outfitRubi);
  let vez = Math.floor(Math.random() * 8);
  async function amostra() {
    const em = $('.amostra'); if (!em) return;
    if (noMapa()) { em.innerHTML = '<span class="vista"><svg viewBox="0 0 20 20"><path d="M10 3v14M3 10h14"/></svg></span>'; return; }
    const l = vitrines[config.jogo], a = await carregar(l[vez++ % l.length].img);
    if (!em.isConnected) return;
    const z = cabe(a, em.clientWidth, em.clientHeight);
    if (noPreco()) {
      const etiqueta = document.createElement('b'); etiqueta.className = 'etiqueta'; etiqueta.textContent = '? gp';
      em.replaceChildren(pintar(a, z), etiqueta);
      if (mov) { const { preco } = l[(vez - 1) % l.length]; depois(1700, () => { etiqueta.textContent = gp(preco); }); depois(3500, () => { if (em.isConnected) amostra(); }); }
      return;
    }
    if (noQuiz()) { em.replaceChildren(pintar(a, z)); if (mov) depois(3500, () => { if (em.isConnected) amostra(); }); return; }
    const c = pintar(a, z, !embacado()); if (embacado()) embacar(c, a, 0);
    em.replaceChildren(c);
    if (!mov) return;
    depois(2300, () => { if (em.isConnected) em.replaceChildren(pintar(a, z)); });
    depois(3500, () => { if (em.isConnected) amostra(); });
  }

  // ---------- rodada ----------
  function comecar() {
    limparEsperas(); JogoMapa.parar();
    $('#figurinhas').innerHTML = '';
    if (noMapa()) {
      frente.innerHTML = ''; estadoTela(); camera('mapa');
      return JogoMapa.comecar(imagem, { nivel: config.dificuldade, mov, atraso: mov ? 950 : 0, avisar, teclas: acender, estado: c => estadoTela(c), aoAcabar: terminar, luz: parte => { $('#luz').style.opacity = .3 + .7 * parte; } });
    }
    partida = criarPartida(config);
    camera(escrevendo() ? 'escrever' : 'jogo');
    novaRodada(true);
  }
  // Manda as notas de hoje para o placar. Repetir não faz mal: desafio já registrado não muda.
  async function enviarDia() {
    const nome = Preferencias.ler().apelido, hoje = Util.hoje(), notas = Diarios.notas(hoje), chave = JSON.stringify([hoje, notas]);
    if (!Rede.ligada || !nome || !Object.keys(notas).length || Util.ler('dia-enviado') === chave) return;
    try { await Rede.salvarDia(nome, hoje, notas); Util.gravar('dia-enviado', chave); } catch { /* sem internet: vai na próxima vez */ }
  }
  function comecarDiario(tipo) {
    limparEsperas(); JogoMapa.parar(); partida = null; diario = tipo; frente.innerHTML = ''; $('#figurinhas').innerHTML = ''; $('#luz').style.opacity = 1;
    estadoTela(); camera('mapa'); acender(); document.title = Diarios.NOMES[tipo];
    JogoDiario.abrir(imagem, tipo, { por, copiar, avisar, mov, enviar: enviarDia, tipos: TIPOS.criatura, tiposRubinot: { ...TIPOS.rubinot, outfit: 'Outfits' }, retrato, estado: c => estadoTela(c), jornal: () => { inicio(); abrir('jornal'); },
      mapa: o => JogoMapa.comecar(imagem, { mov, avisar, teclas: acender, estado: c => estadoTela(c), luz() {}, ...o }) });
  }
  const minhasAjudas = () => config.ajudas && !noPreco() ? [escrevendo() ? 'letra' : 'cortar', ...(noQuiz() ? [] : ['espiar'])] : [];

  async function novaRodada(primeira) {
    limparEsperas(); frente.innerHTML = '';
    if (partida.acabou) return terminar(partida);
    partida.proxima();
    const p = partida, item = p.item; resta = p.tempo; saindo = false;
    const arte = await carregar(item.img);
    if (noPreco()) await Promise.all(p.opcoes.map(n => carregar(porNome(n).img)));
    if (partida !== p || p.item !== item) return;
    estadoTela();
    imagem.innerHTML = `<div class="rodada"><header class="topo"><span class="credito">Crédito <b id="seg"></b></span><span>${p.total ? `${JOGO[config.jogo].um} <b>${p.rodada}</b> de ${p.total}` : `${JOGO[config.jogo].um} <b>${p.rodada}</b>`}</span>
        ${p.vidas !== null ? `<span>Vidas <b id="vidas">${p.vidas}</b></span>` : ''}<span class="direita">Seguidas <b>${p.sequencia}</b></span><span>Pontos <b>${p.pontos}</b></span><button class="sair" data-sair>Sair</button></header>
      <div class="tempo"><i></i></div>
      ${noPreco() ? `<div class="palco balcao">${p.opcoes.map((o, n) => `<button class="oferta" data-op="${n}"><kbd>${n + 1}</kbd><span class="arte"></span><strong>${esc(o)}</strong><b class="etiqueta">? gp</b></button>`).join('')}</div><div class="respostas"><p class="pergunta">Qual vale mais?</p></div></div>` : `<div class="palco ${noQuiz() ? 'quiz' : config.jogo === 'outfit' ? 'portal pedra' : noPortal() ? 'portal' : ''}"><p class="dica"></p>${noQuiz() ? `<h2 class="enunciado">${esc(item.pergunta)}</h2>` : ''}<div class="alvo" ${noQuiz() ? 'aria-hidden="true"' : `role="img" aria-label="${embacado() ? 'Imagem borrada' : 'Silhueta'}"`}></div><div class="ajudas">${minhasAjudas().map((a, n) => `<button class="b" data-ajuda="${a}" ${p.ajudasRestantes[a] ? '' : 'disabled'}>${AJUDAS[a]} <kbd>F${n + 1}</kbd></button>`).join('')}</div></div>
      <div class="respostas">${escrevendo()
        ? `<form class="digitar"><input id="campo" aria-label="${JOGO[config.jogo].campo}" placeholder="Nome em inglês" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="b">Enviar</button><p id="tentativas">${p.tentativas} tentativas</p></form>`
        : p.opcoes.map((o, n) => `<button class="nome" data-op="${n}"><kbd>${n + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div></div>`}`;
    if (noPreco()) pintarOfertas(); else {
    const z = escala(arte); $('.alvo').dataset.z = z;
    $('.alvo').append(pintar(arte, z, !noQuiz() && !embacado())); p.arte = arte;
    }
    if (escrevendo()) { $('#campo').focus({ preventScroll: true }); $('.digitar').onsubmit = e => { e.preventDefault(); responder($('#campo').value); }; }
    else document.activeElement?.blur();
    acenderCerto(); mostrarTempo();
    avisar(`${JOGO[config.jogo].um} ${p.rodada}. ${JOGOS[config.jogo].titulo}`);
    // Na primeira, o crédito só começa a cair quando a câmera chega.
    depois(primeira && mov ? 950 : 0, () => {
      let antes = performance.now();
      relogio = setInterval(() => {
        const agora = performance.now();
        if (!document.hidden) resta -= Math.min(agora - antes, 1000);
        antes = agora;
        if (resta <= 0) responder(null); else mostrarTempo();
      }, 100);
    });
  }
  const escala = a => { const palco = $('.palco'); return cabe(a, palco.clientWidth * (noQuiz() ? .24 : .46), noPortal() ? palco.clientHeight * .74 : palco.clientHeight - 24, noQuiz() ? 8 : 18); };
  async function pintarOfertas() {
    for (const b of tela.querySelectorAll('.oferta')) {
      const a = await carregar(porNome(partida.opcoes[b.dataset.op]).img), em = $('.arte', b);
      em.replaceChildren(pintar(a, cabe(a, em.clientWidth, em.clientHeight, 12)));
    }
  }
  // Os três preços sobem juntos e param; o mais caro fica em destaque.
  function mostrarPrecos(certo, escolhido) {
    for (const b of tela.querySelectorAll('.oferta')) {
      const nome = partida.opcoes[b.dataset.op], { preco } = porNome(nome), e = $('.etiqueta', b);
      b.disabled = true; b.classList.add(nome === certo ? 'cara' : 'menos'); b.classList.toggle('minha', nome === escolhido);
      if (mov) for (let i = 1; i < 12; i++) depois(i * 55, () => { e.textContent = gp(Math.round(preco * (1 - (1 - i / 12) ** 3))); });
      depois(mov ? 660 : 0, () => { e.textContent = gp(preco); });
    }
  }
  // Até onde o outfit clareia e quanto da relíquia acende. Chegam lá com 80% do tempo, para sobrar um pouco para responder.
  const NITIDEZ = { facil: 1, medio: .8, dificil: .6 }, CORES = { facil: .5, medio: .4, dificil: .3 };
  function mostrarTempo() {
    const parte = Math.max(0, resta / partida.tempo);
    const andou = Math.min(1, (1 - parte) / .8), c = $('.alvo canvas');
    if (embacado() && !partida.respondida) embacar(c, partida.arte, Math.round(10 * NITIDEZ[config.dificuldade] * andou) / 10);
    if (config.jogo === 'rubinot' && !partida.respondida) colorir(c, partida.arte, CORES[config.dificuldade] * andou);
    $('.tempo i').style.transform = `scaleX(${parte})`;
    $('#seg').textContent = `0:${String(Math.max(0, Math.ceil(resta / 1000))).padStart(2, '0')}`;
    tela.classList.toggle('acabando', parte <= .25);
    // O quarto vai escurecendo junto com o crédito.
    $('#luz').style.opacity = .3 + .7 * parte;
  }

  function ajudar(tipo) {
    const r = partida?.usarAjuda(tipo); if (!r) return;
    if (r.removidas) for (const b of tela.querySelectorAll('[data-op]')) if (r.removidas.includes(partida.opcoes[b.dataset.op])) b.disabled = true;
    if (r.texto) $('#campo').placeholder = r.texto;
    if (r.texto || r.dica) { const d = $('.dica'); d.textContent = [d.textContent, r.dica ?? r.texto].filter(Boolean).join(' '); }
    avisar(r.dica ?? r.texto ?? 'Dois nomes cortados.');
    $(`[data-ajuda=${tipo}]`).disabled = true;
    acenderCerto(); $('#campo')?.focus({ preventScroll: true });
  }

  function responder(texto) {
    if (!partida) return;
    const item = partida.item, r = partida.responder(texto);
    if (!r) return;
    if (r.tentarDeNovo) {
      const t = $('#tentativas'); t.className = 'nao';
      t.textContent = `Não é "${texto}". ${partida.tentativas === 1 ? 'Última tentativa.' : `Mais ${partida.tentativas} tentativas.`}`;
      avisar(t.textContent); $('#campo').select(); return;
    }
    clearInterval(relogio); respondeuEm = performance.now();
    if (texto === null) { resta = 0; mostrarTempo(); }
    $('#luz').style.opacity = 1;
    if (r.acertou && !noPreco() && !noQuiz()) Colecao.registrar(item.id, config.jogo);
    const p = partida;
    if (noPreco()) { estadoTela(r.acertou ? 'certo' : 'errou'); mostrarPrecos(item.nome, texto); veredito(item, r, texto); }
    else if (noQuiz()) { estadoTela(r.acertou ? 'certo' : 'errou'); veredito(item, r, texto); }
    else if (r.acertou) { estadoTela('certo'); descolar(item); veredito(item, r, texto); }
    else { estadoTela('errou'); clarear(item); veredito(item, r, texto); }
    document.querySelectorAll('.ajudas .b').forEach(b => { b.disabled = true; });
    const topo = tela.querySelectorAll('.topo .direita b, .topo .direita + span b'); topo[0].textContent = p.sequencia; topo[1].textContent = p.pontos;
    if (p.vidas !== null) $('#vidas').textContent = p.vidas;
    acenderCerto();
    depois(r.acertou ? 3200 : 4600, seguir);
  }
  // Acerto: o item vira figurinha, salta para fora do vidro e cai no rumo do álbum.
  async function descolar(item) {
    const a = await carregar(item.img), alvo = $('.alvo'), z = +alvo.dataset.z, c = pintar(a, z), t = tela.getBoundingClientRect(), q = alvo.getBoundingClientRect();
    // A câmera ainda pode estar em movimento: mede em proporção ao tamanho da tela naquele quadro.
    const k = tela.clientWidth / t.width;
    c.className = 'adesivo nasce'; c.style.setProperty('--p', `${Math.max(3, Math.round(z * .8))}px`);
    c.style.left = `${(q.left - t.left) * k}px`; c.style.top = `${(q.top - t.top) * k}px`;
    frente.append(c); alvo.style.visibility = 'hidden';
    depois(40, () => c.classList.remove('nasce'));
    if (mov) depois(2550, () => c.classList.add('voa'));
  }
  // Erro: a sombra só ganha cor, devagar, e assenta.
  async function clarear(item) {
    const a = await carregar(item.img), alvo = $('.alvo'); if (!alvo) return;
    const c = pintar(a, +alvo.dataset.z); c.className = 'surge'; alvo.append(c);
  }
  function veredito(item, r, texto) {
    const em = $('.respostas'), fim = partida.acabou;
    em.innerHTML = `<div class="veredito ${r.acertou ? 'sim' : ''}"><div><h2 class="${item.nome.length > 15 ? 'longo' : ''}">${r.acertou ? '' : 'Era '}${esc(item.nome)}</h2><p><span data-t></span> ${noPreco() ? `${esc(item.npc)} paga ${gp(item.preco)}.` : esc(item.dica)}</p></div>
      <div class="fim"><span class="ganho">${r.ganho > 0 ? `+${r.ganho}` : r.ganho || ''}</span><button class="b" data-seguir>${fim ? 'Ver resultado' : 'Próximo'} <kbd>Enter</kbd></button></div></div>`;
    const irmao = r.acertou && escrevendo() && conferirNome(texto, { ...item, iguais: [] }, JOGOS[config.jogo].lista) === 'errado';
    const frase = irmao ? `A sombra de ${texto} é igual, então valeu.` : r.quase ? 'Valeu, só escapou uma letra ou outra.' : r.acertou ? '' : texto === null ? 'O crédito acabou.' : `Você disse ${texto}.`;
    preencher(em, [frase]);
    avisar(`${r.acertou ? 'Certo' : 'Errado'}. ${frase} ${r.acertou ? 'É' : 'Era'} ${item.nome}. ${r.ganho} pontos.`);
    $('[data-seguir]').focus({ preventScroll: true });
  }
  function seguir() {
    // Trava curta: o mesmo Enter ou clique que respondeu não pode pular a revelação.
    if (!partida?.respondida || saindo || performance.now() - respondeuEm < 450) return;
    saindo = true; novaRodada();
  }

  // ---------- resultado ----------
  function terminar(p) {
    const r = p.resumo();
    const ruim = r.modo === 'sobrevivencia' ? r.acertos < 5 : r.acertos / r.rodadas < .4;
    limparEsperas(); JogoMapa.parar(); partida = null; $('#luz').style.opacity = 1; frente.innerHTML = '';
    estadoTela(ruim ? 'travou' : ''); if (!ruim) Som.tocar('fim'); camera('mesa'); arrumarMesa(); desenharFichas();
    imagem.innerHTML = `<div class="fecho"><div><h1>${r.modo === 'sobrevivencia' ? 'You are dead.' : ruim ? 'A máquina travou.' : r.acertos === r.rodadas ? 'Zerou a máquina!' : 'Acabou a ficha.'}</h1>
        <div class="soma ${r.pontos > 999 ? 'larga' : ''}">${r.pontos}<small>pontos</small></div><p>${r.acertos} de ${r.rodadas} ${r.jogo === 'mapa' ? 'lugares achados' : 'certos'}. Melhor sequência: ${r.melhor}. <span class="mudou"></span></p></div>
      <div class="acoes"><button class="b jogar" data-denovo data-foco>De novo</button><button class="b claro" data-inicio>Mudar modo</button></div>
      ${r.pontos > 0 ? '<form class="assina"><label for="apelido">Assine o caderno do ranking</label><input id="apelido" maxlength="20" autocomplete="nickname" placeholder="Seu nome"><button class="b">Assinar</button></form>' : '<p class="assina">Sem pontos para o ranking desta vez.</p>'}</div>`;
    const f = $('form.assina');
    if (f) {
      $('#apelido').value = config.apelido || Preferencias.ler().apelido;
      f.onsubmit = async e => {
        e.preventDefault();
        const nome = $('#apelido').value.trim(); if (!nome) return $('#apelido').focus();
        Preferencias.salvar({ apelido: nome }); config.apelido = nome;
        let pos = Ranking.salvar(nome, r), periodo = 'sempre', t = pos ? `${nome} ficou em ${pos}º lugar neste aparelho.` : 'Não entrou nos 10 melhores.';
        if (Rede.ligada) {
          $('button', f).disabled = true; $('button', f).textContent = 'Assinando';
          try { const x = await Rede.salvar(nome, r); pos = x.posicao; t = x.recorde ? `${nome} está em ${pos}º no ranking.` : `Seu recorde continua: ${x.pontos} pontos, em ${pos}º.`;
            if (x.semana) { pos = x.semana.posicao; periodo = 'semana'; t += ` Na semana, ${pos}º.`; } }
          catch { t = `Sem conexão com o ranking. ${t}`; }
          if (!f.isConnected) return;
        }
        f.innerHTML = `<label data-t></label>${pos ? '<button type="button" class="b claro">Ver o caderno</button>' : ''}`;
        preencher(f, [t]); avisar(t); arrumarMesa();
        const b = $('button', f); if (b) { b.onclick = () => abrir('ranking', { jogo: r.jogo, modo: r.modo, dificuldade: r.dificuldade, resposta: r.resposta, periodo, nova: pos }); b.focus({ preventScroll: true }); }
      };
    }
    const l = p.historico.slice(-10).map(h => ({ acertou: h.acertou, img: (h.item ?? h.lugar).img, nome: h.item?.nome ?? h.lugar.cidade })), em = $('#figurinhas');
    em.innerHTML = l.map((h, n) => `<div class="figurinha ${h.acertou ? '' : 'nao'} cai" style="--r:${[-4, 2, -1.5, 4, -3, 1, 3.5, -2, 2.5, -3.5][n]}deg;--y:${[6, -8, 4, 0, -10, 8, -4, 5, -6, 3][n]}px"><span class="arte"></span><span class="nm">${esc(h.nome)}${h.acertou ? '' : '<span class="oculto"> (errado)</span>'}</span></div>`).join('');
    l.forEach((h, n) => { const e = em.children[n]; Promise.resolve(r.jogo === 'mapa' ? soCorpo(h.img) : h.img).then(src => por($('.arte', e), src, 116, 108, false, 4)); depois(mov ? 650 + n * 90 : 0, () => e.classList.remove('cai')); });
    acender('enter');
    avisar(`Fim. ${r.pontos} pontos, ${r.acertos} de ${r.rodadas} certos.`);
    $('[data-foco]').focus({ preventScroll: true });
  }

  async function copiar(texto, botao) {
    let ok = true;
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const t = document.createElement('textarea'); t.value = texto; (folha.open ? folha : document.body).append(t); t.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      t.remove(); botao.focus();
    }
    botao.textContent = ok ? 'Copiado' : 'Não copiou'; avisar(botao.textContent);
  }

  // ---------- folhas na mão ----------
  const FOLHAS = {
    jornal() {
      folha.setAttribute('aria-label', 'Desafios do dia');
      folha.innerHTML = `<button class="fechar" data-fechar>Fechar</button>${JogoDiario.jornal()}`;
      enviarDia().then(() => JogoDiario.placarDoDia(folha, enviarDia));
      const relogio = $('.relogio', folha), hoje = Util.hoje(), t = setInterval(() => {
        if (!folha.open || !relogio.isConnected) return clearInterval(t);
        // Virou o dia com o jornal aberto: chega a edição nova.
        if (Util.hoje() !== hoje) { clearInterval(t); FOLHAS.jornal(); } else relogio.textContent = JogoDiario.falta();
      }, 1000);
    },

    ranking(dados = {}) {
      const f = { periodo: 'semana', jogo: config.jogo, modo: config.modo, dificuldade: config.dificuldade, resposta: config.resposta, ...dados };
      folha.setAttribute('aria-label', 'Ranking');
      folha.innerHTML = `<button class="fechar" data-fechar>Fechar</button><div class="pagina"><h2>Ranking<small>${Rede.ligada ? 'de todo mundo' : 'deste aparelho'}</small></h2><div class="filtros"></div><div class="tabela" tabindex="0"></div><p class="pe">${Rede.ligada ? 'Vale a melhor partida de cada um. A semana zera toda segunda.' : 'Só entra quem jogou aqui, nesta máquina.'}</p></div>`;
      let vez = 0;
      const desenhar = async () => {
        const m = f.jogo === 'mapa', fixa = m || f.jogo === 'preco' || f.jogo === 'quiz', grupo = (c, lista) => `<div role="group">${Object.entries(lista).map(([v, o]) => `<button data-f="${c}" data-v="${v}" aria-pressed="${f[c] === v}">${o.nome}</button>`).join('')}</div>`;
        $('.filtros', folha).innerHTML = grupo('periodo', PERIODOS) + grupo('jogo', doGrupo(true)) + grupo('jogo', doGrupo(false)) + (m ? '' : grupo('modo', MODOS)) + grupo('dificuldade', DIFICULDADES) + (fixa ? '' : grupo('resposta', RESPOSTAS));
        const t = $('.tabela', folha), esta = ++vez;
        const semana = f.periodo === 'semana';
        let l = Ranking.listar(m ? { jogo: 'mapa', dificuldade: f.dificuldade } : { ...f, resposta: fixa ? 'escolher' : f.resposta }).filter(r => !semana || r.data >= Util.segunda());
        if (Rede.ligada) {
          t.innerHTML = '<p>Abrindo o caderno.</p>';
          try { l = (await Rede.listar(f, semana)).map(r => ({ ...r, data: r.data.toLocaleDateString('sv') })); }
          catch { if (esta === vez && t.isConnected) $('.pe', folha).textContent = 'Sem conexão. Aqui está só o que foi jogado nesta máquina.'; }
          if (esta !== vez || !t.isConnected) return;
        }
        t.innerHTML = `<table><thead><tr><th></th><th>${l.length ? 'Nome' : semana ? 'Ninguém assinou nesta semana ainda.' : 'Ninguém assinou esta página ainda.'}</th><th class="n">${l.length ? 'Pontos' : ''}</th><th class="n">${l.length ? 'Certos' : ''}</th><th class="n so-largo">${l.length ? 'Dia' : ''}</th></tr></thead><tbody>${Array.from({ length: 10 }, (_, n) =>
          `<tr class="${dados.nova === n + 1 ? 'nova' : ''}"><td>${n + 1}.</td><td><b data-t></b></td><td class="n" data-t></td><td class="n" data-t></td><td class="n so-largo" data-t></td></tr>`).join('')}</tbody></table>`;
        preencher(t, Array.from({ length: 10 }, (_, n) => { const r = l[n]; return r ? [r.apelido, r.pontos, `${r.acertos}/${r.rodadas}`, r.data.split('-').reverse().slice(0, 2).join('/')] : ['', '', '', '']; }).flat());
      };
      desenhar();
      $('.filtros', folha).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; f[b.dataset.f] = b.dataset.v; delete dados.nova; desenhar(); $(`[data-f=${b.dataset.f}][data-v=${b.dataset.v}]`, folha).focus(); };
    },

    colecao(dados = {}) {
      const jogo = dados.jogo ?? (noQuiz() ? 'rubinot' : config.jogo in ALBUNS ? config.jogo : 'item'), { lista } = JOGOS[jogo], tipos = TIPOS[jogo], tenho = new Set(Colecao.lista(jogo));
      let tipo = Object.keys(tipos).find(t => lista.some(i => i.tipo === t && tenho.has(i.id))) ?? Object.keys(tipos)[0];
      folha.setAttribute('aria-label', 'Coleção');
      folha.innerHTML = `<div class="livro"><div class="abas">${Object.entries(tipos).map(([t, n]) => `<button data-tipo="${t}">${n}</button>`).join('')}</div><button class="fechar" data-fechar>Fechar</button><div class="folhas"></div></div>`;
      const virar = () => {
        folha.querySelectorAll('[data-tipo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === tipo));
        const l = lista.filter(i => i.tipo === tipo), meio = Math.ceil(l.length / 2), col = meio <= 4 ? 2 : meio <= 9 ? 3 : meio <= 16 ? 4 : meio <= 20 ? 5 : 6, n = l.filter(i => tenho.has(i.id)).length;
        const casa = i => { const ok = tenho.has(i.id), k = lista.indexOf(i); return ok ? `<button class="casa" data-item="${k}" style="--r:${(k * 7 % 5 - 2) * .7}deg"><span class="arte"></span>${esc(i.nome)}</button>` : `<div class="casa" data-item="${k}"><span class="num">${k + 1}</span><span class="arte"></span></div>`; };
        $('.folhas', folha).innerHTML = `<section><header><h2>${tipos[tipo]}</h2><span>${n} de ${l.length}</span></header><div class="casas" style="--col:${col};--lin:${Math.ceil(meio / col)}">${l.slice(0, meio).map(casa).join('')}</div><p class="legenda" aria-live="polite">${n ? 'Clique numa figurinha colada para ler sobre ela.' : 'Acerte no jogo para colar a figurinha dele aqui.'}</p></section>
          <section><header>${Object.entries(ALBUNS).map(([a, n]) => `<button class="trocar" data-album="${a}" aria-pressed="${a === jogo}">${n}</button>`).join('')}<span>${tenho.size} de ${lista.length}</span></header><div class="casas" style="--col:${col};--lin:${Math.ceil(meio / col)}">${l.slice(meio).map(casa).join('')}</div><p></p></section>`;
        const c = $('.casa', folha), h = c.clientHeight - 40, w = c.clientWidth - 16;
        folha.firstChild.style.setProperty('--alto', `${h}px`);
        folha.querySelectorAll('.casa').forEach(e => { const i = lista[e.dataset.item]; por($('.arte', e), i.img, w, h, !tenho.has(i.id), Math.max(2, Math.min(5, Math.floor(h / 30)))); });
      };
      virar();
      $('.livro').onclick = e => {
        const o = e.target.closest('[data-album]'); if (o) { FOLHAS.colecao({ jogo: o.dataset.album }); return $(`[data-album=${o.dataset.album}]`, folha)?.focus(); }
        const a = e.target.closest('[data-tipo]'), c = e.target.closest('button.casa');
        if (a) { tipo = a.dataset.tipo; virar(); }
        if (c) { const i = lista[c.dataset.item]; $('.legenda', folha).textContent = `${i.nome}. ${i.dica}`; }
      };
    },

    recados(dados = {}) {
      const PERGUNTA = { bug: 'O que aconteceu, e em que tela?', sugestao: 'O que você mudaria?', jogo: 'Que jogo você quer, e como seria?' }, tipo = dados.tipo ?? 'bug';
      folha.setAttribute('aria-label', 'Recados');
      folha.innerHTML = `<button class="fechar" data-fechar>Fechar</button><div class="recado"><form><h2>Pro dono da lan:</h2>
        <div class="filtros" role="radiogroup" aria-label="Tipo de recado">${Object.entries(RECADOS).map(([v, n]) => `<label><input type="radio" name="tipo" value="${v}" ${v === tipo ? 'checked' : ''}>${n}</label>`).join('')}</div>
        <label for="texto"></label><textarea id="texto" maxlength="1000"></textarea>
        <label for="contato">Seu contato, se quiser resposta</label><input id="contato" maxlength="100" autocomplete="off">
        <p class="erro" role="alert"></p><button class="enviar">${Rede.ligada ? 'Enviar' : 'Guardar'} recado</button></form>
        <aside><p>${Rede.ligada ? '<b>Chega direto no dono.</b><br>Só ele lê. Abaixo fica uma cópia dos seus, neste aparelho.' : '<b>Ainda não chega em ninguém.</b><br>Isto é um protótipo: o recado fica só neste aparelho. Use Copiar para mandar por fora.'}</p><div class="guardados"></div></aside></div>`;
      const f = $('form', folha), t = $('#texto'), rotulo = () => { $('[for=texto]').textContent = PERGUNTA[f.elements.tipo.value]; };
      const listar = () => {
        const l = Feedback.lista(), em = $('.guardados');
        em.innerHTML = l.map((_, n) => `<div><p data-t></p><button data-n="${n}">Copiar</button></div>`).reverse().join('') || '<p style="padding-top:10px">Nenhum recado guardado.</p>';
        preencher(em, l.map(r => `${RECADOS[r.tipo]}: ${r.texto}`).reverse());
      };
      t.value = dados.texto ?? ''; rotulo(); listar();
      f.onchange = rotulo;
      f.onsubmit = async e => {
        e.preventDefault();
        const botao = $('.enviar', f); if (botao.disabled) return;
        const r = Feedback.salvar({ tipo: f.elements.tipo.value, texto: t.value, contato: $('#contato').value });
        $('.erro', f).textContent = r.ok ? '' : r.erro;
        if (!r.ok) return t.focus();
        let chegou = false;
        if (Rede.ligada) {
          botao.disabled = true; botao.textContent = 'Enviando';
          try { await Rede.recado(Feedback.lista().at(-1)); chegou = true; } catch { $('.erro', f).textContent = 'Sem conexão: ficou guardado só neste aparelho. Copie ao lado para mandar depois.'; }
          botao.disabled = false;
        }
        t.value = ''; listar(); avisar(chegou ? 'Recado enviado.' : 'Recado guardado neste aparelho.'); botao.textContent = chegou ? 'Enviado. Mais um?' : 'Guardado. Mais um?';
      };
      $('.guardados').onclick = e => { const b = e.target.closest('[data-n]'); if (b) copiar(Feedback.comoTexto(Feedback.lista()[b.dataset.n]), b); };
      depois(0, () => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); });
    },
  };
  function abrir(qual, dados) {
    if (vista !== 'mesa') return;
    // Aberta antes de preencher: o álbum mede as casas para escolher a escala das figurinhas.
    folha.innerHTML = ''; folha.classList.add('chega'); folha.showModal(); FOLHAS[qual](dados);
    // Força o quadro de partida, para a folha subir da mesa.
    void folha.offsetWidth; folha.classList.remove('chega');
  }
  folha.onclick = e => { if (e.target === folha || e.target.closest('[data-fechar]')) folha.close(); };

  // ---------- som ----------
  function rotularSom() {
    const t = Som.mudo ? 'Som desligado' : 'Som ligado';
    document.querySelectorAll('[data-som]').forEach(b => { b.textContent = t; b.classList.toggle('mudo', Som.mudo); });
  }
  rotularSom();

  // ---------- entrada ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if ('som' in d) { Som.trocar(); return rotularSom(); }
    Som.tocar('clique');
    if (d.abre) abrir(d.abre);
    else if (d.dia) { folha.close(); comecarDiario(d.dia); }
    else if (d.jogo) { config.jogo = d.jogo; guardarEscolhas(); inicio(); $('.jogar').focus({ preventScroll: true }); }
    else if (d.quero) abrir('recados', { tipo: 'jogo', texto: `Quero jogar "${d.quero}". ` });
    else if (d.op) responder(partida.opcoes[d.op]);
    else if (d.ajuda) ajudar(d.ajuda);
    else if ('seguir' in d) seguir();
    else if ('denovo' in d) comecar();
    else if ('sair' in d || 'inicio' in d) { inicio(); $('.jogar').focus({ preventScroll: true }); }
  });
  function apertar(k) {
    if (/^[1-4]$/.test(k)) { const b = $(`[data-op="${k - 1}"]`, tela); if (b && !b.disabled) responder(partida.opcoes[k - 1]); }
    else if (k === 'f1' || k === 'f2') { const a = minhasAjudas()[k[1] - 1]; if (a) ajudar(a); }
    else if (k === 'enter') { if (partida.respondida) seguir(); else $('.digitar')?.requestSubmit(); }
  }
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), t = tecla(k), digitando = e.target.matches('input:not([type=radio],[type=checkbox]),textarea');
    if (digitando && !e.repeat) Som.tocar('tecla');
    if (k === 'm' && !digitando && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) { Som.trocar(); rotularSom(); avisar($('#som').textContent); }
    if (t && !e.repeat) { t.classList.add('funda'); if (escrevendo() && partida) t.classList.add('acesa'); setTimeout(() => { t.classList.remove('funda'); if (escrevendo() && partida && k !== 'enter') t.classList.remove('acesa'); }, 170); }
    if (vista === 'mesa' && k === 'enter' && !e.repeat && !folha.open && (document.activeElement === document.body || $('#fichas').contains(document.activeElement))) { e.preventDefault(); return comecar(); }
    if (vista === 'mesa' || folha.open || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'escape') { inicio(); return $('.jogar').focus({ preventScroll: true }); }
    if (!partida) return;
    if (k === 'f1' || k === 'f2') { e.preventDefault(); apertar(k); }
    else if (/^[1-4]$/.test(k) && !escrevendo()) apertar(k);
  });
  // Jogar com a silhueta na escala certa depois de mudar o tamanho da janela.
  addEventListener('resize', async () => {
    camera();
    const alvo = $('.alvo'), p = partida;
    if (p && noPreco()) pintarOfertas();
    if ($('.amostra')) { limparEsperas(); amostra(); }
    if (!alvo || !p) return;
    const a = await carregar(p.item.img);
    if (p !== partida || !alvo.isConnected) return;
    alvo.dataset.z = escala(a);
    alvo.replaceChildren(pintar(a, +alvo.dataset.z, !p.respondida && !noQuiz() && !embacado()));
    if (!p.respondida) mostrarTempo();
  });

  inicio();
  $('.jogar').focus({ preventScroll: true });
  setTimeout(() => raiz.classList.add('pronto'), 60);
})();
