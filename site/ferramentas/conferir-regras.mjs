// Confere firestore.rules no banco de verdade. Deixa 4 registros "teste-regras" para apagar no console. Uso: node site/ferramentas/conferir-regras.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const [, KEY] = readFileSync(new URL('../rede.js', import.meta.url), 'utf8').match(/apiKey: '([^']+)'/);
const BASE = 'projects/tibiajogoos/databases/(default)/documents', API = 'https://firestore.googleapis.com/v1/';
const entrar = async () => (await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' })).json());
const u = await entrar(); assert(u.idToken, JSON.stringify(u));
const valor = v => Number.isInteger(v) ? { integerValue: v } : typeof v === 'number' ? { doubleValue: v } : { stringValue: v };
async function gravar(caminho, dados, { token = u.idToken, hora = true } = {}) {
  const w = { update: { name: `${BASE}/${caminho}`, fields: Object.fromEntries(Object.entries(dados).map(([k, v]) => [k, valor(v)])) } };
  if (hora) w.updateTransforms = [{ fieldPath: 'quando', setToServerValue: 'REQUEST_TIME' }];
  const r = await fetch(`${API}${BASE}:commit`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify({ writes: [w] }) });
  return r.status === 200 ? 'ok' : (await r.json()).error.status;
}
const ler = async c => (await fetch(`${API}${BASE}/${c}`)).status;
let ruins = 0;
const ve = async (nome, espera, p) => { const r = await p, bom = espera === 'ok' ? r === 'ok' : r === 'PERMISSION_DENIED'; if (!bom) ruins++; console.log(bom ? 'certo ' : 'ERRADO', nome, r); };
const T = 'item_sobrevivencia_dificil_escrever', eu = `nomes/${u.localId}`, a = { apelido: 'teste-regras', pontos: 200, acertos: 1, rodadas: 4 };
const dia = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), hoje = dia(0);
const rec = { tipo: 'bug', texto: 'teste-regras', contato: '', uid: u.localId };
const segunda = n => { const d = new Date(Date.now() + n * 6048e5); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }, S = `semanas/${segunda(0)}/${T}/${u.localId}`;
// Um de cada vez onde a ordem importa.
await Promise.all([
  ve('sem login', 0, gravar(`ranking/${T}/${eu}`, a, { token: '' })),
  ve('no nome de outro', 0, gravar(`ranking/${T}/nomes/outro`, a)),
  ve('tabela inventada', 0, gravar(`ranking/xyz/${eu}`, a)),
  ve('preço por escrito', 0, gravar(`ranking/preco_classico_facil_escrever/${eu}`, a)),
  ve('pontos impossíveis', 0, gravar(`ranking/item_classico_facil_escolher/${eu}`, { ...a, pontos: 201 })),
  ve('médio acima do limite', 0, gravar(`ranking/item_classico_medio_escolher/${eu}`, { ...a, pontos: 301 })),
  ve('mapa acima do limite', 0, gravar(`ranking/mapa_classico_facil_escolher/${eu}`, { ...a, pontos: 4001 })),
  ve('rodadas demais', 0, gravar(`ranking/item_classico_facil_escolher/${eu}`, { ...a, rodadas: 11 })),
  ve('acertos acima das rodadas', 0, gravar(`ranking/${T}/${eu}`, { ...a, acertos: 5 })),
  ve('nome gigante', 0, gravar(`ranking/${T}/${eu}`, { ...a, apelido: 'x'.repeat(21) })),
  ve('campo extra', 0, gravar(`ranking/${T}/${eu}`, { ...a, x: 1 })),
  ve('sem hora', 0, gravar(`ranking/${T}/${eu}`, a, { hora: false })),
  ve('dia velho', 0, gravar(`diarios/${dia(-5)}/${eu}`, { apelido: 'teste-regras', fila: 50, pontos: 50 })),
  ve('dia futuro', 0, gravar(`diarios/${dia(3)}/${eu}`, { apelido: 'teste-regras', fila: 50, pontos: 50 })),
  ve('soma errada', 0, gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', fila: 50, pontos: 400 })),
  ve('nota acima de 100', 0, gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', fila: 101, pontos: 101 })),
  ve('semana sem login', 0, gravar(S, a, { token: '' })),
  ve('semana no nome de outro', 0, gravar(S.replace(u.localId, 'outro'), a)),
  ve('semana passada', 0, gravar(S.replace(segunda(0), segunda(-2)), a)),
  ve('semana futura', 0, gravar(S.replace(segunda(0), segunda(1)), a)),
  ve('semana que não é segunda', 0, gravar(S.replace(segunda(0), new Date(Date.parse(segunda(0)) + 864e5).toISOString().slice(0, 10)), a)),
  ve('semana com data torta', 0, gravar(S.replace(segunda(0), 'xyz'), a)),
  ve('semana com tabela inventada', 0, gravar(S.replace(T, 'xyz'), a)),
  ve('semana com pontos impossíveis', 0, gravar(S, { ...a, pontos: 401 })),
  ve('recado curto', 0, gravar('recados/teste-regras-x', { ...rec, texto: 'oi' })),
  ve('recado no nome de outro', 0, gravar('recados/teste-regras-y', { ...rec, uid: 'outro' })),
]);
await ve('placar bom', 'ok', gravar(`ranking/${T}/${eu}`, a));
await ve('placar menor', 0, gravar(`ranking/${T}/${eu}`, { ...a, pontos: 100 }));
await ve('placar maior', 'ok', gravar(`ranking/${T}/${eu}`, { ...a, pontos: 300 }));
await ve('semana boa', 'ok', gravar(S, a));
await ve('semana menor', 0, gravar(S, { ...a, pontos: 100 }));
await ve('semana maior', 'ok', gravar(S, { ...a, pontos: 300 }));
await ve('dia bom', 'ok', gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', fila: 25, pontos: 25 }));
await ve('mudar nota do dia', 0, gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', fila: 100, pontos: 100 }));
await ve('tirar nota do dia', 0, gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', monstro: 100, pontos: 100 }));
await ve('somar outro desafio', 'ok', gravar(`diarios/${hoje}/${eu}`, { apelido: 'teste-regras', fila: 25, monstro: 100, prova: 60, pontos: 185 }));
await ve('recado bom', 'ok', gravar('recados/teste-regras', rec));
const l = [await ler('recados/teste-regras'), await ler('recados'), await ler(`ranking/${T}/nomes`), await ler(`semanas/${segunda(0)}/${T}`)];
if (String(l) !== '403,403,200,200') { ruins++; console.log('ERRADO leitura', l); }
console.log("uid", u.localId, "semana", segunda(0));
console.log(ruins ? `${ruins} erradas` : 'ok');
