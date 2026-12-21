// 把 src/ 原样复制到 dist/。项目不依赖任何第三方包，浏览器直接运行 ES Module。
// 构建逻辑导出成函数，方便测试在临时目录里验证产物。
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function build({
  srcDir = resolve(projectRoot, 'src'),
  distDir = resolve(projectRoot, 'dist'),
  now = () => Date.now(),
  isoNow = () => new Date().toISOString(),
} = {}) {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  await cp(srcDir, distDir, { recursive: true });
  // 构建标记：游戏页面会定期对比它，发现新版本时提示刷新（避免长时间开着旧版本试玩）
  const stamp = now();
  const version = { stamp, builtAt: isoNow() };
  await writeFile(resolve(distDir, 'version.json'), `${JSON.stringify(version, null, 2)}\n`, 'utf8');
  // 给 HTML 引用的脚本 / 样式和 JS 相对导入加 ?v=stamp，避免 GitHub Pages 缓存造成新旧资源混用
  await versionAssetReferences(distDir, stamp);
  return { distDir, version };
}

async function listFiles(root, dir = root, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await listFiles(root, full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

async function versionAssetReferences(distDir, stamp) {
  const files = await listFiles(distDir);
  const tag = `?v=${stamp}`;
  for (const file of files) {
    if (file.endsWith('.html')) {
      const html = await readFile(file, 'utf8');
      const next = html.replace(
        /(\b(?:src|href)=")(\.\/[^"?#]+\.(?:css|js))(")/g,
        (match, prefix, ref, suffix) => `${prefix}${ref}${tag}${suffix}`,
      );
      if (next !== html) await writeFile(file, next, 'utf8');
      continue;
    }
    if (!file.endsWith('.js') && !file.endsWith('.mjs')) continue;
    const source = await readFile(file, 'utf8');
    let next = source
      .replace(/(\bfrom\s*)(['"])(\.{1,2}\/[^'"?#]+\.m?js)\2/g, (m, p, q, ref) => `${p}${q}${ref}${tag}${q}`)
      .replace(/(\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"?#]+\.m?js)\2/g, (m, p, q, ref) => `${p}${q}${ref}${tag}${q}`)
      .replace(/^(\s*import\s+)(['"])(\.{1,2}\/[^'"?#]+\.m?js)\2/gm, (m, p, q, ref) => `${p}${q}${ref}${tag}${q}`);
    if (next !== source) await writeFile(file, next, 'utf8');
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const { distDir } = await build();
  console.log(`已构建：${distDir}`);
}
