#!/usr/bin/env node
// serve.ts — local dev server for the entry
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = fileURLToPath(import.meta.url);
const root = join(here, 'game');
const mime = new Map([
  ['.html', 'text/html'],
  ['.js', 'application/javascript'],
  ['.json', 'application/json'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.css', 'text/css'],
]);

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let filePath = join(root, url.pathname);
  try {
    if (filePath.endsWith('/')) filePath = join(filePath, 'index.html');
    const stat = readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': mime.get(extname(filePath)) ?? 'application/octet-stream' });
    res.end(stat);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

server.listen(8080, () => {
  console.log('serve.ts: dev server on http://localhost:8080');
});
