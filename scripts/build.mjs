// 把 src/ 原样复制到 dist/。项目不依赖任何第三方包，浏览器直接运行 ES Module。
// 构建逻辑导出成函数，方便测试在临时目录里验证产物。
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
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
  const version = { stamp: now(), builtAt: isoNow() };
  await writeFile(resolve(distDir, 'version.json'), `${JSON.stringify(version, null, 2)}\n`, 'utf8');
  return { distDir, version };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const { distDir } = await build();
  console.log(`已构建：${distDir}`);
}
