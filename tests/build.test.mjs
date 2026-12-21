import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from '../scripts/build.mjs';
import { verifyDist } from '../scripts/verify-dist.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(projectRoot, 'src');

async function walk(root, dir = root, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(root, full, out);
    else if (entry.isFile()) out.push(relative(root, full).split(sep).join('/'));
  }
  return out.sort();
}

async function makeTempDist() {
  const tmp = await mkdtemp(join(tmpdir(), 'tokenize-build-'));
  const distDir = join(tmp, 'dist');
  await build({
    srcDir,
    distDir,
    now: () => 1700000000000,
    isoNow: () => '2026-12-21T00:00:00.000Z',
  });
  return { tmp, distDir };
}

test('构建脚本：产物完整复制 src，附带合法 version.json，可通过 dist 校验与静态访问冒烟', async () => {
  const { tmp, distDir } = await makeTempDist();
  try {
    const srcFiles = await walk(srcDir);
    const distFiles = await walk(distDir);
    assert.deepEqual(
      distFiles,
      [...srcFiles, 'version.json'].sort(),
      'dist 应包含 src 的全部文件，并只多出 version.json',
    );
    const stamp = 1700000000000;
    for (const file of srcFiles) {
      const [srcContent, distContent] = await Promise.all([
        readFile(join(srcDir, file)),
        readFile(join(distDir, file)),
      ]);
      if (file.endsWith('.js') || file.endsWith('.html')) {
        // 构建会给 HTML 资源引用和 JS 相对导入加上 ?v=stamp，去掉版本号后应与 src 一致
        const stripVersion = (text) => text.split(`?v=${stamp}`).join('');
        assert.equal(stripVersion(distContent.toString('utf8')), srcContent.toString('utf8'), `dist/${file} 去掉版本号后应与 src/${file} 一致`);
      } else {
        assert.ok(srcContent.equals(distContent), `dist/${file} 应与 src/${file} 完全一致`);
      }
    }
    const builtHtml = await readFile(join(distDir, 'index.html'), 'utf8');
    assert.match(builtHtml, new RegExp(`\\.\\/js\\/ui\\.js\\?v=${stamp}`));
    const builtUi = await readFile(join(distDir, 'js', 'ui.js'), 'utf8');
    assert.match(builtUi, new RegExp(`from '\\.\\/engine\\.js\\?v=${stamp}'`));

    const version = JSON.parse(await readFile(join(distDir, 'version.json'), 'utf8'));
    assert.deepEqual(version, { stamp, builtAt: '2026-12-21T00:00:00.000Z' });

    const summary = await verifyDist(distDir);
    assert.ok(summary.files >= srcFiles.length + 1);
    assert.ok(summary.imports >= 1, '应校验到 ES Module 相对导入');
    assert.ok(summary.refs >= 2, '应校验到 HTML 相对资源引用');
    assert.ok(summary.smoke >= 3, '应完成首页、社区页与版本文件的静态访问');
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('dist 校验：缺少入口文件、导入缺失、绝对路径引用、版本文件损坏都会报错', async () => {
  // 缺少社区页
  {
    const { tmp, distDir } = await makeTempDist();
    try {
      await rm(join(distDir, 'community', 'index.html'));
      await assert.rejects(() => verifyDist(distDir, { checkServer: false }), /community\/index\.html/);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }

  // JS 相对导入指向不存在的文件
  {
    const { tmp, distDir } = await makeTempDist();
    try {
      const uiFile = join(distDir, 'js', 'ui.js');
      const source = await readFile(uiFile, 'utf8');
      await writeFile(uiFile, `${source}\nimport './definitely-missing.js';\n`, 'utf8');
      await assert.rejects(() => verifyDist(distDir, { checkServer: false }), /definitely-missing\.js/);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }

  // HTML 使用绝对路径，GitHub Pages 子路径下会 404
  {
    const { tmp, distDir } = await makeTempDist();
    try {
      const htmlFile = join(distDir, 'index.html');
      const html = await readFile(htmlFile, 'utf8');
      await writeFile(htmlFile, html.replace('</head>', '<link rel="stylesheet" href="/absolute.css"></head>'), 'utf8');
      await assert.rejects(() => verifyDist(distDir, { checkServer: false }), /绝对路径/);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }

  // 版本标记不合法
  {
    const { tmp, distDir } = await makeTempDist();
    try {
      await writeFile(join(distDir, 'version.json'), '{}\n', 'utf8');
      await assert.rejects(() => verifyDist(distDir, { checkServer: false }), /stamp/);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }
});

test('dist 校验：支持 main + dev 组合的嵌套预览页面', async () => {
  const stable = await makeTempDist();
  const preview = await makeTempDist();
  try {
    const { mkdir } = await import('node:fs/promises');
    const devDir = join(stable.distDir, 'dev');
    await mkdir(devDir, { recursive: true });
    await cp(preview.distDir, devDir, { recursive: true });
    const summary = await verifyDist(stable.distDir);
    assert.ok(summary.smoke >= 5, '组合站点应额外冒烟访问 /dev/ 与 /dev/community/');
  } finally {
    await rm(stable.tmp, { recursive: true, force: true });
    await rm(preview.tmp, { recursive: true, force: true });
  }
});

test('dist 校验：静态服务访问失败能被发现', async () => {
  const { tmp, distDir } = await makeTempDist();
  try {
    // 删除页面链接的样式文件后，文件校验或静态访问都应报错
    const htmlFile = join(distDir, 'index.html');
    const html = await readFile(htmlFile, 'utf8');
    assert.match(html, /style\.css/);
    await rm(join(distDir, 'style.css'));
    await assert.rejects(() => verifyDist(distDir), /style\.css/);
    // 确认入口文件本身存在，避免上面的断言由其他原因触发
    const info = await stat(join(distDir, 'index.html'));
    assert.ok(info.isFile());
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});
