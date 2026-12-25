// Os desafios do dia dentro do monitor. Regras em diarios-regras.js; o Lugar usa a tela de mapa.js. Quem abre e fecha é tela.js.
const JogoDiario = (() => {
  const RESUMO = { monstro: 'Oito chutes para achar o monstro.', lugar: 'Um pedaço de mapa. Onde fica?', grupos: 'Dezesseis itens, quatro grupos.', fila: 'Seis para pôr em ordem.', reliquia: 'Qual peça é essa? Seis chutes.', bau: 'Junte por tipo e por evento.', tempo: 'O que chegou primeiro?', prova: 'Cinco perguntas. Passa com três.' };
  const CURTO = { monstro: 'Monstro', lugar: 'Lugar', grupos: 'Grupos', fila: 'Fila', reliquia: 'Relíquia', bau: 'Baú', tempo: 'Tempo', prova: 'Prova' };
  const NIVEIS = ['Trivial', 'Fácil', 'Médio', 'Difícil', 'Chefe'], COLUNAS = ['Família', 'Vida', 'Experiência', 'Fraqueza', 'Dificuldade'];
  const num = n => n.toLocaleString('pt-BR'), falado = { igual: 'igual', perto: 'perto', nao: 'diferente' };
  const item = id => p.acervo.find(i => i.id === id);
  let em, op, p, tipos;
  const $ = s => em.querySelector(s), $$ = s => [...em.querySelectorAll(s)];
  const figura = src => `<span class="fig" data-src="${src}"></span>`;
  // As imagens entram depois do HTML, quando já se sabe o tamanho da casa.
  function pintarFiguras() { for (const e of $$('.fig:empty')) op.por(e, e.dataset.src, e.clientWidth, e.clientHeight, false, e.closest('.carta:not(.largo .carta)') ? 8 : 3); }
  // Só segue se o jogador ainda estiver nesta partida.
  function depois(ms, f) { const daqui = p; setTimeout(() => { if (p === daqui && $('.dia')) f(); }, op.mov ? ms : Math.min(ms, 900)); }
  const moldura = (lado, corpo) => { em.innerHTML = `<div class="dia dia-${p.forma}"><header><h2>${Diarios.NOMES[p.tipo]}</h2><span class="lado">${lado}</span><button class="sair" data-sair>Sair</button></header>${corpo}</div>`; pintarFiguras(); };

  // ---------- jornal ----------
  const feitos = () => Diarios.TIPOS.map(t => Diarios.abrir(t)).filter(x => x.acabou).length;
  const falta = () => {
    const a = new Date(), s = Math.max(0, Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1) - a) / 1000));
    return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
  };
  function jornal() {
    const dias = Diarios.seguidos(), hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<div class="jornal"><div class="cabo"><span>Edição nº ${Diarios.edicao()}</span><span>${hoje}</span><span>${dias ? `${dias} ${dias === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Comece sua sequência'}</span></div>
      <h2>Diário do Aventureiro</h2>${materias(Diarios.TIPOS.slice(0, 4))}
      <h3 class="caderno-rubi">Caderno Rubinot</h3>${materias(Diarios.RUBINOT)}<p class="prox">Cada um só pode ser jogado uma vez. Próxima edição em <b class="relogio">${falta()}</b></p>${Rede.ligada ? '<section class="placar-dia"></section>' : ''}${seusNumeros()}</div>`;
  }
  function materias(tipos) {
    return `<div class="materias">${tipos.map(t => {
        const x = Diarios.abrir(t), n = x.jogadas.length;
        return `<article><h3>${CURTO[t]}</h3><p>${RESUMO[t]}</p><button data-dia="${t}" class="${x.acabou ? x.acertou ? 'carimbo' : 'carimbo nao' : ''}">${x.acabou ? x.acertou ? 'Conseguiu' : 'Não foi' : n ? 'Continuar' : 'Jogar'}</button></article>`;
      }).join('')}</div>`;
  }
  function seusNumeros() {
    const l = Diarios.TIPOS.map(t => [t, Diarios.numeros(t)]); if (!l.some(([, s]) => s.jogos)) return '';
    return `<section class="numeros"><h3>Seus números</h3><div>${l.map(([t, s]) => {
      const grupos = ['grupos', 'bau', 'prova'].includes(t), maior = Math.max(1, ...s.vezes), nome = n => grupos ? n : n + 1;
      return `<article><h4>${CURTO[t]}</h4>${s.jogos ? `<p>Acertou ${s.vitorias} de ${s.jogos} (${Math.round(100 * s.vitorias / s.jogos)}%)</p><p>Sequência ${s.seguidas}, recorde ${s.melhor}</p>
        <div class="barras" role="img" aria-label="${grupos ? 'Vitórias por número de erros' : 'Vitórias por tentativa'}: ${s.vezes.map((v, n) => `${nome(n)}, ${v}`).join('; ')}">${s.vezes.map((v, n) => `<span class="${v ? '' : 'zero'}"><u>${v || ''}</u><i style="height:${Math.round(44 * v / maior)}px"></i>${nome(n)}</span>`).join('')}</div><small>${grupos ? 'erros até acertar' : 'tentativa em que acertou'}</small>` : '<p>Ainda não jogou.</p>'}</article>`;
    }).join('')}</div></section>`;
  }
  // Placar de hoje, no pé do jornal. O nome entra por textContent: foi outra pessoa que escreveu.
  async function placarDoDia(onde, enviar) {
    const em = onde.querySelector('.placar-dia'); if (!em) return;
    const nome = Preferencias.ler().apelido, assinar = !nome && feitos() ? '<form><input maxlength="20" autocomplete="nickname" aria-label="Seu nome" placeholder="Seu nome"><button>Entrar no placar</button></form>' : '';
    em.innerHTML = `<h3>Placar de hoje</h3><ol></ol><p role="status">Buscando o placar.</p>${assinar}`;
    const f = em.querySelector('form'); if (f) f.onsubmit = async e => {
      e.preventDefault(); const n = f.firstChild.value.trim(); if (!n) return f.firstChild.focus();
      Preferencias.salvar({ apelido: n }); await enviar(); placarDoDia(onde, enviar);
    };
    let l, aviso; try { l = await Rede.listarDia(Util.hoje()); aviso = l.length ? '' : 'Ninguém terminou nada hoje ainda.'; } catch { l = []; aviso = 'Sem conexão com o placar agora.'; }
    if (!em.isConnected) return;
    em.querySelector('p').textContent = aviso;
    em.querySelector('ol').replaceChildren(...l.map(r => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = r.apelido; s.textContent = r.pontos; li.append(b, s); return li; }));
  }

  // ---------- monstro ----------
  const semAcento = Util.limpar;
  // Campo com a lista de nomes embaixo, usado no Monstro e na Relíquia.
  const formulario = rotulo => `<form class="chute"><input id="chute" role="combobox" aria-expanded="false" aria-controls="nomes" aria-label="${rotulo}" placeholder="${rotulo}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="b">Chutar</button><ul id="nomes" role="listbox" hidden></ul></form>`;
  function ligarCampo(todos, limite, vazio, chutar) {
    const campo = $('#chute'), lista = $('#nomes');
    let achados = [], qual = 0;
    function mostrar() {
      lista.hidden = !achados.length; campo.setAttribute('aria-expanded', !!achados.length);
      lista.innerHTML = achados.map((c, i) => `<li role="option" id="nome-${i}" aria-selected="${i === qual}" data-n="${i}">${figura(c.img)}${c.nome}</li>`).join('');
      if (achados.length) campo.setAttribute('aria-activedescendant', `nome-${qual}`); else campo.removeAttribute('aria-activedescendant');
      lista.children[qual]?.scrollIntoView({ block: 'nearest' }); pintarFiguras();
    }
    function procurar() {
      const t = semAcento(campo.value), livres = todos.filter(c => !p.chutes.some(x => x.c === c)); qual = 0;
      const comeca = c => semAcento(c.nome).startsWith(t) ? 0 : 1;
      achados = !t ? [] : livres.filter(c => ` ${semAcento(c.nome)}`.includes(` ${t}`)).sort((a, b) => comeca(a) - comeca(b) || a.nome.length - b.nome.length);
      // Escreveu quase certo: vale a mesma folga dos outros jogos.
      if (t && !achados.length) achados = livres.filter(c => conferirNome(t, { ...c, iguais: [] }, todos) !== 'errado');
      achados = achados.slice(0, limite); mostrar();
    }
    function tentar(c) {
      if (!c) { op.avisar(vazio); return campo.focus(); }
      const r = p.jogar(c.id); if (!r) return;
      campo.value = ''; achados = []; mostrar(); chutar(r);
      if (!p.acabou) return campo.focus({ preventScroll: true });
      campo.disabled = $('.chute .b').disabled = true; op.estado(p.acertou ? 'certo' : 'errou'); depois(2600, fim);
    }
    campo.oninput = procurar;
    campo.onkeydown = e => {
      const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (passo && achados.length) { e.preventDefault(); qual = (qual + passo + achados.length) % achados.length; mostrar(); }
    };
    // O clique tira o foco do campo antes de chegar: pointerdown segura o foco. No toque ele fica livre, para a lista rolar.
    lista.onpointerdown = e => { if (e.pointerType === 'mouse') e.preventDefault(); };
    lista.onclick = e => { const li = e.target.closest('li'); if (li) tentar(achados[li.dataset.n]); };
    $('.chute').onsubmit = e => { e.preventDefault(); tentar(achados[qual]); };
    campo.focus({ preventScroll: true });
  }
  function linhaDoChute({ c, colunas }) {
    const [xp, fraco, nivel] = FICHAS[c.id], textos = [tipos[c.tipo], num(c.vida), num(xp), fraco.join(', ') || 'Nenhuma', NIVEIS[nivel]];
    return `<div class="lin" role="row"><span class="quem" role="cell">${figura(c.img)}<b>${c.nome}</b></span>${colunas.map((k, i) => `<span class="${k.nota}" role="cell"><b>${textos[i]}</b>${k.seta ? `<i aria-hidden="true">${k.seta > 0 ? '▲' : '▼'}</i>` : ''}<span class="oculto">${falado[k.nota]}${k.seta ? k.seta > 0 ? ', o certo é maior' : ', o certo é menor' : ''}</span></span>`).join('')}</div>`;
  }
  function telaMonstro() {
    moldura('', `${formulario('Nome do monstro, em inglês')}
      <div class="quadro" role="table" aria-label="Seus chutes"><div class="cab" role="row"><span role="columnheader">Chute</span>${COLUNAS.map(c => `<span role="columnheader">${c}</span>`).join('')}</div><div class="linhas" role="rowgroup"></div></div>
      <p class="leg"><i class="igual"></i>igual<i class="perto"></i>perto<i class="nao"></i>diferente<b>▲</b>o certo é maior<b>▼</b>o certo é menor</p>`);
    const linhas = $('.linhas');
    const contar = () => { $('.lado').textContent = `Chute ${p.chutes.length + (p.acabou ? 0 : 1)} de 8`; };
    const vazias = () => { linhas.querySelectorAll('.vazia').forEach(e => e.remove()); linhas.insertAdjacentHTML('beforeend', `<div class="lin vazia" aria-hidden="true">${'<span></span>'.repeat(6)}</div>`.repeat(8 - p.chutes.length)); };
    linhas.innerHTML = p.chutes.map(linhaDoChute).join(''); vazias(); contar(); pintarFiguras();
    ligarCampo(CRIATURAS, 5, 'Escolha um monstro da lista.', r => {
      linhas.querySelector('.vazia').insertAdjacentHTML('beforebegin', linhaDoChute(r)); linhas.children[p.chutes.length - 1].classList.add('nova'); vazias(); contar(); pintarFiguras();
      op.avisar(`${r.c.nome}. ${COLUNAS.map((n, i) => `${n}: ${falado[r.colunas[i].nota]}${r.colunas[i].seta ? r.colunas[i].seta > 0 ? ', o certo é maior' : ', o certo é menor' : ''}`).join('. ')}.`);
    });
  }

  // ---------- relíquia ----------
  function telaReliquia() {
    moldura('', `<div class="achado"><div class="nicho"></div><div class="pista">${formulario('Nome em inglês')}<ul class="dicas" aria-live="polite"></ul><ol class="tentou" aria-label="Seus chutes"></ol></div></div>`);
    const nicho = $('.nicho'), outfit = p.certo.tipo === 'outfit';
    function desenhar() {
      const n = p.chutes.length;
      $('.lado').textContent = `Chute ${n + (p.acabou ? 0 : 1)} de 6`;
      // A cada erro, a relíquia acende mais cores e o outfit fica mais nítido.
      op.retrato(nicho, p.certo.img, p.acabou ? 1 : n / 5, !p.acabou && !outfit);
      $('.dicas').innerHTML = n ? p.dicas.map(([a, b]) => `<li><b>${a}</b> ${b ?? op.tiposRubinot[p.certo.tipo]}</li>`).join('') : `<li>${outfit ? 'É um outfit do RubinOT. Cada erro deixa a imagem mais nítida e solta uma dica.' : 'É uma relíquia do RubinOT. Cada erro acende mais cores e solta uma dica.'}</li>`;
      $('.tentou').innerHTML = p.chutes.map(({ c, nota }) => `<li class="${nota}">${figura(c.img)}<b>${c.nome}</b><span>${{ igual: 'é essa', perto: 'mesmo tipo', nao: 'outro tipo' }[nota]}</span></li>`).join('');
      pintarFiguras();
    }
    desenhar();
    ligarCampo(p.lista, 60, 'Escolha um nome da lista.', r => { desenhar(); op.avisar(`${r.c.nome}: ${{ igual: 'é essa', perto: 'mesmo tipo', nao: 'outro tipo' }[r.nota]}.`); });
  }

  // ---------- prova ----------
  function telaProva() {
    const n = p.respostas.length, q = p.certo[n];
    moldura(`Pergunta ${n + 1} de 5`, `<div class="questao">${q.img ? figura(q.img) : ''}<h3>${q.pergunta}</h3></div>
      <div class="opcoes-prova">${q.opcoes.map((o, i) => `<button data-n="${i}"><kbd>${i + 1}</kbd>${o}</button>`).join('')}</div>
      <div class="pe"><p aria-live="polite">Só vale a primeira resposta.</p><button class="b" data-seguir hidden>${n === 4 ? 'Ver a nota' : 'Próxima'}</button></div>`);
    const botoes = $$('.opcoes-prova button');
    $('.opcoes-prova').onclick = e => {
      const b = e.target.closest('button'), r = b && p.respostas.length === n && p.jogar(q.opcoes[b.dataset.n]); if (!r) return;
      botoes.forEach((x, i) => { x.disabled = true; if (q.opcoes[i] === q.nome) x.classList.add('igual'); }); if (!r.certa) b.classList.add('errada');
      op.estado(r.certa ? 'certo' : 'errou');
      $('.pe p').textContent = `${r.certa ? 'Certo.' : `Era ${q.nome}.`} ${q.dica}`; const s = $('[data-seguir]'); s.hidden = false; s.focus({ preventScroll: true });
    };
    $('[data-seguir]').onclick = () => { op.estado(''); if (p.acabou) fim(); else telaProva(); };
    // As teclas 1 a 4 valem enquanto o foco estiver na prova.
    $('.dia').onkeydown = e => botoes[+e.key - 1]?.click();
    botoes[0].focus({ preventScroll: true });
  }

  // ---------- grupos ----------
  function telaGrupos() {
    let mesa = p.mesa, marcados = [];
    const achado = id => p.achados.some(g => p.certo[g].ids.includes(id));
    const faixa = g => `<div class="bloco g${g}"><b>${p.certo[g].nome}</b><span>${p.certo[g].ids.map(id => figura(item(id).img)).join('')}</span></div>`;
    function desenhar(dica = 'Escolha 4 que tenham algo em comum.') {
      const chances = 4 - p.erros;
      moldura(`Chances <span class="bolas" role="img" aria-label="${chances} de 4">${[0, 1, 2, 3].map(i => `<u class="${i < chances ? '' : 'x'}"></u>`).join('')}</span>`, `<div class="blocos">${p.achados.map(faixa).join('')}
        <div class="grade">${mesa.filter(id => !achado(id)).map(id => `<button data-id="${id}" aria-pressed="${marcados.includes(id)}">${figura(item(id).img)}<b>${item(id).nome}</b></button>`).join('')}</div></div>
        <div class="pe"><button class="b claro" data-misturar>Misturar</button><p aria-live="polite">${dica}</p><button class="b" data-conferir></button></div>`);
      $('.dia').onclick = clicar; botoes();
    }
    function botoes() {
      $$('.grade button').forEach(b => b.setAttribute('aria-pressed', marcados.includes(+b.dataset.id)));
      const b = $('[data-conferir]'); b.textContent = `Conferir ${marcados.length}/4`; b.disabled = marcados.length !== 4;
    }
    const clicar = e => {
      const b = e.target.closest('button'); if (!b || p.acabou) return;
      if (b.dataset.id) { const id = +b.dataset.id; marcados = marcados.includes(id) ? marcados.filter(x => x !== id) : marcados.length < 4 ? [...marcados, id] : marcados; return botoes(); }
      if ('misturar' in b.dataset) { mesa = Util.embaralhar(mesa); desenhar(); return $('[data-misturar]').focus({ preventScroll: true }); }
      if (!('conferir' in b.dataset)) return;
      const r = p.jogar(marcados);
      if (!r) { $('.pe p').textContent = 'Essa combinação você já tentou.'; return; }
      if (r.grupo >= 0) { marcados = []; desenhar('Achou um grupo!'); $$('.bloco').at(-1).classList.add('nova'); }
      else { desenhar(r.faltaUm ? 'Quase: só um não é desse grupo.' : 'Não é um grupo.'); $$('.grade [aria-pressed=true]').forEach(x => x.classList.add('assenta')); }
      if (p.acabou) { op.estado(p.acertou ? 'certo' : 'errou'); $$('.pe .b').forEach(x => { x.disabled = true; }); return depois(1500, fim); }
      $('.grade button').focus({ preventScroll: true });
    };
    desenhar();
  }

  // ---------- fila ----------
  function telaFila() {
    const { pergunta } = p, de = id => pergunta.lista.find(c => c.id === id);
    let ordem = [...p.ordem], escolhido = null;
    const preso = i => p.presos.includes(i);
    function desenhar(dica = p.tentativas ? 'Os verdes já estão certos e não se mexem mais.' : 'Arraste um em cima do outro, ou clique em dois, para trocar.') {
      moldura(p.acabou ? '' : `Tentativa ${p.tentativas + 1} de 4`, `<p class="ped">${pergunta.pedido ?? `Do que tem <b>${pergunta.menos}</b> para o que tem <b>${pergunta.mais}</b>`}</p>
        <div class="fila">${ordem.map((id, i) => `<button data-i="${i}" class="${preso(i) ? 'ok' : ''}" ${preso(i) || p.acabou ? 'disabled' : ''} aria-pressed="false"><em>${i + 1}</em>${figura(de(id).img)}<b>${de(id).nome}</b><small>${preso(i) ? 'no lugar' : 'trocar'}</small></button>`).join('')}</div>
        <div class="regua" aria-hidden="true"><span>${pergunta.regua?.[0] ?? 'menos'}</span><i></i><span>${pergunta.regua?.[1] ?? 'mais'}</span></div>
        <div class="pe"><p aria-live="polite">${dica}</p><button class="b" data-conferir ${p.acabou ? 'disabled' : ''}>Conferir</button></div>`);
      $('.dia').onclick = e => { if (e.target.closest('[data-conferir]')) conferir(); };
      $$('.fila button:not(:disabled)').forEach(ligar);
    }
    function trocar(a, b) {
      [ordem[a], ordem[b]] = [ordem[b], ordem[a]]; escolhido = null; desenhar();
      $(`[data-i="${b}"]`).focus({ preventScroll: true }); op.avisar(`${de(ordem[b]).nome} foi para o lugar ${b + 1}.`);
    }
    function escolher(i) {
      if (escolhido !== null && escolhido !== i) return trocar(escolhido, i);
      escolhido = escolhido === i ? null : i;
      $$('.fila button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === escolhido));
    }
    function ligar(b) {
      let ini = null, arrastou = false;
      const alvo = e => document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.fila button')).find(x => x && x !== b && !x.disabled);
      const soltar = () => { ini = null; b.classList.remove('pega'); b.style.translate = ''; $$('.mira').forEach(x => x.classList.remove('mira')); };
      b.onpointerdown = e => { if (e.isPrimary && !e.button) { ini = e; arrastou = false; b.setPointerCapture(e.pointerId); } };
      b.onpointermove = e => {
        if (!ini) return;
        const dx = e.clientX - ini.clientX, dy = e.clientY - ini.clientY; if (!arrastou && Math.hypot(dx, dy) < 6) return;
        // A câmera escala o cenário e desescala a tela: o ponteiro já está nos pixels daqui.
        arrastou = true; b.classList.add('pega'); b.style.translate = `${dx}px ${dy}px`;
        $$('.mira').forEach(x => x.classList.remove('mira')); alvo(e)?.classList.add('mira');
      };
      b.onpointerup = e => { const a = arrastou && alvo(e); soltar(); if (a) trocar(+b.dataset.i, +a.dataset.i); };
      b.onpointercancel = soltar;
      b.onclick = () => { if (arrastou) { arrastou = false; return; } escolher(+b.dataset.i); };
      b.onkeydown = e => {
        const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!passo) return;
        e.preventDefault(); let i = +b.dataset.i + passo; while (preso(i)) i += passo;
        if (i >= 0 && i < 6) trocar(+b.dataset.i, i);
      };
    }
    function conferir() {
      const r = p.jogar(ordem);
      if (!r) { $('.pe p').textContent = 'Igual à última. Mude alguma coisa antes.'; return; }
      escolhido = null; const n = p.presos.length;
      desenhar(p.acertou ? 'Tudo no lugar!' : `${n === 0 ? 'Nenhum' : n} no lugar. ${p.acabou ? '' : 'Arrume os outros.'}`);
      if (p.acabou) { op.estado(p.acertou ? 'certo' : 'errou'); return depois(1800, fim); }
      $('.fila button:not(:disabled)').focus({ preventScroll: true });
    }
    desenhar();
  }

  // ---------- fim ----------
  function resposta() {
    const c = p.certo;
    if (p.tipo === 'monstro') return { titulo: c.nome, arte: figura(c.img), nota: c.dica };
    if (p.tipo === 'lugar') return { titulo: c.cidade, arte: figura(c.img), nota: `Quem fica ali é ${c.npc}.` };
    if (p.tipo === 'reliquia') return { titulo: c.nome, arte: figura(c.img), nota: c.dica };
    if (p.tipo === 'prova') return { titulo: p.acertou ? 'Passou na prova' : 'Reprovado', arte: `<ol class="gabarito">${c.map((q, n) => `<li class="${p.respostas[n] === q.nome ? 'ok' : ''}"><span>${q.pergunta}</span><b>${q.nome}</b></li>`).join('')}</ol>` };
    if (p.forma === 'grupos') return { titulo: p.acertou ? 'Tudo separado' : 'Os grupos eram', arte: c.map((g, n) => `<div class="bloco g${n}"><b>${g.nome}</b><span>${g.ids.map(id => figura(item(id).img)).join('')}</span></div>`).join('') };
    return { titulo: p.acertou ? 'Fila certa' : 'A ordem era', arte: c.map((x, n) => `<div class="vez"><em>${n + 1}</em>${figura(x.img)}<b>${x.nome}</b><span>${p.pergunta.mostrar?.(x) ?? `${num(p.pergunta.valor(x))} ${p.pergunta.unidade}`}</span></div>`).join('') };
  }
  function fim() {
    op.enviar?.();
    const r = resposta(), aqui = Diarios.TIPOS.indexOf(p.tipo), outro = [...Diarios.TIPOS.slice(aqui), ...Diarios.TIPOS.slice(0, aqui)].find(t => !Diarios.abrir(t, p.data).acabou), largo = ['grupos', 'fila', 'prova'].includes(p.forma), texto = `${Diarios.texto(p)}\n${location.protocol.startsWith('http') ? location.origin + location.pathname : 'https://tibiajogos.netlify.app/'}`;
    op.estado('');
    moldura(`Edição nº ${Diarios.edicao(p.data)}`, `<div class="fim-dia ${largo ? 'largo' : ''}"><div class="carta">${r.arte}</div>
      <div class="conta"><h3 class="${r.titulo.length > 11 ? 'longo' : ''}">${!p.acertou && !largo ? 'Era ' : ''}${r.titulo}</h3><p>${p.acertou ? 'Conseguiu' : 'Hoje não deu'}: ${Diarios.placar(p)}.${r.nota ? ` ${r.nota}` : ''}</p>
        <div class="qs" aria-hidden="true">${p.marcas.map(m => `<div>${[...m].map(c => `<i class="${{ v: 'igual', a: 'perto', c: 'nao' }[c] ?? `g${c}`}"></i>`).join('')}</div>`).join('')}</div></div>
      <div class="acoes"><button class="b" data-copiar>Copiar resultado</button>${outro ? `<button class="b claro" data-dia="${outro}">Próximo: ${CURTO[outro]}</button>` : ''}<button class="b claro" data-abre-jornal>${Rede.ligada ? 'Ver placar do dia' : 'Ver o jornal'}</button><p>${outro ? 'Este já foi. Amanhã tem outro.' : 'Os oito de hoje já foram. Amanhã tem mais.'}</p></div></div>`);
    $('[data-copiar]').onclick = e => op.copiar(texto, e.currentTarget);
    $('[data-abre-jornal]').onclick = op.jornal;
    op.avisar(`${Diarios.NOMES[p.tipo]}. ${p.acertou ? 'Conseguiu' : 'Não foi'}. ${r.titulo}.`);
    $('.acoes .b').focus({ preventScroll: true });
  }

  function abrir(onde, tipo, opcoes) {
    em = onde; op = opcoes; tipos = op.tipos; p = Diarios.abrir(tipo);
    if (p.acabou) return fim();
    if (tipo === 'lugar') return op.mapa({ partida: p, aoAcabar: fim });
    ({ monstro: telaMonstro, grupos: telaGrupos, fila: telaFila, reliquia: telaReliquia, prova: telaProva })[p.forma]();
  }
  return { abrir, jornal, placarDoDia, feitos, falta };
})();
