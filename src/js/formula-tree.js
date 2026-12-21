// 可折叠数值公式树：只读 engine 的真实计算结果，不修改游戏状态，也不自己维护公式文本。
// 节点字段：id / labelKey / value / format / op / children / hintKey / detailKey / detailParams / isBottleneck。
// 只返回已解锁且实际参与当前计算的分支，例如未解锁独立动力时不会出现动力上限节点。
import { DEFAULT_CONFIG } from '../content/index.js';
import { computeCapacity, computeFactors, computePower, computeRates, getCurrentModel } from './engine.js';

export function buildFormulaTree(state, cfg = DEFAULT_CONFIG) {
  const factors = computeFactors(state, cfg);
  const rates = computeRates(state, cfg);
  const power = computePower(state, cfg);
  const cap = computeCapacity(state, cfg);
  const model = rates.model || getCurrentModel(state, cfg);

  const factorChildren = [
    {
      id: 'workers',
      labelKey: 'formulaTree.workers',
      value: factors.N,
      format: 'number',
      detailKey: 'formulaTree.workersDetail',
      detailParams: { n: factors.N, nmax: cap.nmax },
    },
    { id: 'productivity', labelKey: 'formulaTree.productivity', value: factors.P, format: 'factor' },
    {
      id: 'education',
      labelKey: 'formulaTree.education',
      value: factors.E,
      format: 'factor',
      detailKey: 'formulaTree.educationDetail',
      detailParams: { level: state.educationLevel },
    },
    {
      id: 'organization',
      labelKey: 'formulaTree.organization',
      value: factors.B,
      format: 'factor',
      detailKey: 'formulaTree.organizationDetail',
      detailParams: { level: state.organizationLevel },
    },
  ];

  let actualComputeNode;
  if (power.active) {
    const educationComputeNode = {
      id: 'educationCompute',
      labelKey: 'formulaTree.educationCompute',
      op: 'mul',
      value: factors.tps,
      format: 'factor',
      children: factorChildren,
    };
    const powerLimitNode = {
      id: 'powerLimit',
      labelKey: 'formulaTree.powerLimit',
      op: 'mul',
      value: power.capacity,
      format: 'factor',
      isBottleneck: power.limited,
      children: [
        { id: 'ratedPower', labelKey: 'formulaTree.ratedPower', value: power.ratedPower, format: 'amount' },
        { id: 'outputFactor', labelKey: 'formulaTree.outputFactor', value: power.outputFactor, format: 'factor' },
        { id: 'efficiency', labelKey: 'formulaTree.efficiency', value: power.efficiency, format: 'factor' },
      ],
    };
    actualComputeNode = {
      id: 'actualCompute',
      labelKey: 'formulaTree.actualCompute',
      op: 'min',
      value: power.actualCompute,
      format: 'factor',
      hintKey: power.limited ? 'formulaTree.powerLimitedHint' : 'formulaTree.powerSufficientHint',
      children: [educationComputeNode, powerLimitNode],
    };
  } else {
    actualComputeNode = {
      id: 'actualCompute',
      labelKey: 'formulaTree.actualCompute',
      op: 'mul',
      value: factors.tps,
      format: 'factor',
      hintKey: state.stage >= 1 ? 'formulaTree.handCrankHint' : null,
      children: factorChildren,
    };
  }

  const modelBurdenNode = {
    id: 'modelBurden',
    labelKey: 'formulaTree.modelBurden',
    value: rates.computeBurden,
    format: 'factor',
    detailKey: 'formulaTree.modelDetail',
    detailParams: { name: model?.name || '', params: model?.params || '' },
  };

  const effectiveTpsNode = {
    id: 'effectiveTps',
    labelKey: 'formulaTree.effectiveTps',
    op: 'div',
    value: rates.effectiveTps,
    format: 'tps',
    hintKey: power.limited
      ? 'formulaTree.bottleneckPower'
      : rates.computeBurden > 1
        ? 'formulaTree.bottleneckBurden'
        : null,
    children: [actualComputeNode, modelBurdenNode],
  };

  const incomeNode = {
    id: 'income',
    labelKey: 'formulaTree.income',
    op: 'mul',
    value: rates.incomeRate,
    format: 'tps',
    children: [
      effectiveTpsNode,
      {
        id: 'sellRatio',
        labelKey: 'formulaTree.sellRatio',
        value: state.saleRatio,
        format: 'percent',
        detailKey: 'formulaTree.sellRatioDetail',
        detailParams: {
          keep: Math.round((1 - state.saleRatio) * 100),
          sell: Math.round(state.saleRatio * 100),
        },
      },
      { id: 'focusEfficiency', labelKey: 'formulaTree.focusEfficiency', value: rates.sellEfficiency, format: 'factor' },
      { id: 'tokenPrice', labelKey: 'formulaTree.tokenPrice', value: rates.price, format: 'amount' },
    ],
  };

  return { roots: [effectiveTpsNode, incomeNode], powerActive: power.active };
}
