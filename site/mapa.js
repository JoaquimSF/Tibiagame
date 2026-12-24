// "Onde você está?" dentro do monitor. Regras em mapa-regras.js, lugares em lugares.js. Quem abre e fecha é tela.js.
const JogoMapa = (() => {
  const LARGURA = 2560, ALTURA = 2048, MAR = '#336699', TINTA = '#101a2e';
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  let em, op, partida = null, arte = null, mundo, perto, vigia;
  let resta = 0, relogio = 0, espera = 0, respondeuEm = 0, passos = 0;
  let marca = null, queda = 0, npc = null, linha = 0, chegada = 0;
  let zoom = 0, cx = 0, cy = 0, zoomPerto = 0, alvoPerto = 0;
  // Desafio do dia: quanto do mapa está aberto depois de cada erro.
  const PASSOS_DIA = [1, 4, 9, 16, 26, PASSOS_MAPA];
  const $ = s => em.querySelector(s);
  const correndo = () => partida && !partida.respondida;

  // Um movimento por nome. O novo termina o anterior antes de começar, para nada ficar no meio do caminho.
  const movimentos = new Map();
  function animar(nome, ms, quadro) {
    movimentos.get(nome)?.();
    if (!op.mov) return quadro(1);
    const ini = performance.now();
    let id;
    const fim = () => { cancelAnimationFrame(id); movimentos.delete(nome); quadro(1); };
    const passo = agora => { const t = (agora - ini) / ms; if (t >= 1) return fim(); quadro(Math.max(0, t)); id = requestAnimationFrame(passo); };
    movimentos.set(nome, Object.assign(fim, { cancelar: () => cancelAnimationFrame(id) }));
    id = requestAnimationFrame(passo);
  }
  const suave = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const trecho = (t, a, b) => limitar((t - a) / (b - a), 0, 1);

  // ---------- desenho ----------
  const ALFINETE = ['...kkkkk...', '..kpppppk..', '.kpwwppppk.', 'kpwwpppppdk', 'kpwppppppdk', 'kppppppppdk', 'kpppppppddk', '.kppppdddk.', '..kdddddk..', '...kkkkk...', '....kck....', '....kck....', '....kck....', '....kck....', '.....k.....'];
  const alfinete = document.createElement('canvas');
  alfinete.width = 13; alfinete.height = 17;
  {
    const g = alfinete.getContext('2d'), CORES = { k: TINTA, p: '#ff2f86', d: '#c4105c', w: '#fff', c: '#dfe6ee' };
    const pintar = (dx, dy, cor) => ALFINETE.forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') { g.fillStyle = cor ?? CORES[c]; g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1); } }));
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pintar(x, y, '#fff');
    pintar(0, 0);
  }
  function preparar(c, fundo) {
    const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
    g.fillStyle = fundo; g.fillRect(0, 0, w, h);
    return { g, w, h };
  }
  function rotulo(g, texto, x, y, w) {
    g.font = `bold ${Math.max(11, Math.round(w * .017))}px Verdana, "DejaVu Sans", Tahoma, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    g.lineWidth = 4; g.strokeStyle = TINTA; g.strokeText(texto, x, y); g.fillStyle = '#fff'; g.fillText(texto, x, y);
  }
  // A faixa do veredito cobre o pé do mapa: na revelação o meio útil sobe.
  const altura = () => { const f = $('.mapa-faixa'); return f ? f.offsetTop - mundo.parentNode.offsetTop : mundo.clientHeight; };
  const naTela = p => [Math.round(mundo.clientWidth / 2 + (p.x - cx) * zoom), Math.round(altura() / 2 + (p.y - cy) * zoom)];

  function desenharMundo() {
    if (!partida || !arte) return;
    const { g, w } = preparar(mundo, MAR), fim = partida.respondida, [x, y] = naTela({ x: 0, y: 0 });
    g.imageSmoothingEnabled = zoom < 1; g.imageSmoothingQuality = 'high';
    g.drawImage(arte, x, y, LARGURA * zoom, ALTURA * zoom);
    g.imageSmoothingEnabled = false;
    const z = w < 500 ? 2 : 3, m = marca && naTela(marca);
    if (partida.nivel === 'facil' || fim) for (const c of CIDADES) if (!fim || c.nome !== partida.lugar.cidade) { const [a, b] = naTela(c); rotulo(g, c.nome, a, b, w); }
    if (fim) {
      const [a, b] = naTela(partida.lugar);
      if (m && linha > 0) {
        const px = m[0] + (a - m[0]) * linha, py = m[1] + (b - m[1]) * linha;
        g.lineCap = 'round';
        for (const [cor, l] of [[TINTA, 8], ['#fff', 4]]) { g.strokeStyle = cor; g.lineWidth = l; g.beginPath(); g.moveTo(...m); g.lineTo(px, py); g.stroke(); }
      }
      if (chegada > 0) {
        g.globalAlpha = chegada;
        for (const [r, cor] of [[9, TINTA], [7, '#fff'], [3, TINTA]]) { g.fillStyle = cor; g.fillRect(a - r, b - r, 2 * r, 2 * r); }
        g.globalAlpha = 1;
      }
    }
    const usados = partida.palpites?.slice(0, fim ? -1 : undefined) ?? [];
    usados.forEach((u, n) => {
      const [a, b] = naTela(u), r = w < 500 ? 10 : 13;
      for (const [cor, raio] of [[TINTA, r + 2], ['#ff4f9a', r]]) { g.fillStyle = cor; g.beginPath(); g.arc(a, b, raio, 0, 7); g.fill(); }
      g.font = `bold ${r}px Verdana, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(n + 1, a, b + Math.round(r * .36));
    });
    if (m) g.drawImage(alfinete, m[0] - Math.round(6.5 * z), m[1] - 15 * z - Math.round(queda * 26), 13 * z, 17 * z);
    if (fim && chegada > 0 && npc.naturalWidth) {
      // O NPC vem num balão claro, porque o nome verde do sprite some em cima do gramado.
      const [a, b] = naTela(partida.lugar), W = npc.naturalWidth * 2 + 20, H = npc.naturalHeight * 2 + 16;
      // Marca em cima do lugar: o balão vai para o lado, para os dois aparecerem.
      const junto = m && Math.abs(m[0] - a) < W / 2 + 24 && m[1] > b - H - 20 && m[1] - 50 < b - 20;
      const x = Math.round(limitar(!junto ? a - W / 2 : m[0] > a ? Math.min(a - 24, m[0] - 26) - W + 10 : Math.max(a + 24, m[0] + 26) - 10, 6, w - W - 70)), y = b - H - 22 + Math.round((1 - chegada) * 14);
      const bico = limitar(a, x + 16, x + W - 16);
      g.globalAlpha = chegada;
      g.fillStyle = TINTA; g.fillRect(x - 4, y - 4, W + 8, H + 8); g.fillRect(bico - 8, y + H + 4, 16, 4); g.fillRect(bico - 4, y + H + 8, 8, 4);
      g.fillStyle = '#eaf2ee'; g.fillRect(x, y, W, H);
      g.drawImage(npc, x + 10, y + 8, W - 20, H - 16);
      g.globalAlpha = 1;
    }
    $('[data-mapa-zoom="1"]').disabled = zoom >= 6; $('[data-mapa-zoom="-1"]').disabled = zoom <= inteiro() + .001;
  }

  function desenharPerto() {
    if (!partida?.lugar || !arte) return;
    const { g, w, h } = preparar(perto, '#0a1122'), { lugar } = partida, z = zoomPerto, x0 = Math.round(w / 2), y0 = Math.round(h / 2);
    for (const p of pedacosAbertos(passos)) {
      const a = Math.round(p.x * z), b = Math.round(p.y * z);
      g.drawImage(arte, lugar.x + p.x, lugar.y + p.y, p.w, p.h, x0 + a, y0 + b, Math.round((p.x + p.w) * z) - a, Math.round((p.y + p.h) * z) - b);
    }
    // A cruz branca do minimapa: é aqui que você está.
    for (const [c, f] of [[TINTA, 2], ['#fff', 0]]) { g.fillStyle = c; g.fillRect(x0 - 10 - f, y0 - 2 - f, 20 + 2 * f, 4 + 2 * f); g.fillRect(x0 - 2 - f, y0 - 10 - f, 4 + 2 * f, 20 + 2 * f); }
  }
  // Começa de perto e vai recuando enquanto o mapa abre. Sempre para em escala inteira.
  function abrirPerto(quantos, seco) {
    passos = quantos;
    const raio = Math.max(9, ...pedacosAbertos(passos).flatMap(p => [-p.x, p.x + p.w, -p.y, p.y + p.h]));
    const novo = limitar(Math.floor(perto.clientWidth / 2 / raio), Math.max(2, Math.round(perto.clientWidth / 115)), 10);
    if (novo !== alvoPerto) {
      const de = zoomPerto; alvoPerto = novo;
      if (seco || !de) { movimentos.get('perto')?.(); zoomPerto = novo; }
      else return animar('perto', 420, t => { zoomPerto = t === 1 ? novo : de + (novo - de) * suave(t); desenharPerto(); });
    }
    desenharPerto();
  }

  // ---------- mapa do mundo: arrastar, zoom e marca ----------
  // O menor zoom mostra o mundo inteiro.
  const inteiro = () => Math.min(mundo.clientWidth / LARGURA, mundo.clientHeight / ALTURA);
  const partes = () => [inteiro(), .5, 1, 2, 4, 6].filter((z, n, l) => !n || z > l[0]);
  function olhar(x, y, z = zoom) {
    zoom = z;
    // Não deixa arrastar para fora do mundo. Na revelação o enquadramento manda.
    const folga = (v, tam, vista) => partida.respondida ? limitar(v, 0, tam) : vista >= tam ? tam / 2 : limitar(v, vista / 2, tam - vista / 2);
    cx = folga(x, LARGURA, mundo.clientWidth / z); cy = folga(y, ALTURA, mundo.clientHeight / z);
    desenharMundo();
  }
  function mudarZoom(passo, x = mundo.clientWidth / 2, y = altura() / 2) {
    if (!partida || !arte) return;
    movimentos.get('mundo')?.();
    const de = zoom, novo = (passo > 0 ? partes().find(z => z > zoom + .001) : partes().findLast(z => z < zoom - .001)) ?? zoom;
    if (novo === de) return;
    // O ponto embaixo do cursor fica parado.
    const dx = x - mundo.clientWidth / 2, dy = y - altura() / 2, px = cx + dx / de, py = cy + dy / de;
    animar('mundo', 180, t => { const z = t === 1 ? novo : de * (novo / de) ** t; olhar(px - dx / z, py - dy / z, z); });
  }
  function marcar(x, y, cair) {
    if (!correndo() || !arte) return;
    if (!marca) {
      $('[data-mapa-confirmar]').disabled = false; op.teclas('↑', '↓', '←', '→', '-', '=', 'enter');
      $('.mapa-dica').textContent = 'Clique de novo para mudar a marca.';
    }
    marca = { x: limitar(Math.round(x), 0, LARGURA - 1), y: limitar(Math.round(y), 0, ALTURA - 1) };
    if (cair) animar('marca', 160, t => { queda = 1 - t * t; desenharMundo(); }); else desenharMundo();
  }
  function ligarMapa() {
    let arrasto = null, ultimaRoda = 0;
    // A câmera escala a tela: o ponteiro vira pixel do canvas por proporção.
    const ponto = e => { const r = mundo.getBoundingClientRect(); return [(e.clientX - r.left) * mundo.clientWidth / r.width, (e.clientY - r.top) * mundo.clientHeight / r.height]; };
    mundo.onpointerdown = e => {
      if (!e.isPrimary || e.button || !arte) return;
      movimentos.get('mundo')?.();
      const [x, y] = ponto(e); arrasto = { x, y, cx, cy, moveu: false }; mundo.setPointerCapture(e.pointerId);
    };
    mundo.onpointermove = e => {
      if (!arrasto || !e.isPrimary) return;
      const [x, y] = ponto(e), dx = x - arrasto.x, dy = y - arrasto.y;
      if (!arrasto.moveu && Math.hypot(dx, dy) < 6) return;
      arrasto.moveu = true; mundo.classList.add('mapa-arrasta');
      olhar(arrasto.cx - dx / zoom, arrasto.cy - dy / zoom);
    };
    mundo.onpointerup = e => {
      if (!arrasto || !e.isPrimary) return;
      const [x, y] = ponto(e);
      if (!arrasto.moveu) marcar(cx + (x - mundo.clientWidth / 2) / zoom, cy + (y - altura() / 2) / zoom, true);
      arrasto = null; mundo.classList.remove('mapa-arrasta');
    };
    mundo.onpointercancel = () => { arrasto = null; mundo.classList.remove('mapa-arrasta'); };
    mundo.addEventListener('wheel', e => {
      e.preventDefault();
      if (arrasto || e.timeStamp - ultimaRoda < 90 || !e.deltaY) return; // touchpad manda dezenas de eventos por gesto
      ultimaRoda = e.timeStamp; mudarZoom(e.deltaY < 0 ? 1 : -1, ...ponto(e));
    }, { passive: false });
  }

  function apertar(e) {
    if (!partida || !arte || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); return mudarZoom(e.key === '-' ? -1 : 1); }
    if (e.key === 'Enter') {
      if (e.repeat) return e.preventDefault();
      // Botão com foco já responde ao Enter sozinho.
      if (e.target.closest?.('button,a,input,textarea')) return;
      e.preventDefault();
      return partida.respondida ? seguir() : marca && responder();
    }
    const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!s || !correndo()) return;
    e.preventDefault(); movimentos.get('mundo')?.();
    const m = marca ?? { x: cx, y: cy }, passo = Math.max(1, 12 / zoom);
    marcar(m.x + s[0] * passo, m.y + s[1] * passo);
    const longe = (a, c, lado) => Math.abs(a - c) * zoom > lado * .4;
    if (longe(marca.x, cx, mundo.clientWidth) || longe(marca.y, cy, mundo.clientHeight)) olhar(marca.x, marca.y);
  }
  function clicar(e) {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if ('mapaConfirmar' in d) responder(); else if ('mapaSeguir' in d) seguir(); else if (d.mapaZoom) mudarZoom(+d.mapaZoom);
  }

  // ---------- partida ----------
  function listarPalpites() {
    const l = partida.palpites, n = l.length + (partida.acabou ? 0 : 1);
    $('.mapa-vez').textContent = n;
    $('.mapa-palpites').innerHTML = l.map((u, i) => `<li><em>${i + 1}</em><svg viewBox="0 0 20 20" style="rotate:${u.graus}deg" aria-hidden="true"><path d="M2 8h8V3l8 7-8 7v-5H2z"/></svg><b>${u.sqm.toLocaleString("pt-BR")} sqm</b> ${u.rumo}</li>`).join('');
  }
  function mostrarTempo() {
    if (partida.palpites) return;
    const parte = limitar(resta / partida.tempo, 0, 1);
    $('.tempo i').style.transform = `scaleX(${parte})`;
    const seg = Math.max(0, Math.ceil(resta / 1000));
    $('.mapa-seg').textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
    $('.mapa-jogo').classList.toggle('acabando', parte <= .25);
    op.luz(parte);
  }
  function rodada(atraso) {
    limpar(); partida.proxima();
    const p = partida, dia = p.palpites;
    resta = p.tempo ?? 1; marca = null; queda = linha = chegada = 0; zoomPerto = alvoPerto = 0;
    npc = Object.assign(new Image(), { onload: desenharMundo, src: p.lugar.img });
    op.estado('');
    em.innerHTML = `<div class="rodada mapa-jogo"><header class="topo">${dia ? `<h2 class="mapa-titulo">Lugar do dia</h2><span class="direita">Palpite <b class="mapa-vez"></b> de ${p.total}</span>` : `<span class="credito">Crédito <b class="mapa-seg"></b></span><span>Lugar <b>${p.rodada}</b> de ${p.total}</span><span class="direita">Pontos <b class="mapa-pontos">${p.pontos}</b></span>`}<button class="sair" data-sair>Sair</button></header>
      <div class="tempo ${dia ? 'mapa-risco' : ''}"><i></i></div>
      <section class="mapa-pista ${dia ? 'mapa-dia' : ''}"><h2>Você está aqui</h2><canvas class="mapa-perto" role="img" aria-label="O mapa abrindo em volta de você"></canvas>
        <p class="mapa-dica">Que lugar é esse? Marque no mapa.</p>${dia ? '<ol class="mapa-palpites"></ol>' : ''}<button class="b mapa-confirmar" data-mapa-confirmar disabled>Confirmar <kbd>Enter</kbd></button></section>
      <div class="mapa-mundo"><canvas tabindex="0" role="application" aria-label="Mapa do mundo. Setas movem a marca, mais e menos mudam o zoom, Enter confirma."></canvas>
        <div class="mapa-zoom"><button class="b" data-mapa-zoom="1" aria-label="Aproximar">+</button><button class="b" data-mapa-zoom="-1" aria-label="Afastar">−</button></div></div></div>`;
    mundo = $('.mapa-mundo canvas'); perto = $('.mapa-perto'); ligarMapa();
    olhar(LARGURA / 2, ALTURA / 2, inteiro()); abrirPerto(dia ? PASSOS_DIA[dia.length] : 1, true); mostrarTempo(); if (dia) listarPalpites();
    op.teclas('↑', '↓', '←', '→', '-', '=');
    mundo.focus({ preventScroll: true });
    op.avisar(dia ? 'Lugar do dia. Onde você está?' : `Lugar ${p.rodada} de ${p.total}. Onde você está?`);
    vigia = new ResizeObserver(ajustar); vigia.observe(mundo); vigia.observe(perto);
    if (dia) return;
    espera = setTimeout(() => {
      let antes = performance.now();
      relogio = setInterval(() => {
        const agora = performance.now();
        if (!document.hidden) resta -= Math.min(agora - antes, 1000);
        antes = agora;
        if (resta <= 0) return responder();
        mostrarTempo();
        // Termina de abrir com 60% do tempo; o resto é para procurar.
        const n = Math.min(PASSOS_MAPA, 1 + Math.floor((1 - resta / p.tempo) / .6 * PASSOS_MAPA));
        if (n !== passos) abrirPerto(n);
      }, 100);
    }, atraso);
  }
  let menor = 0;
  function ajustar() {
    if (!partida || !arte || !mundo.clientWidth) return;
    // Quem estava vendo o mundo inteiro continua vendo, no tamanho novo.
    if (partida.respondida) { if (!movimentos.has('mundo')) olhar(...enquadrar()); }
    else olhar(cx, cy, zoom <= menor + .001 ? inteiro() : Math.max(zoom, inteiro()));
    menor = inteiro(); abrirPerto(passos, true);
  }
  // Marca e resposta juntas, com espaço em cima para o NPC.
  function enquadrar() {
    const { lugar } = partida, m = marca ?? lugar, w = mundo.clientWidth, h = altura(), topo = 180, borda = 40;
    const livre = Math.min((w - 2 * 90) / Math.max(1, Math.abs(m.x - lugar.x)), (h - topo - borda) / Math.max(1, Math.abs(m.y - lugar.y)));
    const z = livre >= 1 ? Math.min(3, Math.floor(livre)) : livre;
    return [(m.x + lugar.x) / 2, (m.y + lugar.y) / 2 - (topo - borda) / 2 / z, z];
  }
  function responder() {
    if (!correndo()) return;
    const p = partida, dia = p.palpites, acabou = resta <= 0, r = dia ? p.jogar([marca.x, marca.y]) : p.responder(marca, Math.max(0, resta) / p.tempo);
    if (dia) {
      listarPalpites();
      if (!p.acabou) {
        movimentos.get('marca')?.(); marca = null; $('[data-mapa-confirmar]').disabled = true;
        $('.mapa-dica').textContent = 'Siga a seta a partir do seu palpite.'; op.avisar(`É ${r.sqm} sqm para o ${r.rumo} do seu palpite.`);
        op.teclas('↑', '↓', '←', '→', '-', '='); abrirPerto(PASSOS_DIA[dia.length]); desenharMundo(); return mundo.focus({ preventScroll: true });
      }
      r.acertou = p.acertou;
    }
    clearInterval(relogio); clearTimeout(espera); respondeuEm = performance.now();
    movimentos.get('mundo')?.(); movimentos.get('marca')?.();
    resta = Math.max(0, resta); mostrarTempo(); $('.mapa-jogo').classList.remove('acabando');
    op.luz(1); op.estado(r.acertou ? 'certo' : 'errou'); op.teclas('enter');
    const { lugar } = p, naMosca = r.sqm !== null && r.sqm <= 20;
    const frase = r.sqm === null ? 'O crédito acabou antes da marca.' : `${acabou ? 'O crédito acabou. ' : ''}${naMosca ? 'Na mosca:' : acabou ? 'Sua marca ficou' : 'Você marcou'} a ${r.sqm.toLocaleString("pt-BR")} sqm dali.`;
    const titulo = `${r.acertou ? '' : 'Era '}${lugar.cidade}`;
    if (!dia) $('.mapa-pontos').textContent = p.pontos;
    $('.mapa-confirmar').remove(); $('.mapa-pista h2').textContent = 'Era aqui';
    $('.mapa-dica').textContent = `Quem fica nesse lugar é ${lugar.npc}.`;
    $('.mapa-jogo').insertAdjacentHTML('beforeend', `<div class="veredito mapa-faixa ${r.acertou ? 'sim' : ''}"><div><h2>${titulo}</h2><p>${frase}</p></div>
      <div class="fim">${dia ? '' : `<span class="ganho">${r.ganho ? `+${r.ganho}` : 0}</span>`}<button class="b" data-mapa-seguir>${p.acabou ? 'Ver resultado' : 'Próximo'} <kbd>Enter</kbd></button></div></div>`);
    op.avisar(`${titulo}, perto de ${lugar.npc}. ${frase}${dia ? '' : ` ${r.ganho} pontos.`}`);
    $('[data-mapa-seguir]').focus({ preventScroll: true });
    abrirPerto(PASSOS_MAPA);
    // A faixa mudou o meio útil: compensa para a vista sair de onde estava, sem salto.
    const x0 = cx, y0 = cy - (mundo.clientHeight - altura()) / 2 / zoom, z0 = zoom, [x1, y1, z1] = enquadrar();
    animar('mundo', 1350, t => {
      const e = suave(trecho(t, 0, .6)), z = z0 * (z1 / z0) ** e, k = Math.abs(z1 - z0) < .001 ? e : (1 / z - 1 / z0) / (1 / z1 - 1 / z0);
      linha = suave(trecho(t, .4, .8)); chegada = trecho(t, .76, 1);
      olhar(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, e === 1 ? z1 : z);
    });
  }
  function seguir() {
    // O mesmo Enter ou clique que confirmou não pode pular a revelação.
    if (!partida?.respondida || performance.now() - respondeuEm < 450) return;
    if (!partida.acabou) return rodada(0);
    const p = partida, { aoAcabar } = op; parar(); aoAcabar(p);
  }

  function limpar() {
    clearInterval(relogio); clearTimeout(espera); vigia?.disconnect();
    movimentos.forEach(m => m.cancelar()); movimentos.clear();
  }
  function parar() {
    limpar(); partida = null;
    document.removeEventListener('keydown', apertar); em?.removeEventListener('click', clicar);
  }
  function comecar(onde, opcoes) {
    parar(); em = onde; op = opcoes;
    const p = partida = op.partida ?? criarPartidaMapa(op.nivel), pedido = performance.now();
    document.addEventListener('keydown', apertar); em.addEventListener('click', clicar);
    const pronto = () => { if (partida === p) { menor = 0; rodada(Math.max(0, (op.atraso ?? 0) - (performance.now() - pedido))); } };
    if (arte) return pronto();
    em.innerHTML = '<div class="mapa-carga"><p>Abrindo o mapa…</p><button class="b" data-sair>Sair</button></div>';
    const i = new Image();
    i.onload = () => { arte = i; pronto(); };
    i.onerror = () => { if (partida === p) { $('.mapa-carga p').textContent = 'O mapa não carregou. Saia e tente de novo.'; op.avisar('O mapa não carregou.'); } };
    i.src = 'mundo.png';
  }
  return { comecar, parar };
})();
