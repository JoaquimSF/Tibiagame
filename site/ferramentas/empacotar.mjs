// Junta o site num arquivo só, que abre com dois cliques. Uso: node ferramentas/empacotar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert';
const ler = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const mundo = `data:image/png;base64,${readFileSync(new URL('../mundo.png', import.meta.url)).toString('base64')}`;
const html = ler('index.html')
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g, (_, f) => `<style>\n${ler(f)}</style>`)
  .replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, f) => `<script>\n${ler(f)}</script>`)
  .replaceAll('url(mundo.png)', () => `url(${mundo})`)
  // O arquivo é a amostra para o dono, que usa o Windows com animação desligada e quer ver o movimento.
  .replace("new URLSearchParams(location.search).has('movimento')", 'true')
  .replace("'mundo.png'", () => `'${mundo}'`);
assert(!/(src|href)="[\w./-]+\.(js|css|png)"/.test(html) && !html.includes('mundo.png'), 'sobrou arquivo de fora');
writeFileSync(new URL('../../lan-house.html', import.meta.url), html);
console.log('ok');
