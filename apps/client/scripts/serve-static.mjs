import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = resolve(__dirname, '..', 'out');
const PORT = Number(process.env.PORT ?? 3001);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt']);

function resolveStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const safePath = normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const trimmed = safePath.replace(/^\/+/, '');
  const candidates =
    trimmed === ''
      ? ['index.html']
      : [trimmed, `${trimmed}.html`, join(trimmed, 'index.html')];

  const outPrefix = OUT_DIR.endsWith(sep) ? OUT_DIR : `${OUT_DIR}${sep}`;
  for (const candidate of candidates) {
    const full = resolve(OUT_DIR, candidate);
    if (full !== OUT_DIR && !full.startsWith(outPrefix)) continue;
    if (existsSync(full) && statSync(full).isFile()) {
      return full;
    }
  }
  return null;
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const filePath = resolveStaticFile(url.pathname) ?? resolve(OUT_DIR, '404.html');
  const isNotFound = !resolveStaticFile(url.pathname);
  const ext = extname(filePath);
  const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
  const isImmutable = url.pathname.startsWith('/_next/static/');
  const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
  const useGzip = COMPRESSIBLE.has(ext) && acceptEncoding.includes('gzip');

  res.writeHead(isNotFound ? 404 : 200, {
    'Content-Type': mime,
    'Cache-Control': isImmutable
      ? 'public, max-age=31536000, immutable'
      : 'no-cache, must-revalidate',
    ...(useGzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
  });

  const stream = createReadStream(filePath);
  if (useGzip) {
    stream.pipe(createGzip({ level: 6 })).pipe(res);
  } else {
    stream.pipe(res);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  process.stdout.write(`Bôrô Client (production statique instantanée) prêt sur http://localhost:${PORT}\n`);
});
