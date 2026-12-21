<!-- 日常 PR 的目标分支是 dev；只有版本发布 PR 指向 main。
     按改动类型选用对应模板：在新建 PR 的 URL 后加上 ?template=xxx.md
     interaction.md  游戏交互 / UI
     gameplay.md     核心玩法 / 数值平衡
     content.md      游戏内容 / 故事 / 美术
     bugfix.md       稳定性修复 / bug fix
     fork-gallery.md 把 fork 故事线加入社区友情链接
-->

## 改了什么

## 为什么

## 验证

- [ ] `npm test`（内容与界面文案改动需同时提供中英文）
- [ ] 新增或修改的用户可见文案已补齐中英文
- [ ] `npm run simulate`（涉及数值或规则时）
- [ ] `npm run build && npm run serve` 本地检查过
