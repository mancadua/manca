import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg'
};

function isInsideRoot(targetPath) {
  const rel = path.relative(__dirname, targetPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function sendFile(req, res, filePath, stats) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const totalSize = stats.size;
  const rangeHeader = req.headers.range;

  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [rawStart, rawEnd] = rangeHeader.replace('bytes=', '').split('-');
    let start = rawStart ? Number.parseInt(rawStart, 10) : 0;
    let end = rawEnd ? Number.parseInt(rawEnd, 10) : totalSize - 1;

    if (!rawStart && rawEnd) {
      start = Math.max(0, totalSize - Number.parseInt(rawEnd, 10));
      end = totalSize - 1;
    }

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
      res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
      res.end();
      return;
    }

    end = Math.min(end, totalSize - 1);
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': totalSize,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const [rawPath, rawQuery] = (req.url || '/').split('?');
  const urlPath = decodeURIComponent(rawPath);

  // Redirect trailing-slash extensionless routes like /event/ -> /event so relative asset paths resolve cleanly
  if (urlPath.length > 1 && urlPath.endsWith('/')) {
    const trimmed = urlPath.replace(/\/+$/, '');
    const htmlCandidate = path.resolve(__dirname, `${trimmed.replace(/^\/+/, '')}.html`);
    if (isInsideRoot(htmlCandidate) && fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
      const location = rawQuery ? `${trimmed}?${rawQuery}` : trimmed;
      res.writeHead(302, { Location: location });
      res.end();
      return;
    }
  }

  const normalizedPath = urlPath === '/events' || urlPath === '/events/' ? '/event' : urlPath;
  const safeRel = path.normalize(normalizedPath === '/' ? 'index.html' : normalizedPath.replace(/^\/+/, ''));
  const filePath = path.resolve(__dirname, safeRel);

  if (!isInsideRoot(filePath)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isFile()) {
      sendFile(req, res, filePath, stats);
      return;
    }

    // Support clean extensionless page URLs (e.g. /event -> event.html)
    if (!path.extname(filePath)) {
      const htmlFallback = `${filePath}.html`;
      if (isInsideRoot(htmlFallback)) {
        fs.stat(htmlFallback, (htmlErr, htmlStats) => {
          if (!htmlErr && htmlStats.isFile()) {
            sendFile(req, res, htmlFallback, htmlStats);
            return;
          }
          res.writeHead(404);
          res.end('Not found');
        });
        return;
      }
    }

    res.writeHead(404);
    res.end('Not found');
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Wonderful Indonesia server running at http://127.0.0.1:${port}`);
});
