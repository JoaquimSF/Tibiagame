// Regras do jogo do mapa, sem nada de visual. Usa LUGARES de lugares.js. Posições em sqm, contadas do canto do mapa.
const NIVEIS_MAPA = {
  facil: { nome: 'Fácil', tempo: 60000, descricao: 'Cidades famosas, com os nomes no mapa. 60 segundos.' },
  medio: { nome: 'Médio', tempo: 45000, descricao: 'Cidades famosas, sem nome nenhum. 45 segundos.' },
  dificil: { nome: 'Difícil', tempo: 30000, descricao: 'O mundo todo, até estrada e ilha perdida. 30 segundos.' },
};
const PASSOS_MAPA = 40;
// Pedaços do tamanho da tela do client, cada um um pouco mais longe do centro: abre como mapa sendo explorado.
function pedacosAbertos(passos) {
  return Array.from({ length: Math.min(passos, PASSOS_MAPA) }, (_, i) => ({
    x: Math.round(Math.cos(i * 2.4) * 9 * Math.sqrt(i)) - 9, y: Math.round(Math.sin(i * 2.4) * 9 * Math.sqrt(i)) - 7, w: 18, h: 14,
  }));
}
// Até 20 sqm conta como no lugar. Metade dos pontos é pela pressa.
function pontosDoPalpite(sqm, parteDoTempo) {
  const mira = sqm <= 20 ? 1 : Math.exp(-(sqm - 20) / 250);
  return Math.round(1000 * mira * (.5 + .5 * Math.min(1, Math.max(0, parteDoTempo))));
}
function criarPartidaMapa(nivel, aleatorio = Math.random) {
  const fila = LUGARES.filter(l => nivel === 'dificil' || l.facil);
  const p = {
    nivel, tempo: NIVEIS_MAPA[nivel].tempo, total: 5, rodada: 0, pontos: 0, sequencia: 0, melhor: 0, lugar: null, respondida: true, acabou: false, historico: [],
    proxima() {
      if (!p.respondida || p.acabou) return p;
      // Evita repetir cidade na partida enquanto houver outra.
      const vistas = p.historico.map(h => h.lugar.cidade), novas = fila.filter(l => !vistas.includes(l.cidade));
      // Sorteia a cidade antes do lugar: senão Thais, com mais NPCs, sairia sempre.
      const cidades = [...new Set(novas.map(l => l.cidade))], cidade = cidades[Math.floor(aleatorio() * cidades.length)];
      const daqui = novas.filter(l => l.cidade === cidade);
      p.lugar = daqui[Math.floor(aleatorio() * daqui.length)];
      p.rodada++; p.respondida = false;
      return p;
    },
    // palpite = { x, y } ou null quando o tempo acaba sem marca.
    responder(palpite, parteDoTempo) {
      if (p.respondida) return null;
      p.respondida = true;
      const sqm = palpite && Math.round(Math.hypot(palpite.x - p.lugar.x, palpite.y - p.lugar.y));
      const ganho = palpite ? pontosDoPalpite(sqm, parteDoTempo) : 0, acertou = ganho >= 400;
      p.pontos += ganho;
      p.sequencia = acertou ? p.sequencia + 1 : 0; p.melhor = Math.max(p.melhor, p.sequencia);
      p.historico.push({ lugar: p.lugar, palpite, sqm, ganho, acertou });
      p.acabou = p.rodada === p.total;
      return { sqm, ganho, acertou };
    },
    // No mesmo formato dos outros jogos, para o ranking ser um só.
    resumo() {
      const d = new Date(), dois = n => String(n).padStart(2, '0');
      return { jogo: 'mapa', modo: 'classico', dificuldade: nivel, resposta: 'escolher', ajudas: false, pontos: p.pontos, acertos: p.historico.filter(h => h.acertou).length,
        rodadas: p.historico.length, melhor: p.melhor, data: `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}` };
    },
  };
  return p;
}
