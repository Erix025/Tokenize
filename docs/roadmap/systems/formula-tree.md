# 可展开的数值公式 / Expandable formula tree

[系统索引 / Shared systems](README.md) · [核心进程 / Core progression](core-progression.md)

## 中文

随着科技和时代的发展，TPS、收入和实际算力的计算会越来越复杂。玩家界面不应把所有因子平铺成一条越来越长的公式，而应提供可以逐层展开、折叠的公式树。

- 默认显示简洁的最终结果，例如 TPS 或收入，以及必要的当前瓶颈提示。
- 展开某个结果时，展示直接影响它的子项、运算关系（例如乘、除、求和或取最小值）和当前数值。
- 子项可以继续展开以查看更细的来源，例如人口、工位、教育、动力设施、有效出力；未来新增的编程、带宽与其他限制也作为相应子树接入。
- 只展示已经解锁、实际参与当前计算的相关分支。折叠不会影响数值或游戏进度。
- 树上的数值应与真实的游戏计算一致；玩家能够追踪收益和瓶颈来自哪里，不依赖独立维护、可能过时的公式字符串。
- 保持纸笔式的紧凑界面。具体交互布局、默认展开规则和实现数据结构由开发时决定。

Stage 1 的示意（仅展示结构，不固定数值或完整公式）：

```text
收入 / 秒
├─ 有效 TPS
│  ├─ 实际算力：取最小值
│  │  ├─ 经过教育修正的理论算力
│  │  │  ├─ 人口与工位
│  │  │  └─ 教育利用率
│  │  └─ 动力所能支撑的算力
│  │     ├─ 额定动力
│  │     ├─ 有效出力系数
│  │     └─ 能效
│  └─ 模型计算负担（除数）
├─ 售卖比例
└─ Token 单价
```

v0.1.0 需要提供覆盖 Stage 0 和 Stage 1 的首个可用公式树，后续各时代扩展时不应迫使顶层界面不断变长。

## English

As technology progresses, the calculations for TPS, revenue and actual compute become increasingly complex. Instead of displaying all factors as an ever-growing flat formula, the player interface should offer a tree whose branches can be expanded and collapsed.

- Show succinct final results by default, such as TPS or revenue, together with essential current bottleneck feedback.
- Expanding a result reveals its immediate inputs, mathematical relationships (such as multiplication, division, summation or minimum), and current values.
- Inputs can be expanded further to reveal sources such as workers, workstations, education, power facilities and effective output. Future programming, bandwidth and other constraints can be added as appropriate subtrees.
- Show only relevant branches that are unlocked and participate in the current calculation. Collapsing a branch changes neither values nor progress.
- Tree values should match the actual game calculation, allowing players to trace growth and bottlenecks without independently maintained, potentially stale formula strings.
- Preserve the compact paper-and-pencil interface. The precise layout, default expansion rules and implementation structure are implementation decisions.

Illustrative Stage 1 tree (structure only, not a fixed complete numerical formula):

```text
Revenue / second
├─ Effective TPS
│  ├─ Actual compute: minimum
│  │  ├─ Education-adjusted theoretical compute
│  │  │  ├─ Workers and workstations
│  │  │  └─ Education utilization
│  │  └─ Power-supported compute
│  │     ├─ Rated power
│  │     ├─ Effective output factor
│  │     └─ Energy efficiency
│  └─ Model computing burden (divisor)
├─ Sales fraction
└─ Token price
```

v0.1.0 should deliver the first usable formula tree covering Stage 0 and Stage 1. Later eras should add branches without making the top-level interface progressively longer.
