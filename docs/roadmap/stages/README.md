# 时代全景 / Stage overview

[文档索引 / Roadmap guide](../README.md) · [核心进程 / Core progression](../systems/core-progression.md) · [版本目标 / Releases](../releases/README.md)

主线以计算与社会组织方式的变化划分时代，而不是按真实历史年份或硬件性能的倍数划分。以下是从人工计算到 2026 年现代 AI 推理的规划方向，不是固定的实现清单。每代的具体技术、商品、事件、数值与子阶段留待细化；已有详细讨论稿的时代链接到独立页面。

The mainline divides eras by changes in computing and social organization, not historical dates or hardware performance multiples. This is a design overview from human computation through modern AI inference in 2026, not a fixed implementation checklist. Individual technologies, shop items, events, values and substages remain open; detailed stage drafts are linked where available.

## 一览 / At a glance

| 阶段 / Stage | 核心突破 / Core shift | 模型合同 / Model contract |
| --- | --- | --- |
| 0 · 人工计算 / Human computation | 人组织起来进行手算 / Organize human arithmetic | 试运行 / Trial |
| [1 · 机械计算 / Mechanical computation](01-mechanical.md) | 用机械代替重复手算 / Mechanize repetitive arithmetic | 0.6B |
| 2 · 蒸汽 / Steam | 以主动可控动力支撑工业生产 / Controllable power enables industrial production | 7B |
| 3 · 电气 / Electrification | 动力与信息可以远距离传输 / Transmit power and information over distance | 27B |
| 4 · 电子计算 / Electronic computation | 让电子电路本身完成固定功能运算 / Electronic circuits perform fixed-function computation | 待定 / TBD |
| 5 · 通用计算 / General-purpose computation | 用程序而非重新设计硬件改变计算任务 / Change tasks by programming, not rebuilding hardware | 待定 / TBD |
| 6 · 大规模并行计算 / Massively parallel computation | 为 Token 推理规模化与专用优化 / Scale and specialize for Token inference | 待定 / TBD |

合同的三个候选模型规模（0.6B、7B、27B）是当前叙事锚点；计算负担、价格及验收 TPS 待平衡。合同仍由交付 TPS 触发，不是时代自动升级的奖励。Stage 5 末的警告是进一步的叙事转折，触发条件待细化。

The three model sizes (0.6B, 7B, 27B) are current narrative anchors; computing burden, prices and acceptance TPS remain balance decisions. Contracts still depend on delivery TPS, not automatic era rewards. The warning at the end of Stage 5 is an additional narrative turning point whose exact trigger remains open.

## 中文

### Stage 0 · 人工计算时代

从手指、草稿纸和数学方法出发，将个人手算组织成大型人工计算工坊。极限在于人需要重复执行每一步运算。研究、购物等行动积累机械现象和生产困境的札记；集齐关键札记后，由关键人物串联观察、提出机械计算的研究方向。现有可玩原型需要为新核心机制补齐内容。

### Stage 1 · 机械计算时代

从齿轮、传动和手摇加法器走向自动机械计算工场，科研与商店交替成长。社会开始统一计时、标准化零件和组织工匠（例如钟楼）。走出手摇之后引入独立动力上限，畜力、风力和水力供给逐步扩展；无需数值随机波动。终局能够自动执行机械计算任务，却仍慢且受自然动力约束。关于动力不足的抱怨与蒸汽现象的观察埋下下一时代线索。详见[机械计算时代](01-mechanical.md)。

### Stage 2 · 蒸汽时代

主动可控的蒸汽动力取代对自然动力的依赖，动力有效出力折损趋于消除。伐木、采矿、煤炭、冶铁和更强的机械设备形成工业化增长路径；燃料供给及成本可成为新的问题，具体管理方式待定。社会从工场扩展为工业城镇与跨地区的产业网络，以铁路连接矿山、工厂与计算中心。

终局是大规模、蒸汽驱动的机械计算工业，但机械动力难以远距离传输，齿轮摩擦、磨损与信息传递速度成为瓶颈。挖铁矿发现磁铁等自然现象，配合电磁相关观察和现有困境，开启电气化。

### Stage 3 · 电气时代

从发电机、电动机、电网和电气控制出发，电力与信息不再受机械传动轴的地理限制。电报、远程通信和城市级电网成为社会特色。计算依然主要由机械结构完成，使用电动计算器与电气控制；不提前引入现代计算机。

终局是共享电网与电气控制的电动计算中心。信号已经快速到达，齿轮仍然需要时间转动。电路与开关的观察将问题指向让电子器件直接执行计算。

### Stage 4 · 电子计算时代

用二进制、逻辑门、加法电路、真空管与晶体管等建立固定功能的电子计算设备，计算摆脱机械运动。社会出现电子元件制造、计算研究和电子工程教育。

本阶段特意将固定功能电路与下一代可编程通用机器区分开：想变更任务仍需改变电路或硬件设计，难以灵活满足其他计算需求。存储程序、可编程控制与任务变化的相关札记引向下一时代。这是游戏的技术分期，不是对真实计算机史的严格断代。

### Stage 5 · 通用计算时代

从存储程序、指令集、编程与编译走向 CPU、存储、缓存、多核和通用计算系统。同一台机器可以通过程序完成不同任务；计算不必只为了 Token，人类探索软件、科学与其他用途。社会开始形成程序员、软件产业和通用计算基础设施。

但对外星文明而言，通用性不是交付目标。时代末尾收到一封冷淡的警告：你们计算得太慢，需要提高效率。人类已经学会让机器做各种事情，却被重新要求专注于 Token。模型推理中的重复运算与规模化需求形成新的技术方向。

### Stage 6 · 大规模并行计算时代

**Compute only for Tokens.** 通用计算打开的可能性与外星合同对 TPS 的要求形成叙事反转：整个计算产业开始以 Token 为优化目标，而并非声称所有通用 CPU 都被淘汰。

从大规模并行、GPU 和矩阵计算，到专用 AI 加速器、节点内扩展、超节点、规模化互联和数据中心，逐步达到 2026 年现代 AI 推理的算力形态。带宽、内存、互联、能源、散热、调度和推理效率可以成为后期限制和增长方向；具体系统与终局保留给未来版本。这个时代不只是更快的机器，而是整套基础设施围绕 Token 产量、成本与效率进行规模化。

## English

### Stage 0 · Human computation

Begin with fingers, scratch paper and mathematics, organizing individual arithmetic into a large human computing workshop. People must still repeat each operation. Research, purchases and other actions produce notes on mechanical observations and production problems; collecting key notes lets a pivotal character connect them and open mechanical research. The playable prototype will need new content for the shared progression system.

### Stage 1 · Mechanical computation

Grow from gears, transmission and hand-cranked adders into an automated mechanical computing workshop, with research and the shop progressing together. Society standardizes time, parts and artisan cooperation (for example, a clock tower). Independent power becomes a production cap after hand cranking, with animal, wind and water power expanding supply without random numerical fluctuations. The end state performs mechanical computation automatically but remains slow and constrained by natural power. Complaints about power and observations of steam foreshadow the next era. See the [mechanical computation draft](01-mechanical.md).

### Stage 2 · Steam

Controllable steam power reduces dependence on natural power and its effective-output penalty. Forestry, mining, coal, ironworking and stronger mechanical machinery form an industrial growth path. Fuel supply and cost may become new challenges; management details remain open. Society grows from workshops into industrial towns and regional industrial networks, with railways connecting mines, factories and computing centers.

The end state is a large steam-powered mechanical computing industry, limited by long-distance mechanical power transmission, friction, wear and information delivery. Discoveries such as finding magnetic ore while mining iron, alongside electromagnetic observations and existing frustrations, lead toward electrification.

### Stage 3 · Electrification

Generators, motors, power grids and electrical control free power and information from the geography of transmission shafts. Telegraphs, remote communication and city-scale grids shape society. Mechanical structures still perform most calculations, through motor-driven calculators and electrical control; modern computers do not arrive yet.

The end state is an electrified calculator center with shared power and control. Signals arrive quickly, but gears still need time to turn. Observations of circuits and switches point toward performing arithmetic directly with electronics.

### Stage 4 · Electronic computation

Binary representation, logic gates, adder circuits, vacuum tubes and transistors enable fixed-function electronic computing, freeing computation from mechanical motion. Society develops electronic-component manufacturing, computing research and electronic engineering education.

This stage deliberately distinguishes fixed-function circuits from the next era's programmable general-purpose machines: changing a task still requires changing circuitry or hardware, making other workloads difficult. Notes on stored programs, programmable control and changing tasks point toward the next era. These boundaries are game design choices rather than a strict chronology of real computing history.

### Stage 5 · General-purpose computation

Stored programs, instruction sets, programming and compilation lead to CPUs, storage, caches, multicore systems and general-purpose computing. A single machine can perform different tasks through software; computation need not exist only for Tokens. Humanity explores software, science and other applications. Programmers, software industries and general-purpose computing infrastructure emerge.

For the alien civilization, generality is not the delivery target. At the end of this era, a cold warning arrives: computation is too slow; improve efficiency. Humanity has learned to make machines do many things, but is asked to focus on Tokens again. Repeated inference operations and demand for scale motivate a new technical direction.

### Stage 6 · Massively parallel computation

**Compute only for Tokens.** The possibilities opened by general-purpose computing clash with alien contract pressure for TPS. The computing industry increasingly optimizes for Tokens; this does not imply that general-purpose CPUs disappear.

From massive parallelism, GPUs and matrix computation to dedicated AI accelerators, intra-node scaling, supernodes, large-scale interconnects and data centers, reach the computing infrastructure of modern AI inference in 2026. Bandwidth, memory, interconnects, energy, cooling, scheduling and inference efficiency are potential constraints and growth directions. Detailed systems and the endgame remain for future releases. The theme is not merely faster machines, but entire infrastructure scaled for Token throughput, cost and efficiency.
