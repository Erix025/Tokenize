import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('社区故事线列表：forks.json 字段完整、链接合法、官方条目唯一', async () => {
  const raw = await readFile(new URL('../src/community/forks.json', import.meta.url), 'utf8');
  const list = JSON.parse(raw);
  assert.ok(Array.isArray(list) && list.length >= 1, 'forks.json 应是非空数组');
  const seen = new Set();
  for (const entry of list) {
    assert.ok(entry && typeof entry === 'object', '条目应为对象');
    assert.ok(typeof entry.name === 'string' && entry.name.trim(), '缺少 name');
    assert.ok(typeof entry.author === 'string' && entry.author.trim(), '缺少 author');
    assert.ok(typeof entry.description === 'string' && entry.description.trim(), '缺少 description');
    assert.match(entry.repo, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/, `repo 链接格式异常：${entry.repo}`);
    if (entry.demo) assert.match(entry.demo, /^https?:\/\//, `demo 链接格式异常：${entry.demo}`);
    if (entry.tags !== undefined) assert.ok(Array.isArray(entry.tags), 'tags 应为数组');
    const repoKey = entry.repo.replace(/\/$/, '').toLowerCase();
    assert.ok(!seen.has(repoKey), `重复收录：${entry.repo}`);
    seen.add(repoKey);
  }
  const official = list.filter((entry) => entry.official === true);
  assert.equal(official.length, 1, '应有且仅有一个官方主线条目');
  assert.match(official[0].repo, /github\.com\/Erix025\/Tokenize\/?$/i);
});
