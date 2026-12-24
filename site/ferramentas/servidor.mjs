// Servidor local para testar o site: node ferramentas/servidor.mjs e abrir http://localhost:8124
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
const raiz = resolve(import.meta.dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
createServer(async (q, r) => {
  try {
    const f = resolve(raiz, `.${decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')}`);
    if (!f.startsWith(raiz + sep)) throw 0;
    const corpo = await readFile(f);
    r.writeHead(200, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(corpo);
  } catch { r.writeHead(404).end(); }
}).listen(8124, '127.0.0.1');
