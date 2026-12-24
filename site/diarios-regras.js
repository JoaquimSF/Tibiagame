// Regras dos desafios do dia, sem nada de visual. Usa ITENS, CRIATURAS, LUGARES, FICHAS, LIGACOES e Util de regras.js.
// Só as jogadas ficam guardadas: ao reabrir, a partida é refeita a partir delas, e recarregar a página não dá outra chance.
const Diarios = (() => {
  const { hoje, embaralhar, ler, gravar } = Util;
  const TIPOS = ['monstro', 'lugar', 'grupos', 'fila'], PRIMEIRA = '2026-12-24';
  const dia = data => Date.parse(`${data}T00:00:00Z`) / 864e5;
  const edicao = (data = hoje()) => dia(data) - dia(PRIMEIRA) + 1;

  // Sorteio que depende só do texto: a mesma data dá o mesmo desafio em qualquer aparelho.
  function sorteioFixo(texto) {
    let s = 2166136261;
    for (const c of texto) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Passa pela lista inteira antes de repetir alguém.
  function doDia(lista, sal, data) {
    const n = edicao(data), volta = Math.floor(n / lista.length);
    return embaralhar(lista, sorteioFixo(`${sal}${volta}`))[n - volta * lista.length];
  }

  // O que entrou no acervo depois daquele dia fica de fora: o desafio já publicado não muda.
  const daEpoca = (lista, data) => lista.filter(x => !(x.desde > data));

  // ---------- monstro ----------
  const fraco = c => FICHAS[c.id][1], iguaisNaFicha = (a, b) => a.tipo === b.tipo && a.vida === b.vida && String(FICHAS[a.id]) === String(FICHAS[b.id]);
  function comparar(c, certo) {
    const numero = (a, b) => ({ nota: a === b ? 'igual' : Math.min(a, b) / Math.max(a, b) >= 2 / 3 ? 'perto' : 'nao', seta: Math.sign(b - a) });
    const [xp, f, nivel] = FICHAS[c.id], [xpCerto, fCerto, nivelCerto] = FICHAS[certo.id];
    return [
      { nota: c.tipo === certo.tipo ? 'igual' : 'nao', seta: 0 }, numero(c.vida, certo.vida), numero(xp, xpCerto),
      { nota: String(f) === String(fCerto) ? 'igual' : f.some(x => fCerto.includes(x)) ? 'perto' : 'nao', seta: 0 },
      { nota: nivel === nivelCerto ? 'igual' : 'nao', seta: Math.sign(nivelCerto - nivel) },
    ];
  }
  function monstro(data) {
    // Rabbit e Chicken têm a mesma ficha: a resposta nunca pode ser um monstro com gêmeo.
    const lista = daEpoca(CRIATURAS, data), certo = doDia(lista.filter(c => c.fama <= 2 && !lista.some(o => o !== c && iguaisNaFicha(c, o))), 'monstro', data);
    return {
      certo, total: 8, chutes: [],
      avaliar(id) {
        const c = CRIATURAS.find(x => x.id === id);
        if (!c || this.chutes.some(x => x.c === c)) return null;
        const chute = { c, colunas: comparar(c, certo) }; this.chutes.push(chute);
        return { ...chute, venceu: c === certo, fim: this.chutes.length === 8, marca: chute.colunas.map(k => ({ igual: 'v', perto: 'a', nao: 'c' })[k.nota]).join('') };
      },
    };
  }

  // ---------- lugar ----------
  const RUMOS = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'], NA_MOSCA = 40;
  function lugar(data) {
    const certo = doDia(LUGARES.filter(l => l.facil), 'lugar', data);
    return {
      certo, lugar: certo, total: 6, palpites: [],
      get respondida() { return this.acabou; },
      proxima() {},
      avaliar(p) {
        if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) return null;
        const [x, y] = p, dx = certo.x - x, dy = certo.y - y, sqm = Math.round(Math.hypot(dx, dy)), rumo = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
        const palpite = { x, y, sqm, rumo: RUMOS[rumo], graus: rumo * 45 }; this.palpites.push(palpite);
        return { ...palpite, venceu: sqm <= NA_MOSCA, fim: this.palpites.length === 6, marca: sqm <= NA_MOSCA ? 'v' : sqm <= 300 ? 'a' : 'c' };
      },
    };
  }

  // ---------- grupos ----------
  function grupos(data) {
    const conhecido = new Set(daEpoca(ITENS, data).filter(i => i.fama <= 2).map(i => i.id)), ligacoes = LIGACOES.filter(l => !(l[3] > data) && l[2].filter(id => conhecido.has(id)).length >= 4);
    const sorte = sorteioFixo(`grupos${data}`), do_ = jeito => embaralhar(ligacoes.filter(l => l[0] === jeito), sorte);
    let certo;
    // Cada item serve em um só dos quatro grupos: a solução é única.
    while (!certo) {
      const quatro = [do_('jeito')[0], do_('compra')[0], ...do_('cai').slice(0, 2)];
      const g = quatro.map(l => ({ nome: l[1], ids: embaralhar(l[2].filter(id => conhecido.has(id) && !quatro.some(o => o !== l && o[2].includes(id))), sorte).slice(0, 4) }));
      if (g.every(x => x.ids.length === 4)) certo = g;
    }
    const mesa = embaralhar(certo.flatMap(g => g.ids), sorte), de = id => certo.findIndex(g => g.ids.includes(id));
    return {
      certo, mesa, total: 4, erros: 0, achados: [], feitas: new Set(),
      avaliar(l) {
        if (!Array.isArray(l) || new Set(l).size !== 4 || l.length !== 4 || l.some(id => !mesa.includes(id) || this.achados.includes(de(id)))) return null;
        const chave = String([...l].sort()); if (this.feitas.has(chave)) return null;
        this.feitas.add(chave);
        const de4 = l.map(de), grupo = de4.every(g => g === de4[0]) ? de4[0] : -1;
        if (grupo >= 0) this.achados.push(grupo); else this.erros++;
        return { grupo, faltaUm: grupo < 0 && de4.some(g => de4.filter(x => x === g).length === 3), venceu: this.achados.length === 4, fim: this.erros === 4, marca: de4.join('') };
      },
    };
  }

  // ---------- fila ----------
  const PERGUNTAS = [
    { menos: 'menos vida', mais: 'mais vida', valor: c => c.vida, unidade: 'de vida', lista: CRIATURAS },
    { menos: 'menos experiência', mais: 'mais experiência', valor: c => FICHAS[c.id][0], unidade: 'de exp', lista: CRIATURAS },
    { menos: 'menor preço em NPC', mais: 'maior preço em NPC', valor: i => i.preco ?? 0, unidade: 'gp', lista: ITENS },
  ];
  function fila(data) {
    const n = edicao(data), sorte = sorteioFixo(`fila${data}`), pergunta = PERGUNTAS[((n - 1) % 3 + 3) % 3], { valor } = pergunta;
    const certo = [];
    // Vizinhos com pelo menos 25% de diferença, para não virar cara ou coroa.
    for (const c of embaralhar(daEpoca(pergunta.lista, data).filter(x => x.fama <= 2 && valor(x) > 0), sorte))
      if (certo.length < 6 && certo.every(o => Math.max(valor(c), valor(o)) / Math.min(valor(c), valor(o)) >= 1.25)) certo.push(c);
    certo.sort((a, b) => valor(a) - valor(b));
    const ids = certo.map(c => c.id); let ordem;
    do ordem = embaralhar(ids, sorte); while (ordem.filter((id, i) => id === ids[i]).length > 1);
    return {
      certo, pergunta, ordem, total: 4, presos: [], tentativas: 0,
      avaliar(l) {
        if (!Array.isArray(l) || l.length !== 6 || ids.some(id => !l.includes(id)) || this.presos.some(i => l[i] !== ids[i])) return null;
        if (this.tentativas && String(l) === String(this.ordem)) return null;
        this.tentativas++; this.ordem = [...l]; this.presos = ids.flatMap((id, i) => l[i] === id ? [i] : []);
        return { venceu: this.presos.length === 6, fim: this.tentativas === 4, marca: ids.map((id, i) => l[i] === id ? 'v' : 'c').join('') };
      },
    };
  }

  // ---------- o que fica salvo ----------
  const FAZER = { monstro, lugar, grupos, fila };
  function guardado(data) { const s = ler('diarios'); return s && s.data === data && s.jogadas && typeof s.jogadas === 'object' ? s.jogadas : {}; }
  function guardar(p) {
    // Quem virou a meia-noite jogando não apaga o que já começou no dia novo.
    if (ler('diarios')?.data > p.data) return;
    gravar('diarios', { data: p.data, jogadas: { ...guardado(p.data), [p.tipo]: p.jogadas } });
  }
  function abrir(tipo, data = hoje()) {
    const p = Object.assign(FAZER[tipo](data), { tipo, data, jogadas: [], marcas: [], acabou: false, acertou: false });
    // Object.assign lê o getter uma vez só; aqui ele volta a acompanhar a partida.
    if (tipo === 'lugar') Object.defineProperty(p, 'respondida', { get: () => p.acabou });
    const fazer = j => {
      const r = p.acabou ? null : p.avaliar(j); if (!r) return null;
      p.jogadas.push(structuredClone(j)); /* a tela reaproveita a lista dela */ p.marcas.push(r.marca); p.acertou = r.venceu; p.acabou = r.venceu || r.fim;
      return r;
    };
    p.jogar = j => {
      const r = fazer(j); if (!r) return null;
      guardar(p); if (p.acabou) { contarDia(p.data); registrar(p); }
      return r;
    };
    const antes = guardado(data)[tipo];
    if (Array.isArray(antes)) antes.every(fazer);
    return p;
  }
  function contarDia(data) {
    const s = ler('diarios-seguidos'), n = Number.isInteger(s?.n) && s.n > 0 ? s.n : 0;
    if (n && dia(s.ultimo) >= dia(data)) return;
    gravar('diarios-seguidos', { ultimo: data, n: n && dia(data) - dia(s.ultimo) === 1 ? n + 1 : 1 });
  }
  function seguidos(data = hoje()) {
    const s = ler('diarios-seguidos'), faz = dia(data) - dia(s?.ultimo);
    return Number.isInteger(s?.n) && (faz === 0 || faz === 1) ? s.n : 0;
  }

  // Estatísticas de cada desafio. vezes[n]: quantas vitórias vieram na chance n + 1 (nos Grupos, com n erros).
  const inteiro = n => Number.isInteger(n) && n > 0 ? n : 0;
  function lerNumeros(tipo) {
    const s = ler('diarios-numeros')?.[tipo];
    return { jogos: inteiro(s?.jogos), seguidas: inteiro(s?.seguidas), melhor: inteiro(s?.melhor), ultimo: s?.ultimo, vezes: Array.isArray(s?.vezes) ? Array.from(s.vezes, inteiro) : [] };
  }
  function registrar(p) {
    const s = lerNumeros(p.tipo); if (dia(s.ultimo) >= dia(p.data)) return;
    const n = p.tipo === 'grupos' ? p.erros : p.jogadas.length - 1;
    s.jogos++; s.seguidas = p.acertou ? (dia(p.data) - dia(s.ultimo) === 1 ? s.seguidas : 0) + 1 : 0; s.melhor = Math.max(s.melhor, s.seguidas); s.ultimo = p.data;
    if (p.acertou) s.vezes[n] = (s.vezes[n] ?? 0) + 1;
    const todos = ler('diarios-numeros'); gravar('diarios-numeros', { ...(todos && typeof todos === 'object' && !Array.isArray(todos) ? todos : {}), [p.tipo]: s });
  }
  function numeros(tipo, data = hoje()) {
    // Quem terminou antes de existir estatística entra agora; repetido não conta.
    const p = abrir(tipo, data); if (p.acabou) registrar(p);
    const s = lerNumeros(tipo), vezes = Array.from({ length: p.total }, (_, n) => s.vezes[n] ?? 0);
    return { jogos: s.jogos, vitorias: vezes.reduce((a, b) => a + b, 0), seguidas: dia(data) - dia(s.ultimo) <= 1 ? s.seguidas : 0, melhor: s.melhor, vezes };
  }

  // De 0 a 100, pelo que sobrou de chance. O placar do dia soma os quatro.
  const nota = p => p.acertou ? Math.round(100 * (p.total - (p.tipo === 'grupos' ? p.erros : p.jogadas.length - 1)) / p.total) : 0;
  const notas = (data = hoje()) => Object.fromEntries(TIPOS.map(t => abrir(t, data)).filter(p => p.acabou).map(p => [p.tipo, nota(p)]));

  const NOMES = { monstro: 'Monstro do dia', lugar: 'Lugar do dia', grupos: 'Grupos do dia', fila: 'Fila do dia' };
  const QUADRO = { v: '🟩', a: '🟨', c: '⬜', 0: '🟩', 1: '🟨', 2: '🟦', 3: '🟪' };
  const placar = p => p.tipo === 'grupos' ? `${p.achados.length} de 4 grupos, ${p.erros} ${p.erros === 1 ? 'erro' : 'erros'}` : p.acertou ? `${p.jogadas.length} de ${p.total}` : `não foi em ${p.total}`;
  // Só quadradinhos: não revela a resposta.
  function texto(p) {
    const linhas = p.marcas.map(m => [...m].map(c => QUADRO[c]).join(''));
    return `Diário do Aventureiro nº ${edicao(p.data)}\n${NOMES[p.tipo]}: ${placar(p)}\n${linhas.join(p.tipo === 'lugar' ? '' : '\n')}`;
  }
  return { TIPOS, NOMES, abrir, edicao, seguidos, texto, placar, notas, numeros };
})();
