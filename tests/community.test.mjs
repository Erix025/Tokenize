import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

function isBilingualText(value) {
  if (typeof value === 'string') return Boolean(value.trim());
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.every((key) => key === 'zh' || key === 'en') && Boolean(value.zh?.trim()) && Boolean(value.en?.trim());
}

function textOf(value) {
  return typeof value === 'string' ? value : value.zh;
}

test('社区故事线列表：forks.json 字段完整、链接合法、官方条目唯一', async () => {
  const raw = await readFile(new URL('../src/community/forks.json', import.meta.url), 'utf8');
  const list = JSON.parse(raw);
  assert.ok(Array.isArray(list) && list.length >= 1, 'forks.json 应是非空数组');
  const seen = new Set();
  for (const entry of list) {
    assert.ok(entry && typeof entry === 'object', '条目应为对象');
    assert.ok(isBilingualText(entry.name), 'name 应为非空字符串或 { zh, en }');
    assert.ok(typeof entry.author === 'string' && entry.author.trim(), '缺少 author');
    assert.ok(isBilingualText(entry.description), 'description 应为非空字符串或 { zh, en }');
    assert.match(entry.repo, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/, `repo 链接格式异常：${entry.repo}`);
    if (entry.demo) assert.match(entry.demo, /^https?:\/\//, `demo 链接格式异常：${entry.demo}`);
    if (entry.tags !== undefined) {
      assert.ok(Array.isArray(entry.tags), 'tags 应为数组');
      for (const tag of entry.tags) assert.ok(isBilingualText(tag), '每个 tag 应为非空字符串或 { zh, en }');
    }
    const repoKey = entry.repo.replace(/\/$/, '').toLowerCase();
    assert.ok(!seen.has(repoKey), `重复收录：${entry.repo}`);
    seen.add(repoKey);
  }
  const official = list.filter((entry) => entry.official === true);
  assert.equal(official.length, 1, '应有且仅有一个官方主线条目');
  assert.match(official[0].repo, /github\.com\/Erix025\/Tokenize\/?$/i);
  assert.ok(isBilingualText(official[0].name), '官方主线条目应同时提供中英文名称');
  assert.ok(isBilingualText(official[0].description), '官方主线条目应同时提供中英文简介');
});
