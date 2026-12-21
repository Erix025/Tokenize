// 经济与公式参数。
export const ECONOMY = {
  tokenPrice: 1, // 外星收购价：现金 / Token
  baseProductivity: 1, // 初始单人理论产能 P 的基数
  educationLoss: 0.5, // E = 1 - educationLoss × educationDecay ^ educationLevel
  educationDecay: 0.8,
  baseOrganization: 1, // 初始组织增益 B
  baseWorkspaceCapacity: 1, // 初始工位容量（第一双手占一个工位）
  baseSaleRatio: 0.5,
  focusBonus: 0.25, // 专精加成：自留或出售超过 50% 时，主导去向的产出效率最高 +25%
  epsilon: 1e-9,
};

export const SPEED_OPTIONS = [1, 2, 5, 10];

export const FACTOR_INFO = {
  N: { key: 'N', name: '人手', desc: '实际在岗的计算员人数' },
  Nmax: { key: 'Nmax', name: '人数上限', desc: '当前社会组织层级与工位能容纳的最多人数' },
  P: { key: 'P', name: '单人理论产能', desc: '每双手理论上每秒能产出多少 Token' },
  E: { key: 'E', name: '教育利用率', desc: '新技术真正被用上的比例，越接近 1 越好' },
  B: { key: 'B', name: '组织增益', desc: '工坊、制度和福利带来的协作加成' },
  PWR: { key: 'PWR', name: '动力', desc: '机械时代额定动力，实际算力受动力上限约束' },
};
