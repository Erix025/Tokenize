import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CONFIG } from '../src/content/index.js';
import { createInitialState, claimFirstHands, serializeState, sanitizeState, tick, computeFactors, evaluateEvents, computePower, computeRates, syncDerived } from '../src/js/engine.js';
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
  exportLibrary,
  importLibrary,
  NOTEBOOK_EXPORT_FORMAT,
  NOTEBOOK_EXPORT_VERSION,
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
  evaluateEvents(s, DEFAULT_CONFIG);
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


test('草稿本导入导出：多草稿往返保留进度，导入追加隔离且不切换当前页', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 1000);
  const first = getActiveSave(lib);
  claimFirstHands(first.state);
  tick(first.state, 5);
  first.state.cash = 42;
  first.state.tokens = 77;
  first.state.researchedIds.push('one-to-one');
  first.state.socialTier = 2;
  renameSave(lib, 'd1', '主线进度');
  const second = addSave(lib, DEFAULT_CONFIG, 2000, '支线实验');
  second.state.cash = 9;
  tick(second.state, 1);
  lib.activeId = 'd1';

  const exportedRaw = exportLibrary(lib, 1700000000000);
  const envelope = JSON.parse(exportedRaw);
  assert.equal(envelope.format, NOTEBOOK_EXPORT_FORMAT);
  assert.equal(envelope.formatVersion, NOTEBOOK_EXPORT_VERSION);
  assert.equal(envelope.exportedAt, new Date(1700000000000).toISOString());
  assert.equal(envelope.library.saves.length, 2);

  // 导入到另一份已经有内容的草稿本：只追加，不覆盖，也不切换当前页
  const target = createEmptyLibrary(DEFAULT_CONFIG, 3000);
  const targetActive = getActiveSave(target);
  targetActive.state.cash = 555;
  const result = importLibrary(target, exportedRaw, DEFAULT_CONFIG, 4000);
  assert.equal(result.ok, true);
  assert.equal(result.added.length, 2);
  assert.equal(target.saves.length, 3);
  assert.equal(target.activeId, 'd1');
  assert.equal(getActiveSave(target).state.cash, 555);
  assert.equal(new Set(target.saves.map((save) => save.id)).size, 3);
  assert.equal(result.added[0].name, '主线进度');
  assert.equal(result.added[0].state.cash, 42);
  assert.equal(result.added[0].state.tokens, 77);
  assert.ok(result.added[0].state.researchedIds.includes('one-to-one'));
  assert.equal(result.added[0].state.socialTier, 2);
  assert.equal(result.added[1].name, '支线实验');
  assert.equal(result.added[1].state.cash, 9);
  assert.equal(result.added[1].state.firstHandsClaimed, false);
  assert.equal(target.nextSeq, 4);

  // 重复导入同一文件：再追加两份，id 不冲突，已有内容不受影响
  const again = importLibrary(target, exportedRaw, DEFAULT_CONFIG, 5000);
  assert.equal(again.ok, true);
  assert.equal(again.added.length, 2);
  assert.equal(target.saves.length, 5);
  assert.equal(new Set(target.saves.map((save) => save.id)).size, 5);
  assert.equal(getActiveSave(target).state.cash, 555);

  // 导出 → 清洗往返后进度一致
  const roundTrip = sanitizeLibrary(serializeLibrary(target), DEFAULT_CONFIG, 6000);
  assert.equal(roundTrip.saves.length, 5);
  assert.equal(roundTrip.saves.find((save) => save.name === '主线进度').state.cash, 42);
});

test('草稿本导入：兼容旧版单存档与裸 state，并迁移旧字段', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 0);

  // 旧版单存档信封（含已失效的旧商品 id 和缺失的新字段）
  const oldState = createInitialState(DEFAULT_CONFIG);
  claimFirstHands(oldState);
  oldState.cash = 18;
  oldState.purchasedCounts.recruit = 2; // 旧字段
  oldState.purchasedCounts.literacy = 3;
  const legacyEnvelope = JSON.stringify({ version: 2, savedAt: 123, state: oldState });
  const res = importLibrary(lib, legacyEnvelope, DEFAULT_CONFIG, 700);
  assert.equal(res.ok, true);
  assert.equal(res.added.length, 1);
  assert.equal(res.added[0].state.cash, 18);
  assert.equal(res.added[0].state.firstHandsClaimed, true);
  assert.ok(Array.isArray(res.added[0].state.researchedIds));
  assert.equal(res.added[0].state.socialTier, 1);

  // 裸 state 对象
  const bare = { firstHandsClaimed: true, tokens: 21, cash: 4, researchedIds: ['finger-counting'] };
  const res2 = importLibrary(lib, JSON.stringify(bare), DEFAULT_CONFIG, 800, (n) => `Draft ${n}`);
  assert.equal(res2.ok, true);
  assert.equal(res2.added[0].state.tokens, 21);
  assert.equal(res2.added[0].name, 'Draft 3');

  // 原始草稿本 JSON（本地存储内容）也能导入
  const rawLib = sanitizeLibrary(JSON.stringify({ version: 1, activeId: 'd1', nextSeq: 2, saves: [{ id: 'd1', name: '原始页', state: bare }] }), DEFAULT_CONFIG, 900);
  const res3 = importLibrary(lib, JSON.stringify(rawLib), DEFAULT_CONFIG, 1000);
  assert.equal(res3.ok, true);
  assert.equal(res3.added[0].state.tokens, 21);
});

test('草稿本导入：损坏、未知格式、空内容与未来版本都有明确错误码', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 0);
  const errors = (raw) => {
    const res = importLibrary(lib, raw, DEFAULT_CONFIG, 1);
    assert.equal(res.ok, false);
    assert.equal(lib.saves.length, 1, '失败时不应改动草稿本');
    return res.code;
  };
  assert.equal(errors('{oops'), 'invalid-json');
  assert.equal(errors('null'), 'invalid-format');
  assert.equal(errors('[]'), 'invalid-format');
  assert.equal(errors(JSON.stringify({ hello: 'world' })), 'invalid-format');
  assert.equal(errors(JSON.stringify({ format: 'other-app', formatVersion: 1 })), 'unsupported-format');
  assert.equal(errors(JSON.stringify({ format: NOTEBOOK_EXPORT_FORMAT, formatVersion: 99, library: { saves: [] } })), 'unsupported-version');
  assert.equal(errors(JSON.stringify({ format: NOTEBOOK_EXPORT_FORMAT, formatVersion: 1, library: { version: 99, saves: [] } })), 'unsupported-version');
  assert.equal(errors(JSON.stringify({ version: 1, saves: [] })), 'empty');
  assert.equal(errors(JSON.stringify({ version: 1, saves: [{ name: '坏页', state: 'garbage' }, null] })), 'no-valid-saves');
  assert.equal(errors(JSON.stringify({ version: 999, savedAt: 1, state: { tokens: 1 } })), 'unsupported-version');
  assert.equal(errors(JSON.stringify({ state: { version: 999, tokens: 1 } })), 'unsupported-version');
  assert.equal(errors(JSON.stringify({ tokens: 1, version: 999 })), 'unsupported-version');
  assert.equal(lib.nextSeq, 2);
});


test('草稿本导入导出：Stage 1 存档的模型、合同、札记、跃迁与动力状态完整保留', () => {
  const cfg = DEFAULT_CONFIG;
  const rich = createInitialState(cfg);
  claimFirstHands(rich, cfg);
  rich.stage = 1;
  rich.socialTier = 9;
  rich.baseProductivity = 5000;
  rich.researchedIds = [
    'finger-counting',
    'lever-mechanics', 'gear-teeth', 'transmission-shaft', 'belt-drive',
    'mechanical-digits', 'carry-mechanism', 'precision-manufacturing', 'hand-cranked-adder',
    'reversible-crank', 'cranked-subtractor', 'cranked-four-ops', 'cranked-multiplier', 'cranked-line',
    'standardized-parts', 'gear-cutting-mill', 'interchangeable-parts', 'clockwork-governor', 'precision-line',
    'animal-treadmill', 'wind-sail', 'central-drive', 'water-power',
  ];
  rich.purchasedCounts['animal-drive'] = 2;
  rich.purchasedCounts['water-wheel'] = 1;
  rich.purchasedCounts['crank-operator'] = 4;
  rich.activeModelId = 'model-0.6b';
  rich.discoveredNoteIds = ['note-flowing-water', 'note-power-complaint', 'note-steam-lid'];
  rich.triggeredContractIds = ['contract-trial'];
  rich.triggeredTransitionIds = ['transition-0-1'];
  const normalized = sanitizeState(rich, cfg);
  Object.assign(rich, normalized);
  const beforePower = computePower(rich, cfg);
  const beforeRates = computeRates(rich, cfg);
  assert.equal(beforePower.active, true);
  assert.ok(beforePower.ratedPower > 0);

  const source = createEmptyLibrary(cfg, 1000);
  source.saves[0].state = rich;
  const raw = exportLibrary(source, 1700000000000);
  const target = createEmptyLibrary(cfg, 2000);
  const result = importLibrary(target, raw, cfg, 3000);
  assert.equal(result.ok, true);
  const imported = result.added[0].state;
  assert.equal(imported.stage, 1);
  assert.equal(imported.socialTier, 9);
  assert.equal(imported.activeModelId, 'model-0.6b');
  assert.deepEqual(imported.discoveredNoteIds, rich.discoveredNoteIds);
  assert.deepEqual(imported.triggeredContractIds, ['contract-trial']);
  assert.deepEqual(imported.triggeredTransitionIds, ['transition-0-1']);
  assert.equal(imported.purchasedCounts['animal-drive'], 2);
  assert.equal(imported.purchasedCounts['water-wheel'], 1);
  const afterPower = computePower(imported, cfg);
  const afterRates = computeRates(imported, cfg);
  assert.ok(Math.abs(afterPower.ratedPower - beforePower.ratedPower) < 1e-9);
  assert.ok(Math.abs(afterPower.capacity - beforePower.capacity) < 1e-9);
  assert.ok(Math.abs(afterRates.effectiveTps - beforeRates.effectiveTps) < 1e-9);
  assert.ok(Math.abs(afterRates.incomeRate - beforeRates.incomeRate) < 1e-9);
});
