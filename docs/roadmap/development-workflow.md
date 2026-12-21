# Milestone 开发规范 / Milestone development workflow

[路线图维护指南 / Roadmap guide](README.md) · [版本目标 / Releases](releases/README.md) · [贡献指南 / Contributing](../CONTRIBUTING.md) · [English contributing guide](../CONTRIBUTING.en.md)

## 中文

### 0. 分支与发布模型

- `main`：稳定发布分支，只通过 `dev` → `main` 的发布 PR 更新；推送到 `main` 会把正式版本部署到 GitHub Pages 的 `/Tokenize/`。
- `dev`：集成分支，所有实现 PR 先合入这里，合并前必须通过 `test` 与 `build` 必需检查；推送到 `dev` 会把开发预览部署到 `/Tokenize/dev/`，不影响正式入口。
- 功能与修复分支：从最新 `dev` 切出，例如 `feat/issue-6-events`，PR 以 `dev` 为 base；不直接推送 `main` 或 `dev`。
- 版本发布：达到版本目标并通过验收后，由维护者发起 `dev` → `main` 发布 PR，再在 `main` 上打 tag（例如 `v0.1.0`）并发布。不长期维护 `release/*` 分支，需要修复旧版本时再从 `main` 临时切出。
- `main` 与 `dev` 都开启分支保护：必需检查 `test`、`build`，要求通过 PR、保持与目标分支同步、禁止 force push 和删除，并对管理员生效。

### 1. 规划与拆分

- 一个版本对应一个 GitHub Milestone（例如 v0.1.0），Milestone 定义交付范围，不等同于时代编号。尚未建立原生 Milestone 时，用一个总追踪 Issue 临时承载任务清单；建立后归入同一 Milestone，不重复建任务。
- 路线图记录长期设计共识和目标；Issue 是任务、依赖和验收的事实来源；PR 记录具体改动与验证。总追踪 Issue 汇总任务，不需要专门实现 PR。
- 将版本目标拆成尽量可独立实现、测试、审阅和合并的 Issue。共享接口先落地，内容依赖接口，集成验收最后执行。避免把整份路线图交给一个 Agent 一次性实现。
- 每个 Issue 应写清目标、对应设计链接、依赖 Issue、范围与非目标、可验证验收标准。未决定的数值或内容允许实现时提出方案，不应擅自扩大版本范围。
- 不把未来实现任务作为当前规划文档 PR 的未完成验收项。

### 2. 领取与开发

1. 从总追踪或 Milestone 选择依赖已经合入 `dev` 的 Issue；在 Issue 评论声明领取、拟改文件和接口，确认没有重复工作。可用 GitHub assignee 时同步分配，不必为 Agent 虚构账号。
2. 阅读对应 Issue、路线图、贡献指南与相关代码；从最新 `dev` 创建独立分支，例如 `feat/issue-6-events`。先运行基线测试。
3. 一次只完成一个 Issue 的范围。Agent 可并行执行没有依赖、文件或接口冲突的任务；共享引擎、存档、配置和 UI 改动需要提前协调。依赖未合并的任务保持等待，不能因为并行而复制未完成的实现。
4. 遵循项目原则：零第三方依赖、纯前端本地运行、配置驱动、引擎与 DOM 分离、所有用户可见内容中英文同步、存档兼容。遇到与设计共识冲突的情况先在 Issue 说明并请求维护者决策。
5. 新规则补单测，修改玩法或数值运行模拟；界面改动检查桌面、移动端与可访问性。使用小而有意义的 commit，不直接推送 `main` 或 `dev`，不提交构建产物。

### 3. PR 与合并

- 一个实现 Issue 对应一个聚焦的 PR（复杂任务确需再拆时先更新 Issue，不强制一一对应到每个技术 commit），PR 的 base 分支是 `dev`。PR 使用适当模板，正文写 `Closes #N` 关联实现任务；不要关闭总追踪 Issue。
- PR 说明改了什么、为何这样改、兼容性、验证情况和未确定点。报告真实的测试结果，未运行的验证不得打勾。涉及界面时提供截图或走查记录。
- 基线：`npm test`、`npm run build && npm run verify`；玩法、内容和数值改动再执行 `npm run simulate`，报告代表性完成时间及瓶颈。具体以贡献指南和 CI 为准。
- 至少通过必需 CI，获得维护者审阅后才合并到 `dev`。Agent 不自行合并、发布或修改版本目标，除非维护者明确授权。合并后依赖任务从更新的 `dev` 开始，避免长寿命分支冲突。

### 4. 版本验收

- 总追踪 Issue 随子任务状态更新，进度以 GitHub Issues/Milestones 为准，路线图不重复维护动态进度。
- 所有必须任务验收后，进行完整流程走查、存档/迁移、双语、模拟与构建验证；维护者发起 `dev` → `main` 发布 PR，通过 CI 后在 `main` 上打 tag 并发布。不因 package 版本号已设置就视为已发布。
- 后续想法进入新的 Issue 或未来 Milestone，不阻塞本版本除非明确列为发布条件。

### 5. 给 coding agent 的启动指令（模板）

> 阅读 Issue #N 及其依赖，确认依赖已合入 `dev`；阅读对应设计与 CONTRIBUTING.md。基于最新 `dev` 开独立分支，只实现此 Issue，遵守零依赖、配置驱动、双语、存档兼容约定。补测试并运行适用验证。提交聚焦 PR 到 `dev`，在正文写 Closes #N，报告真实结果和待确认事项；不要自行合并或发布。

## English

### 0. Branch and release model

- `main`: stable release branch, updated only through the `dev` → `main` release PR. Pushes to `main` deploy the official build to `/Tokenize/` on GitHub Pages.
- `dev`: integration branch where implementation PRs land first; merges require the `test` and `build` checks. Pushes to `dev` deploy a development preview at `/Tokenize/dev/` without touching the official entry.
- Feature and fix branches: cut from the latest `dev` (for example `feat/issue-6-events`) and open PRs against `dev`; never push directly to `main` or `dev`.
- Releases: after a version target passes acceptance, the maintainer opens a `dev` → `main` release PR, then tags `main` (for example `v0.1.0`) and publishes. No long-lived `release/*` branch; cut one from `main` temporarily only when maintaining an old version.
- Both `main` and `dev` are protected: required checks `test` and `build`, PR required, branches must be up to date, force pushes and deletions blocked, enforced for admins.

### 1. Planning and decomposition

- Use one GitHub Milestone per release (for example v0.1.0); its scope is independent of stage numbering. If a native Milestone is not available yet, use a release tracker issue temporarily and assign the same issues to the Milestone once created; do not duplicate them.
- Roadmaps capture design direction and release goals; issues are the source of truth for work, dependencies and acceptance; PRs record changes and verification. The tracker coordinates work and does not need an implementation PR.
- Split a release into issues that are independently implementable, testable, reviewable and mergeable where possible. Land shared interfaces first, then content that depends on them, and finally integration validation. Do not hand an entire roadmap to one agent to implement at once.
- Each issue states the goal, design references, dependencies, scope/non-goals and verifiable acceptance criteria. Open numerical or content decisions can be proposed during implementation, without silently expanding release scope.
- Future implementation work is not an incomplete acceptance item for a planning-only PR.

### 2. Claim and develop

1. Choose an issue whose dependencies have merged into `dev`. Comment with the claimed task, proposed files and interfaces, checking for duplicate work. Assign a real GitHub assignee when available; do not invent agent accounts.
2. Read the issue, corresponding roadmap sections, contribution guide and relevant code. Create a dedicated branch from current `dev`, such as `feat/issue-6-events`, and run baseline tests.
3. Complete only the issue scope. Agents may work concurrently on independent tasks without shared-file or interface conflicts; coordinate shared engine, save, configuration and UI changes first. Blocked work waits for dependencies rather than reimplementing unfinished foundations.
4. Preserve zero dependencies, static local operation, configuration-driven design, separation of engine and DOM, bilingual user-facing content and save compatibility. Raise conflicts with agreed design in the issue for a maintainer decision.
5. Add tests for new rules, run simulations for gameplay/balance changes, and check desktop, mobile and accessibility for UI changes. Make focused commits; never push directly to `main` or `dev`, and never commit build artifacts.

### 3. PR and merge

- One focused PR per implementation issue where practical, opened against `dev`; split complex issues explicitly when needed. Use the appropriate template and include `Closes #N` in the PR body for the implementation issue, not the release tracker.
- Describe changes, rationale, compatibility, verification and open questions. Report actual test outcomes; do not check tests that were not run. Provide screenshots or walkthrough evidence for UI changes.
- Baseline: `npm test` and `npm run build && npm run verify`; for gameplay, content and numerical changes also run `npm run simulate` and report relevant completion times and bottlenecks. Follow the contribution guide and CI.
- Required CI must pass and a maintainer must review before merging into `dev`. Agents do not independently merge, publish or alter release goals without explicit maintainer authorization. Dependent tasks branch from updated `dev` after merges.

### 4. Release acceptance

- Track child issue status in the release tracker and GitHub Milestones; avoid duplicating live status in roadmap files.
- After accepting required work, validate the full playthrough, saves/migration, both languages, simulations and builds; the maintainer opens a `dev` → `main` release PR, tags `main` after CI passes and publishes. Setting the package version alone is not a release.
- Put later ideas into new issues or future Milestones unless explicitly required for this release.

### 5. Coding agent kickoff template

> Read issue #N and verify its dependencies have merged into `dev`. Read the referenced designs and CONTRIBUTING.md. Branch from current `dev` and implement only this issue, preserving zero dependencies, configuration-driven architecture, bilingual content and save compatibility. Add tests and run applicable checks. Open a focused PR against `dev` with Closes #N, report actual results and open questions, and do not merge or publish independently.
