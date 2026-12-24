// O que fica no servidor (Firebase, plano gratuito): ranking, placar do dia e recados. Quem pode gravar o quê está em firestore.rules.
// Sem CONFIG ou sem internet, o jogo segue com o que está guardado no aparelho.
const Rede = (() => {
  // Vem do console do Firebase. Não é segredo: quem protege os dados são as regras.
  const CONFIG = { apiKey: 'AIzaSyCd_w10apWQ-0nsumC3IRFGWfCDjy02nqE', authDomain: 'tibiajogoos.firebaseapp.com', projectId: 'tibiajogoos', appId: '1:489111793229:web:6bf4da09531119e90cf604' };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', VALE = 60000;
  const lembrar = f => { let p; return () => p ??= f().catch(e => { p = null; throw e; }); };
  const app = lembrar(async () => (await import(`${SDK}firebase-app.js`)).initializeApp(CONFIG));
  const banco = lembrar(async () => { const [a, f] = await Promise.all([app(), import(`${SDK}firebase-firestore-lite.js`)]); return { ...f, db: f.getFirestore(a) }; });
  // Só entra (anônimo, sem cadastro) quem vai gravar alguma coisa.
  const entrar = lembrar(async () => {
    const [a, m] = await Promise.all([app(), import(`${SDK}firebase-auth.js`)]), auth = m.getAuth(a);
    await auth.authStateReady();
    return (auth.currentUser ?? (await m.signInAnonymously(auth)).user).uid;
  });

  const tabela = r => {
    const jogo = r.jogo ?? 'item';
    return [jogo, jogo === 'mapa' ? 'classico' : r.modo, r.dificuldade, ['mapa', 'preco', 'quiz'].includes(jogo) ? 'escolher' : r.resposta].join('_');
  };
  const guardados = new Map();
  async function melhores(...caminho) {
    const chave = caminho.join('/'), g = guardados.get(chave);
    if (g && Date.now() - g.em < VALE) return g.lista;
    const f = await banco(), s = await f.getDocs(f.query(f.collection(f.db, ...caminho), f.orderBy('pontos', 'desc'), f.limit(10)));
    const lista = s.docs.map(d => ({ ...d.data(), data: d.data().quando.toDate() }));
    guardados.set(chave, { em: Date.now(), lista });
    return lista;
  }
  async function lugar(f, caminho, pontos) {
    return (await f.getCount(f.query(f.collection(f.db, ...caminho), f.where('pontos', '>', pontos)))).data().count + 1;
  }

  const pagina = (r, semana) => semana ? ['semanas', Util.segunda(), tabela(r)] : ['ranking', tabela(r), 'nomes'];
  // Um nome por navegador em cada tabela, com a melhor pontuação dele.
  async function gravarMelhor(caminho, apelido, r) {
    const [f, uid] = await Promise.all([banco(), entrar()]), ref = f.doc(f.db, ...caminho, uid);
    const antes = (await f.getDoc(ref)).data(), recorde = !antes || r.pontos > antes.pontos;
    if (recorde) await f.setDoc(ref, { apelido, pontos: r.pontos, acertos: r.acertos, rodadas: r.rodadas, quando: f.serverTimestamp() });
    guardados.delete(caminho.join('/'));
    const pontos = recorde ? r.pontos : antes.pontos;
    return { recorde, pontos, posicao: await lugar(f, caminho, pontos) };
  }
  // A partida vale para os dois. Se só a página da semana falhar, o ranking geral segue valendo.
  async function salvar(apelido, r) {
    const [geral, semana] = await Promise.all([gravarMelhor(pagina(r), apelido, r), gravarMelhor(pagina(r, true), apelido, r).catch(() => null)]);
    return { ...geral, semana };
  }
  // notas = { monstro: 63, fila: 0 }: só os desafios já terminados.
  async function salvarDia(apelido, data, notas) {
    const [f, uid] = await Promise.all([banco(), entrar()]), caminho = ['diarios', data, 'nomes'];
    await f.setDoc(f.doc(f.db, ...caminho, uid), { apelido, ...notas, pontos: Object.values(notas).reduce((a, b) => a + b, 0), quando: f.serverTimestamp() });
    guardados.delete(caminho.join('/'));
  }
  async function recado({ tipo, texto, contato }) {
    const [f, uid] = await Promise.all([banco(), entrar()]);
    await f.addDoc(f.collection(f.db, 'recados'), { tipo, texto, contato, uid, quando: f.serverTimestamp() });
  }
  return { ligada: !!CONFIG, tabela, listar: (r, semana) => melhores(...pagina(r, semana)), listarDia: data => melhores('diarios', data, 'nomes'), salvar, salvarDia, recado };
})();
