import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CONFIG, SOCIAL_TIERS, TECHNOLOGIES, SHOP_ITEMS } from '../src/content/index.js';
import {
  createInitialState,
  claimFirstHands,
  computeRates,
  computePower,
  computeEffectiveTps,
  researchTech,
  syncDerived,
} from '../src/js/engine.js';
import { buildFormulaTree } from '../src/js/formula-tree.js';

function started(overrides = {}) {
  const state = createInitialState(DEFAULT_CONFIG);
  claimFirstHands(state);
  return Object.assign(state, overrides);
}

function allNodes(tree) {
  const out = [];
  const visit = (node) => {
    out.push(node);
    for (const child of node.children || []) visit(child);
  };
  for (const root of tree.roots) visit(root);
  return out;
}

function findNode(tree, id) {
  return allNodes(tree).find((node) => node.id === id) || null;
}

test('公式树：Stage 0 结果与引擎一致，不显示未解锁的动力分支，构建不修改状态', () => {
  const state = started();
  const snapshot = JSON.stringify(state);
  const rates = computeRates(state, DEFAULT_CONFIG);
  const tree = buildFormulaTree(state, DEFAULT_CONFIG);
  assert.equal(JSON.stringify(state), snapshot, '构建公式树不应修改状态');

  assert.deepEqual(tree.roots.map((root) => root.id), ['effectiveTps', 'income']);
  const tps = tree.roots[0];
  const income = tree.roots[1];
  assert.equal(tps.value, rates.effectiveTps);
  assert.equal(income.value, rates.incomeRate);
  assert.equal(tps.op, 'div');
  assert.deepEqual(tps.children.map((node) => node.id), ['actualCompute', 'modelBurden']);
  assert.equal(tps.children[1].value, rates.computeBurden);
  assert.equal(findNode(tree, 'modelBurden').value, 1);

  // Stage 0 没有动力分支
  assert.equal(tree.powerActive, false);
  assert.equal(findNode(tree, 'powerLimit'), null);
  assert.equal(findNode(tree, 'ratedPower'), null);
  assert.equal(findNode(tree, 'outputFactor'), null);

  // 实际算力 = N × P × E × B
  const actual = findNode(tree, 'actualCompute');
  assert.equal(actual.op, 'mul');
  assert.equal(actual.value, rates.baseTps);
  assert.deepEqual(actual.children.map((node) => node.id), ['workers', 'productivity', 'education', 'organization']);
  assert.equal(findNode(tree, 'workers').value, rates.N);
  assert.equal(findNode(tree, 'productivity').value, rates.P);
  assert.equal(findNode(tree, 'education').value, rates.E);
  assert.equal(findNode(tree, 'organization').value, rates.B);
  assert.equal(actual.hintKey, null);

  // 收入 = 有效 TPS × 出售比例 × 专精系数 × Token 单价
  assert.equal(income.op, 'mul');
  assert.deepEqual(income.children.map((node) => node.id), ['effectiveTps', 'sellRatio', 'focusEfficiency', 'tokenPrice']);
  const product = income.children.reduce((acc, node) => acc * node.value, 1);
  assert.ok(Math.abs(product - income.value) < 1e-9);
  assert.equal(income.children[1].value, state.saleRatio);
  assert.equal(income.children[3].value, rates.price);

  // 调整出售比例：卖出专精与收入同步变化
  state.saleRatio = 1;
  const fullSell = computeRates(state, DEFAULT_CONFIG);
  const fullTree = buildFormulaTree(state, DEFAULT_CONFIG);
  assert.equal(fullTree.roots[1].value, fullSell.incomeRate);
  assert.equal(findNode(fullTree, 'sellRatio').value, 1);
  assert.equal(findNode(fullTree, 'focusEfficiency').value, fullSell.sellEfficiency);
});

test('公式树：0.6B 模型改变有效 TPS 与模型负担节点，收入按新单价计算', () => {
  const state = started({ activeModelId: 'model-0.6b' });
  const rates = computeRates(state, DEFAULT_CONFIG);
  const tree = buildFormulaTree(state, DEFAULT_CONFIG);
  const effective = tree.roots[0];
  assert.equal(effective.value, rates.effectiveTps);
  assert.ok(Math.abs(effective.value - rates.baseTps / 5) < 1e-9);
  const burden = findNode(tree, 'modelBurden');
  assert.equal(burden.value, 5);
  assert.equal(burden.detailParams.name, '0.6B 模型');
  assert.equal(findNode(tree, 'tokenPrice').value, 5);
  assert.ok(Math.abs(tree.roots[1].value - rates.incomeRate) < 1e-9);
  assert.equal(effective.hintKey, 'formulaTree.bottleneckBurden');
});

test('公式树：Stage 1 手摇阶段不显示动力分支，解锁独立动力后显示 min 与实际瓶颈', () => {
  const powerItem = {
    id: 'test-power-wheel',
    tier: 1,
    tag: '动力',
    name: '测试动力轮',
    factor: 'PWR',
    effect: { power: 10 },
    baseCost: 1,
    costGrowth: 1.1,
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
    description: '测试用动力解锁科技。',
    sideNote: '测试用动力解锁科技',
  };
  const cfg = {
    ...DEFAULT_CONFIG,
    power: { ...DEFAULT_CONFIG.power, unlockTechIds: ['test-power-unlock'], baseOutputFactor: 0.75, baseEfficiency: 0.9 },
    technologies: [...TECHNOLOGIES, powerTech],
    shopItems: [...SHOP_ITEMS, powerItem],
    socialTiers: SOCIAL_TIERS.map((tier) =>
      tier.tier === 1 ? { ...tier, items: [...tier.items, powerItem.id] } : tier,
    ),
  };

  const state = createInitialState(cfg);
  claimFirstHands(state, cfg);
  state.stage = 1;
  state.tokens = 1000;
  state.cash = 1000;

  // 手摇阶段：Stage 1 但仍没有动力分支，并显示手摇提示
  const handCrank = buildFormulaTree(state, cfg);
  assert.equal(handCrank.powerActive, false);
  assert.equal(findNode(handCrank, 'powerLimit'), null);
  assert.equal(findNode(handCrank, 'actualCompute').hintKey, 'formulaTree.handCrankHint');

  // 解锁动力但没有设施：动力上限为 0，实际算力为 0，标记为动力瓶颈
  assert.equal(researchTech(state, 'test-power-unlock', cfg).ok, true);
  const zeroTree = buildFormulaTree(state, cfg);
  assert.equal(zeroTree.powerActive, true);
  assert.equal(findNode(zeroTree, 'actualCompute').op, 'min');
  assert.equal(findNode(zeroTree, 'actualCompute').value, 0);
  assert.equal(findNode(zeroTree, 'powerLimit').value, 0);
  assert.equal(findNode(zeroTree, 'powerLimit').isBottleneck, true);
  assert.equal(findNode(zeroTree, 'actualCompute').hintKey, 'formulaTree.powerLimitedHint');
  assert.equal(zeroTree.roots[0].value, 0);
  assert.equal(zeroTree.roots[0].hintKey, 'formulaTree.bottleneckPower');

  // 扩建动力设施：基础算力 0.5 小于动力上限 6.75，动力不再受限，且只按基础算力产出
  state.purchasedCounts['test-power-wheel'] = 1;
  syncDerived(state, cfg);
  const sufficientTree = buildFormulaTree(state, cfg);
  const powerLimit = findNode(sufficientTree, 'powerLimit');
  assert.ok(Math.abs(powerLimit.value - 6.75) < 1e-9);
  assert.deepEqual(powerLimit.children.map((node) => node.id), ['ratedPower', 'outputFactor', 'efficiency']);
  assert.equal(findNode(sufficientTree, 'ratedPower').value, 10);
  assert.equal(findNode(sufficientTree, 'outputFactor').value, 0.75);
  assert.equal(findNode(sufficientTree, 'efficiency').value, 0.9);
  assert.equal(powerLimit.isBottleneck, false);
  assert.equal(findNode(sufficientTree, 'actualCompute').value, 0.5);
  assert.equal(sufficientTree.roots[0].value, computeEffectiveTps(state, cfg));
  assert.equal(findNode(sufficientTree, 'actualCompute').hintKey, 'formulaTree.powerSufficientHint');

  // 基础算力超过动力上限：min 取动力一侧，瓶颈标记切换到动力分支
  state.baseProductivity = 100; // 基础算力 50 > 6.75
  const limitedTree = buildFormulaTree(state, cfg);
  const power = computePower(state, cfg);
  assert.equal(power.limited, true);
  assert.equal(findNode(limitedTree, 'educationCompute').value, 50);
  assert.equal(findNode(limitedTree, 'powerLimit').value, power.capacity);
  assert.equal(findNode(limitedTree, 'actualCompute').value, power.capacity);
  assert.equal(findNode(limitedTree, 'powerLimit').isBottleneck, true);
  assert.equal(limitedTree.roots[0].value, computeEffectiveTps(state, cfg));
  assert.equal(limitedTree.roots[0].hintKey, 'formulaTree.bottleneckPower');
});
