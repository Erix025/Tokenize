# 核心进程：生产、发现与时代跃迁 / Core progression: production, discovery and era transitions

[跨时代系统 / Shared systems](README.md) · [版本目标 / Releases](../releases/README.md) · [时代索引 / Stages](../stages/README.md)

## 中文

### 设计原则

时代演进不是一条点满即可自动换代的科技树。人类在现有生产方式中发现瓶颈，也在日常行动中积累看似无用的观察；当观察能够被串联起来时，才产生通往下一种计算方式的突破。外星文明只关心交付能力，不关心人类采取了什么技术。

| 进程 | 触发与作用 |
| --- | --- |
| 科技树 | 消耗科研池中的 Token，改进当前计算方式。点满代表已有方法发展到极限，也可能意味着暂时陷入瓶颈；并非跨时代的充分条件，也不设为统一的强制前置条件。 |
| 外星合同 | TPS 达到外星文明设定的验收标准时，触发通知和后续交付要求；不等待札记集齐或科技树点满。 |
| 发现札记 | 通过事件记录此前未必有实际用途的观察。集齐指定的关键札记才构成开启下一时代研究的知识门槛。 |

### 行动、事件、札记

- 研究完成、商店购买以及其他有意义的游戏行动均可触发事件；札记不是可以直接购买的货币或科技点。
- 观察先于用途。初次发现时只叙述所见现象，不直白剧透未来用途。例如「水沿着斜坡流下，岸边的轮子一刻也不停地转着」。
- 既有研究完成卡片、购买反馈和独立叙事事件都可以承载观察。用简短而有诗意的文案呈现，不必反复提示「埋下伏笔」。
- 提供跨阶段的札记列表：尚未发现的关键条目显示为问号，获得后揭示内容。关键事件应可达；具体触发规则、提示强度以及是否存在非关键随机事件待定。
- 集齐相关札记后，触发串联既有发现的突破事件，开启下一阶段的研究方向。科技树点满本身不触发该事件。合同先到或札记先齐的叙事如何衔接由具体阶段设计决定，不设置循环依赖。

### 计算负担与交付

保留生产、科研池与售卖分配循环，并区分基础计算产能与有效 Token 吞吐：

- 有效 TPS = 基础计算产能 / 当前模型计算负担系数
- 收入速率 = 有效 TPS × 售卖比例 × 当前模型 Token 单价

计算负担是游戏内归一化系数，不等于模型每 Token 的真实物理 FLOPs 数值。模型合同可以改变计算负担和单价，创造对新计算方式的需求；单位、门槛和经济平衡需要后续设计与模拟验证。

### Stage 0 → Stage 1：首个完整样板

1. 在人工计算阶段布置观察事件，例如水流与旋转、两个部件间的运动传递、杠杆和重复运动。事件可以来自研究、购买等不同动作。Stage 0 内容需相应重新梳理，而不只是追加时代入口。
2. 人工计算达到合同验收 TPS 时，外星文明以冷淡、程序化的通知宣布试运行通过，并下发正式的 0.6B 模型权重；不使用庆祝式语气。示例负担系数为 5，单价为 5 或更高，均为脑暴占位值。暂时仍用人工计算该模型。
3. 关键札记集齐后，由一位尚未定名的关键人物串联旧日观察，提出制造能够自行执行重复算术的机器；不凭空解锁齿轮科技。合同带来的压力与发现积累可以在叙事中汇合。
4. 第一阶段研究所先升级，开启约 5–10 步的机械技术积累（候选：杠杆、齿轮、传动轴、皮带、数字机械表示、进位机构、精密制造）。具体数量与顺序待定。
5. 第一台机械加法器是首个可见突破：此时才升级商店、开放机械计算单位。此前继续用人工产出 Token 和现金，为研究提供资源。

v0.1.0 应实现并验证该跨时代进程的首个完整样板；其余内容、终局及验收范围继续参照[版本目标](../releases/README.md)和[机械计算时代](../stages/01-mechanical.md)讨论确定。

### 待细化

- Stage 0 关键札记的数量、内容、事件触发条件、遗漏提示和旧存档迁移。
- TPS 验收口径、阈值、合同交付交互、模型负担和单价。
- 合同先到与札记先齐的不同叙事顺序、关键人物命名、研究所和商店的具体升级条件。
- 后续时代复用这套机制，但不要求完全相同的科技树或事件数量。

## English

### Design principles

Era progression is not a technology tree that automatically advances when completed. Humanity encounters bottlenecks in its current production method and records seemingly useless observations during ordinary activities. A breakthrough toward the next computing method occurs when discoveries are connected. The alien civilization cares about delivery capability, not the technology humans use.

| Progression | Trigger and purpose |
| --- | --- |
| Technology tree | Spend Tokens from the research pool to improve the current method. Completion can expose a bottleneck; it neither guarantees an era transition nor serves as a universal mandatory prerequisite. |
| Alien contracts | Reaching the alien acceptance TPS triggers a notice and subsequent delivery requirements, independently of notebook or technology-tree completion. |
| Discovery notebook | Events record observations whose practical purpose may not yet be known. Collecting designated key notes is the knowledge gate for opening research into the next era. |

### Actions, events and notes

- Research completions, shop purchases and other meaningful actions may trigger events. Notes are not purchasable currency or technology points.
- Observation precedes application. Initially describe the phenomenon without revealing its future use, for example: “Water ran down the slope, and the wheel on the bank never stopped turning.”
- Existing research completion cards, purchase feedback and standalone narrative events can present observations in concise, evocative prose without explicitly announcing foreshadowing.
- Provide a notebook across eras. Undiscovered key entries appear as question marks and reveal their contents when found. Key events must be reachable; exact triggers, hints and optional random events remain open.
- Collecting the relevant notes triggers a breakthrough event that connects earlier discoveries and opens the next era’s research direction. Completing the technology tree alone does not trigger it. Stage-specific designs determine how contract-first and notebook-first progression meet, without circular dependencies.

### Computing burden and delivery

Preserve the production, research-pool and sales-allocation loop while distinguishing base computing capacity from effective Token throughput:

- Effective TPS = base computing capacity / current model computing-burden factor
- Revenue rate = effective TPS × sales fraction × current model Token price

The burden factor is a normalized game abstraction, not an actual physical FLOPs-per-Token value. Contracts may change this factor and price to create demand for new computing methods. Units, thresholds and balance require further design and simulation.

### Stage 0 → Stage 1: first complete example

1. Introduce observations throughout the human-computation era, such as flowing water and rotation, motion transmitted between components, levers and repetitive movement. Research and purchases can both trigger them. Revisit Stage 0 content rather than merely adding an era entrance.
2. When human computation reaches the contract acceptance TPS, a cold, procedural notice declares the trial complete and provides formal 0.6B model weights, without congratulatory language. A burden factor of 5 and Token price of 5 or higher are brainstorming placeholders. Humans initially compute this model by hand.
3. Once the key notes are collected, an as-yet unnamed figure connects earlier observations and proposes a machine that can execute repetitive arithmetic. Contract pressure and discoveries can converge in the narrative rather than introducing gears without context.
4. The research institute upgrades first, opening roughly 5–10 steps of mechanical foundations (candidates: levers, gears, shafts, belts, mechanical representation of numbers, carry mechanisms and precision manufacturing). Counts and ordering remain open.
5. The first mechanical adder is the first visible breakthrough: only then does the shop upgrade and offer mechanical computing units. Human computation continues generating Tokens and cash to fund research in the meantime.

v0.1.0 should implement and validate the first complete example of this cross-era progression. The remainder of its content, endgame and acceptance scope remain to be specified in the [release plan](../releases/README.md) and [mechanical computation stage](../stages/01-mechanical.md).

### Open details

- Stage 0 key-note count, contents, event conditions, missed-note hints and legacy save migration.
- TPS acceptance metric, threshold, contract-delivery interaction, model burden and prices.
- Contract-first versus notebook-first narrative ordering, character names and precise research-institute and shop upgrade conditions.
- Reuse the mechanism in later eras without requiring identical technology trees or event counts.
