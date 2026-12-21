# Stage 1 · 机械计算时代 / Mechanical computation

[时代索引 / Stages](README.md) · [版本目标 / Releases](../releases/README.md) · [核心进程 / Core progression](../systems/core-progression.md)

## 中文

### 时代主题

从人工计算工坊走向自动机械计算工场：人不再亲手完成每一次运算，而是设计、操作、培训和组织机器。动力限于人力、畜力、风力和水力；蒸汽和电力留给后续时代。

本页记录已讨论的玩法方向，而非固定的科技、商品和数值清单。子阶段名称、具体节点和设施均可在实现时调整。

### 五个子阶段（方向）

| 子阶段 | 科研与能力演进 | 商店与组织演进 |
| --- | --- | --- |
| 1A · 机械启蒙 | 集齐 Stage 0 札记，由关键人物（可参考鲁班的工匠原型）串起发现，开启约 5–10 步机械基础研究，造出第一台手摇加法器。 | 研究所先升级，仍靠人工推理生产；加法器完成才开启机械商店。 |
| 1B · 手摇计算 | 从加法器、进位等逐步发展为更复杂的四则运算设备。 | 升级加法器工位，招募包含人和设备的操作员，配套培训。 |
| 1C · 精密机械 | 改善机械精度、标准化和规模制造能力。 | 更先进的工位、制造与维修工坊、专业教育等；组织规模逐步扩大。 |
| 1D · 动力机械 | 从手摇走向畜力、风力、水力和集中传动。 | 解锁独立动力数值与建设选项；工场由共享动力支撑。 |
| 1E · 自动计算 | 发展机械指令控制、连续运算等自动化能力。 | 逐步形成自动机械计算工场，人的职责转向操作、维护与组织。 |

上表是成长方向，不规定每个科技节点都必须对应一个商品，也不要求固定设施数量。

### 商店与社会

- 手摇加法器解锁后，现有生产工位可以统一换代，既有人口继续发挥作用。购买或升级工位增加人口/操作员容量；新增操作员的价格同时涵盖人和当前设备。无需让玩家为已有人员逐台购买机器，也不需要管理多个世代的设备并存。
- 技术换代使岗位要求提高，教育/培训需要重新匹配当前设备；教育作为利用率而非独立的动力供给延续现有机制。
- 社会设施优先体现机械化带来的新需求，而非重复通用生活设施。候选方向包括工匠协作、机械制造标准、精密检验和统一计时。例如钟楼让分散的工匠开始按共同的时间组织生产；具体设施和效果待实现时设计。
- 组织从小型机械作坊发展为集中机械工场乃至工业聚落；层级名称与条件待定。

### 动力：新数值系统

跳出手摇模式时才向玩家解锁独立的动力系统。前期手摇与操作员绑定，不额外管理动力；后期购买动力设施，逐步由畜力、风力、水力等扩展有效供给。

动力是绝对产能限制，而非单纯的算力倍率。设计上可表述为：

- 实际算力 = min（理论算力 × 教育利用率，额定动力 × 有效出力系数 × 能效）。
- 实际 TPS = 实际算力 / 当前模型计算负担系数；保持既有研究和售卖分配机制。

动力设施贡献可累加，出力系数以固定数值体现机械时代自然动力的局限；通过增加设施或技术升级逐步改善。蒸汽时代可进一步减轻这项折损，趋向 1，形成稳定、主动控制的供给。第一版不引入实时随机波动、逐台机器分配、复杂燃料管理；具体系数、单位和能效公式留待平衡设计。

### 终局与 Stage 2 伏笔

目标画面是一座能够自动执行计算任务的机械工场：机器已经足够先进，运行仍然慢，受限于自然动力的规模和可靠性。可靠性用叙事及确定性的有效出力折损表达，而非随机打断生产。

札记既可以记录尚未找到用途的发现，也可以记录人们对现有技术的困境和抱怨。例如沸水顶起壶盖的观察，与无风时机器无法运转的抱怨。关键人物将需求与发现串联起来，导向蒸汽时代的研究；进阶门槛仍遵循[核心进程](../systems/core-progression.md)，并非点满科技树自动进入下一时代。

### 实现时细化

科技和商品清单、角色名称与事件文案、教育换代方式、社会层级门槛、动力数值和能效、是否需要持续维护费用，以及完成时间和平衡验证均待后续设计。本页不规定具体数值或强制实现所有候选设施。

## English

### Era theme

Grow from a human computation workshop into an automated mechanical computing workshop. Humans no longer perform every calculation by hand; they design, operate, train for and organize machines. Power is limited to human, animal, wind and water sources; steam and electricity belong to later eras.

This page records agreed design directions, not a fixed list of technologies, goods or numerical values. Substage names, individual nodes and facilities may change during implementation.

### Five substages (direction)

| Substage | Research and capability | Shop and organization |
| --- | --- | --- |
| 1A · Mechanical awakening | Complete the Stage 0 notebook; a key figure inspired by an artisan such as Lu Ban connects discoveries, opening roughly 5–10 mechanical foundation steps and the first hand-cranked adder. | The research institute upgrades first while humans continue inference; completing the adder unlocks the mechanical shop. |
| 1B · Hand-cranked computation | Progress from adders and carry mechanisms toward more complex four-operation machines. | Upgrade adder workstations, recruit operators bundled with machines, and provide training. |
| 1C · Precision mechanics | Improve mechanical precision, standardization and scalable manufacturing. | More advanced workstations, manufacturing and repair workshops, technical education and larger organizations. |
| 1D · Powered mechanics | Move beyond hand cranking to animal, wind, water and centralized transmission. | Unlock an independent power statistic and power-building options; workshops share power. |
| 1E · Automated computation | Develop mechanical instruction control, continuous operation and automation. | Grow into an automated mechanical computing workshop, with humans shifting toward operation, maintenance and organization. |

These are progression directions, not a requirement to match every technology to a product or to introduce a fixed number of facilities.

### Shop and society

- Once the hand-cranked adder is unlocked, existing workstations can upgrade collectively and existing people remain useful. Buying or upgrading workstations raises operator capacity; recruiting additional operators bundles the person and current equipment into the price. Do not require individual machine purchases for existing workers or management of concurrent device generations.
- Technology upgrades increase skill requirements, requiring education to match the new equipment. Education continues as a utilization mechanism, distinct from power supply.
- Social facilities should reflect new needs created by mechanization rather than reskin generic amenities. Candidates include artisan cooperation, manufacturing standards, precision inspection and shared timekeeping. A clock tower, for example, lets distributed artisans organize production around a common schedule. Exact facilities and effects are implementation decisions.
- Organization grows from small mechanical workshops to centralized workshops and industrial settlements. Tier names and conditions remain open.

### Power: a new statistic

Unlock independent power management when leaving hand cranking behind. Early hand cranking is bundled with operators and requires no separate power management; later, players purchase facilities and expand effective supply through animal, wind and water power.

Power is an absolute production constraint rather than merely a computing multiplier. A possible formulation is:

- Actual computing capacity = min(theoretical computing capacity × education utilization, rated power × effective output factor × energy efficiency).
- Actual TPS = actual computing capacity / current model computing-burden factor; preserve research and sales allocation.

Power facilities contribute additively, with a deterministic output factor expressing the limitations of natural power. New facilities and technologies improve supply. The steam era can further reduce this penalty toward a factor of 1, enabling stable, controllable supply. The first version does not introduce real-time random fluctuations, per-machine power allocation or complex fuel management; specific factors, units and efficiency formulas are balance decisions.

### Endgame and foreshadowing Stage 2

The end state is an automated mechanical computing workshop. Its computing machinery is advanced, but operation remains slow and constrained by the scale and reliability of natural power. Express unreliability through narrative and deterministic effective-output penalties, not random interruptions to production.

Notebook entries can record either discoveries whose use is not yet known or people’s frustrations with current technology. For example, an observation that boiling water lifts a kettle lid and a complaint that machines cannot run without wind. A key figure connects these needs and discoveries to motivate steam-era research. Advancement still follows [core progression](../systems/core-progression.md), rather than automatically occurring when the technology tree is completed.

### Implementation details to determine

Technology and shop catalogs, character names and event prose, education transitions, social-tier thresholds, power values and efficiency, possible recurring maintenance costs, completion times and balance validation remain open. This roadmap fixes neither numerical values nor the implementation of every candidate facility.
