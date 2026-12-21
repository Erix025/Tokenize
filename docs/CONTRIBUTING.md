# 参与贡献

中文 | [English](./CONTRIBUTING.en.md)

谢谢你来玩，也欢迎一起把 Tokenize 变得更好。这个项目刻意保持**零第三方依赖、纯本地、配置驱动**，所以无论是改一个数值、补一段故事，还是写一整条自己的故事线，门槛都不高。

## 先跑起来

需要 Node.js 22：

```sh
npm run build     # src/ → dist/
npm run serve     # http://127.0.0.1:4173/
npm test          # 31 项单元测试
npm run simulate  # 五种玩法的自动通关模拟 + 随机压力测试
```

提 PR 前请至少确认 `npm test` 通过；改到数值、规则或内容时，也请跑一下 `npm run simulate`。

## 你可以怎么参与

可以从这些方向入手：

- **框架与工程**：引擎、存档、构建、测试、离线运行、性能与可访问性
- **交互与体验**：界面、操作手感、新手引导、反馈提示和移动端适配
- **玩法与平衡**：新机制、支线、数值曲线、经济与节奏
- **稳定性修复**：复现 bug、修复边界情况、补回归测试、保持旧存档兼容
- **故事与内容**：新的时代、科技、商品、文案、插画和世界观设定
- **自己的故事线**：Fork 后在 `src/content/` 里写一条完整故事线，再申请加入社区页面

### 反馈 Bug

使用 [Bug 反馈模板](https://github.com/Erix025/Tokenize/issues/new?template=bug_report.md)，尽量附上复现步骤、浏览器信息和当前草稿进度。能提供 `?debug=1` 下的状态或截图更好。

### 讨论游戏内容

有新阶段、新科技、新商品、新文案或世界观想法，使用 [游戏内容讨论模板](https://github.com/Erix025/Tokenize/issues/new?template=content_discussion.md)。如果想把想法写成独立故事线，也可以直接开 fork，不一定要合入主线。

### 提玩法或交互建议

使用 [玩法与交互建议模板](https://github.com/Erix025/Tokenize/issues/new?template=gameplay_feedback.md)。

### 直接改主线

Fork 本仓库，从 `dev` 切出分支，PR 指向 `dev`，按改动类型选择 PR 模板：

| 改动类型 | 模板文件 | 新建 PR 时在 URL 后加 |
| --- | --- | --- |
| 游戏交互 / UI / 文案 | `interaction.md` | `?template=interaction.md` |
| 核心玩法 / 数值平衡 | `gameplay.md` | `?template=gameplay.md` |
| 游戏内容 / 故事 / 美术 | `content.md` | `?template=content.md` |
| 稳定性修复 / Bug 修复 | `bugfix.md` | `?template=bugfix.md` |
| 友情链接：加入 fork 故事线 | `fork-gallery.md` | `?template=fork-gallery.md` |

比如打开：
`https://github.com/Erix025/Tokenize/compare/dev...你的分支?expand=1&template=gameplay.md`

也可以直接新建 PR，在正文顶部说明用了哪类模板。默认模板在 `.github/pull_request_template.md`。

## 中英文双语要求

从第零阶段中英文支持合入起，**之后新增或修改的所有项目内容都必须同时提供中文和英文**，包括游戏内容（阶段、层级、科技、商品、设施等级、草稿纸文字）、界面文案、帮助弹窗和社区页。`npm test` 会检查漏翻、key 不一致以及英文里残留中文，缺失任何一侧都会失败。

- 内容数据：中文在 `src/content/`，英文在 `src/content/locales/en.js`，按同一个条目 `id`（社会层级用 `tier`）对应
- 界面文案：成对写在 `src/i18n/messages.zh.js` 和 `src/i18n/messages.en.js`，key 和占位符必须一致
- 社区页面收录条目：`name`、`description`、`tags` 推荐写成 `{ "zh": "…", "en": "…" }` 双语对象；官方主线条目必须双语

## 写一条自己的故事线（Fork）

字段怎么填、最小示例长什么样，可以看更短的 [扩展指南](./EXTENDING.md)。

主线只保留一个连贯的官方故事；新的时代、平行世界、翻译版、课堂版都欢迎作为 fork 存在。

推荐流程：

1. Fork 本仓库
2. 保留核心玩法循环和 `src/js/engine.js`（也可以按你的想法扩展）
3. 在 `src/content/` 里加入你的阶段、科技、商品、故事和数值；在 `src/js/scratchpad.js` 里加草稿纸示意图或层级插画
4. 运行 `npm test`、`npm run simulate`，再 `npm run build && npm run serve` 本地确认
5. 推送后在 fork 仓库的 **Settings → Pages** 中把 Source 设为 **GitHub Actions**，等待部署
6. 按下面的「友情链接」流程把故事线加入社区页面

主线改动原则：

- 修改必须通过配置或纯逻辑完成，不要在界面里写死新条目
- 新的科技、商品、社会层级、插画和故事都可以放到 `src/content/` / `src/js/scratchpad.js`
- 所有用户可见的新内容与界面文案必须同时提供中英文（见上方「中英文双语要求」）
- 改了数值或规则要补测试，并更新受影响的帮助文案（中英文都要改）
- 旧存档要能继续读：不要随意改动已有序号、ID 或存档字段含义；必要时在 `sanitizeState` 里做迁移

## 友情链接：把 Fork 加入社区故事线

社区页面位于 `https://erix025.github.io/Tokenize/community/`，会读取 `src/community/forks.json`，支持搜索并按 GitHub Star 数实时排序。

收录流程：

1. 编辑你 fork 里的 `src/community/forks.json`，在数组里新增一条
2. 提 PR，使用 [友情链接模板](https://github.com/Erix025/Tokenize/compare/dev...你的分支?expand=1&template=fork-gallery.md)
3. 维护者会做一次轻量审查

`forks.json` 条目字段：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 是 | 故事线名称；推荐双语对象 `{ "zh": "…", "en": "…" }`，也兼容单个字符串 |
| `author` | 是 | 作者 GitHub 用户名 |
| `repo` | 是 | 仓库地址，例如 `https://github.com/you/tokenize-xxx` |
| `demo` | 推荐 | 在线试玩地址（通常是 GitHub Pages）；没有则写 `""` |
| `description` | 是 | 一到两句简介，写清楚故事线和玩法特色；推荐双语对象 `{ "zh": "…", "en": "…" }` |
| `tags` | 否 | 字符串数组，如 `["第一时代", "机械计算"]`；每项也可以写成双语对象 |
| `language` | 否 | 主要语言，如 `zh` / `en`；双语故事线写 `zh / en` |
| `stars` | 否 | 初始 Star 数，页面会从 GitHub API 尝试更新 |
| `official` | 否 | 仅官方主线使用，社区故事线不要填 `true` |

收录标准：

- Fork 自 Tokenize，保留核心玩法，或在说明中清楚写明玩法差异
- 有一个完整可玩的故事段落或阶段，不是空壳或只有想法
- 试玩地址可以打开，或仓库说明中写清了本地启动方式
- 标明了 fork 来源，不冒充主线仓库
- 简介、标签和链接准确，不包含误导内容
- 看起来好玩

满足以上条件即可收录。Star 数只用于社区页排序，不影响收录标准。

## 开发约定

- **分支模型**：`main` 是稳定发布分支，`dev` 是集成分支；功能分支从 `dev` 切出并提 PR 到 `dev`，合并前需通过 `test` 和 `build` 必需检查。`main` 与 `dev` 都受保护，不要直接推送
- **中英文双语（必需）**：所有用户可见的内容和界面文案都必须同时提供中文和英文。内容中文写在 `src/content/`，英文写在 `src/content/locales/en.js`（按条目 `id`，社会层级按 `tier` 对应）；界面文案成对写在 `src/i18n/messages.zh.js` 和 `src/i18n/messages.en.js`，两边 key 与 `{占位符}` 必须一致。新增内容条目、修改文案、更新帮助弹窗和社区页时都要同步补齐两种语言；`npm test` 会拦截漏翻、key 不一致和英文里残留的中文
- **零依赖**：不引入 npm 依赖、构建工具或外部 CDN 资源；所有资源使用相对路径，保证 GitHub Pages 和本地静态服务器都能直接运行
- **纯本地**：主分支不包含云端同步、账号或后端；需要的话请在自己的 fork 里实现
- **配置驱动**：新的科技、商品、社会层级、故事和数值放在 `src/content/`；插画模板放在 `src/js/scratchpad.js`
- **引擎与界面分离**：`engine.js`、`saves.js` 不碰 DOM，方便单测；界面逻辑在 `ui.js`
- **存档兼容**：修改配置时注意旧存档清洗与迁移，不要破坏已有草稿
- **测试**：`npm test` 覆盖引擎、配置驱动检查、存档和迁移；新增规则要补测试
- **平衡**：改数值前后跑 `npm run simulate`，看看五种玩法的完成时间和最终状态
- **文案**：保留现有简洁、口语化的中文风格，并给出含义一致的英文；用户可见的说明尽量放在帮助弹窗里，不要把长段落堆在页面上
- **提交**：一个 PR 尽量只做一件事；不要提交 `dist/`、`node_modules/` 或临时文件

## 审核流程

- 维护者会尽量在一周内查看 Issue 和 PR
- 交互改动会看桌面端和手机端；玩法改动会看测试与模拟结果；内容改动会看叙事衔接、旧存档兼容以及中英文是否齐全
- 友情链接 PR 只做轻量审查，满足上面的收录标准即可合入
- 如果 PR 方向很大或会改变主线故事，建议先开一个「游戏内容讨论」Issue 对齐方向

## 需要帮助

不确定从哪里改起？开一个 Issue 描述你想做的事，或者直接看 [ROADMAP.md](./ROADMAP.md) 里当前想推进的方向。
