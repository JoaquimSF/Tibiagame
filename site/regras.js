// Regras dos jogos de silhueta e o que fica salvo no aparelho, sem nada de visual. Usa ITENS de itens.js, CRIATURAS de criaturas.js, RUBINOT de rubinot.js, OUTFITS e OUTFITS_RUBINOT de outfits.js e PERGUNTAS de rubinot-perguntas.js.
// Dentro de uma função para os nomes internos não colidirem com os de tela.js.
const { JOGOS, DIFICULDADES, criarPartida, conferirNome, Ranking, Colecao, Feedback, Preferencias, Util } = (() => {
  // Os três dividem ranking e preferências; o mapa tem regras próprias em mapa-regras.js.
  const JOGOS = {
    item: { titulo: 'Que item é esse?', lista: ITENS, colecao: 'colecao' },
    criatura: { titulo: 'Que monstro é esse?', lista: CRIATURAS, colecao: 'bestiario' },
    preco: { titulo: 'Qual vale mais?', lista: ITENS.filter(i => i.preco) },
    mapa: { titulo: 'Onde você está?' },
    rubinot: { titulo: 'Que relíquia é essa?', lista: RUBINOT, colecao: 'rubinot' },
    outfit: { titulo: 'Que outfit é esse?', lista: OUTFITS, colecao: 'outfits' },
    outfitrubinot: { titulo: 'Outfits do Rubinot', lista: OUTFITS_RUBINOT, colecao: 'outfits-rubinot' },
    quiz: { titulo: 'Você conhece o Rubinot?', lista: PERGUNTAS },
  };
  const jogoDe = r => r.jogo ?? 'item'; // o que foi salvo antes de existir mais de um jogo
  const DIFICULDADES = {
    facil: { nome: 'Fácil', tempo: 20000, descricao: 'Só os famosos e 20 segundos.' },
    medio: { nome: 'Médio', tempo: 12000, descricao: 'Famosos e conhecidos, 12 segundos.' },
    dificil: { nome: 'Difícil', tempo: 7000, descricao: 'Todos, até os raros, e só 7 segundos.' },
  };
  const FAMA_MAXIMA = { facil: 1, medio: 2, dificil: 3 };
  // Quantas vezes o item certo vale mais que os outros dois: quanto mais perto, mais difícil.
  const FOLGA = { facil: [4, Infinity], medio: [1.6, 8], dificil: [1.1, 2.5] };
  const MULTIPLICADOR = { facil: 1, medio: 1.5, dificil: 2 };
  const RODADAS = { classico: 10, sobrevivencia: null };

  const hoje = () => {
    const d = new Date(), dois = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  };
  // A semana do ranking é a segunda-feira em que ela começa.
  function segunda(data = hoje()) { const d = new Date(`${data}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
  function embaralhar(lista, aleatorio = Math.random) {
    const r = [...lista];
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(aleatorio() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }

  // Bota com bota, espada com espada. Só sai do tipo se ele não tiver quatro contornos diferentes.
  function sortearOpcoes(item, itens, lista) {
    const escolhidos = [item];
    for (const candidatos of [itens.filter(i => i.tipo === item.tipo), lista.filter(i => i.tipo === item.tipo), itens])
      for (const c of embaralhar(candidatos))
        if (escolhidos.length < 4 && !escolhidos.some(e => e === c || e.parecidos.includes(c.id))) escolhidos.push(c);
    return embaralhar(escolhidos).map(i => i.nome);
  }

  function criarPartida({ jogo = 'item', modo = 'classico', dificuldade = 'facil', resposta = 'escolher', ajudas = false } = {}) {
    if (jogo === 'preco') { resposta = 'escolher'; ajudas = false; }
    if (jogo === 'quiz') resposta = 'escolher';
    const escrever = resposta === 'escrever';
    const { lista } = JOGOS[jogo];
    const conhecidos = lista.filter(i => i.fama <= FAMA_MAXIMA[dificuldade]), [min, max] = FOLGA[dificuldade];
    const maisBaratos = item => conhecidos.filter(o => item.preco >= o.preco * min && item.preco <= o.preco * max);
    const itens = jogo === 'preco' ? conhecidos.filter(i => maisBaratos(i).length > 1) : conhecidos;
    let fila = [], usouAjuda = false;

    const partida = {
      pontos: 0, sequencia: 0, melhor: 0, acertos: 0, rodada: 0, total: RODADAS[modo],
      vidas: modo === 'sobrevivencia' ? 3 : null, item: null, opcoes: [],
      tempo: DIFICULDADES[dificuldade].tempo * (escrever ? 2 : 1), tentativas: escrever ? 3 : null,
      respondida: false, acabou: false, historico: [],
      ajudasRestantes: { cortar: ajudas && !escrever ? 1 : 0, letra: ajudas && escrever ? 1 : 0, espiar: ajudas && jogo !== 'quiz' ? 1 : 0 },

      // Não pula rodada aberta: senão dois Enter seguidos fugiriam de um item difícil de graça.
      proxima() {
        if (partida.acabou || (partida.item && !partida.respondida)) return partida;
        if (!fila.length) { fila = embaralhar(itens); if (fila.at(-1) === partida.item) fila.reverse(); }
        partida.item = fila.pop();
        partida.opcoes = escrever ? [] : jogo === 'quiz' ? embaralhar([partida.item.nome, ...partida.item.erradas]) : jogo === 'preco' ? embaralhar([partida.item, ...embaralhar(maisBaratos(partida.item)).slice(0, 2)]).map(i => i.nome) : sortearOpcoes(partida.item, itens, lista);
        if (escrever) partida.tentativas = 3;
        partida.rodada++; partida.respondida = false; usouAjuda = false;
        return partida;
      },

      responder(texto) {
        if (!partida.item || partida.respondida || partida.acabou) return null;
        // Enter com o campo vazio não gasta tentativa.
        if (escrever && texto !== null && !limpar(texto)) return null;
        const nota = texto === null ? 'errado' : escrever ? conferirNome(texto, partida.item, lista) : texto === partida.item.nome ? 'certo' : 'errado';
        const acertou = nota !== 'errado', quase = nota === 'quase';
        if (escrever && !acertou && texto !== null && --partida.tentativas > 0) return { acertou, quase, ganho: 0, tentarDeNovo: true };

        const antes = partida.pontos;
        partida.respondida = true;
        partida.historico.push({ item: partida.item, acertou, resposta: texto });
        if (acertou) {
          partida.sequencia++; partida.acertos++;
          partida.melhor = Math.max(partida.melhor, partida.sequencia);
          const cheio = (100 + 10 * Math.min(partida.sequencia - 1, 10)) * MULTIPLICADOR[dificuldade];
          partida.pontos += Math.round(usouAjuda ? cheio / 2 : cheio);
        } else {
          partida.sequencia = 0;
          partida.pontos = Math.max(0, partida.pontos - 50);
          if (partida.vidas !== null) partida.vidas--;
        }
        partida.acabou = partida.vidas === 0 || partida.rodada === partida.total;
        return { acertou, quase, ganho: partida.pontos - antes, tentarDeNovo: false };
      },

      usarAjuda(tipo) {
        if (!partida.item || partida.respondida || !partida.ajudasRestantes[tipo]) return null;
        partida.ajudasRestantes[tipo]--;
        usouAjuda = true;
        if (tipo === 'espiar') return { dica: partida.item.dica };
        if (tipo === 'letra') return { texto: partida.item.nome.replace(/([a-z])([a-z']*)/gi, (_, primeira, resto) => primeira + resto.replace(/[a-z]/gi, '_')) };
        return { removidas: embaralhar(partida.opcoes.filter(n => n !== partida.item.nome)).slice(0, 2) };
      },

      resumo: () => ({ jogo, modo, dificuldade, resposta, ajudas, pontos: partida.pontos, acertos: partida.acertos, rodadas: partida.historico.length, melhor: partida.melhor, data: hoje() }),
    };
    return partida;
  }

  const limpar = t => String(t).normalize('NFD').replace(/[\u0300-\u036f'’`´]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, '');
  // Quantas letras trocar, tirar, pôr ou inverter para ir de a até b.
  function distancia(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function conferirNome(texto, item, lista = ITENS) {
    // Silhueta idêntica (Dragon e Dragon Lord): vale o nome de qualquer uma das duas.
    const notas = [item, ...lista.filter(o => item.iguais?.includes(o.id))].map(o => notaDoNome(texto, o, lista));
    return ['certo', 'quase'].find(n => notas.includes(n)) ?? 'errado';
  }
  function notaDoNome(texto, item, lista) {
    const colar = t => t.replaceAll(' ', '');
    const escrito = limpar(texto ?? '').slice(0, 60), nome = limpar(item.nome), colado = colar(escrito);
    const erros = distancia(colado, colar(nome));
    if (erros === 0) return 'certo';
    const letras = colar(nome).length;
    // Em nome de 3 letras (Bow, Ham), uma letra errada já é outra palavra.
    if (erros > (letras <= 3 ? 0 : letras < 10 ? 1 : letras < 16 ? 2 : 3)) return 'errado';
    // Os erros não podem cair todos na mesma palavra: "Golden Shield" não vale para "Wooden Shield".
    const a = escrito.split(' '), b = nome.split(' ');
    if (a.length === b.length && b.some((p, i) => distancia(a[i], p) > (p.length < 8 ? 1 : 2))) return 'errado';
    return lista.some(o => o.id !== item.id && distancia(colado, colar(limpar(o.nome))) <= erros) ? 'errado' : 'quase';
  }

  // O navegador pode bloquear ou encher o armazenamento, e o jogo tem de seguir sem ele.
  function ler(chave) { try { return JSON.parse(localStorage.getItem(`qiee:${chave}`)); } catch { return null; } }
  function gravar(chave, valor) { try { localStorage.setItem(`qiee:${chave}`, JSON.stringify(valor)); return true; } catch { return false; } }
  const lerLista = (chave, valido) => { const l = ler(chave); return Array.isArray(l) ? l.filter(x => x && valido(x)) : []; };
  const resumoValido = r => !!r && typeof r === 'object' && Number.isFinite(r.pontos) && r.modo in RODADAS && jogoDe(r) in JOGOS && r.dificuldade in DIFICULDADES && typeof r.data === 'string';

  const Ranking = {
    listar(filtro = {}) {
      return lerLista('ranking', r => resumoValido(r) && typeof r.apelido === 'string')
        .filter(r => ['modo', 'dificuldade', 'resposta'].every(c => !filtro[c] || r[c] === filtro[c]) && (!filtro.jogo || jogoDe(r) === filtro.jogo))
        .sort((a, b) => b.pontos - a.pontos).slice(0, 10);
    },
    // null: sem apelido, sem pontos, fora dos 10 melhores ou navegador sem armazenamento.
    salvar(apelido, resumo) {
      const nome = String(apelido ?? '').trim().slice(0, 20);
      if (!nome || !resumoValido(resumo) || resumo.pontos <= 0) return null;
      const { modo, dificuldade, resposta } = resumo;
      const todos = lerLista('ranking', r => resumoValido(r) && typeof r.apelido === 'string');
      const daTabela = r => jogoDe(r) === jogoDe(resumo) && r.modo === modo && r.dificuldade === dificuldade && r.resposta === resposta;
      const novo = { ...resumo, apelido: nome };
      const tabela = [...todos.filter(daTabela), novo].sort((a, b) => b.pontos - a.pontos).slice(0, 10);
      const posicao = tabela.indexOf(novo) + 1;
      return posicao && gravar('ranking', [...todos.filter(r => !daTabela(r)), ...tabela]) ? posicao : null;
    },
  };

  const Colecao = {
    lista: (jogo = 'item') => [...new Set(lerLista(JOGOS[jogo].colecao, id => JOGOS[jogo].lista.some(i => i.id === id)))],
    registrar(id, jogo = 'item') { const l = Colecao.lista(jogo); if (!l.includes(id) && JOGOS[jogo].lista.some(i => i.id === id)) gravar(JOGOS[jogo].colecao, [...l, id]); },
  };

  const TIPOS_DE_RECADO = { bug: 'Bug', sugestao: 'Sugestão', jogo: 'Ideia de jogo' };
  const Feedback = {
    lista: () => lerLista('recados', f => f.tipo in TIPOS_DE_RECADO && typeof f.texto === 'string'),
    salvar({ tipo, texto, contato } = {}) {
      const t = String(texto ?? '').trim(), c = String(contato ?? '').trim();
      if (!(tipo in TIPOS_DE_RECADO)) return { ok: false, erro: 'Escolha o tipo do recado.' };
      if (t.length < 5) return { ok: false, erro: 'Escreva um pouco mais para dar para entender.' };
      if (t.length > 1000) return { ok: false, erro: `Ficou longo demais: são ${t.length} letras e cabem 1000.` };
      if (c.length > 100) return { ok: false, erro: 'O contato pode ter até 100 letras.' };
      return gravar('recados', [...Feedback.lista(), { tipo, texto: t, contato: c, data: hoje() }]) ? { ok: true } : { ok: false, erro: 'O navegador não deixou salvar. Copie o texto antes de sair.' };
    },
    comoTexto: f => [`[${TIPOS_DE_RECADO[f.tipo]}] ${f.texto}`, f.contato && `Contato: ${f.contato}`, f.data && `Data: ${f.data}`].filter(Boolean).join('\n'),
  };

  const Preferencias = {
    ler() {
      const p = ler('preferencias') ?? {};
      return {
        apelido: typeof p.apelido === 'string' ? p.apelido.slice(0, 20) : '',
        jogo: p.jogo in JOGOS ? p.jogo : 'rubinot',
        modo: p.modo in RODADAS ? p.modo : 'classico',
        dificuldade: p.dificuldade in DIFICULDADES ? p.dificuldade : 'facil',
        resposta: p.resposta === 'escrever' ? 'escrever' : 'escolher',
        ajudas: typeof p.ajudas === 'boolean' ? p.ajudas : true,
      };
    },
    salvar(obj) { gravar('preferencias', { ...Preferencias.ler(), ...obj }); },
  };

  return { JOGOS, DIFICULDADES, criarPartida, conferirNome, Ranking, Colecao, Feedback, Preferencias, Util: { hoje, segunda, embaralhar, ler, gravar, limpar } };
})();
