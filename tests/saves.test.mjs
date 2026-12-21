import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CONFIG } from '../src/content/index.js';
import { createInitialState, claimFirstHands, serializeState, tick, computeFactors } from '../src/js/engine.js';
import {
  LIBRARY_KEY,
  LEGACY_KEY,
  LIBRARY_VERSION,
  MAX_SAVE_NAME,
  createEmptyLibrary,
  serializeLibrary,
  sanitizeLibrary,
  libraryFromLegacy,
  getActiveSave,
  findSave,
  addSave,
  removeSave,
  renameSave,
} from '../src/js/saves.js';

test('草稿本：初始一页草稿、新建第二页、两页互不影响', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 1000);
  assert.equal(lib.version, LIBRARY_VERSION);
  assert.equal(lib.saves.length, 1);
  assert.equal(lib.activeId, 'd1');
  assert.equal(lib.saves[0].name, '草稿 1');
  assert.equal(lib.saves[0].createdAt, 1000);
  assert.equal(lib.saves[0].updatedAt, 1000);
  assert.equal(lib.saves[0].state.firstHandsClaimed, false);
  assert.ok(LIBRARY_KEY.startsWith('gc:tokenize:'));
  assert.ok(LEGACY_KEY.startsWith('gc:tokenize:'));

  // 第一页推进
  const first = getActiveSave(lib);
  claimFirstHands(first.state, DEFAULT_CONFIG);
  tick(first.state, 4, DEFAULT_CONFIG);

  // 新建第二页
  const entry = addSave(lib, DEFAULT_CONFIG, 2000);
  assert.equal(entry.name, '草稿 2');
  assert.equal(entry.id, 'd2');
  assert.equal(lib.saves.length, 2);
  assert.equal(lib.nextSeq, 3);
  assert.equal(entry.state.firstHandsClaimed, false);

  // 两页互相独立
  assert.equal(getActiveSave(lib).id, 'd1');
  entry.state.firstHandsClaimed = true;
  tick(entry.state, 2, DEFAULT_CONFIG);
  assert.ok(first.state.totalTokens > 0);
  assert.ok(entry.state.totalTokens > 0);
  assert.ok(Math.abs(first.state.totalTokens - entry.state.totalTokens) > 1e-9);
  assert.notEqual(first.state.researchedIds, entry.state.researchedIds);
});

test('草稿本：改名、删除、删光后自动补新页、当前页回退', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 0);
  addSave(lib, DEFAULT_CONFIG, 1); // d2
  addSave(lib, DEFAULT_CONFIG, 2); // d3
  lib.activeId = 'd2';

  assert.equal(renameSave(lib, 'd2', '  主线冲刺  '), true);
  assert.equal(findSave(lib, 'd2').name, '主线冲刺');
  assert.equal(renameSave(lib, 'd2', '   '), false);
  assert.equal(findSave(lib, 'd2').name, '主线冲刺');
  assert.equal(renameSave(lib, 'd2', 'x'.repeat(60)), true);
  assert.equal(findSave(lib, 'd2').name.length, MAX_SAVE_NAME);
  assert.equal(renameSave(lib, 'nope', '名字'), false);

  // 删除非当前页
  let res = removeSave(lib, 'd3', DEFAULT_CONFIG, 3);
  assert.equal(res.removed, true);
  assert.equal(lib.saves.length, 2);
  assert.equal(lib.activeId, 'd2');

  // 删除当前页：activeId 回退到剩下的一页
  res = removeSave(lib, 'd2', DEFAULT_CONFIG, 4);
  assert.equal(res.removed, true);
  assert.equal(lib.activeId, 'd1');
  assert.equal(lib.saves.length, 1);

  // 删除最后一页：自动补一页全新的空草稿
  res = removeSave(lib, 'd1', DEFAULT_CONFIG, 5);
  assert.equal(res.removed, true);
  assert.equal(lib.saves.length, 1);
  assert.ok(res.replacement);
  assert.equal(lib.activeId, res.replacement.id);
  assert.equal(lib.saves[0].state.firstHandsClaimed, false);
  assert.equal(lib.saves[0].name, '草稿 4');

  // 再新建时编号继续递增，id 不重复
  const next = addSave(lib, DEFAULT_CONFIG, 6);
  assert.equal(next.name, '草稿 5');
  assert.ok(new Set(lib.saves.map((save) => save.id)).size === lib.saves.length);
  assert.equal(removeSave(lib, 'nope').removed, false);
});

test('草稿本：序列化往返与脏数据清洗', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 100);
  const s = lib.saves[0].state;
  claimFirstHands(s);
  tick(s, 3);
  s.tokens = 12;
  s.cash = 7;
  s.socialTier = 2;
  addSave(lib, DEFAULT_CONFIG, 200);
  lib.activeId = 'd2';
  renameSave(lib, 'd2', '第二页');

  const raw = serializeLibrary(lib);
  const restored = sanitizeLibrary(raw, DEFAULT_CONFIG, 999);
  assert.deepEqual(restored, JSON.parse(raw));
  assert.equal(restored.activeId, 'd2');
  assert.equal(restored.saves[0].state.cash, 7);
  assert.equal(restored.saves[1].name, '第二页');

  // 损坏 / 非对象 / 未来版本
  assert.equal(sanitizeLibrary('{oops'), null);
  assert.equal(sanitizeLibrary('null'), null);
  assert.equal(sanitizeLibrary(JSON.stringify({ version: 99, saves: [] })), null);
  assert.equal(sanitizeLibrary(JSON.stringify({ nope: true })), null);

  // 空 saves → 给一份新的空草稿本
  const fresh = sanitizeLibrary(JSON.stringify({ version: 1, saves: [] }), DEFAULT_CONFIG, 555);
  assert.equal(fresh.saves.length, 1);
  assert.equal(fresh.saves[0].state.firstHandsClaimed, false);
  assert.equal(fresh.saves[0].createdAt, 555);

  // 脏数据：重复 id、非法 state、空名字、错误 activeId
  const dirty = sanitizeLibrary(
    JSON.stringify({
      version: 1,
      activeId: 'missing',
      nextSeq: 2,
      saves: [
        { id: 'd1', name: '  ', createdAt: 1, updatedAt: 2, state: { firstHandsClaimed: true, cash: -5, tokens: 9 } },
        { id: 'd1', name: '重名', state: 'garbage' },
        null,
        { id: 'bad id!', name: '草稿 9', state: { firstHandsClaimed: true } },
      ],
    }),
    DEFAULT_CONFIG,
    777,
  );
  assert.equal(dirty.saves.length, 3);
  assert.equal(new Set(dirty.saves.map((x) => x.id)).size, 3);
  assert.equal(dirty.saves[0].name, '草稿 1');
  assert.equal(dirty.saves[0].state.cash, 0);
  assert.equal(dirty.saves[0].state.tokens, 9);
  assert.equal(dirty.saves[0].state.firstHandsClaimed, true);
  assert.equal(dirty.activeId, dirty.saves[0].id);
  assert.ok(dirty.nextSeq >= 10);
  for (const save of dirty.saves) {
    assert.ok(save.state && Array.isArray(save.state.researchedIds));
    assert.ok(Number.isFinite(save.createdAt) && Number.isFinite(save.updatedAt));
  }
});

test('草稿本：旧版单存档迁移为一页草稿', () => {
  const old = createInitialState();
  claimFirstHands(old);
  old.cash = 33;
  old.tokens = 12;
  old.researchedIds.push('one-to-one');
  const rawLegacy = serializeState(old, 1234, DEFAULT_CONFIG);

  const lib = libraryFromLegacy(rawLegacy, DEFAULT_CONFIG, 5000);
  assert.ok(lib);
  assert.equal(lib.saves.length, 1);
  assert.equal(lib.activeId, 'd1');
  assert.equal(lib.saves[0].name, '草稿 1');
  assert.equal(lib.saves[0].state.cash, 33);
  assert.equal(lib.saves[0].state.tokens, 12);
  assert.equal(lib.saves[0].state.firstHandsClaimed, true);
  assert.ok(lib.saves[0].state.researchedIds.includes('one-to-one'));
  assert.equal(lib.nextSeq, 2);
  assert.ok(computeFactors(lib.saves[0].state, DEFAULT_CONFIG).tps > 0);

  // 损坏的旧存档不迁移
  assert.equal(libraryFromLegacy('{oops', DEFAULT_CONFIG, 0), null);
  assert.equal(libraryFromLegacy(null, DEFAULT_CONFIG, 0), null);
  assert.equal(libraryFromLegacy(JSON.stringify({ version: 999 }), DEFAULT_CONFIG, 0), null);
});
