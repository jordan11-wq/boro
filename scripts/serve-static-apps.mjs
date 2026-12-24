#!/usr/bin/env node
/**
 * Lance les 3 exports statiques Nomax (Client 3001, Livreur 3002, Site 3004)
 * en mode production statique avec cleanUrls et compression Brotli / Gzip.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import process from 'node:process';
import { constants as zlibConstants, createBrotliCompress, createGzip } from 'node:zlib';

const ROOT = process.cwd();

const APPS = [
  { name: 'Nomax Client', outDir: resolve(ROOT, 'apps/client/out'), port: 3001 },
  { name: 'Nomax Livreur', outDir: resolve(ROOT, 'apps/livreur/out'), port: 3002 },
  { name: 'Nomax Site (Landing)', outDir: resolve(ROOT, 'apps/site/out'), port: 3004 },
];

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

function resolveStaticFile(outDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const safePath = normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const trimmed = safePath.replace(/^\/+/, '');
  const candidates =
    trimmed === '' ? ['index.html'] : [trimmed, `${trimmed}.html`, join(trimmed, 'index.html')];

  const outPrefix = outDir.endsWith(sep) ? outDir : `${outDir}${sep}`;
  for (const candidate of candidates) {
    const full = resolve(outDir, candidate);
    if (full !== outDir && !full.startsWith(outPrefix)) continue;
    if (existsSync(full) && statSync(full).isFile()) {
      return full;
    }
  }
  return null;
}

for (const app of APPS) {
  if (!existsSync(app.outDir)) {
    console.error(`❌ Dossier manquant : ${app.outDir}. Lancer pnpm build d'abord.`);
    process.exit(1);
  }

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${app.port}`);
    const matched = resolveStaticFile(app.outDir, url.pathname);
    const filePath = matched ?? resolve(app.outDir, '404.html');
    const ext = extname(filePath);
    const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
    const isImmutable = url.pathname.startsWith('/_next/static/');
    const isMediaAsset = url.pathname.startsWith('/vehicles/');
    const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
    const canCompress = COMPRESSIBLE.has(ext);
    const useBrotli = canCompress && acceptEncoding.includes('br');
    const useGzip = !useBrotli && canCompress && acceptEncoding.includes('gzip');

    res.writeHead(matched ? 200 : 404, {
      'Content-Type': mime,
      'Cache-Control': isImmutable
        ? 'public, max-age=31536000, immutable'
        : isMediaAsset
          ? 'public, max-age=604800'
          : 'no-cache, must-revalidate',
      ...(useBrotli
        ? { 'Content-Encoding': 'br', Vary: 'Accept-Encoding' }
        : useGzip
          ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' }
          : {}),
    });

    const stream = createReadStream(filePath);
    if (useBrotli) {
      stream
        .pipe(
          createBrotliCompress({
            params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
          }),
        )
        .pipe(res);
    } else if (useGzip) {
      stream.pipe(createGzip({ level: 6 })).pipe(res);
    } else {
      stream.pipe(res);
    }
  });

  server.listen(app.port, '0.0.0.0', () => {
    console.log(`✅ ${app.name} (compressé br/gzip) prêt sur http://localhost:${app.port}`);
  });
}
