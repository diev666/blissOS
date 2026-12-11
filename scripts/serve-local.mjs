import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const rootPrefix = root.endsWith(sep) ? root : root + sep;
const port = Number(process.env.BLISS_PORT) || 4173;
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.wad', 'application/octet-stream'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.svg', 'image/svg+xml'],
  ['.mp3', 'audio/mpeg'],
  ['.flac', 'audio/flac'],
  ['.wav', 'audio/wav'],
  ['.mp4', 'video/mp4'],
]);

function parseByteRange(header, size){
  if(typeof header !== 'string' || !/^bytes=/i.test(header.trim())) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if(!match) return null;
  if(!match[1] && !match[2]) return { unsatisfiable: true };
  if(size <= 0) return { unsatisfiable: true };

  if(!match[1]){
    const suffixLength = Number(match[2]);
    if(!Number.isSafeInteger(suffixLength) || suffixLength <= 0){
      return { unsatisfiable: true };
    }
    return { start: Math.max(0, size - suffixLength), end: size - 1 };
  }

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : size - 1;
  if(!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start >= size || requestedEnd < start){
    return { unsatisfiable: true };
  }
  return { start, end: Math.min(requestedEnd, size - 1) };
}

const server = createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  const relativePath = pathname.replace(/^[/\\]+/, '') || 'index.html';
  const filePath = resolve(root, relativePath);
  if(filePath !== root && !filePath.startsWith(rootPrefix)){
    response.writeHead(403).end('Forbidden');
    return;
  }
  if(!existsSync(filePath) || !statSync(filePath).isFile()){
    response.writeHead(404).end('Not found');
    return;
  }

  const fileSize = statSync(filePath).size;
  const range = parseByteRange(request.headers.range, fileSize);
  const contentType = mimeTypes.get(extname(filePath).toLowerCase()) || 'application/octet-stream';
  if(range?.unsatisfiable){
    response.writeHead(416, {
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes */${fileSize}`,
      'Content-Length': 0,
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }).end();
    return;
  }

  const partial = !!range;
  const contentLength = partial ? range.end - range.start + 1 : fileSize;
  const headers = {
    'Accept-Ranges': 'bytes',
    'Content-Type': contentType,
    'Content-Length': contentLength,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if(partial){
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${fileSize}`;
  }
  response.writeHead(partial ? 206 : 200, headers);
  if(request.method === 'HEAD'){
    response.end();
    return;
  }
  const stream = partial
    ? createReadStream(filePath, { start: range.start, end: range.end })
    : createReadStream(filePath);
  stream.on('error', () => response.destroy());
  stream.pipe(response);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`BLISS local preview: http://127.0.0.1:${port}/`);
  console.log('Press Ctrl+C to stop the server.');
});

server.on('error', error => {
  console.error(`Could not start the local server: ${error.message}`);
  process.exitCode = 1;
});
