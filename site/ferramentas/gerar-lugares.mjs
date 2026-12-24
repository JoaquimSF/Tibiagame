// Gera lugares.js com a posição de NPCs na superfície (andar 7), do banco v6.0.0 de github.com/Galarzaa90/tibiawiki-sql.
// arte/mundo.png é o floor-07-map.png de github.com/tibiamaps/tibia-map-data (MIT); o canto dele é x 31744, y 30976.
// Uso: node gerar-lugares.mjs caminho/tibiawiki.db
import { writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const FAMOSAS = ['Thais', 'Carlin', 'Venore', "Ab'Dendriel", 'Edron', 'Darashia', 'Ankrahmun', 'Port Hope', 'Liberty Bay', 'Svargrond', 'Yalahar', 'Rookgaard'];
const OUTRAS = ['Issavi', 'Rathleton', 'Feyrist', 'Farmine', 'Roshamuul', 'Gray Beach', 'Krailos', 'Kazordoon'];
const npcs = new DatabaseSync(process.argv[2], { readOnly: true })
  .prepare("SELECT title nome, city, x, y, image FROM npc WHERE z = 7 AND x IS NOT NULL AND status = 'active' AND image IS NOT NULL ORDER BY title").all()
  .map(n => ({ ...n, x: n.x - 31744, y: n.y - 30976 })).filter(n => n.x > 0 && n.x < 2560 && n.y > 0 && n.y < 2048);
const meio = l => l.sort((a, b) => a - b)[l.length >> 1];
const cidades = [], lugares = [];
for (const nome of [...FAMOSAS, ...OUTRAS]) {
  const daqui = npcs.filter(n => n.city === nome), x = meio(daqui.map(n => n.x)), y = meio(daqui.map(n => n.y));
  const famosa = FAMOSAS.includes(nome), usados = [];
  if (famosa) cidades.push({ nome, x, y });
  for (const n of daqui) {
    // Lugares colados dariam a mesma rodada duas vezes.
    if (usados.length === 12 || usados.some(u => Math.hypot(u.x - n.x, u.y - n.y) < 25)) continue;
    usados.push(n);
    // Longe do centro é estrada, ilha ou mato: só entra no difícil.
    const facil = famosa && Math.hypot(n.x - x, n.y - y) < 110;
    lugares.push({ npc: n.nome, cidade: nome, x: n.x, y: n.y, facil, img: `data:image/gif;base64,${Buffer.from(n.image).toString('base64')}` });
  }
}
writeFileSync(new URL('../lugares.js', import.meta.url), `const CIDADES = ${JSON.stringify(cidades)};\nconst LUGARES = ${JSON.stringify(lugares)};\n`);
console.log(cidades.length, 'cidades,', lugares.length, 'lugares,', lugares.filter(l => l.facil).length, 'fáceis');
