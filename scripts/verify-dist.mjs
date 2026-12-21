// 校验构建产物 dist/：文件齐全、版本标记有效、相对引用与 ES Module 导入可解析、本地静态服务可访问。
// 用法：npm run build && npm run verify
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStaticServer } from './serve.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function walkFiles(root, dir = root, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walkFiles(root, full, out);
    else if (entry.isFile()) out.push(relative(root, full).split(sep).join('/'));
  }
  return out.sort();
}

function isExternalRef(ref) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);
}

function stripQueryAndHash(ref) {
  return decodeURIComponent(ref.split('#')[0].split('?')[0]);
}

async function statTarget(target) {
  const info = await stat(target).catch(() => null);
  if (!info) return null;
  if (info.isDirectory()) {
    const index = join(target, 'index.html');
    const indexInfo = await stat(index).catch(() => null);
    return indexInfo?.isFile() ? index : null;
  }
  return info.isFile() ? target : null;
}

function insideRoot(rootDir, target) {
  return target === rootDir || target.startsWith(`${rootDir}${sep}`);
}

export async function verifyDist(distDir = resolve(projectRoot, 'dist'), { checkServer = true } = {}) {
  const rootDir = resolve(distDir);
  const files = await walkFiles(rootDir);

  // 1. 基本入口文件
  for (const required of ['index.html', 'community/index.html', 'version.json']) {
    if (!files.includes(required)) throw new Error(`缺少 ${required}`);
  }

  // 2. 版本标记
  let version;
  try {
    version = JSON.parse(await readFile(join(rootDir, 'version.json'), 'utf8'));
  } catch (error) {
    throw new Error(`version.json 不是合法 JSON：${error.message}`);
  }
  if (!Number.isFinite(version?.stamp) || version.stamp <= 0) {
    throw new Error('version.json 缺少有效的数字 stamp');
  }
  if (typeof version.builtAt !== 'string' || Number.isNaN(Date.parse(version.builtAt))) {
    throw new Error('version.json 缺少有效的 builtAt 时间');
  }

  let refCount = 0;
  let importCount = 0;
  const pages = [];

  // 3. HTML 里的相对资源引用
  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  for (const file of htmlFiles) {
    const html = await readFile(join(rootDir, file), 'utf8');
    const baseDir = dirname(join(rootDir, file));
    const localRefs = [];
    for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const ref = match[1].trim();
      if (!ref || isExternalRef(ref)) continue;
      if (ref.startsWith('/')) {
        throw new Error(`${file} 使用了绝对路径引用 ${ref}，GitHub Pages 子路径部署会失效`);
      }
      const target = resolve(baseDir, stripQueryAndHash(ref));
      if (!insideRoot(rootDir, target)) throw new Error(`${file} 的引用越出 dist：${ref}`);
      const found = await statTarget(target);
      if (!found) throw new Error(`${file} 引用的文件不存在：${ref}`);
      localRefs.push(ref);
      refCount += 1;
    }
    const pageDir = file === 'index.html' ? '' : `${dirname(file).split(sep).join('/')}/`;
    pages.push({ file, basePath: `/${pageDir}`, refs: localRefs });
  }

  // 4. ES Module 的相对导入（浏览器不能解析裸模块名）
  const jsFiles = files.filter((file) => /\.m?js$/.test(file));
  for (const file of jsFiles) {
    const source = await readFile(join(rootDir, file), 'utf8');
    const baseDir = dirname(join(rootDir, file));
    const specifiers = new Set();
    for (const match of source.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) specifiers.add(match[1]);
    for (const match of source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) specifiers.add(match[1]);
    for (const match of source.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) specifiers.add(match[1]);
    for (const specifier of specifiers) {
      if (/^https?:\/\//i.test(specifier)) continue;
      if (specifier.startsWith('/')) {
        throw new Error(`${file} 使用了绝对导入路径 ${specifier}`);
      }
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
        throw new Error(`${file} 使用了浏览器无法解析的裸模块名 ${specifier}`);
      }
      const cleanSpecifier = specifier.split('#')[0].split('?')[0];
      const target = resolve(baseDir, cleanSpecifier);
      if (!insideRoot(rootDir, target)) throw new Error(`${file} 的导入越出 dist：${specifier}`);
      const found = await statTarget(target);
      if (!found) throw new Error(`${file} 导入的文件不存在：${specifier}`);
      importCount += 1;
    }
  }

  // 5. CSS url() 引用
  const cssFiles = files.filter((file) => file.endsWith('.css'));
  for (const file of cssFiles) {
    const css = await readFile(join(rootDir, file), 'utf8');
    const baseDir = dirname(join(rootDir, file));
    for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      const ref = match[2].trim();
      if (!ref || isExternalRef(ref)) continue;
      if (ref.startsWith('/')) throw new Error(`${file} 使用了绝对路径 ${ref}`);
      const target = resolve(baseDir, stripQueryAndHash(ref));
      if (!insideRoot(rootDir, target) || !(await statTarget(target))) {
        throw new Error(`${file} 引用的资源不存在：${ref}`);
      }
      refCount += 1;
    }
  }

  // 6. 本地静态服务冒烟：构建产物放到任意静态托管上应能直接访问
  let smokeCount = 0;
  if (checkServer) {
    const server = createStaticServer(rootDir);
    await new Promise((resolvePromise, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolvePromise);
    });
    const address = server.address();
    const base = `http://127.0.0.1:${address.port}`;
    try {
      const pageChecks = htmlFiles
        .filter((file) => file === 'index.html' || file.endsWith('/index.html'))
        .map((file) => {
          const dir = dirname(file).split(sep).join('/');
          return [dir === '.' ? '/' : `/${dir}/`, file];
        });
      for (const [path] of pageChecks) {
        const response = await fetch(base + path);
        const body = await response.text();
        if (response.status !== 200) throw new Error(`静态服务 ${path} 返回 ${response.status}`);
        if (!/<!doctype html>/i.test(body)) throw new Error(`静态服务 ${path} 没有返回 HTML 页面`);
        smokeCount += 1;
      }
      const versionResponse = await fetch(`${base}/version.json`);
      if (versionResponse.status !== 200) throw new Error(`静态服务 /version.json 返回 ${versionResponse.status}`);
      await versionResponse.json();
      smokeCount += 1;

      const fetched = new Set();
      for (const page of pages) {
        for (const ref of page.refs) {
          const url = new URL(ref, `${base}${page.basePath}`);
          const path = url.pathname + url.search;
          if (fetched.has(path)) continue;
          fetched.add(path);
          const response = await fetch(`${base}${path}`);
          if (response.status !== 200) {
            throw new Error(`静态服务访问 ${path}（来自 ${page.file}）返回 ${response.status}`);
          }
          smokeCount += 1;
        }
      }
    } finally {
      await new Promise((resolvePromise) => server.close(resolvePromise));
    }
  }

  return {
    files: files.length,
    html: htmlFiles.length,
    scripts: jsFiles.length,
    refs: refCount,
    imports: importCount,
    smoke: smokeCount,
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  // 命令行传入的相对路径按当前工作目录解析；不传参数时校验项目自己的 dist/
  const distDir = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : resolve(projectRoot, 'dist');
  try {
    const summary = await verifyDist(distDir);
    console.log(
      `dist 校验通过：${summary.files} 个文件，${summary.imports} 条相对导入，${summary.refs} 条资源引用，${summary.smoke} 个静态请求`,
    );
  } catch (error) {
    console.error(`dist 校验失败：${error.message}`);
    process.exitCode = 1;
  }
}
