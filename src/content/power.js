// 机械时代的独立动力系统配置。
// - unlockTechIds：研究其中任一科技后，离开手摇模式并启用独立动力限制。
// - 动力上限 = 额定动力 × 出力系数 × 能效；实际算力 = min(基础算力, 动力上限)。
// - 额定动力来自商店商品的 effect.power（每级累加）；出力系数与能效可由科技/设施效果逐步改善。
// - v0.1.0 的 1D 科技与动力设施由后续内容任务接入，这里保留可调参数与解锁入口。
export const POWER = {
  unlockTechIds: ['central-drive'],
  baseOutputFactor: 0.75,
  baseEfficiency: 0.9,
};
