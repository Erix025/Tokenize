# 扩展指南

中文 | [English](./EXTENDING.en.md)

不用急着看懂引擎。Tokenize 的内容和逻辑是分开的：

- `src/content/` 放内容数据：科技、商品、社会层级、阶段、故事和数值
- `src/js/scratchpad.js` 放草稿纸示意图和层级升级插画
- `src/js/` 其余文件是引擎、存档和界面，通常不需要动

改完之后运行：

```sh
npm test          # 检查配置是否完整、测试是否通过
npm run simulate  # 看看改动对通关节奏的影响
npm run build && npm run serve  # 本地打开 http://127.0.0.1:4173/ 检查
```

## 加一条科技

打开 `src/content/technologies.js`，在 `TECHNOLOGIES` 数组里加一条（或者先复制一条已有条目再改）：

```js
{
  id: 'counting-song',
  name: '数数歌',
  stage: '0A',
  kind: 'side',
  cost: 5,
  prerequisites: ['one-to-one'],
  effect: { pMultiplier: 1.05 },
  description: '一边拍手一边数，数字记得更牢。',
  sideNote: '数数歌：拍手数数',
},
```

最基本的字段只有这些：

- `id`：唯一标识，别和已有条目重复
- `name`：显示名字
- `stage`：所属子阶段（`0A`–`0E`）
- `kind`：`main` 主线 / `side` 支线
- `cost`：研究消耗的 Token
- `prerequisites`：前置科技 id 数组（至少完成这些才能研究）
- `effect.pMultiplier`：单人理论产能 P 的乘数
- `description`：一句说明
- `sideNote`：支线专用，显示在草稿纸上的一句辅助技巧

主线节点还必须带一个 `scratchpad` 模板，可以直接复制已有节点的结构，模板名见 `src/js/scratchpad.js` 里的 `RENDERERS`。可选字段（`eduDrop` 和支线特殊效果，例如 `researchDiscount`、`tierDiscount`、`workspaceBonus` 等）都在 `technologies.js` 顶部的注释里，照着已有条目抄即可。

## 加一件商品或设施

打开 `src/content/shop.js` 加条目，再把它的 `id` 写进 `src/content/tiers.js` 对应层级的 `items` 数组。

最简单的商品（以教育商品为例）：

```js
{
  id: 'evening-class',
  tier: 2,
  tag: '教育',
  name: '夜校',
  factor: 'E',
  effect: { educationLevels: 1 },
  baseCost: 50,
  costGrowth: 1.6,
  maxLevel: 10,
  expiresAtTech: 'division',
  unit: '级',
  cta: '开办',
  description: '晚上点灯再学一轮，新方法用得更熟。',
},
```

- `factor` 决定它影响哪个因子：`N` 人手、`Nmax` 工位、`E` 教育、`B` 组织增益
- 人力商品用 `effect.workers`，工位商品用 `effect.workspace`，组织设施用 `effect.bPerLevel`
- 想加 B 类设施，最简单的是复制一座已有设施，保留 `maxLevel`、`maxLevelEffect` 和每级 `levels` 文案，再改名字和数值

## 加一个层级、阶段或故事线

- **新层级**：在 `src/content/tiers.js` 的 `SOCIAL_TIERS` 加条目，填好里程碑科技、升级费、人数上限、`story`（升级弹窗里的故事）和 `scene`（`src/js/scratchpad.js` 里 `TIER_SCENES` 的一个名字）
- **新阶段**：在 `src/content/stages.js` 加条目，再把科技和层级挂到对应 `stage` / `id` 上
- **新故事线**：通常不需要动引擎，直接改 `src/content/` 里的阶段、科技、商品、层级和文案就足够了
- **新插画**：在 `src/js/scratchpad.js` 里照着已有模板加渲染函数；不会画也可以先用文字或复用已有模板

## 不想自己动手？

把下面这段话发给 AI agent，描述你想加的内容即可：

```text
请先阅读 README.md、docs/EXTENDING.md 和 docs/CONTRIBUTING.md。
我想给 Tokenize 加一条新的支线科技 / 商品 / 故事线，内容是：……
请帮我修改 src/content/ 下的对应文件（需要新插画再改 src/js/scratchpad.js），
补好测试，并运行 npm test 和 npm run simulate 确认没有问题。
```

## 常见小坑

- 两个条目用了同一个 `id`
- 新商品忘了写进 `tiers.js` 的 `items`
- 前置科技不存在，或者写成了另一个阶段的 id
- 改了旧条目的 `id` 或含义，导致旧存档读不回来；尽量只新增，不要重命名已有条目

这些问题大多会被 `npm test` 直接拦下来，按报错改就行。
