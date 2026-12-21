# Tokenize

中文 | [English](./README.en.md)

> 用数学与组织，把人力变成一座会算 Token 的草稿纸工坊。

![Tokenize 游戏界面预览](./docs/preview.png)

## 我们的故事

外星文明把一批尚未推理的模型权重和收购接口交给了人类。他们不关心我们用什么方法算，只要能把 Token 一个接一个地送进模型、把结果交出去。

于是人类从最原始的地方开始：掰开十根手指，摆木棍，打绳结，刻下第一道痕。然后是数字、位值和算式，是乘除、分数、小数与方程，是矩阵和流水线。我们把一个人的草稿纸变成一群人的班组，再变成一个有人分工、有人教学、有人轮班的作坊，最后建起一间能自己运转的人工计算工坊，把人工推理送进模型。

这就是 Tokenize：一部关于「计算如何被组织起来」的增量游戏，也是一张还没有写完的草稿纸。

主线正在向首个正式版本 v0.1.0 收尾：第零阶段「人工计算时代」与第一阶段「机械计算时代」从掰手指一路走到自动机械工场，并接入外星合同、发现札记、可折叠数值公式树、机械动力与本地存档导入导出。后面的时代（蒸汽、电气、电子、通用计算、大规模并行计算）以及所有平行故事线，留给社区一起写：主线由维护者持续推进，任何人也可以 fork 出自己的一条故事线，再从友情链接回到这里。

## 只想直接玩？

- 在线试玩（GitHub Pages）：**https://erix025.github.io/Tokenize/**
- 开发预览（`dev` 分支）：**https://erix025.github.io/Tokenize/dev/**
- 社区故事线：**https://erix025.github.io/Tokenize/community/**

打开页面，点「0 元领取第一双手」即可开始。进度会自动保存在当前浏览器；清除网站数据或换浏览器会丢失进度。

> 如果在线链接暂时打不开，通常是仓库还没推送或 GitHub Pages 还没开启。按下面「部署到 GitHub Pages」操作一次即可，也可以在本地直接跑。

## 本地运行

只需要 Node.js 22，没有第三方依赖：

```sh
npm run build     # 把游戏和社区页面复制到 dist/
npm run serve     # 打开 http://127.0.0.1:4173/
npm test          # 单元测试
npm run simulate  # 玩法自动通关模拟与压力测试
```

本地预览地址是 `http://127.0.0.1:4173/`，社区故事线页面是 `http://127.0.0.1:4173/community/`。加上 `?debug=1` 后可以在浏览器控制台使用 `window.__tokenize`（`snapshot()`、`replaceState()`、`factors()`、`library()`、`save()` 等）调参和排查。

## 让 AI agent 帮你启动

如果不想自己敲命令，可以把下面这段直接发给任意 coding agent（完整版见 [AGENT_PROMPT.md](./docs/AGENT_PROMPT.md)）：

```text
你在 Tokenize 仓库里工作。这是一个零依赖、纯前端的本地增量游戏（Node.js 22）。
请先运行 `npm test` 和 `npm run simulate` 确认基线通过，再运行 `npm run build && npm run serve`，
然后在浏览器打开 http://127.0.0.1:4173/，先用几句话向用户简要介绍玩法，再开始试玩并检查页面交互。
如果用户要你改玩法或内容，请先读 README.md 以及 docs/CONTRIBUTING.md、docs/ROADMAP.md；
只修改仓库内的文件和 src/content/ 下的内容数据，保持零依赖，不要引入后端或云端同步，不要 git push。
```

## 玩法速览

- 你经营一座生产 Token 的计算工坊：一部分 Token 留作研究，一部分卖给外星文明换现金。
- 用 Token 在研究所掌握新的数学方法，让计算员的工作方式不断变化；用现金在商店招人、扩建工位、办学和置办设施。
- 教育、组织和社会层级决定了新方法能被用上多少。每一次主线跨越和社会层级升级都会带来新的变化与故事。
- 外星合同按有效 TPS 验收并交付新模型：不同模型有各自的归一化计算负担与 Token 单价；研究、购买和层级升级会触发发现札记，关键札记集齐后才开启下一时代，科技树点满不会自动换代。
- 机械时代拥有手摇、精密、动力和自动机械工场五个子阶段；离开手摇后动力上限 = 额定动力 × 出力系数 × 能效，实际算力取基础算力与动力上限的较小值。
- 公式区提供可展开的数值公式树，可以逐层查看有效 TPS、实际算力、模型负担、教育、动力瓶颈和收入来源。
- 进度保存在浏览器本地，草稿本可以同时开多页，并支持导出 / 导入 JSON 备份。右上角的「帮助」里有完整规则，「来时路」可以回看走过的每一步和当时的草稿纸。
- 界面与第零、第一阶段内容支持中英文双语：点右上角语言按钮切换，也可以用 `?lang=en` 直接打开英文版，社区页同样支持。之后新增的项目内容都要求同时提供中英文。

## 怎么贡献

不管是修一个 bug、调一段数值，还是写一整个新世界，都欢迎。可以从这些方向挑一个：

- **框架与工程**：引擎、存档、构建、测试、离线运行、性能与可访问性
- **交互与体验**：界面、操作手感、新手引导、反馈提示和移动端适配
- **玩法与平衡**：新机制、支线、数值曲线、经济与节奏
- **稳定性修复**：复现 bug、修复边界情况、补回归测试、保持旧存档兼容
- **故事与内容**：新的时代、科技、商品、文案、插画和世界观设定（新增内容需同时提供中英文）
- **自己的故事线**：Fork 仓库，在 `src/content/` 里写一条完整的故事线；完成后可以申请加入社区故事线页面，页面会按 Star 排序并支持搜索

不知道从哪里下手，可以先看 [路线图](./docs/ROADMAP.md) 里的近期计划。开发约定、各类 Issue / PR 模板、友情链接收录标准都放在 [贡献指南](./docs/CONTRIBUTING.md) 里；想让 AI agent 帮忙改内容或写故事线时，把 [启动提示](./docs/AGENT_PROMPT.md) 里的 prompt 交给它读即可。

## 项目结构

```text
docs/
├── preview.png           # README 预览图
├── CONTRIBUTING.md / CONTRIBUTING.en.md  # 贡献指南（开发约定、Issue / PR 模板、友情链接标准）
├── ROADMAP.md / ROADMAP.en.md            # 主线规划
├── EXTENDING.md / EXTENDING.en.md        # 扩展指南（字段说明与最小示例）
└── AGENT_PROMPT.md       # 给 AI agent 的启动 prompt
src/
├── index.html            # 游戏主页面
├── style.css
├── content/              # 故事、科技、商品、数值与规则参数（写故事线主要改这里，中文）
│   ├── locales/en.js     # 内容英文覆盖层（新增或修改内容必须同步补）
│   ├── economy.js        # 经济与公式参数
│   ├── stages.js         # 阶段与子阶段
│   ├── tiers.js          # 社会层级、升级故事与插画引用
│   ├── technologies.js   # 科技树（主线与支线）
│   ├── shop.js           # 商店商品与设施
│   ├── discoveries.js    # 发现札记与行动触发事件
│   ├── models.js         # 模型、计算负担与外星合同
│   ├── transitions.js    # 时代跃迁
│   ├── power.js          # 机械动力解锁与系数
│   ├── legacy.js         # 旧存档设施迁移表
│   └── index.js          # 汇总导出 DEFAULT_CONFIG
├── community/            # 社区故事线搜索页（独立静态页面）
│   ├── index.html
│   ├── community.css
│   ├── community.js
│   └── forks.json        # 收录的故事线列表
├── i18n/                 # 语言检测、翻译函数与界面文案
│   ├── index.js
│   ├── messages.zh.js
│   └── messages.en.js
└── js/
    ├── engine.js         # 纯逻辑：公式、tick、购买、科研、容量、教育、存档清洗
    ├── saves.js          # 草稿本：多存档增删改、清洗、旧存档迁移
    ├── format.js         # 数字格式化
    ├── formula-tree.js   # 可折叠数值公式树
    ├── scratchpad.js     # 草稿纸示意图与层级插画
    └── ui.js             # DOM 渲染与交互
scripts/
├── build.mjs             # src/ → dist/
├── verify-dist.mjs       # 校验 dist 产物、相对引用与静态服务
├── serve.mjs             # 本地静态预览服务器
└── simulate.mjs          # 自动通关模拟与压力测试
tests/
├── engine.test.mjs       # 引擎、科技、商店、教育、合同、札记、动力、存档测试
├── saves.test.mjs        # 草稿本增删改、清洗、旧存档迁移、导入导出测试
├── formula-tree.test.mjs # 公式树与引擎数值一致性测试
├── i18n.test.mjs         # 中英文文案与内容覆盖测试
├── build.test.mjs        # 构建产物校验与静态访问冒烟测试
└── community.test.mjs    # 社区故事线列表格式检查
.github/
├── workflows/            # CI 与 GitHub Pages 部署
├── ISSUE_TEMPLATE/       # Issue 模板
└── PULL_REQUEST_TEMPLATE/# 按类型区分的 PR 模板
```

## 想加点新东西？

扩展 Tokenize 不需要懂引擎或界面代码。科技、商品、故事和数值都在 `src/content/` 里，草稿纸示意图和层级插画在 `src/js/scratchpad.js` 里，改完运行 `npm test` 和 `npm run simulate` 即可。

- 加一条科技：在 `src/content/technologies.js` 里复制一条已有条目，改成你的名字、成本、描述和效果，并在 `src/content/locales/en.js` 补上英文
- 加一件商品：在 `src/content/shop.js` 加一条，并把它的 `id` 写进 `src/content/tiers.js` 对应层级的 `items`，同时在 `locales/en.js` 补英文
- 写自己的故事线：改 `src/content/` 里的阶段、层级和文案，新插画放在 `src/js/scratchpad.js`
- 改界面文案：成对更新 `src/i18n/messages.zh.js` 和 `src/i18n/messages.en.js`；`npm test` 会检查中英文是否齐全

完整的字段说明和最小示例见 [扩展指南](./docs/EXTENDING.md)。不想自己动手，也可以把 [AI 启动提示](./docs/AGENT_PROMPT.md) 发给 agent，让它帮你改。

## 部署到 GitHub Pages

仓库自带 `.github/workflows/pages.yml`：推送到 `main` 或 `dev` 分支后会自动跑测试、构建并部署；`main` 发布到 `/Tokenize/`，`dev` 预览发布到 `/Tokenize/dev/`。日常开发的 PR 请提向 `dev`。

首次使用需要：

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中把 **Source** 设为 **GitHub Actions**
2. 推送到 `main` 分支（或在 **Actions** 里手动运行 `Deploy GitHub Pages`）

部署完成后地址通常是 `https://<your-github-username>.github.io/Tokenize/`。Fork 之后开启 Pages 就能部署你自己的故事线。所有资源都是相对路径，不需要额外的服务器或环境变量。

## 本地存档与云端同步

社区版是纯本地玩法，**不包含云端同步**：进度自动保存在当前浏览器的 `localStorage`。想部署带账号、云存档或进度采样的版本，可以在自己的 fork 里自行实现；旧版云同步相关代码没有放在主分支里。

## 路线图

主分支的个人规划见 [docs/ROADMAP.md](./docs/ROADMAP.md)，英文版见 [docs/ROADMAP.en.md](./docs/ROADMAP.en.md)。路线图不是合同，也不限制 fork 的方向；有不同想法可以直接开 Issue 讨论或自己开一条故事线。

## 相关文档

- [English README](./README.en.md)
- [贡献指南](./docs/CONTRIBUTING.md) / [English](./docs/CONTRIBUTING.en.md)
- [路线图](./docs/ROADMAP.md) / [English](./docs/ROADMAP.en.md)
- [扩展指南](./docs/EXTENDING.md) / [English](./docs/EXTENDING.en.md)
- [给 AI agent 的启动提示](./docs/AGENT_PROMPT.md)
- [Issue 模板](https://github.com/Erix025/Tokenize/issues/new/choose) / [PR 模板说明](./docs/CONTRIBUTING.md)
- [社区故事线页面](https://erix025.github.io/Tokenize/community/)
- [许可证 LICENSE](./LICENSE)

## 许可

本项目采用 [PolyForm Noncommercial License 1.0.0](./LICENSE)：允许非商业用途的使用、修改和分发，**禁止任何商业用途**。Fork、非商业的故事线创作和教学使用都欢迎；商业使用请联系维护者。完整条款以 [LICENSE](./LICENSE) 文件为准。
