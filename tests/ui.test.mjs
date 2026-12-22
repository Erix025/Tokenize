import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('视图样式：所有页面视图都有对应的显示规则', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  for (const view of ['bench', 'research', 'shop', 'notebook', 'notes', 'journey']) {
    assert.ok(
      css.includes(`[data-view="${view}"] .view-${view}`),
      `style.css 缺少 ${view} 视图的显示规则，切换页面会空白`,
    );
  }
});
