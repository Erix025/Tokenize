// 把 src/ 原样复制到 dist/。项目不依赖任何第三方包，浏览器直接运行 ES Module。
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(root, 'src');
const distDir = resolve(root, 'dist');

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await cp(srcDir, distDir, { recursive: true });
// 构建标记：游戏页面会定期对比它，发现新版本时提示刷新（避免长时间开着旧版本试玩）
await writeFile(
  resolve(distDir, 'version.json'),
  `${JSON.stringify({ stamp: Date.now(), builtAt: new Date().toISOString() }, null, 2)}\n`,
  'utf8',
);

console.log(`已构建：${distDir}`);
