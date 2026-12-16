// Isolated CI acceptance server. Human/local QA uses ops/promotion/preview.py.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../dist/microsite/', import.meta.url));
const identity = JSON.parse(await fs.readFile(path.join(root, 'build-identity.json')));
if (identity.schema !== 'pixor-microsite-build-v1') throw Error('Unexpected build');
const allowed = new Set(identity.artifacts.files.map(file => '/' + file.path).concat('/build-identity.json'));
const types = {'.html':'text/html', '.js':'application/javascript', '.json':'application/json', '.css':'text/css', '.jpg':'image/jpeg', '.JPG':'image/jpeg', '.mp4':'video/mp4', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.xml':'application/xml', '.txt':'text/plain'};
const server = http.createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  let name;
  try { name = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname); } catch { response.writeHead(400).end(); return; }
  if (name === '/') name = '/index.html';
  if (!allowed.has(name)) { response.writeHead(401, {'WWW-Authenticate':'Basic realm="Isolated acceptance"'}).end(); return; }
  try {
    const bytes = await fs.readFile(path.join(root, name));
    response.writeHead(200, {'Content-Type':types[path.extname(name)] || 'application/octet-stream'});
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch { response.writeHead(404).end(); }
});
server.listen(4175, '127.0.0.1'); // Fails on an occupied port; no unidentified server reuse.
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close());
