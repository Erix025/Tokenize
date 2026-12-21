// 本地静态预览服务器：node scripts/serve.mjs [端口]
// 先运行 npm run build 生成 dist/，再访问 http://127.0.0.1:4173/
// 服务器工厂也导出给 dist 校验脚本做静态访问冒烟测试。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = resolve(projectRoot, 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

async function tryFile(filePath) {
  const info = await stat(filePath).catch(() => null);
  if (info?.isDirectory()) return tryFile(join(filePath, 'index.html'));
  if (!info?.isFile()) return null;
  return { path: filePath, body: await readFile(filePath) };
}

export function createStaticServer(root = distRoot) {
  const rootDir = resolve(root);
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const urlPath = decodeURIComponent(url.pathname);
      const rel = normalize(urlPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
      const filePath = join(rootDir, rel);
      if (filePath !== rootDir && !filePath.startsWith(`${rootDir}/`)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      const found = await tryFile(filePath);
      if (!found) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not Found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': types[extname(found.path)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(found.body);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Server Error');
    }
  });
}

export function startServer({ port = 4173, root = distRoot } = {}) {
  const server = createStaticServer(root);
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      const actualPort = typeof address === 'object' && address ? address.port : port;
      console.log(`本地预览：http://127.0.0.1:${actualPort}/`);
      resolvePromise(server);
    });
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  await startServer({ port: Number(process.argv[2] || 4173) });
}
