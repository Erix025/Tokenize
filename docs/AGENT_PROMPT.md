# 给 AI agent 的启动 Prompt

中文 | [English prompt below](#english)

把下面的 prompt 整段复制给任意 coding agent，它会先检查项目基线，再帮你把游戏跑起来。

## 1. 只想启动并试玩

```text
你在 Tokenize 仓库里工作。Tokenize 是一个零依赖、纯前端的本地增量游戏，使用 Node.js 22。

1. 阅读 README.md 了解项目结构（改玩法或内容时再读 docs/CONTRIBUTING.md、docs/EXTENDING.md 和 docs/ROADMAP.md）。
2. 运行 `npm test` 和 `npm run simulate`，确认基线全部通过。
3. 运行 `npm run build && npm run serve`，然后在浏览器打开 http://127.0.0.1:4173/（社区页在 /community/）。
4. 开始试玩前，先用 3–5 句话向用户简要介绍玩法：生产 Token 并分给研究与出售、用 Token 研究科技、用现金在商店发展组织，以及刚打开时第一步该做什么。
5. 如果可以操作浏览器，请领取第一双手、研究几个科技、买几件商品并截图确认页面没有报错；
   如果没有浏览器，请用 curl 或无头浏览器检查 index.html、主要脚本加载和关键 DOM。
6. 保持简单：不要引入第三方依赖、后端或云端同步，不要修改仓库之外的文件，不要 git push。
```

## 2. 想改玩法、数值或写故事线

```text
你在 Tokenize 仓库里工作。这是一个零依赖、纯前端的本地增量游戏（Node.js 22），采用配置驱动设计。

先做：
- 阅读 README.md、docs/CONTRIBUTING.md、docs/EXTENDING.md、docs/ROADMAP.md、docs/AGENT_PROMPT.md。
- 运行 `npm test` 和 `npm run simulate` 确认基线通过。
- 运行 `npm run build && npm run serve` 并在 http://127.0.0.1:4173/ 试玩；开始前先用 3–5 句话向用户简要介绍玩法（Token 与现金、研究所、商店和第一步目标）。

开发规则：
- 科技、商品、社会层级、故事和数值集中在 src/content/；草稿纸示意图和层级插画在 src/js/scratchpad.js。
- 纯逻辑在 src/js/engine.js / saves.js，不能碰 DOM；界面在 src/js/ui.js。
- 保持零第三方依赖、纯静态、相对路径、本地存档；不要引入后端、账号或云端同步。
- 所有用户可见的内容与界面文案必须同时提供中英文：内容英文补在 src/content/locales/en.js（按条目 id / tier 对应），界面文案成对写在 src/i18n/messages.zh.js 和 src/i18n/messages.en.js。新增或修改内容、帮助弹窗、社区页时同步更新，并确认 `npm test` 通过。
- 改数值或规则后必须补充或更新 tests/ 下的测试，并运行 `npm test` 与 `npm run simulate`。
- 涉及界面改动时，在桌面（> 960px）和手机（≤ 960px）尺寸下检查。
- 分支流程：从最新 `dev` 切独立分支，PR 指向 `dev`；不要直接推送 `main` 或 `dev`。`dev` 是集成分支（预览在 `/Tokenize/dev/`），`main` 只用于版本发布。
- 如果用户想做自己的故事线，fork 后可以自由改配置；如果是要合入主线，请遵守 docs/CONTRIBUTING.md 的 PR 类型和约定。
- 不要执行 git push；不要提交 dist/、node_modules/ 或临时文件。

完成后请汇报：改了哪些文件、测试和模拟结果、还剩什么需要用户决定或手动验证。
```

调试提示：地址后加 `?debug=1` 可以在浏览器控制台使用 `window.__tokenize`，其中 `snapshot()` 查看状态、`replaceState(next)` 替换状态、`factors()` / `capacity()` 查看公式因子、`library()` 查看草稿本、`save()` 立即写入本地存档。

---

# English

Copy one of these prompts into any coding agent to get the game running.

## 1. Just start and play

```text
You are working in the Tokenize repository: a zero-dependency, front-end-only local incremental game (Node.js 22).

1. Read README.en.md to understand the project layout (read docs/CONTRIBUTING.en.md, docs/EXTENDING.en.md and docs/ROADMAP.en.md if changing gameplay or content).
2. Run `npm test` and `npm run simulate` to confirm the baseline passes.
3. Run `npm run build && npm run serve`, then open http://127.0.0.1:4173/ in a browser (community page: /community/).
4. Before starting, briefly introduce the gameplay to the user in 3–5 sentences: producing Tokens split between research and selling, spending Tokens on technologies, spending cash in the shop, and what to do first.
5. If you can drive a browser, claim the first pair of hands, research a few technologies, buy a few items and check for console errors;
   otherwise use curl or a headless browser to verify index.html, script loading and key DOM elements.
6. Stay minimal: do not add third-party dependencies, a backend or cloud sync; do not edit files outside this repository and do not git push.
```

## 2. Change gameplay, balance or write a storyline

```text
You are working in the Tokenize repository: a zero-dependency, front-end-only local incremental game (Node.js 22) with a config-driven design.

First:
- Read README.en.md, docs/CONTRIBUTING.en.md, docs/EXTENDING.en.md, docs/ROADMAP.en.md and docs/AGENT_PROMPT.md.
- Run `npm test` and `npm run simulate` to confirm the baseline.
- Run `npm run build && npm run serve` and play at http://127.0.0.1:4173/; first briefly introduce the gameplay (Tokens and cash, Research Institute, shop, and the first goal) in 3–5 sentences.

Rules:
- Technologies, shop items, social tiers, stories and balance values live in src/content/; scratchpad illustrations and tier scenes live in src/js/scratchpad.js.
- Pure logic belongs in src/js/engine.js / saves.js and must not touch the DOM; UI lives in src/js/ui.js.
- Keep it dependency-free, static, relative-path and local-only; do not add a backend, accounts or cloud sync.
- Every user-facing content string and UI label must ship in both Chinese and English: add English content to src/content/locales/en.js (keyed by id / tier) and pair UI copy in src/i18n/messages.zh.js and src/i18n/messages.en.js. Update both when editing content, the Help modal or the community page, and make sure `npm test` passes.
- After changing values or rules, add or update tests under tests/ and run `npm test` and `npm run simulate`.
- For UI changes, verify both desktop (> 960px) and mobile (≤ 960px) layouts.
- Branch workflow: cut a dedicated branch from the latest `dev` and open PRs against `dev`; never push directly to `main` or `dev`. `dev` is the integration branch (preview at `/Tokenize/dev/`), while `main` is reserved for releases.
- For a user's own storyline, they can fork and change configuration freely; for mainline PRs, follow the PR types and conventions in docs/CONTRIBUTING.en.md.
- Do not git push; do not commit dist/, node_modules/ or temporary files.

When done, report which files changed, test and simulation results, and anything left for the user to decide or verify manually.
```

Debug tip: add `?debug=1` to the URL to expose `window.__tokenize` in the console (`snapshot()`, `replaceState(next)`, `factors()`, `capacity()`, `library()`, `save()`).
