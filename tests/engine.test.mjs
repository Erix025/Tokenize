import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_CONFIG,
  SAVE_KEY,
  TECHNOLOGIES,
  SHOP_ITEMS,
  SOCIAL_TIERS,
  SUB_STAGES,
  SPEED_OPTIONS,
  FACTOR_INFO,
} from '../src/content/index.js';
import { SCRATCHPAD_TEMPLATES, TIER_SCENE_NAMES, renderTierScene } from '../src/js/scratchpad.js';
import {
  createInitialState,
  claimFirstHands,
  computeFactors,
  computeRates,
  computeEducation,
  computeCapacity,
  tick,
  setSaleRatio,
  setSpeed,
  getShopCost,
  previewShopPurchase,
  buyShopItem,
  getTierUpgradeInfo,
  upgradeSocialTier,
  researchTech,
  getTechStatus,
  getTechCost,
  getTechModifiers,
  getResearchEduDrop,
  computeSplitEfficiency,
  getScratchpadTech,
  getRecentSideTechs,
  serializeState,
  deserializeState,
  sanitizeState,
  findTech,
  findShopItem,
  syncDerived,
  evaluateEvents,
  getNotebookProgress,
  isKeyNotebookComplete,
  getCurrentModel,
  computeEffectiveTps,
  evaluateContracts,
  evaluateTransitions,
  techEra,
  isMechanicalShopUnlocked,
  computePower,
} from '../src/js/engine.js';

function started(overrides = {}) {
  const state = createInitialState();
  claimFirstHands(state);
  return Object.assign(state, overrides);
}

function snapshot(state) {
  return JSON.parse(JSON.stringify(state));
}

function techName(id) {
  return findTech(DEFAULT_CONFIG, id).name;
}

// 按 config 顺序研究一批主线科技（需要足够的 Token 和前置顺序）
function researchMainline(state, ids, cfg = DEFAULT_CONFIG) {
  for (const id of ids) {
    const res = researchTech(state, id, cfg);
    assert.equal(res.ok, true, `应能研究 ${id}：${res.message}`);
  }
}

test('初始状态与第一双手：0 元领取一次，之后开始自动生产', () => {
  const state = createInitialState();
  assert.equal(state.cash, 0);
  assert.equal(state.tokens, 0);
  assert.equal(state.totalTokens, 0);
  assert.equal(state.workers, 0);
  assert.equal(state.baseProductivity, 1);
  assert.equal(state.educationLevel, 0);
  assert.equal(state.organizationLevel, 0);
  assert.equal(state.saleRatio, 0.5);
  assert.equal(state.speed, 1);
  assert.equal(state.stage, 0);
  assert.equal(state.socialTier, 1);
  assert.equal(state.workspaceCapacity, 1);
  assert.deepEqual(state.researchedIds, ['finger-counting']);
  assert.equal(state.firstHandsClaimed, false);
  for (const item of SHOP_ITEMS) assert.equal(state.purchasedCounts[item.id], 0);

  const capBefore = computeCapacity(state);
  assert.equal(capBefore.tierCap, 4);
  assert.equal(capBefore.workspaceCapacity, 1);
  assert.equal(capBefore.nmax, 1); // min(C_tier, C_workspace)
  assert.equal(capBefore.workers, 0);

  // 还没领第一双手时，N=0，TPS=0，不产出
  const before = computeFactors(state);
  assert.equal(before.N, 0);
  assert.equal(before.tps, 0);
  assert.deepEqual(tick(state, 5), { produced: 0, sold: 0, retained: 0, income: 0 });

  // 0 元领取第一双手
  const first = claimFirstHands(state);
  assert.equal(first.ok, true);
  assert.equal(state.firstHandsClaimed, true);
  assert.equal(state.workers, 1);
  assert.equal(state.cash, 0);
  const factors = computeFactors(state);
  assert.equal(factors.N, 1);
  assert.equal(factors.P, 1);
  assert.equal(factors.E, 0.5);
  assert.equal(factors.B, 1);
  assert.equal(factors.tps, 0.5);

  tick(state, 1);
  assert.ok(state.totalTokens > 0);
  assert.ok(state.cash > 0);
  assert.ok(state.tokens > 0);

  // 不能重复领取
  const snap = snapshot(state);
  const second = claimFirstHands(state);
  assert.equal(second.ok, false);
  assert.match(second.message, /已经领取/);
  assert.deepEqual(state, snap);
  assert.equal(state.workers, 1);
});

test('出售比例 0%、50%、100% 与双币余额一致，切换只影响未来生产', () => {
  const focus = DEFAULT_CONFIG.economy.focusBonus;
  for (const [ratio, expectedTokens, expectedCash] of [
    [0, 5 * (1 + focus), 0],
    [0.5, 2.5, 2.5],
    [1, 0, 5 * (1 + focus)],
  ]) {
    const state = started();
    setSaleRatio(state, ratio);
    const result = tick(state, 10); // TPS 0.5 × 10 秒 = 5 Token（主渠道另有专精加成）
    assert.ok(Math.abs(result.produced - 5) < 1e-9 || Math.abs(result.produced - (5 * (1 + focus))) < 1e-9);
    assert.ok(Math.abs(result.produced - (expectedTokens + expectedCash)) < 1e-9);
    assert.ok(Math.abs(state.tokens - expectedTokens) < 1e-9);
    assert.ok(Math.abs(state.cash - expectedCash) < 1e-9);
    assert.ok(Math.abs(state.totalTokens - (expectedTokens + expectedCash)) < 1e-9);
    assert.ok(Math.abs(state.totalCash - expectedCash) < 1e-9);
  }

  const state = started();
  tick(state, 2);
  assert.ok(Math.abs(state.tokens - 0.5) < 1e-9);
  assert.ok(Math.abs(state.cash - 0.5) < 1e-9);
  setSaleRatio(state, 1);
  tick(state, 2);
  assert.ok(Math.abs(state.tokens - 0.5) < 1e-9, '之前保留的库存不受比例切换影响');
  assert.ok(Math.abs(state.cash - (0.5 + 1 * (1 + focus))) < 1e-9);
  assert.ok(Math.abs(state.totalTokens - (1 + 1 * (1 + focus))) < 1e-9);
});

test('专精加成：超过 50% 的去向线性提速，50% 对半没有加成', () => {
  const state = started();
  state.saleRatio = 0.5;
  let rates = computeRates(state);
  assert.ok(Math.abs(rates.sellEfficiency - 1) < 1e-9);
  assert.ok(Math.abs(rates.keepEfficiency - 1) < 1e-9);

  state.saleRatio = 0.75;
  rates = computeRates(state);
  assert.ok(Math.abs(rates.sellEfficiency - 1.125) < 1e-9);
  assert.ok(Math.abs(rates.keepEfficiency - 1) < 1e-9);
  assert.ok(Math.abs(rates.incomeRate - rates.tps * 0.75 * 1.125) < 1e-9);
  assert.ok(Math.abs(rates.keepRate - rates.tps * 0.25) < 1e-9);

  const keepHeavy = started({ saleRatio: 0.25 });
  const keepRates = computeRates(keepHeavy);
  assert.ok(Math.abs(keepRates.keepEfficiency - 1.125) < 1e-9);
  assert.ok(Math.abs(keepRates.sellEfficiency - 1) < 1e-9);

  // 切到全卖时提示专精加成
  const fullSell = started();
  const res = setSaleRatio(fullSell, 1);
  assert.equal(res.ok, true);
  assert.match(res.message, /专精/);
  assert.match(res.message, /25%/);
});

test('容量约束：Nmax = min(C_tier, 工位)，满了不能招募，扩建/升级后可以', () => {
  const state = started({ cash: 1000 });

  // 初始只有 1 个工位，第一双手已占满
  let cap = computeCapacity(state);
  assert.equal(cap.nmax, 1);
  assert.equal(cap.full, true);

  const blockedSnap = snapshot(state);
  const blocked = buyShopItem(state, 'helper');
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /工位不足/);
  assert.match(blocked.message, /工位/);
  assert.deepEqual(state, blockedSnap);
  assert.equal(state.workers, 1);

  // 预览也标出工位不足
  const previewBlocked = previewShopPurchase(state, 'helper');
  assert.equal(previewBlocked.capacityBlocked, true);
  assert.equal(previewBlocked.blockReason, 'workspace');
  assert.equal(previewBlocked.capacityShortfall, 1);
  assert.equal(previewBlocked.canBuy, false);

  // 扩建共同劳动点后，工位容量 1 → 2，可以招募
  const spot = buyShopItem(state, 'labor-spot');
  assert.equal(spot.ok, true);
  assert.equal(state.workspaceCapacity, 2);
  cap = computeCapacity(state);
  assert.equal(cap.nmax, 2);
  assert.equal(cap.full, false);

  const hired = buyShopItem(state, 'helper');
  assert.equal(hired.ok, true);
  assert.equal(state.workers, 2);
  assert.equal(getShopCost(state, 'helper'), 6); // 5 × 1.2

  // 继续扩建：层级 0A 最多组织 4 人，工位扩到 4 之后 Nmax 就被 C_tier 卡住
  for (let i = 0; i < 2; i += 1) assert.equal(buyShopItem(state, 'labor-spot').ok, true);
  assert.equal(state.workspaceCapacity, 4);
  cap = computeCapacity(state);
  assert.equal(cap.tierCap, 4);
  assert.equal(cap.nmax, 4);

  assert.equal(buyShopItem(state, 'helper').ok, true);
  assert.equal(buyShopItem(state, 'helper').ok, true);
  assert.equal(state.workers, 4);

  // 层级上限已满：再买工位会被明确拦下
  const tierBlocked = buyShopItem(state, 'labor-spot');
  assert.equal(tierBlocked.ok, false);
  assert.match(tierBlocked.message, /层级/);
  const previewTier = previewShopPurchase(state, 'labor-spot');
  assert.equal(previewTier.blockReason, 'tier');
  assert.equal(previewTier.canBuy, false);

  // 招募也满了：需要提升社会组织层级
  const fullRecruit = buyShopItem(state, 'helper');
  assert.equal(fullRecruit.ok, false);
  assert.match(fullRecruit.message, /工位不足/);
});

test('社会组织层级：受主线科技里程碑与现金约束，升级后解锁对应商品与容量', () => {
  const state = started({ cash: 100000, tokens: 100000000 });

  // 层级 2 的商品在 0A 阶段不展示也不可买
  assert.equal(previewShopPurchase(state, 'calculator').unlock, false);
  const lockedSnap = snapshot(state);
  const lockedRes = buyShopItem(state, 'calculator');
  assert.equal(lockedRes.ok, false);
  assert.match(lockedRes.message, /解锁|升级/);
  assert.deepEqual(state, lockedSnap);

  // 科技里程碑没达成时不能升级
  let info = getTierUpgradeInfo(state);
  assert.equal(info.nextTier.tier, 2);
  assert.deepEqual(info.missingTechs, ['place-value']);
  assert.equal(info.techMet, false);
  assert.equal(info.canUpgrade, false);
  const noTech = upgradeSocialTier(state);
  assert.equal(noTech.ok, false);
  assert.match(noTech.message, /主线科技/);
  assert.equal(state.socialTier, 1);

  // 完成主线到十进制位值记法
  researchMainline(state, [
    'one-to-one',
    'tally-sticks',
    'tally-knots',
    'notch-records',
    'number-symbols',
    'zero',
    'place-value',
  ]);
  info = getTierUpgradeInfo(state);
  const tier2Cost = SOCIAL_TIERS.find((tier) => tier.tier === 2).upgradeCost;
  assert.ok(tier2Cost > 0);
  assert.equal(info.techMet, true);
  assert.equal(info.cost, tier2Cost);
  assert.equal(info.canUpgrade, true);

  // 现金不足时状态不变
  const poor = started({ cash: tier2Cost - 1, tokens: 100000000 });
  researchMainline(poor, [
    'one-to-one',
    'tally-sticks',
    'tally-knots',
    'notch-records',
    'number-symbols',
    'zero',
    'place-value',
  ]);
  const poorSnap = snapshot(poor);
  const noCash = upgradeSocialTier(poor);
  assert.equal(noCash.ok, false);
  assert.match(noCash.message, /现金不足/);
  assert.match(noCash.message, /还差 1/);
  assert.deepEqual(poor, poorSnap);

  // 升级成功：扣升级费，C_tier 4 → 9，解锁层级 2 商品
  const beforeFactors = computeFactors(state);
  const beforeCash = state.cash;
  const up = upgradeSocialTier(state);
  assert.equal(up.ok, true);
  assert.equal(state.socialTier, 2);
  assert.equal(state.cash, beforeCash - tier2Cost);
  assert.equal(computeCapacity(state).tierCap, 9);
  assert.deepEqual(computeFactors(state), beforeFactors, '升级社会组织本身不改变 TPS 因子');
  const calcPreview = previewShopPurchase(state, 'calculator');
  assert.equal(calcPreview.unlock, true);
  assert.equal(calcPreview.current, true);

  // 旧层级商品（帮手、共同劳动点、火塘、棚）被新一层的设施取代，不再出售
  for (const oldId of ['helper', 'labor-spot', 'fire-pit', 'shelter']) {
    const oldPreview = previewShopPurchase(state, oldId);
    assert.equal(oldPreview.retired, true, `${oldId} 应已退场`);
    assert.equal(oldPreview.current, false);
    assert.equal(oldPreview.canBuy, false);
  }
  const retiredSnap = snapshot(state);
  const retiredRes = buyShopItem(state, 'helper');
  assert.equal(retiredRes.ok, false);
  assert.match(retiredRes.message, /取代/);
  assert.deepEqual(state, retiredSnap);

  // 层级 2 商品可以买了；计算员每次 +1 人手，只在工位够的时候
  assert.equal(state.workers, 1);
  const c0 = buyShopItem(state, 'calculator');
  assert.equal(c0.ok, false);
  assert.match(c0.message, /还需要 1 个工位/);
  assert.equal(buyShopItem(state, 'long-table').ok, true); // +2 工位 → 3
  const calc = buyShopItem(state, 'calculator');
  assert.equal(calc.ok, true);
  assert.equal(state.workers, 2);
  assert.equal(state.purchasedCounts.calculator, 1);
  assert.equal(getShopCost(state, 'calculator'), 22 * 1.28);

  // 第零阶段最高层级是人工计算工坊（层级 5），机械时代延续到层级 10 自动机械工场
  const stage0Tier = SOCIAL_TIERS.find((tier) => tier.tier === 5);
  assert.equal(stage0Tier.name, '人工计算工坊');
  assert.equal(stage0Tier.tierCapacity, 40);
  const mechanicStart = SOCIAL_TIERS.find((tier) => tier.tier === 6);
  assert.equal(mechanicStart.id, '1A');
  assert.equal(mechanicStart.name, '机械作坊');
  assert.equal(mechanicStart.tierCapacity, 48);
  assert.deepEqual(mechanicStart.milestoneTechs, ['hand-cranked-adder']);
  const lastTier = SOCIAL_TIERS[SOCIAL_TIERS.length - 1];
  assert.equal(SOCIAL_TIERS.length, 10);
  assert.equal(lastTier.tier, 10);
  assert.equal(lastTier.id, '1E');
  assert.equal(lastTier.name, '自动机械工场');
  assert.equal(lastTier.tierCapacity, 80);
});

test('商店购买：扣正确现金，资源不足时状态不变，只影响指定因子', () => {
  // 现金不足：不改变任何状态
  const poor = started();
  const poorSnap = snapshot(poor);
  const denied = buyShopItem(poor, 'shelter');
  assert.equal(denied.ok, false);
  assert.match(denied.message, /现金不足/);
  assert.match(denied.message, /还差/);
  assert.deepEqual(poor, poorSnap);

  // 组织增益：B 1.00 → 1.06，不影响 N / P / E
  const bState = started({ cash: 5 });
  const beforeB = computeFactors(bState);
  assert.equal(buyShopItem(bState, 'fire-pit').ok, true);
  const afterB = computeFactors(bState);
  assert.equal(bState.cash, 0);
  assert.ok(Math.abs(afterB.B - 1.06) < 1e-9);
  assert.equal(afterB.N, beforeB.N);
  assert.equal(afterB.P, beforeB.P);
  assert.equal(afterB.E, beforeB.E);
  assert.equal(getShopCost(bState, 'fire-pit'), 5 * 1.4);

  // 教育：E 0.50 → 0.60，不影响 N / P / B（需要先到层级 2）
  const eduState = started({ cash: 100, socialTier: 2 });
  syncDerived(eduState);
  const edu = buyShopItem(eduState, 'oral-teaching');
  assert.equal(edu.ok, true);
  assert.equal(eduState.educationLevel, 1);
  const eduFactors = computeFactors(eduState);
  assert.ok(Math.abs(eduFactors.E - 0.6) < 1e-9);
  assert.equal(eduFactors.N, 1);
  assert.equal(eduFactors.P, 1);
  assert.ok(Math.abs(eduFactors.B - 1) < 1e-9);
  assert.equal(eduState.organizationLevel, 0);
  assert.equal(getShopCost(eduState, 'oral-teaching'), 8 * 1.55);

  // 工位商品只影响 Nmax
  const wsState = started({ cash: 4 });
  const beforeWs = computeFactors(wsState);
  assert.equal(buyShopItem(wsState, 'labor-spot').ok, true);
  assert.deepEqual(computeFactors(wsState), beforeWs);
  assert.equal(computeCapacity(wsState).nmax, 2);
  assert.equal(wsState.cash, 0);

  // 连续购买价格按倍率增长：招募帮手 5、6、7.2（层级 1）
  const buyer = started({ cash: 100 });
  for (let i = 0; i < 3; i += 1) assert.equal(buyShopItem(buyer, 'labor-spot').ok, true); // 工位 1 → 4
  const costs = [];
  const helperItem = findShopItem(DEFAULT_CONFIG, 'helper');
  for (let i = 0; i < 3; i += 1) {
    costs.push(getShopCost(buyer, helperItem));
    assert.equal(buyShopItem(buyer, 'helper').ok, true);
  }
  assert.deepEqual(costs.map((c) => Math.round(c * 100) / 100), [5, 6, 7.2]);
  assert.equal(buyer.workers, 4);

  // 层级 2 的计算员同样按倍率涨价
  const buyer2 = started({ cash: 300, socialTier: 2 });
  syncDerived(buyer2);
  assert.equal(buyShopItem(buyer2, 'long-table').ok, true);
  assert.equal(buyShopItem(buyer2, 'storage-rack').ok, true); // 工位 → 4
  const calcCosts = [];
  for (let i = 0; i < 3; i += 1) {
    calcCosts.push(getShopCost(buyer2, 'calculator'));
    assert.equal(buyShopItem(buyer2, 'calculator').ok, true);
  }
  assert.deepEqual(calcCosts.map((c) => Math.round(c * 100) / 100), [22, 28.16, 36.04]);
  assert.equal(buyer2.workers, 4);

  // B 类设施有等级上限，不能无限加：火塘夜话最多 5 级
  const capped = started({ cash: 100000 });
  for (let i = 0; i < 5; i += 1) assert.equal(buyShopItem(capped, 'fire-pit').ok, true);
  assert.equal(capped.purchasedCounts['fire-pit'], 5);
  assert.ok(Math.abs(computeFactors(capped).B - 1.3) < 1e-9);
  const capSnap = snapshot(capped);
  const overCap = buyShopItem(capped, 'fire-pit');
  assert.equal(overCap.ok, false);
  assert.match(overCap.message, /最高 5 级/);
  assert.deepEqual(capped, capSnap);
  const capPreview = previewShopPurchase(capped, 'fire-pit');
  assert.equal(capPreview.maxed, true);
  assert.equal(capPreview.canBuy, false);

  // 升级层级后旧商品退场，但之前买到的加成仍然有效
  const upgraded = started({ cash: 100000, socialTier: 2 });
  syncDerived(upgraded);
  upgraded.purchasedCounts['fire-pit'] = 2;
  assert.ok(Math.abs(computeFactors(upgraded).B - 1.12) < 1e-9);
  const retiredPreview = previewShopPurchase(upgraded, 'shelter');
  assert.equal(retiredPreview.retired, true);
  assert.equal(retiredPreview.canBuy, false);
  const retiredTry = buyShopItem(upgraded, 'shelter');
  assert.equal(retiredTry.ok, false);
  assert.match(retiredTry.message, /取代/);

  // 余额刚好差一点：不能买成负数
  const edge = started({ cash: 7.99999999 });
  const edgeSnap = snapshot(edge);
  assert.equal(buyShopItem(edge, 'shelter').ok, false); // 简易遮蔽处 8 现金
  assert.deepEqual(edge, edgeSnap);
  assert.equal(edge.cash, 7.99999999);

  // 未知商品
  assert.equal(buyShopItem(started({ cash: 100 }), 'nope').ok, false);
});

test('教育利用率始终不超过 1，且随着等级单调提高并趋近 1', () => {
  assert.equal(computeEducation(0), 0.5);
  assert.ok(Math.abs(computeEducation(1) - 0.6) < 1e-9);
  assert.ok(Math.abs(computeEducation(2) - 0.68) < 1e-9);
  let prev = -Infinity;
  for (let level = 0; level <= 300; level += 1) {
    const e = computeEducation(level);
    assert.ok(e <= 1, `level ${level} 的 E 不应超过 1`);
    assert.ok(e >= prev, 'E 应单调不减');
    prev = e;
  }
  assert.ok(computeEducation(50) > 0.99);
  assert.ok(computeEducation(50) < 1);

  // 高教育等级下 E 也始终不超过 1（直接检查公式）
  assert.ok(computeEducation(80) <= 1);
  assert.ok(computeEducation(80) > 0.999);
  assert.ok(computeEducation(80) < 1);

  // 存档清洗：教育等级不会超过当前层级教育商品的购买次数，且购买次数本身有上限
  const state = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    educationLevel: 80,
    purchasedCounts: { 'oral-teaching': 80, 'long-table': 4 },
  });
  const oralMax = findShopItem(DEFAULT_CONFIG, 'oral-teaching').maxLevel;
  assert.equal(state.purchasedCounts['oral-teaching'], oralMax);
  assert.equal(state.educationLevel, oralMax);
  const factors = computeFactors(state);
  assert.ok(factors.E <= 1);
  assert.ok(factors.E < 0.97);

  // 旧存档没有 educationLevel 字段时按当前层级已购教育商品折算
  const legacy = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    purchasedCounts: { 'oral-teaching': 3, 'long-table': 4 },
  });
  assert.equal(legacy.educationLevel, 3);
  assert.ok(Math.abs(computeFactors(legacy).E - computeEducation(3)) < 1e-9);
});

test('科技：长主线 + 支线，前置、Token 扣除、不重复研究与 Stage 0 终点', () => {
  // 缺前置
  const locked = started({ tokens: 100 });
  const lockedSnap = snapshot(locked);
  const lockedRes = researchTech(locked, 'tally-knots');
  assert.equal(lockedRes.ok, false);
  assert.match(lockedRes.message, /前置/);
  assert.match(lockedRes.message, /还有 1 项/);
  assert.deepEqual(locked, lockedSnap);

  // Token 不足
  const poor = started({ tokens: 1.999 });
  const poorSnap = snapshot(poor);
  const poorRes = researchTech(poor, 'one-to-one'); // 需要 2
  assert.equal(poorRes.ok, false);
  assert.match(poorRes.message, /Token/);
  assert.match(poorRes.message, /还差/);
  assert.deepEqual(poor, poorSnap);

  // 正常研究：扣 2 Token，只提高 P
  const good = started({ tokens: 2 });
  const before = computeFactors(good);
  const res = researchTech(good, 'one-to-one');
  assert.equal(res.ok, true);
  assert.equal(good.tokens, 0);
  assert.deepEqual(good.researchedIds, ['finger-counting', 'one-to-one']);
  const after = computeFactors(good);
  assert.ok(Math.abs(after.P - 1.06) < 1e-9);
  assert.equal(after.N, before.N);
  assert.equal(after.E, before.E);
  assert.equal(after.B, before.B);
  assert.equal(good.stage, 0);

  // 不重复研究
  const goodSnap = snapshot(good);
  const again = researchTech(good, 'one-to-one');
  assert.equal(again.ok, false);
  assert.match(again.message, /已经研究过/);
  assert.deepEqual(good, goodSnap);
  assert.equal(researchTech(good, 'finger-counting').ok, false);

  // 支线：可选、有自己的前置，除了 P 乘数还带特殊效果
  const side = started({ tokens: 100 });
  assert.equal(researchTech(side, 'grouped-counting').ok, false, '支线也要满足前置');
  researchMainline(side, ['one-to-one']);
  const pBeforeSide = computeFactors(side).P;
  const sideRes = researchTech(side, 'grouped-counting');
  assert.equal(sideRes.ok, true);
  const sideMultiplier = findTech(DEFAULT_CONFIG, 'grouped-counting').effect.pMultiplier;
  assert.ok(Math.abs(computeFactors(side).P - pBeforeSide * sideMultiplier) < 1e-9);

  // 主线必须逐个解锁：第零阶段终点前置不齐不能研究
  const almost = started({ tokens: 100000000 });
  const mainline = TECHNOLOGIES.filter((tech) => tech.kind === 'main' && !tech.initial && tech.stage.startsWith('0'));
  const finalTech = mainline[mainline.length - 1];
  assert.equal(finalTech.id, 'model-inference');
  researchMainline(almost, mainline.slice(0, -1).map((tech) => tech.id));
  assert.equal(almost.stage, 0);
  assert.equal(almost.researchedIds.includes('matrix-multiplication'), true);
  assert.equal(almost.stage, 0, '矩阵乘法不再是终点');
  let finalStatus = getTechStatus(almost, finalTech);
  assert.equal(finalStatus.available, true);

  // 只差最后一项前置时空缺提示
  const blocked = started({ tokens: 100000000 });
  researchMainline(blocked, mainline.slice(0, -2).map((tech) => tech.id));
  const pipelineStatus = getTechStatus(blocked, finalTech);
  assert.equal(pipelineStatus.locked, true);
  assert.deepEqual(pipelineStatus.missingPrerequisites, ['pipeline']);
  const blockedRes = researchTech(blocked, 'model-inference');
  assert.equal(blockedRes.ok, false);
  assert.match(blockedRes.message, /还有 1 项/);
  assert.equal(blocked.stage, 0);

  // 完成终点：扣除终点科技的 Token 成本，但科技树点满不会自动推进时代
  const tokensBefore = almost.tokens;
  const finalRes = researchTech(almost, 'model-inference');
  assert.equal(finalRes.ok, true);
  assert.equal(finalRes.mainlineCompleted, true);
  assert.equal(finalRes.stageCompleted, false);
  assert.ok(Math.abs(almost.tokens - (tokensBefore - finalTech.cost)) < 1e-6);
  assert.equal(almost.stage, 0);
  assert.equal(
    almost.researchedIds.filter((id) => id !== 'finger-counting').length,
    TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('0') && !t.initial).length,
  );

  // 支线不是毕业必需：此时仍有支线没研究
  assert.ok(TECHNOLOGIES.some((tech) => tech.kind === 'side' && !almost.researchedIds.includes(tech.id)));

  // 主线 P = 已研究主线乘数之积
  const expectedP = TECHNOLOGIES.filter(
    (tech) => tech.kind === 'main' && tech.stage.startsWith('0'),
  ).reduce((acc, tech) => acc * (tech.effect?.pMultiplier ?? 1), 1);
  assert.ok(Math.abs(computeFactors(almost).P - expectedP) < 1e-9);

  // 终点不能重复研究
  assert.equal(researchTech(almost, 'model-inference').ok, false);
});

test('支线特殊效果：研究折扣、升级折扣、教育折扣、涨价率、工位、人数加成与教育保护', () => {
  // researchDiscount：算筹 → 后续研究成本 −6%
  const scholar = started({ tokens: 1e6 });
  researchMainline(scholar, [
    'one-to-one', 'tally-sticks', 'tally-knots', 'notch-records',
    'number-symbols', 'zero', 'place-value', 'written-expressions',
  ]);
  assert.equal(getTechCost(scholar, 'addition'), 90);
  assert.equal(researchTech(scholar, 'counting-rods').ok, true);
  assert.equal(getTechModifiers(scholar).researchDiscount, 0.06);
  assert.ok(Math.abs(getTechCost(scholar, 'addition') - 90 * 0.94) < 1e-9);
  const status = getTechStatus(scholar, findTech(DEFAULT_CONFIG, 'addition'));
  assert.ok(Math.abs(status.cost - 90 * 0.94) < 1e-9);
  const tokensBefore = scholar.tokens;
  assert.equal(researchTech(scholar, 'addition').ok, true);
  assert.ok(Math.abs(tokensBefore - scholar.tokens - 90 * 0.94) < 1e-6);

  // tierDiscount：乘法表 → 下一层级升级费 −10%
  const boss = started({
    cash: 100,
    researchedIds: ['finger-counting', 'zero', 'number-symbols', 'notch-records', 'place-value', 'times-table'],
  });
  const tierInfo = getTierUpgradeInfo(boss);
  assert.equal(tierInfo.nextTier.tier, 2);
  assert.ok(Math.abs(tierInfo.tierDiscount - 0.1) < 1e-9);
  const tier2Base = tierInfo.nextTier.upgradeCost;
  assert.ok(tier2Base > 0);
  assert.ok(Math.abs(tierInfo.cost - tier2Base * 0.9) < 1e-9);
  const cashBefore = boss.cash;
  assert.equal(upgradeSocialTier(boss).ok, true);
  assert.ok(Math.abs(cashBefore - boss.cash - tier2Base * 0.9) < 1e-9);

  // eduPriceDiscount：约分 → 教育商品 −15%
  const school = started({
    cash: 100,
    socialTier: 2,
    researchedIds: ['finger-counting', 'reducing-fractions'],
  });
  syncDerived(school);
  assert.ok(Math.abs(getShopCost(school, 'oral-teaching') - 8 * 0.85) < 1e-9);
  const schoolCash = school.cash;
  assert.equal(buyShopItem(school, 'oral-teaching').ok, true);
  assert.ok(Math.abs(schoolCash - school.cash - 8 * 0.85) < 1e-9);

  // shopGrowthReduce：笔算规则 → 商店涨价率降低 0.03
  const merchant = started({
    researchedIds: ['finger-counting', 'written-rules'],
    purchasedCounts: { ...createInitialState().purchasedCounts, helper: 1 },
  });
  assert.ok(Math.abs(getShopCost(merchant, 'helper') - 5 * (1.2 - 0.03)) < 1e-9);

  // workspaceBonus：纳皮尔算筹 → 工位容量 +3
  const bench = started({ researchedIds: ['finger-counting', 'napier-rods'] });
  assert.equal(computeCapacity(bench).workspaceCapacity, 4);
  assert.equal(computeCapacity(bench).nmax, 4);

  // pBonusPer5Workers：成组计数 → 每 5 名计算员 P 额外 +5%
  const crew = started({ socialTier: 3, researchedIds: ['finger-counting', 'grouped-counting'] });
  crew.purchasedCounts['labor-spot'] = 100;
  crew.purchasedCounts.helper = 9; // 第一双手 + 9 = 10 人
  syncDerived(crew);
  assert.equal(computeFactors(crew).N, 10);
  const sideMult = findTech(DEFAULT_CONFIG, 'grouped-counting').effect.pMultiplier;
  assert.ok(Math.abs(computeFactors(crew).P - sideMult * (1 + 0.05 * 2)) < 1e-9);

  // sideEduShield：进位规则 → 之后研究支线不再降低教育等级
  const shielded = started({
    tokens: 1e9,
    educationLevel: 5,
    researchedIds: ['finger-counting', 'one-to-one', 'carry-rules'],
  });
  assert.equal(getResearchEduDrop(shielded, findTech(DEFAULT_CONFIG, 'grouped-counting')), 0);
  assert.equal(getResearchEduDrop(shielded, findTech(DEFAULT_CONFIG, 'tally-sticks')), 1);
  assert.equal(researchTech(shielded, 'grouped-counting').ok, true);
  assert.equal(shielded.educationLevel, 5);
  assert.equal(researchTech(shielded, 'tally-sticks').ok, true);
  assert.equal(shielded.educationLevel, 4);

  // eduDropReduce：重复结果复用 → 研究新科技时教育等级少降 1 级
  const reuse = started({
    tokens: 1e9,
    educationLevel: 5,
    researchedIds: ['finger-counting', 'one-to-one', 'result-reuse'],
  });
  assert.equal(getResearchEduDrop(reuse, findTech(DEFAULT_CONFIG, 'tally-sticks')), 0);
  const reuseRes = researchTech(reuse, 'tally-sticks');
  assert.equal(reuseRes.ok, true);
  assert.equal(reuseRes.eduDrop, 0);
  assert.equal(reuse.educationLevel, 5);

  // computeSplitEfficiency 与引擎的专精加成一致
  assert.deepEqual(computeSplitEfficiency(0.5), { sellEfficiency: 1, keepEfficiency: 1 });
  assert.ok(Math.abs(computeSplitEfficiency(1).sellEfficiency - 1.25) < 1e-9);
});

test('满级设施配套效果：只在满级生效，并叠加到折扣与工位', () => {
  // 火塘夜话满级前无效果，满级后研究成本 −1%
  const state = started({ cash: 1e6, tokens: 1e6 });
  for (let i = 0; i < 4; i += 1) assert.equal(buyShopItem(state, 'fire-pit').ok, true);
  assert.equal(getTechModifiers(state).researchDiscount, 0);
  assert.equal(buyShopItem(state, 'fire-pit').ok, true);
  assert.ok(Math.abs(getTechModifiers(state).researchDiscount - 0.01) < 1e-9);
  assert.ok(Math.abs(getTechCost(state, 'one-to-one') - 2 * 0.99) < 1e-9);

  // 简易遮蔽处满级 → 工位容量 +1（基础 1 + 1）
  const shelter = started({ cash: 1e6 });
  for (let i = 0; i < 5; i += 1) assert.equal(buyShopItem(shelter, 'shelter').ok, true);
  assert.equal(computeCapacity(shelter).workspaceCapacity, 2);

  // 班组福利满级 → 教育商品 −7%
  const welfare = started({ cash: 1e6, socialTier: 3 });
  syncDerived(welfare);
  for (let i = 0; i < 5; i += 1) assert.equal(buyShopItem(welfare, 'crew-welfare').ok, true);
  assert.ok(Math.abs(getShopCost(welfare, 'apprenticeship') - 70 * 0.93) < 1e-9);

  // 工坊后勤满级 → 工位容量 +2，与遮蔽处叠加
  const support = started({
    cash: 1e8,
    socialTier: 5,
    purchasedCounts: { ...createInitialState().purchasedCounts, shelter: 5 },
  });
  for (let i = 0; i < 5; i += 1) assert.equal(buyShopItem(support, 'factory-support').ok, true);
  assert.equal(computeCapacity(support).workspaceCapacity, 4);
});

test('旧版 B 类设施存档迁移：合并设施的等级按旧 B 贡献折算', () => {
  const legacy = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 4,
    purchasedCounts: {
      'clay-token': 5,
      'record-keeper': 5,
      'team-leader': 5,
      'standard-workflow': 5,
      'task-board': 5,
      'simple-meals': 3,
      'paper-supply': 2,
    },
  });
  assert.equal(legacy.purchasedCounts.bookkeeping, 5);
  assert.equal(legacy.purchasedCounts['crew-management'], 5);
  // 0.12 × 3 = 0.36；合并设施每级 0.20 → Math.round(1.8) = 2 级
  assert.equal(legacy.purchasedCounts['crew-welfare'], 2);
  assert.equal(legacy.purchasedCounts['paper-supply'], 2);
  assert.equal('clay-token' in legacy.purchasedCounts, false);
  assert.ok(
    Math.abs(computeFactors(legacy).B - (1 + 5 * 0.18 + 5 * 0.43 + 2 * 0.2 + 2 * 0.12)) < 1e-9,
  );

  // 已有新设施进度时不被旧字段覆盖
  const fresh = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    purchasedCounts: { bookkeeping: 1, 'clay-token': 5, 'record-keeper': 5 },
  });
  assert.equal(fresh.purchasedCounts.bookkeeping, 1);

  // 草稿 3 的旧存档全部满级，迁移后 10 座设施也全满级，总 B 仍是 16.05
  const allOld = { 'fire-pit': 5, shelter: 5, 'paper-supply': 5 };
  for (const entry of [
    ['clay-token', 5], ['record-keeper', 5], ['team-leader', 5], ['standard-workflow', 5],
    ['task-board', 5], ['rest-break', 5], ['simple-meals', 5], ['copyist', 5],
    ['proofreader', 5], ['division-of-labor', 5], ['shift-system', 5], ['paper-making', 5],
    ['unified-record', 5], ['task-dispatch', 5], ['workshop-manager', 5], ['basic-welfare', 5],
    ['tool-repair', 5],
  ]) allOld[entry[0]] = entry[1];
  const migrated = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 5,
    purchasedCounts: allOld,
  });
  for (const id of ['bookkeeping', 'crew-management', 'crew-welfare', 'workshop-management', 'workshop-operations', 'factory-management', 'factory-support']) {
    assert.equal(migrated.purchasedCounts[id], 5, `${id} 应折算为 5 级`);
  }
  assert.ok(Math.abs(computeFactors(migrated).B - 16.05) < 1e-9);
});

test('0E 主线科技一次降 2 级教育，重复结果复用把降幅减到 1 级', () => {
  const normal = started({
    tokens: 1e9,
    educationLevel: 5,
    researchedIds: ['finger-counting', 'matrix-multiplication'],
  });
  assert.equal(getResearchEduDrop(normal, findTech(DEFAULT_CONFIG, 'dot-product')), 2);
  const normalRes = researchTech(normal, 'dot-product');
  assert.equal(normalRes.ok, true);
  assert.equal(normalRes.eduDrop, 2);
  assert.equal(normal.educationLevel, 3);

  const reuse = started({
    tokens: 1e9,
    educationLevel: 5,
    researchedIds: ['finger-counting', 'matrix-multiplication', 'result-reuse'],
  });
  assert.equal(getResearchEduDrop(reuse, findTech(DEFAULT_CONFIG, 'dot-product')), 1);
  const reuseRes = researchTech(reuse, 'dot-product');
  assert.equal(reuseRes.ok, true);
  assert.equal(reuseRes.eduDrop, 1);
  assert.equal(reuse.educationLevel, 4);

  // 旧的非 0E 科技仍然只降 1 级
  const early = started({ tokens: 100, educationLevel: 3, researchedIds: ['finger-counting'] });
  assert.equal(getResearchEduDrop(early, findTech(DEFAULT_CONFIG, 'one-to-one')), 1);
});

test('倍速对生产和收益同步生效', () => {
  for (const speed of SPEED_OPTIONS) {
    const state = started({ speed });
    tick(state, 1);
    assert.ok(Math.abs(state.totalTokens - 0.5 * speed) < 1e-9, `speed ${speed} 产量`);
    assert.ok(Math.abs(state.tokens - 0.25 * speed) < 1e-9, `speed ${speed} 库存`);
    assert.ok(Math.abs(state.cash - 0.25 * speed) < 1e-9, `speed ${speed} 现金`);
  }

  const state = started();
  assert.equal(setSpeed(state, 3).ok, false);
  assert.equal(state.speed, 1);
  assert.equal(setSpeed(state, 10).ok, true);
  assert.equal(state.speed, 10);
  setSaleRatio(state, 1);
  tick(state, 2); // 0.5 × 2 秒 × 10 倍 = 10 Token，全卖并按专精加成放大
  const focus = DEFAULT_CONFIG.economy.focusBonus;
  assert.ok(Math.abs(state.cash - 10 * (1 + focus)) < 1e-9);
  assert.equal(state.tokens, 0);
});

test('草稿纸辅助：取最高已完成主线节点，并带上近期支线', () => {
  const state = started({ tokens: 100000000 });
  assert.equal(getScratchpadTech(state).id, 'finger-counting');
  researchMainline(state, ['one-to-one', 'tally-sticks', 'tally-knots']);
  assert.equal(getScratchpadTech(state).id, 'tally-knots');
  assert.deepEqual(getRecentSideTechs(state), []);

  // 只研究支线不会改变主线方法，但会出现在辅助技巧里
  assert.equal(researchTech(state, 'grouped-counting').ok, true);
  assert.equal(getScratchpadTech(state).id, 'tally-knots');
  assert.deepEqual(getRecentSideTechs(state).map((t) => t.id), ['grouped-counting']);

  // 主线继续推进后，草稿纸切到最新主线节点
  researchMainline(state, ['notch-records', 'number-symbols']);
  assert.equal(getScratchpadTech(state).id, 'number-symbols');
  const stages = new Set(SUB_STAGES.map((s) => s.id));
  assert.ok(stages.has(getScratchpadTech(state).stage));

  // 每条主线科技都带可渲染的草稿纸模板
  for (const tech of TECHNOLOGIES) {
    if (tech.kind === 'main') {
      assert.ok(tech.scratchpad, `${tech.id} 缺少 scratchpad`);
      assert.ok(SCRATCHPAD_TEMPLATES.includes(tech.scratchpad.template), `${tech.id} 模板不存在`);
      assert.ok(tech.scratchpad.title && tech.scratchpad.caption);
    } else {
      assert.ok(tech.sideNote, `支线 ${tech.id} 缺少 sideNote`);
    }
  }
});

test('教育衰减：研究新科技会降低教育利用率，补教育后回升，且始终不超过 1', () => {
  const state = started({ tokens: 100000000, cash: 100000, educationLevel: 5, socialTier: 2 });
  syncDerived(state);
  const e0 = computeEducation(5);
  assert.ok(Math.abs(computeFactors(state).E - e0) < 1e-9);

  // 研究一一对应：P 升高，E 下降 1 级
  const res = researchTech(state, 'one-to-one');
  assert.equal(res.ok, true);
  assert.equal(state.educationLevel, 4);
  const after = computeFactors(state);
  assert.ok(Math.abs(after.E - computeEducation(4)) < 1e-9);
  assert.ok(after.E < e0);
  assert.ok(res.changedFactors.includes('P'));
  assert.ok(res.changedFactors.includes('E'));
  assert.equal(res.eduDrop, 1);
  assert.match(res.message, /E 教育利用率/);

  // 买教育商品把等级补回来，E 回升，且不超过 1
  const buyRes = buyShopItem(state, 'oral-teaching');
  assert.equal(buyRes.ok, true);
  assert.equal(state.educationLevel, 5);
  assert.ok(Math.abs(computeFactors(state).E - e0) < 1e-9);
  assert.ok(computeFactors(state).E <= 1);

  // 主线与支线科技都会降低教育等级
  researchMainline(state, ['tally-sticks', 'grouped-counting']);
  assert.equal(state.educationLevel, 3); // 5 → 4 → 3

  // 教育等级为 0 时不会降到负数，E 停在 0.5
  const zero = started({ tokens: 100000 });
  researchMainline(zero, ['one-to-one', 'tally-sticks']);
  assert.equal(zero.educationLevel, 0);
  assert.equal(computeFactors(zero).E, 0.5);

  // 教育等级很高时 E 也永远不超过 1
  const high = started({ educationLevel: 500 });
  syncDerived(high);
  assert.ok(computeFactors(high).E <= 1);

  // 存档清洗保留当前有效教育等级（不超过当前层级已购教育次数）
  const loaded = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    educationLevel: 4,
    purchasedCounts: { 'oral-teaching': 5 },
  });
  assert.equal(loaded.educationLevel, 4);
  assert.ok(Math.abs(computeFactors(loaded).E - computeEducation(4)) < 1e-9);
});

test('科技里程碑让旧教育过时：旧教育失效并倒逼社会组织升级换新教育', () => {
  const state = started({ tokens: 100000000, cash: 1000000, socialTier: 2 });
  syncDerived(state);
  // 研究到乘法为止（还没到让口传教学过时的「除法」）
  const chain = [
    'one-to-one', 'tally-sticks', 'tally-knots', 'notch-records', 'number-symbols', 'zero',
    'place-value', 'written-expressions', 'addition', 'subtraction', 'multiplication',
  ];
  researchMainline(state, chain);
  assert.ok(Math.abs(computeFactors(state).E - 0.5) < 1e-9, '没买教育时 E 停在下限 0.5');

  // 在层级 2 买 8 级口传教学，E 超过 0.9
  for (let i = 0; i < 8; i += 1) assert.equal(buyShopItem(state, 'oral-teaching').ok, true);
  assert.equal(state.educationLevel, 8);
  assert.ok(computeFactors(state).E > 0.9);

  // 研究「除法」：科技进入新阶段，口传教学过时，教育等级清零、E 回到 0.5
  const div = researchTech(state, 'division');
  assert.equal(div.ok, true);
  assert.equal(div.educationExpired, true);
  assert.deepEqual(div.expiredEducationIds, ['oral-teaching']);
  assert.equal(state.educationLevel, 0);
  assert.ok(Math.abs(computeFactors(state).E - 0.5) < 1e-9);
  assert.match(div.message, /旧的教育方式/);
  assert.match(div.message, /升级社会组织/);

  // 过时的口传教学不能再买；还没升级社会组织时也买不到新教育，于是被倒逼去升级
  const obPreview = previewShopPurchase(state, 'oral-teaching');
  assert.equal(obPreview.obsolete, true);
  assert.equal(obPreview.canBuy, false);
  const obTry = buyShopItem(state, 'oral-teaching');
  assert.equal(obTry.ok, false);
  assert.match(obTry.message, /过时/);

  // 升级到层级 3（除法已满足里程碑）：新一层的学徒制解锁，从 1 级重新累计
  const up = upgradeSocialTier(state);
  assert.equal(up.ok, true);
  assert.equal(state.socialTier, 3);
  assert.equal(state.educationLevel, 0, '清零是科技过时触发的，升级本身不再清零');
  assert.ok(Math.abs(computeFactors(state).E - 0.5) < 1e-9);
  assert.equal(buyShopItem(state, 'apprenticeship').ok, true);
  assert.equal(state.educationLevel, 1);
  assert.ok(Math.abs(computeFactors(state).E - 0.6) < 1e-9);

  // 「方程组」会让学徒制过时；下一层的算术教习尚未被矩阵乘法淘汰
  researchMainline(state, [
    'integer-ops', 'fractions', 'decimals', 'negative-numbers', 'exponentiation',
    'unknowns', 'linear-equation', 'systems',
  ]);
  assert.equal(state.educationLevel, 0);
  assert.equal(previewShopPurchase(state, 'apprenticeship').obsolete, true);
  assert.equal(previewShopPurchase(state, 'arithmetic-tutor').obsolete, false);

  // 旧存档里跨阶段累计的教育等级会被截到当前仍有效的教育购买次数
  const loaded = sanitizeState({
    ...state,
    educationLevel: 8,
    socialTier: 3,
    purchasedCounts: { ...state.purchasedCounts, 'oral-teaching': 8, 'apprenticeship': 5 },
  });
  assert.equal(loaded.educationLevel, 0, '学徒制已被方程组淘汰、算术教习未解锁 → 有效教育为 0');
});

test('存档：序列化往返、容错、非法值清洗与旧存档兼容', () => {
  assert.ok(SAVE_KEY.startsWith('gc:tokenize:'));

  const state = started({ cash: 333.5, tokens: 120.25, saleRatio: 0.3, speed: 5, socialTier: 2 });
  syncDerived(state);
  assert.equal(buyShopItem(state, 'long-table').ok, true);
  assert.equal(buyShopItem(state, 'storage-rack').ok, true);
  assert.equal(buyShopItem(state, 'calculator').ok, true);
  assert.equal(buyShopItem(state, 'oral-teaching').ok, true);
  researchMainline(state, ['one-to-one']);
  tick(state, 1.5);

  const raw = serializeState(state, 123456789);
  const envelope = JSON.parse(raw);
  assert.equal(envelope.version, DEFAULT_CONFIG.saveVersion);
  assert.equal(envelope.savedAt, 123456789);
  const restored = deserializeState(raw);
  assert.deepEqual(restored, state);
  assert.equal(restored.socialTier, 2);
  assert.equal(restored.workspaceCapacity, 4);

  // 损坏的存档返回 null
  assert.equal(deserializeState('{oops'), null);
  assert.equal(deserializeState('null'), null);
  assert.equal(deserializeState('42'), null);
  assert.equal(deserializeState(JSON.stringify({ version: 99, state })), null);

  // 非法值清洗
  const dirty = sanitizeState({
    cash: -10,
    tokens: -5,
    totalTokens: 'abc',
    totalCash: null,
    saleRatio: 3,
    speed: 7,
    firstHandsClaimed: true,
    socialTier: 99,
    researchedIds: ['finger-counting', 'tally-knots', 'not-a-tech', 'tally-knots'],
    purchasedCounts: { helper: 2, 'labor-spot': 2, 'oral-teaching': -1, shelter: 1.5, ghost: 9, calculator: 3 },
    stage: -3,
  });
  assert.equal(dirty.cash, 0);
  assert.equal(dirty.tokens, 0);
  assert.equal(dirty.totalTokens, 0);
  assert.equal(dirty.totalCash, 0);
  assert.equal(dirty.saleRatio, 1);
  assert.equal(dirty.speed, 1);
  assert.equal(dirty.socialTier, 10);
  assert.deepEqual(dirty.researchedIds, ['finger-counting', 'tally-knots']);
  assert.equal(dirty.purchasedCounts.helper, 2);
  assert.equal(dirty.purchasedCounts['labor-spot'], 2);
  assert.equal(dirty.purchasedCounts['oral-teaching'], 0);
  assert.equal(dirty.purchasedCounts.shelter, 0);
  assert.equal(dirty.purchasedCounts.calculator, 3);
  assert.equal('ghost' in dirty.purchasedCounts, false);
  assert.equal(dirty.workspaceCapacity, 3);
  assert.equal(dirty.educationLevel, 0);
  // 1（第一双手）+ 2（帮手）+ 3（3 位计算员） = 6 人，但工位容量只有 3 → N 被 Nmax 截断为 3
  assert.equal(computeCapacity(dirty).nmax, 3);
  assert.equal(dirty.workers, 3);
  assert.ok(dirty.cash >= 0 && dirty.tokens >= 0);

  // B 类设施的购买次数会被上限截断；教育等级受当前层级已购教育次数约束
  const bounded = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    educationLevel: 2,
    purchasedCounts: { 'fire-pit': 99, 'oral-teaching': 3 },
  });
  assert.equal(bounded.purchasedCounts['fire-pit'], 5);
  assert.equal(bounded.educationLevel, 2);
  assert.ok(Math.abs(computeFactors(bounded).E - computeEducation(2)) < 1e-9);
  const overClaimed = sanitizeState({
    firstHandsClaimed: true,
    socialTier: 2,
    educationLevel: 9,
    purchasedCounts: { 'oral-teaching': 3 },
  });
  assert.equal(overClaimed.educationLevel, 3);

  // 旧版存档（没有 socialTier / workspaceCapacity）可以读入
  const legacy = sanitizeState({
    firstHandsClaimed: true,
    cash: 12,
    tokens: 3,
    researchedIds: ['finger-counting', 'tally-knots'],
    purchasedCounts: { recruit: 4, literacy: 2, organization: 1 },
    saleRatio: 0.5,
    speed: 1,
  });
  assert.equal(legacy.socialTier, 1);
  assert.equal(legacy.workspaceCapacity, 1);
  assert.equal(legacy.workers, 1); // 旧商品 id 已失效，第一双手仍在且受 Nmax=1 限制
  assert.equal(legacy.cash, 12);
  assert.equal(legacy.tokens, 3);

  // 已研究终点科技的存档不会再被自动标记为下一时代
  const finished = started({ tokens: 100000000 });
  for (const tech of TECHNOLOGIES) {
    if (tech.kind === 'main' && !tech.initial) researchTech(finished, tech.id);
  }
  const resanitized = sanitizeState({ ...finished, stage: 0 });
  assert.equal(resanitized.stage, 0);
});

test('配置驱动：科技、商品、社会层级数据完整；新增条目不需要改引擎', () => {
  const stageIds = new Set(SUB_STAGES.map((stage) => stage.id));
  const techIds = new Set(TECHNOLOGIES.map((tech) => tech.id));
  const tierIds = new Set(SOCIAL_TIERS.map((tier) => tier.tier));
  const itemIds = new Set(SHOP_ITEMS.map((item) => item.id));
  const factorKeys = new Set(Object.keys(FACTOR_INFO));

  // 科技配置
  for (const tech of TECHNOLOGIES) {
    assert.ok(tech.id && tech.name && tech.description, `科技 ${tech.id} 基本信息`);
    assert.ok(stageIds.has(tech.stage), `科技 ${tech.id} 的子阶段`);
    assert.ok(tech.kind === 'main' || tech.kind === 'side', `科技 ${tech.id} 的 kind`);
    assert.ok(Number.isFinite(tech.cost) && tech.cost >= 0, `科技 ${tech.id} 成本`);
    assert.ok(Array.isArray(tech.prerequisites), `科技 ${tech.id} 前置`);
    for (const prereq of tech.prerequisites) {
      assert.ok(techIds.has(prereq), `科技 ${tech.id} 的前置 ${prereq} 必须存在`);
    }
    assert.ok(tech.effect.pMultiplier > 1 || tech.initial, `科技 ${tech.id} 的增益`);
  }

  // 前置无环
  const mark = new Map();
  function visit(id, trail = []) {
    assert.ok(!trail.includes(id), `前置关系出现环：${[...trail, id].join(' → ')}`);
    if (mark.get(id) === 'done') return;
    for (const prereq of findTech(DEFAULT_CONFIG, id).prerequisites) visit(prereq, [...trail, id]);
    mark.set(id, 'done');
  }
  for (const tech of TECHNOLOGIES) visit(tech.id);

  // 主线是一条从 0A 到 0E 的链，每个主线节点都能从上一个主线节点解锁
  const mainline = TECHNOLOGIES.filter((tech) => tech.kind === 'main');
  const stage0Mainline = mainline.filter((tech) => tech.stage.startsWith('0'));
  const stage1Mainline = mainline.filter((tech) => tech.stage.startsWith('1'));
  assert.equal(mainline[0].id, 'finger-counting');
  assert.equal(stage0Mainline[stage0Mainline.length - 1].id, 'model-inference');
  assert.equal(mainline[mainline.length - 1].id, 'automatic-workshop');
  for (const stageId of ['1A', '1B', '1C', '1D', '1E']) {
    const count = stage1Mainline.filter((tech) => tech.stage === stageId).length;
    assert.ok(count >= 5 && count <= 10, `${stageId} 应有约 5–10 步机械主线科技`);
  }
  for (let i = 1; i < mainline.length; i += 1) {
    if (mainline[i].stage[0] !== mainline[i - 1].stage[0]) continue;
    assert.ok(mainline[i].prerequisites.includes(mainline[i - 1].id), `${mainline[i].id} 应紧接上一条主线`);
  }
  // 机械启蒙由时代突破开启，而不是要求点满第零阶段科技树
  assert.equal(stage1Mainline[0].prerequisites.includes('model-inference'), false);
  const stageOrder = SUB_STAGES.map((s) => s.id);
  let lastStageIndex = -1;
  for (const tech of mainline) {
    const idx = stageOrder.indexOf(tech.stage);
    assert.ok(idx >= lastStageIndex, '主线子阶段应按顺序推进');
    lastStageIndex = idx;
  }
  // 第零阶段完成不等于自动进入第一阶段
  assert.ok(stageOrder.indexOf('1A') > stageOrder.indexOf('0E'));

  // 支线都有前置，且前置是主线节点（不自成死链）
  const sideTechs = TECHNOLOGIES.filter((tech) => tech.kind === 'side');
  assert.ok(sideTechs.length >= 10, '支线应当有足够多的可选效率');
  for (const tech of sideTechs) {
    assert.ok(tech.prerequisites.length > 0, `支线 ${tech.id} 应有前置`);
    for (const prereq of tech.prerequisites) {
      assert.equal(findTech(DEFAULT_CONFIG, prereq).kind, 'main', `支线 ${tech.id} 的前置应是主线`);
    }
    const specialKeys = [
      'pBonusPer5Workers', 'researchDiscount', 'sideEduShield', 'tierDiscount',
      'eduPriceDiscount', 'shopGrowthReduce', 'workspaceBonus', 'eduDropReduce',
    ];
    assert.ok(
      specialKeys.some((key) => tech.effect[key] !== undefined && tech.effect[key] !== false),
      `支线 ${tech.id} 应有至少一个特殊效果`,
    );
  }
  const finishers = TECHNOLOGIES.filter((tech) => tech.completesStage);
  assert.equal(finishers.length, 2);
  assert.deepEqual(finishers.map((tech) => tech.id), ['model-inference', 'automatic-workshop']);
  assert.equal(finishers[0].stage, '0E');
  assert.equal(finishers[1].stage, '1E');

  // 社会层级与商品
  for (const tier of SOCIAL_TIERS) {
    assert.ok(tierIds.has(tier.tier));
    assert.ok(tier.name && tier.blurb);
    assert.ok(tier.tierCapacity > 0);
    for (const tech of tier.milestoneTechs) {
      assert.ok(techIds.has(tech), `层级 ${tier.tier} 的里程碑科技 ${tech} 必须存在`);
      assert.equal(findTech(DEFAULT_CONFIG, tech).kind, 'main');
    }
    for (const itemId of tier.items) {
      assert.ok(itemIds.has(itemId), `层级 ${tier.tier} 引用的商品 ${itemId} 必须存在`);
      assert.equal(findShopItem(DEFAULT_CONFIG, itemId).tier, tier.tier);
    }
  }
  // 层级容量递增
  for (let i = 1; i < SOCIAL_TIERS.length; i += 1) {
    assert.ok(SOCIAL_TIERS[i].tierCapacity > SOCIAL_TIERS[i - 1].tierCapacity);
  }
  // 升级弹窗：每个可升级层级都有故事和插画
  for (const tier of SOCIAL_TIERS.slice(1)) {
    assert.ok(typeof tier.story === 'string' && tier.story.length > 10, `层级 ${tier.id} 应有升级故事`);
    assert.ok(TIER_SCENE_NAMES.includes(tier.scene), `层级 ${tier.id} 的插画 ${tier.scene} 应存在`);
    assert.match(renderTierScene(tier.scene), /<svg/, `层级 ${tier.id} 插画应渲染出 SVG`);
  }
  // 0E 主线科技一次降 2 级教育，方便「重复结果复用」发挥作用
  for (const tech of TECHNOLOGIES.filter((entry) => entry.kind === 'main' && entry.stage === '0E')) {
    assert.equal(tech.eduDrop, 2, `${tech.id} 应设为一次降 2 级教育`);
  }
  // 层级 2–5 的里程碑按顺序对应更晚的主线节点
  const mainlineIndex = new Map(mainline.map((tech, i) => [tech.id, i]));
  let lastMilestone = -1;
  for (const tech of SOCIAL_TIERS[0].milestoneTechs) lastMilestone = Math.max(lastMilestone, mainlineIndex.get(tech));
  for (const tier of SOCIAL_TIERS.slice(1)) {
    let idx = -1;
    for (const tech of tier.milestoneTechs) idx = Math.max(idx, mainlineIndex.get(tech));
    assert.ok(idx > lastMilestone, `层级 ${tier.tier} 的科技里程碑应晚于上一层级`);
    lastMilestone = idx;
  }
  // 每个商品
  for (const item of SHOP_ITEMS) {
    assert.ok(itemIds.has(item.id) && item.name && item.description && item.tag);
    assert.ok(tierIds.has(item.tier), `商品 ${item.id} 的层级`);
    assert.ok(factorKeys.has(item.factor), `商品 ${item.id} 的因子`);
    assert.ok(item.baseCost > 0 && item.costGrowth > 1, `商品 ${item.id} 的价格曲线`);
    const effect = item.effect || {};
    if (item.factor === 'N') assert.ok(effect.workers > 0);
    else if (item.factor === 'Nmax') assert.ok(effect.workspace > 0);
    else if (item.factor === 'E') assert.ok(effect.educationLevels > 0);
    else if (item.factor === 'B') assert.ok(effect.bPerLevel > 0);
  }
  // 每个层级都有商品，且自给自足：有招人、有工位；层级 2 起有教育
  for (const tier of SOCIAL_TIERS) {
    const items = SHOP_ITEMS.filter((item) => item.tier === tier.tier);
    assert.ok(items.length > 0, `层级 ${tier.tier} 应有商品`);
    assert.ok(items.some((item) => item.factor === 'N'), `层级 ${tier.tier} 应有招募人手的商品`);
    assert.ok(items.some((item) => item.factor === 'Nmax'), `层级 ${tier.tier} 应有工位商品`);
    if (tier.tier >= 2) {
      assert.ok(items.some((item) => item.factor === 'E'), `层级 ${tier.tier} 应有教育商品`);
    }
  }
  // 所有加组织增益 B 与提升教育 E 的设施都有等级上限，不能无限叠加
  for (const item of SHOP_ITEMS.filter((entry) => entry.factor === 'B' || entry.factor === 'E')) {
    assert.ok(Number.isInteger(item.maxLevel) && item.maxLevel > 0, `商品 ${item.id} 应有等级上限 maxLevel`);
  }
  // B 类设施：每级有独立文案，升满有配套效果
  for (const item of SHOP_ITEMS.filter((entry) => entry.factor === 'B')) {
    assert.ok(
      Array.isArray(item.levels) && item.levels.length === item.maxLevel,
      `B 类设施 ${item.id} 的 levels 长度应等于 maxLevel`,
    );
    for (const level of item.levels) {
      assert.ok(level.name && level.text, `B 类设施 ${item.id} 每级应有名字和文案`);
    }
    assert.ok(
      item.maxLevelEffect && Object.keys(item.maxLevelEffect).length > 0,
      `B 类设施 ${item.id} 应有满级配套效果`,
    );
  }
  // 教育方式随科技阶段更替：每个教育商品都在下一层的里程碑科技完成时失效，最高层不过期
  for (const item of SHOP_ITEMS.filter((entry) => entry.factor === 'E')) {
    const next = SOCIAL_TIERS.find((tier) => tier.tier === item.tier + 1);
    if (next) {
      assert.ok(
        next.milestoneTechs.includes(item.expiresAtTech),
        `教育商品 ${item.id} 的 expiresAtTech 应等于下一层的里程碑科技`,
      );
    } else {
      assert.equal(item.expiresAtTech, undefined, '最高层的教育不应该过期');
    }
  }
  // 价格对齐：当前层级里任何一次可购买的价格，都必须低于下一层级的升级费
  for (const tier of SOCIAL_TIERS) {
    const next = SOCIAL_TIERS.find((entry) => entry.tier === tier.tier + 1);
    if (!next) continue;
    for (const item of SHOP_ITEMS.filter((entry) => entry.tier === tier.tier)) {
      let levels;
      if (Number.isFinite(item.maxLevel)) levels = item.maxLevel;
      else if (item.factor === 'N') levels = tier.tierCapacity - 1;
      else if (item.factor === 'Nmax') levels = Math.ceil((tier.tierCapacity - 1) / item.effect.workspace);
      else levels = 12;
      for (let i = 0; i < levels; i += 1) {
        const price = item.baseCost * item.costGrowth ** i;
        assert.ok(
          price < next.upgradeCost,
          `${tier.id} 的「${item.name}」第 ${i + 1} 级要 ${Math.round(price)}，不应超过下一层升级费 ${next.upgradeCost}`,
        );
      }
    }
  }
  // 层级里程碑与子阶段对齐：每一层的里程碑是本层对应子阶段内的主线科技，且层级递增
  const stageMain = (stageId) => TECHNOLOGIES.filter((tech) => tech.kind === 'main' && tech.stage === stageId).map((tech) => tech.id);
  for (const tier of SOCIAL_TIERS) {
    if (tier.tier === 1) continue; // 起始层级不需要里程碑
    assert.ok(tier.milestoneTechs.length > 0, `层级 ${tier.tier} 应有科技里程碑`);
    for (const id of tier.milestoneTechs) {
      assert.ok(stageMain(tier.id).includes(id), `层级 ${tier.tier}（${tier.id}）的里程碑 ${id} 应属于同一子阶段`);
    }
  }
  // 每个层级的商品恰好被该层级的 items 列表引用一次
  for (const item of SHOP_ITEMS) {
    const owner = SOCIAL_TIERS.find((tier) => tier.tier === item.tier);
    assert.ok(owner && owner.items.includes(item.id), `商品 ${item.id} 应出现在层级 ${item.tier} 的 items 列表里`);
  }
  // 层级 1 只能有初始工位，后续层级必须有可扩容工位
  assert.equal(DEFAULT_CONFIG.economy.baseWorkspaceCapacity, 1);

  // 用扩展配置实际跑一遍：只加数据，引擎照常工作
  const extraTech = {
    id: 'test-proof',
    name: '测试定理',
    stage: '0A',
    kind: 'side',
    cost: 3,
    prerequisites: ['tally-knots'],
    effect: { pMultiplier: 2 },
    description: '只存在于单测里的支线科技。',
    sideNote: '测试定理：只在单测里出现',
  };
  const extraItems = [
    {
      id: 'test-crew',
      tier: 1,
      tag: '人力',
      name: '测试帮工',
      factor: 'N',
      effect: { workers: 2 },
      baseCost: 4,
      costGrowth: 3,
      unit: '人',
      cta: '请',
      description: '一次增加两双手。',
    },
    {
      id: 'test-yard',
      tier: 1,
      tag: '工位',
      name: '测试院子',
      factor: 'Nmax',
      effect: { workspace: 3 },
      baseCost: 2,
      costGrowth: 2,
      unit: '级',
      cta: '扩',
      description: '一次增加三个工位。',
    },
    {
      id: 'test-club',
      tier: 1,
      tag: '福利',
      name: '测试茶话会',
      factor: 'B',
      effect: { bPerLevel: 0.25 },
      baseCost: 2,
      costGrowth: 2,
      unit: '级',
      cta: '办',
      description: '一次增加 0.25 组织增益。',
    },
  ];
  const cfg = {
    ...DEFAULT_CONFIG,
    technologies: [...TECHNOLOGIES, extraTech],
    socialTiers: [
      { ...SOCIAL_TIERS[0], items: [...SOCIAL_TIERS[0].items, 'test-crew', 'test-yard', 'test-club'] },
      ...SOCIAL_TIERS.slice(1),
    ],
    shopItems: [...SHOP_ITEMS, ...extraItems],
  };
  const state = createInitialState(cfg);
  claimFirstHands(state, cfg);
  state.tokens = 100;
  state.cash = 100;

  assert.equal(researchTech(state, 'tally-knots', cfg).ok, false);
  for (const id of ['one-to-one', 'tally-sticks', 'tally-knots']) {
    assert.equal(researchTech(state, id, cfg).ok, true, id);
  }
  const pBefore = computeFactors(state, cfg).P;
  assert.equal(researchTech(state, 'test-proof', cfg).ok, true);
  assert.ok(Math.abs(computeFactors(state, cfg).P - pBefore * 2) < 1e-9);

  assert.equal(buyShopItem(state, 'test-yard', cfg).ok, true);
  assert.equal(computeCapacity(state, cfg).nmax, 4);
  assert.equal(buyShopItem(state, 'test-crew', cfg).ok, true);
  assert.equal(state.workers, 3);
  assert.equal(buyShopItem(state, 'test-club', cfg).ok, true);
  assert.ok(Math.abs(computeFactors(state, cfg).B - 1.25) < 1e-9);
  assert.equal(getShopCost(state, 'test-crew', cfg), 12); // 4 × 3

  const preview = previewShopPurchase(state, 'test-club', cfg);
  assert.equal(preview.factor, 'B');
  assert.ok(Math.abs(preview.from - 1.25) < 1e-9);
  assert.ok(Math.abs(preview.to - 1.5) < 1e-9);
  assert.equal(buyShopItem(state, 'test-club', cfg).ok, true);
  assert.ok(Math.abs(computeFactors(state, cfg).B - 1.5) < 1e-9);
});


test('事件与札记：研究、购买、层级与领取触发一次性事件，进度可读且去重', () => {
  const cfg = {
    ...DEFAULT_CONFIG,
    discoveryNotes: [
      { id: 'n-research', era: 0, key: true, title: '研究观察', text: '完成研究后看到的现象。' },
      { id: 'n-purchase', era: 0, key: false, title: '购买观察', text: '购买设施后看到的现象。' },
      { id: 'n-tier', era: 0, key: false, title: '层级观察', text: '升级组织后看到的现象。' },
      { id: 'n-era1', era: 1, key: true, title: '下一时代', text: '后续时代的札记。' },
    ],
    discoveryEvents: [
      { id: 'e-claim', trigger: { type: 'claim' }, notes: [] },
      { id: 'e-research', trigger: { type: 'research', techId: 'one-to-one' }, notes: ['n-research'] },
      { id: 'e-purchase', trigger: { type: 'purchase', itemId: 'fire-pit', count: 2 }, notes: ['n-purchase'] },
      { id: 'e-tier', trigger: { type: 'tier', tier: 2 }, notes: ['n-tier'] },
    ],
  };
  const state = createInitialState(cfg);
  assert.deepEqual(state.discoveredNoteIds, []);
  assert.deepEqual(state.triggeredEventIds, []);

  // 领取第一双手触发 claim 事件；重复调用不再触发
  const claimed = claimFirstHands(state, cfg);
  assert.equal(claimed.ok, true);
  assert.deepEqual(claimed.newEvents.map((e) => e.id), ['e-claim']);
  assert.deepEqual(claimed.newNotes, []);
  assert.equal(evaluateEvents(state, cfg).events.length, 0);

  // 研究触发札记
  state.tokens = 100000;
  const researched = researchTech(state, 'one-to-one', cfg);
  assert.equal(researched.ok, true);
  assert.deepEqual(researched.newNotes, ['n-research']);
  assert.deepEqual(state.discoveredNoteIds, ['n-research']);
  assert.deepEqual(evaluateEvents(state, cfg).notes, []);
  assert.equal(state.triggeredEventIds.filter((id) => id === 'e-research').length, 1);

  // 购买到门槛才触发；继续购买不重复
  state.cash = 100000;
  const firstBuy = buyShopItem(state, 'fire-pit', cfg);
  assert.equal(firstBuy.ok, true);
  assert.deepEqual(firstBuy.newNotes, []);
  const secondBuy = buyShopItem(state, 'fire-pit', cfg);
  assert.equal(secondBuy.ok, true);
  assert.deepEqual(secondBuy.newNotes, ['n-purchase']);
  const thirdBuy = buyShopItem(state, 'fire-pit', cfg);
  assert.deepEqual(thirdBuy.newNotes, []);
  assert.equal(state.discoveredNoteIds.filter((id) => id === 'n-purchase').length, 1);

  // 升级层级触发事件（层级 2 需要位值科技）
  researchMainline(state, ['tally-sticks', 'tally-knots', 'notch-records', 'number-symbols', 'zero', 'place-value'], cfg);
  const upgraded = upgradeSocialTier(state, cfg);
  assert.equal(upgraded.ok, true);
  assert.deepEqual(upgraded.newNotes, ['n-tier']);

  // 进度统计与关键札记条件：可按时代读取，不需要硬编码条目
  const era0 = getNotebookProgress(state, cfg, { era: 0 });
  assert.deepEqual(era0, { total: 3, found: 3, keyTotal: 1, keyFound: 1, keyComplete: true });
  assert.equal(isKeyNotebookComplete(state, cfg, 0), true);
  const era1 = getNotebookProgress(state, cfg, { era: 1 });
  assert.deepEqual(era1, { total: 1, found: 0, keyTotal: 1, keyFound: 0, keyComplete: false });
  assert.equal(isKeyNotebookComplete(state, cfg, 1), false);

  // 序列化往返：已触发事件和札记保留，读档后不会重复触发
  const restored = deserializeState(serializeState(state, 100, cfg), cfg);
  assert.deepEqual(restored.discoveredNoteIds, state.discoveredNoteIds);
  assert.deepEqual(restored.triggeredEventIds, state.triggeredEventIds);
  assert.deepEqual(evaluateEvents(restored, cfg), { events: [], notes: [] });
});

test('事件与札记：旧存档默认字段、非法 id 清洗，读档后能按已有进度补触发', () => {
  // 旧 Stage 0 存档没有 discoveredNoteIds / triggeredEventIds，且已完成一一对应、买过火塘
  const oldSave = {
    firstHandsClaimed: true,
    cash: 50,
    tokens: 10,
    researchedIds: ['finger-counting', 'one-to-one'],
    purchasedCounts: { 'fire-pit': 1 },
    socialTier: 1,
    saleRatio: 0.5,
    speed: 1,
  };
  const loaded = sanitizeState(oldSave, DEFAULT_CONFIG);
  assert.ok(loaded.discoveredNoteIds.includes('note-one-to-one'));
  assert.ok(loaded.discoveredNoteIds.includes('note-fire-pit'));
  assert.ok(loaded.triggeredEventIds.includes('event-one-to-one'));
  assert.ok(loaded.triggeredEventIds.includes('event-fire-pit'));
  // 关键札记还没拿到，旧档不会被误判为已集齐
  assert.equal(isKeyNotebookComplete(loaded, DEFAULT_CONFIG, 0), false);

  // 未知 id 和重复 id 会被过滤
  const dirty = sanitizeState(
    {
      ...oldSave,
      discoveredNoteIds: ['note-one-to-one', 'note-one-to-one', 'ghost-note', 123],
      triggeredEventIds: ['event-one-to-one', 'ghost-event', 'event-one-to-one'],
    },
    DEFAULT_CONFIG,
  );
  assert.deepEqual(dirty.discoveredNoteIds, ['note-one-to-one', 'note-fire-pit']);
  assert.ok(!dirty.triggeredEventIds.includes('ghost-event'));
  assert.equal(new Set(dirty.triggeredEventIds).size, dirty.triggeredEventIds.length);

  // 关键札记触发并读档后，关键条件可被时代进程读取
  const state = createInitialState(DEFAULT_CONFIG);
  claimFirstHands(state);
  state.tokens = 1e12;
  state.cash = 1e12;
  const ids = DEFAULT_CONFIG.technologies.filter((tech) => tech.kind === 'main').map((tech) => tech.id);
  for (const id of ids) researchTech(state, id);
  upgradeSocialTier(state);
  assert.ok(state.discoveredNoteIds.includes('note-hand-at-limit'));
  assert.ok(state.discoveredNoteIds.includes('note-lever'));
  assert.equal(isKeyNotebookComplete(state, DEFAULT_CONFIG, 0), true);
  const resumed = sanitizeState(JSON.parse(JSON.stringify(state)), DEFAULT_CONFIG);
  assert.equal(isKeyNotebookComplete(resumed, DEFAULT_CONFIG, 0), true);
});

test('阶段 0 关键札记可达并触发时代突破，科技树点满不是突破条件', () => {
  const state = started({ tokens: 1e12, cash: 1e12 });
  assert.equal(state.stage, 0);
  // 按正常进度推进到 0E 开端（矩阵乘法），期间升级到层级 2 拿到杠杆札记
  const mainline = TECHNOLOGIES.filter((tech) => tech.kind === 'main' && tech.id !== 'finger-counting').map((tech) => tech.id);
  const upToPlace = mainline.slice(0, mainline.indexOf('place-value') + 1);
  for (const id of upToPlace) assert.equal(researchTech(state, id).ok, true, id);
  assert.equal(upgradeSocialTier(state).ok, true);
  assert.ok(state.discoveredNoteIds.includes('note-lever'));
  const throughMatrix = mainline.slice(0, mainline.indexOf('matrix-multiplication') + 1);
  for (const id of throughMatrix) {
    if (!state.researchedIds.includes(id)) assert.equal(researchTech(state, id).ok, true, id);
  }
  assert.ok(state.discoveredNoteIds.includes('note-flowing-water'));
  assert.ok(state.discoveredNoteIds.includes('note-transmission'));
  assert.ok(state.discoveredNoteIds.includes('note-hand-at-limit'));
  assert.equal(isKeyNotebookComplete(state, DEFAULT_CONFIG, 0), true);
  // 此时第零阶段科技树尚未点满，关键札记已齐并触发时代突破
  assert.equal(state.researchedIds.includes('model-inference'), false);
  assert.equal(state.stage, 1);
  assert.deepEqual(state.triggeredTransitionIds, ['transition-0-1']);

  // 继续把第零阶段科技树点满：时代停留在第一阶段，不会被重复推进
  for (const id of mainline) {
    if (!state.researchedIds.includes(id)) researchTech(state, id);
  }
  assert.equal(state.researchedIds.includes('model-inference'), true);
  assert.equal(state.stage, 1);
  assert.equal(state.triggeredTransitionIds.length, 1);

  // 所有事件的札记 id 和触发目标都存在于配置里
  const noteIds = new Set(DEFAULT_CONFIG.discoveryNotes.map((note) => note.id));
  const techIds = new Set(DEFAULT_CONFIG.technologies.map((tech) => tech.id));
  const itemIds = new Set(DEFAULT_CONFIG.shopItems.map((item) => item.id));
  for (const event of DEFAULT_CONFIG.discoveryEvents) {
    assert.ok(event.id && event.trigger, '事件需要 id 和 trigger');
    for (const noteId of event.notes) assert.ok(noteIds.has(noteId), `事件 ${event.id} 引用了不存在的札记 ${noteId}`);
    if (event.trigger.type === 'research') assert.ok(techIds.has(event.trigger.techId), `事件 ${event.id} 科技不存在`);
    if (event.trigger.type === 'purchase') assert.ok(itemIds.has(event.trigger.itemId), `事件 ${event.id} 商品不存在`);
  }
  // 关键札记都至少由某个事件产出
  const granted = new Set(DEFAULT_CONFIG.discoveryEvents.flatMap((event) => event.notes));
  for (const note of DEFAULT_CONFIG.discoveryNotes.filter((entry) => entry.key)) {
    assert.ok(granted.has(note.id), `关键札记 ${note.id} 没有触发来源`);
  }
});


test('模型负担与有效 TPS：新模型改变有效 TPS、单价、收入与售卖分配', () => {
  const state = started();
  assert.equal(state.activeModelId, 'model-trial');
  const trial = computeRates(state);
  assert.equal(trial.computeBurden, 1);
  assert.equal(trial.price, 1);
  assert.equal(trial.baseTps, 0.5);
  assert.ok(Math.abs(trial.effectiveTps - 0.5) < 1e-9);
  assert.ok(Math.abs(trial.incomeRate - 0.25) < 1e-9);
  assert.ok(Math.abs(trial.keepRate - 0.25) < 1e-9);
  assert.equal(computeEffectiveTps(state), 0.5);
  assert.equal(getCurrentModel(state).id, 'model-trial');

  // 切换到 0.6B 模型：基础算力不变，有效 TPS ÷5，单价 ×5
  state.activeModelId = 'model-0.6b';
  const model = getCurrentModel(state);
  assert.equal(model.id, 'model-0.6b');
  assert.equal(model.computeBurden, 5);
  assert.equal(model.tokenPrice, 5);
  const upgraded = computeRates(state);
  assert.equal(upgraded.baseTps, 0.5);
  assert.equal(upgraded.computeBurden, 5);
  assert.equal(upgraded.price, 5);
  assert.ok(Math.abs(upgraded.effectiveTps - 0.1) < 1e-9);
  assert.ok(Math.abs(upgraded.sellRate - 0.05) < 1e-9);
  assert.ok(Math.abs(upgraded.keepRate - 0.05) < 1e-9);
  assert.ok(Math.abs(upgraded.incomeRate - 0.25) < 1e-9);
  assert.ok(Math.abs(computeEffectiveTps(state) - 0.1) < 1e-9);

  // tick 使用有效 TPS 与模型单价
  state.tokens = 0;
  state.cash = 0;
  state.totalTokens = 0;
  state.totalCash = 0;
  tick(state, 1);
  assert.ok(Math.abs(state.tokens - 0.05) < 1e-9);
  assert.ok(Math.abs(state.cash - 0.25) < 1e-9);
  assert.ok(Math.abs(state.totalTokens - 0.1) < 1e-9);
  assert.ok(Math.abs(state.totalCash - 0.25) < 1e-9);

  // 未知模型 id 回退到配置里的第一个模型
  state.activeModelId = 'missing-model';
  assert.equal(getCurrentModel(state).id, 'model-trial');
});

test('外星合同：未达阈值不触发，达到阈值只触发一次并交付新模型，读档不重复', () => {
  const belowCfg = {
    ...DEFAULT_CONFIG,
    contracts: [{ ...DEFAULT_CONFIG.contracts[0], acceptanceTps: 0.5001 }],
  };
  const below = started();
  assert.deepEqual(evaluateContracts(below, belowCfg), { contracts: [] });
  assert.equal(below.activeModelId, 'model-trial');
  assert.deepEqual(below.triggeredContractIds, []);

  // 阈值恰好等于当前有效 TPS：claim 时触发一次并切换模型
  const exactCfg = {
    ...DEFAULT_CONFIG,
    contracts: [{ ...DEFAULT_CONFIG.contracts[0], acceptanceTps: 0.5 }],
  };
  const state = createInitialState(exactCfg);
  const claimed = claimFirstHands(state, exactCfg);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.newContracts.length, 1);
  assert.equal(claimed.newContracts[0].id, 'contract-trial');
  assert.equal(claimed.newContracts[0].model.id, 'model-0.6b');
  assert.equal(state.activeModelId, 'model-0.6b');
  assert.deepEqual(state.triggeredContractIds, ['contract-trial']);
  // 触发后有效 TPS 受新模型负担约束
  assert.ok(Math.abs(computeEffectiveTps(state, exactCfg) - 0.1) < 1e-9);

  // 重复评估不再触发
  assert.deepEqual(evaluateContracts(state, exactCfg), { contracts: [] });
  assert.deepEqual(state.triggeredContractIds, ['contract-trial']);

  // 序列化往返保留模型与合同状态
  const restored = deserializeState(serializeState(state, 123, exactCfg), exactCfg);
  assert.equal(restored.activeModelId, 'model-0.6b');
  assert.deepEqual(restored.triggeredContractIds, ['contract-trial']);
  assert.deepEqual(evaluateContracts(restored, exactCfg), { contracts: [] });

  // 旧存档缺少模型/合同字段：默认试运行模型；达到阈值时读档补触发
  const oldSave = {
    firstHandsClaimed: true,
    cash: 0,
    tokens: 0,
    researchedIds: ['finger-counting'],
    purchasedCounts: {},
    socialTier: 1,
    saleRatio: 0.5,
    speed: 1,
  };
  const migrated = sanitizeState(oldSave, exactCfg);
  assert.equal(migrated.activeModelId, 'model-0.6b');
  assert.deepEqual(migrated.triggeredContractIds, ['contract-trial']);
  const belowMigrated = sanitizeState(oldSave, belowCfg);
  assert.equal(belowMigrated.activeModelId, 'model-trial');
  assert.deepEqual(belowMigrated.triggeredContractIds, []);
});


test('时代跃迁：关键札记触发 0 → 1，1A 科技与机械商店按顺序解锁', () => {
  const cfg = DEFAULT_CONFIG;
  const state = started({ tokens: 1e12, cash: 1e12 });
  const lever = findTech(cfg, 'lever-mechanics');
  assert.equal(techEra(lever), 1);
  assert.equal(state.stage, 0);
  assert.equal(getTechStatus(state, lever).eraLocked, true);
  const lockedRes = researchTech(state, 'lever-mechanics', cfg);
  assert.equal(lockedRes.ok, false);
  assert.equal(lockedRes.eraLocked, true);
  assert.equal(isMechanicalShopUnlocked(state, cfg), false);

  // 第零阶段推进到关键札记集齐（到矩阵乘法 + 层级 2）
  const stage0Main = TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('0') && t.id !== 'finger-counting');
  const upToPlace = stage0Main.slice(0, stage0Main.findIndex((t) => t.id === 'place-value') + 1);
  for (const tech of upToPlace) assert.equal(researchTech(state, tech.id, cfg).ok, true, tech.id);
  const workersBefore = state.workers;
  assert.equal(upgradeSocialTier(state, cfg).ok, true);
  let lastResult = null;
  for (const tech of stage0Main) {
    if (state.researchedIds.includes(tech.id)) continue;
    lastResult = researchTech(state, tech.id, cfg);
    assert.equal(lastResult.ok, true, tech.id);
    if (state.discoveredNoteIds.includes('note-hand-at-limit')) break;
  }
  assert.ok(lastResult.newTransitions.some(({ id }) => id === 'transition-0-1'));
  assert.equal(state.stage, 1);
  assert.deepEqual(state.triggeredTransitionIds, ['transition-0-1']);
  assert.equal(state.workers, workersBefore, '时代突破不应改变现有人口');
  assert.equal(state.researchedIds.includes('model-inference'), false, '不要求点满第零阶段科技树');
  assert.equal(evaluateTransitions(state, cfg).transitions.length, 0, '跃迁只触发一次');

  // 先把层级升到第零阶段终点 5，机械作坊（6）仍被手摇加法器里程碑拦住
  while (state.socialTier < 5) assert.equal(upgradeSocialTier(state, cfg).ok, true);
  const beforeAdder = getTierUpgradeInfo(state, cfg);
  assert.equal(beforeAdder.nextTier.tier, 6);
  assert.equal(beforeAdder.techMet, false);
  assert.deepEqual(beforeAdder.missingTechs, ['hand-cranked-adder']);
  assert.equal(isMechanicalShopUnlocked(state, cfg), false);

  // 1A 科技现在解锁并可沿前置链研究到第一台手摇加法器
  assert.equal(getTechStatus(state, lever).eraLocked, false);
  assert.equal(getTechStatus(state, lever).available, true);
  const stage1Main = TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage === '1A');
  for (const tech of stage1Main) {
    const res = researchTech(state, tech.id, cfg);
    assert.equal(res.ok, true, tech.id);
  }
  assert.equal(state.researchedIds.includes('hand-cranked-adder'), true);
  assert.equal(isMechanicalShopUnlocked(state, cfg), true);
  assert.equal(evaluateTransitions(state, cfg).transitions.length, 0);

  // 第一台手摇加法器完成后才满足机械作坊升级里程碑并开放机械商品
  const info = getTierUpgradeInfo(state, cfg);
  assert.equal(info.techMet, true);
  assert.equal(info.nextTier.tier, 6);
  assert.equal(upgradeSocialTier(state, cfg).ok, true);
  assert.equal(state.socialTier, 6);
  const preview = previewShopPurchase(state, 'crank-operator', cfg);
  assert.equal(preview.unlock, true);
  assert.equal(preview.current, true);
});

test('时代跃迁：合同先到与札记先齐都不死锁，读档和旧档不重复奖励也不丢人口', () => {
  const cfg = DEFAULT_CONFIG;
  const collectKeyNotes = (state) => {
    const stage0Main = TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('0') && t.id !== 'finger-counting');
    const upToPlace = stage0Main.slice(0, stage0Main.findIndex((t) => t.id === 'place-value') + 1);
    for (const tech of upToPlace) researchTech(state, tech.id, cfg);
    upgradeSocialTier(state, cfg);
    for (const tech of stage0Main) {
      if (state.researchedIds.includes(tech.id)) continue;
      researchTech(state, tech.id, cfg);
      if (isKeyNotebookComplete(state, cfg, 0)) break;
    }
  };

  // 合同先到：先触发试运行合同拿到 0.6B，再收齐关键札记完成跃迁
  const contractFirst = createInitialState(cfg);
  contractFirst.tokens = 1e12;
  contractFirst.cash = 1e12;
  contractFirst.baseProductivity = 2000;
  const claimed = claimFirstHands(contractFirst, cfg);
  assert.equal(claimed.ok, true);
  assert.deepEqual(claimed.newContracts.map((c) => c.id), ['contract-trial']);
  assert.equal(contractFirst.activeModelId, 'model-0.6b');
  assert.equal(contractFirst.stage, 0);
  collectKeyNotes(contractFirst);
  assert.equal(contractFirst.stage, 1);
  assert.ok(contractFirst.triggeredContractIds.includes('contract-trial'));
  assert.deepEqual(contractFirst.triggeredTransitionIds, ['transition-0-1']);
  assert.equal(contractFirst.triggeredContractIds.length, 1, '合同不能重复发放');

  // 札记先齐：先跃迁到第一阶段，之后仍可独立触发合同
  const notesFirst = started({ tokens: 1e12, cash: 1e12 });
  const workersBefore = notesFirst.workers;
  collectKeyNotes(notesFirst);
  assert.equal(notesFirst.stage, 1);
  assert.deepEqual(notesFirst.triggeredContractIds, []);
  assert.equal(notesFirst.activeModelId, 'model-trial');
  notesFirst.baseProductivity = 2000;
  const delayed = evaluateContracts(notesFirst, cfg);
  assert.deepEqual(delayed.contracts.map((c) => c.id), ['contract-trial']);
  assert.equal(notesFirst.activeModelId, 'model-0.6b');
  assert.equal(notesFirst.workers, workersBefore);

  // 读档后不重复触发、不丢失人口与模型
  const restored = deserializeState(serializeState(notesFirst, 500, cfg), cfg);
  assert.equal(restored.stage, 1);
  assert.doesNotThrow(() => {
    assert.deepEqual(restored.triggeredTransitionIds, ['transition-0-1']);
    assert.deepEqual(restored.triggeredContractIds, ['contract-trial']);
    assert.equal(restored.activeModelId, 'model-0.6b');
    assert.equal(restored.workers, workersBefore);
    assert.equal(evaluateTransitions(restored, cfg).transitions.length, 0);
    assert.equal(evaluateContracts(restored, cfg).contracts.length, 0);
  });

  // 旧存档：有关键札记但没有跃迁字段，读档补触发一次且保留人口
  const oldSave = {
    firstHandsClaimed: true,
    cash: 0,
    tokens: 0,
    researchedIds: TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('0')).map((t) => t.id),
    purchasedCounts: { helper: 2, 'labor-spot': 1, calculator: 3, 'long-table': 1 },
    socialTier: 2,
    discoveredNoteIds: DEFAULT_CONFIG.discoveryNotes.filter((n) => n.key).map((n) => n.id),
    triggeredEventIds: [],
    saleRatio: 0.5,
    speed: 1,
  };
  const migrated = sanitizeState(oldSave, cfg);
  assert.equal(migrated.stage, 1);
  assert.deepEqual(migrated.triggeredTransitionIds, ['transition-0-1']);
  assert.equal(migrated.workers, 4, '旧档人口与工位保持不变');

  // 已经是第一阶段的旧档只补记标记，不重复弹突破
  const alreadyStage1 = sanitizeState({ ...oldSave, stage: 1 }, cfg);
  assert.equal(alreadyStage1.stage, 1);
  assert.deepEqual(alreadyStage1.triggeredTransitionIds, ['transition-0-1']);
});


test('机械动力：未解锁不受动力上限约束，解锁后受 min 上限限制且多余动力不产出算力', () => {
  const powerItem = {
    id: 'test-water-wheel',
    tier: 1,
    tag: '动力',
    name: '测试水轮',
    factor: 'PWR',
    effect: { power: 10 },
    baseCost: 5,
    costGrowth: 1.2,
    unit: '级',
    cta: '建',
    description: '每次购买增加 10 额定动力。',
  };
  const powerTech = {
    id: 'test-power-unlock',
    name: '测试动力解锁',
    stage: '0A',
    kind: 'side',
    cost: 1,
    prerequisites: ['finger-counting'],
    effect: { pMultiplier: 1 },
    description: '只存在于测试里的动力解锁科技。',
    sideNote: '测试动力解锁',
  };
  const cfg = {
    ...DEFAULT_CONFIG,
    power: { ...DEFAULT_CONFIG.power, unlockTechIds: ['test-power-unlock'], baseOutputFactor: 0.75, baseEfficiency: 0.9 },
    technologies: [...DEFAULT_CONFIG.technologies, powerTech],
    shopItems: [...DEFAULT_CONFIG.shopItems, powerItem],
    socialTiers: DEFAULT_CONFIG.socialTiers.map((tier) =>
      tier.tier === 1 ? { ...tier, items: [...tier.items, powerItem.id] } : tier,
    ),
  };
  const state = started({ tokens: 100, cash: 100 });

  // 手摇阶段：即使买了动力设施，也不受动力上限限制
  assert.equal(computePower(state, cfg).unlocked, false);
  assert.equal(computePower(state, cfg).actualCompute, 0.5);
  const preview = previewShopPurchase(state, 'test-water-wheel', cfg);
  assert.equal(preview.factor, 'PWR');
  assert.equal(preview.from, 0);
  assert.equal(preview.to, 10);
  assert.equal(preview.canBuy, true);
  assert.equal(buyShopItem(state, 'test-water-wheel', cfg).ok, true);
  assert.equal(state.ratedPower, 10);
  const beforeUnlock = computePower(state, cfg);
  assert.equal(beforeUnlock.active, false);
  assert.equal(beforeUnlock.actualCompute, 0.5);
  assert.ok(Math.abs(computePower(state, cfg).ratedPower - 10) < 1e-9);

  // 解锁动力科技后：额定 10 × 0.75 × 0.9 = 6.75，超过基础算力 0.5，仍然只产出 0.5
  assert.equal(researchTech(state, 'test-power-unlock', cfg).ok, true);
  let power = computePower(state, cfg);
  assert.equal(power.active, true);
  assert.ok(Math.abs(power.capacity - 6.75) < 1e-9);
  assert.ok(Math.abs(power.actualCompute - 0.5) < 1e-9);
  assert.equal(power.limited, false, '多余动力不能凭空增加算力');

  // 基础算力超过动力上限：实际算力被压到动力上限，界面状态可观察
  state.baseProductivity = 100; // 基础算力 = 1 × 100 × 0.5 × 1 = 50
  power = computePower(state, cfg);
  assert.ok(Math.abs(power.baseCompute - 50) < 1e-9);
  assert.ok(Math.abs(power.actualCompute - 6.75) < 1e-9);
  assert.equal(power.limited, true);
  assert.ok(Math.abs(computeEffectiveTps(state, cfg) - 6.75) < 1e-9);

  // 扩建动力设施提高受限算力，但不会超过基础算力
  state.purchasedCounts['test-water-wheel'] = 8; // 额定 80 × 0.675 = 54
  syncDerived(state, cfg);
  power = computePower(state, cfg);
  assert.ok(Math.abs(power.capacity - 54) < 1e-9);
  assert.ok(Math.abs(power.actualCompute - 50) < 1e-9);
  assert.equal(power.limited, false);

  // 动力容量为 0 时明确受限，生产停止
  const noPower = started({ tokens: 100 });
  assert.equal(researchTech(noPower, 'test-power-unlock', cfg).ok, true);
  const zero = computePower(noPower, cfg);
  assert.equal(zero.active, true);
  assert.equal(zero.capacity, 0);
  assert.equal(zero.actualCompute, 0);
  assert.equal(zero.limited, true);
  assert.equal(computeEffectiveTps(noPower, cfg), 0);

  // 读档恢复后动力上限与产出保持一致
  const restored = sanitizeState(JSON.parse(JSON.stringify(state)), cfg);
  assert.ok(Math.abs(computePower(restored, cfg).capacity - 54) < 1e-9);
  assert.ok(Math.abs(computeEffectiveTps(restored, cfg) - 50) < 1e-9);
});

test('机械生产：工位与操作员统一换代保留人口，教育随设备换代重新匹配', () => {
  const cfg = DEFAULT_CONFIG;
  const state = started({ tokens: 1e12, cash: 1e12 });
  // 直接进入 1A 并拥有旧学徒教育
  state.stage = 1;
  state.researchedIds.push(
    'lever-mechanics',
    'gear-teeth',
    'transmission-shaft',
    'belt-drive',
    'mechanical-digits',
    'carry-mechanism',
    'precision-manufacturing',
  );
  state.educationLevel = 5;
  state.purchasedCounts['apprenticeship'] = 5;
  syncDerived(state, cfg);
  const workersBefore = state.workers;
  const adder = researchTech(state, 'hand-cranked-adder', cfg);
  assert.equal(adder.ok, true);
  assert.equal(adder.educationExpired, true);
  assert.equal(state.educationLevel, 0, '设备换代后旧教育失效');
  assert.equal(state.workers, workersBefore, '换代不丢失现有人口');
  assert.ok(cfg.shopItems.some((item) => item.id === 'mechanical-training' && item.tier === 6));
  assert.equal(cfg.shopItems.find((item) => item.id === 'crank-operator').effect.workers, 1);
  assert.equal(cfg.shopItems.find((item) => item.id === 'adder-bench').effect.workspace > 0, true);
});


test('Stage 1 机械时代：1D 动力解锁受层级限制，完整主线能走到自动机械工场终局', () => {
  const cfg = DEFAULT_CONFIG;
  const state = started({ tokens: 1e15, cash: 1e15 });
  state.stage = 1;
  // 先具备第零阶段主线与 1A 前置，并升到 1C 层级 8
  const stage0Main = TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('0')).map((t) => t.id);
  state.researchedIds = [...new Set([...state.researchedIds, ...stage0Main])];
  const stage1Main = TECHNOLOGIES.filter((t) => t.kind === 'main' && t.stage.startsWith('1'));
  const before = stage1Main.filter((t) => ['1A', '1B', '1C'].includes(t.stage)).map((t) => t.id);
  state.researchedIds = [...new Set([...state.researchedIds, ...before])];
  state.socialTier = 8;
  syncDerived(state, cfg);

  // 1D 前两步可先研究，但集中传动需要层级 9；层级 8 时明确被层级锁住
  assert.equal(researchTech(state, 'animal-treadmill', cfg).ok, true);
  assert.equal(researchTech(state, 'wind-sail', cfg).ok, true);
  const central = findTech(cfg, 'central-drive');
  assert.equal(getTechStatus(state, central, cfg).tierLocked, true);
  const locked = researchTech(state, 'central-drive', cfg);
  assert.equal(locked.ok, false);
  assert.equal(locked.tierLocked, true);
  assert.equal(computePower(state, cfg).active, false);
  // 升级到层级 9（里程碑畜力踏轮已研究）后可以解锁独立动力
  assert.equal(getTierUpgradeInfo(state, cfg).nextTier.tier, 9);
  assert.equal(upgradeSocialTier(state, cfg).ok, true);
  assert.equal(state.socialTier, 9);
  assert.equal(researchTech(state, 'central-drive', cfg).ok, true);
  assert.equal(computePower(state, cfg).active, true);
  // 动力解锁后没有 1D 动力设施时可能受限；买入动力设施后上限提高
  const beforePower = computePower(state, cfg);
  state.cash = 1e15;
  assert.equal(buyShopItem(state, 'animal-drive', cfg).ok, true);
  const afterPower = computePower(state, cfg);
  assert.ok(afterPower.ratedPower > beforePower.ratedPower);

  // 继续研究 1D/1E 到终局
  for (const tech of stage1Main) {
    if (state.researchedIds.includes(tech.id)) continue;
    const res = researchTech(state, tech.id, cfg);
    assert.equal(res.ok, true, `${tech.id}: ${res.message}`);
  }
  assert.equal(state.researchedIds.includes('automatic-workshop'), true);
  assert.equal(state.researchedIds.length, TECHNOLOGIES.filter((t) => t.kind === 'main').length);
  // 第一阶段终点只标记主线完成，不会自动进入未实现的 Stage 2
  assert.equal(state.stage, 1);
  assert.deepEqual(state.triggeredTransitionIds, ['transition-0-1']);
  // 1E 终点札记可被读取，关键札记条件独立于科技树
  const era1 = getNotebookProgress(state, cfg, { era: 1 });
  assert.equal(era1.keyComplete, true);
  assert.equal(era1.keyFound, 3);
  assert.ok(state.discoveredNoteIds.includes('note-automation-limit'));
  assert.ok(state.discoveredNoteIds.includes('note-steam-lid'));
  assert.ok(state.discoveredNoteIds.includes('note-power-complaint'));

  // 机械终局层级与商品配置完整
  assert.equal(SOCIAL_TIERS.length, 10);
  assert.equal(cfg.shopItems.find((item) => item.id === 'water-wheel').effect.power, 4000000);
  assert.equal(cfg.power.unlockTechIds.includes('central-drive'), true);
});


test('长时间运行：高倍速与动力受限下连续 tick 数值稳定，存档往返一致', () => {
  const cfg = DEFAULT_CONFIG;
  const state = started({ tokens: 1e9, cash: 1e9 });
  state.stage = 1;
  state.socialTier = 9;
  state.baseProductivity = 5000;
  state.researchedIds = [
    ...state.researchedIds,
    'lever-mechanics', 'gear-teeth', 'transmission-shaft', 'belt-drive',
    'mechanical-digits', 'carry-mechanism', 'precision-manufacturing', 'hand-cranked-adder',
    'reversible-crank', 'cranked-subtractor', 'cranked-four-ops', 'cranked-multiplier', 'cranked-line',
    'standardized-parts', 'gear-cutting-mill', 'interchangeable-parts', 'clockwork-governor', 'precision-line',
    'animal-treadmill', 'wind-sail', 'central-drive',
  ];
  state.purchasedCounts['animal-drive'] = 1;
  state.activeModelId = 'model-0.6b';
  Object.assign(state, sanitizeState(state, cfg));
  assert.equal(setSpeed(state, 10, cfg).ok, true);
  for (let i = 0; i < 1200; i += 1) tick(state, 1, cfg);
  for (const key of ['tokens', 'cash', 'totalTokens', 'totalCash', 'educationLevel', 'workers', 'ratedPower']) {
    assert.ok(Number.isFinite(state[key]) && state[key] >= 0, `${key} 在长时间运行后应保持有限非负: ${state[key]}`);
  }
  const rates = computeRates(state, cfg);
  for (const key of ['baseTps', 'actualCompute', 'effectiveTps', 'incomeRate', 'keepRate']) {
    assert.ok(Number.isFinite(rates[key]) && rates[key] >= 0, `${key} 应有限非负`);
  }
  const restored = sanitizeState(JSON.parse(JSON.stringify(state)), cfg);
  assert.deepEqual(restored, state);
});
