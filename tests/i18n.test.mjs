import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  DEFAULT_CONFIG,
  TECHNOLOGIES,
  SHOP_ITEMS,
  SOCIAL_TIERS,
  SUB_STAGES,
  STAGES,
  FACTOR_INFO,
  DISCOVERY_NOTES,
  MODELS,
  CONTRACTS,
  ERA_TRANSITIONS,
  localizedConfig,
  CONTENT_LANGUAGES,
} from '../src/content/index.js';
import { EN_CONTENT } from '../src/content/locales/en.js';
import { SCRATCHPAD_TEMPLATES, TIER_SCENE_NAMES, renderScratchpad, renderTierScene } from '../src/js/scratchpad.js';
import { MESSAGES_ZH } from '../src/i18n/messages.zh.js';
import { MESSAGES_EN } from '../src/i18n/messages.en.js';
import {
  LANGUAGES,
  normalizeLang,
  translate,
  messageKeys,
  hasMessage,
  isTranslatable,
  htmlLang,
} from '../src/i18n/index.js';
import { formatAmount, formatFactor, formatTps } from '../src/js/format.js';
import { createEmptyLibrary, sanitizeLibrary, removeSave, addSave } from '../src/js/saves.js';

// CJK 汉字、中文标点和全角字符：英文配置和英文界面里不应出现。
const CJK = /[㐀-鿿　-〿＀-￯]/;

function walkStrings(value, path, out) {
  if (typeof value === 'string') {
    out.push([path, value]);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => walkStrings(item, `${path}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) walkStrings(child, `${path}.${key}`, out);
  }
  return out;
}

function placeholders(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

test('界面文案：中英文语言列表、语言识别与插值', () => {
  assert.deepEqual(LANGUAGES, ['zh', 'en']);
  assert.deepEqual(CONTENT_LANGUAGES, ['zh', 'en']);
  assert.equal(normalizeLang('zh-CN'), 'zh');
  assert.equal(normalizeLang('en-US'), 'en');
  assert.equal(normalizeLang('fr'), null);
  assert.equal(htmlLang('zh'), 'zh-CN');
  assert.equal(htmlLang('en'), 'en');
  assert.equal(translate('zh', 'bench.title'), '工位');
  assert.equal(translate('en', 'bench.title'), 'Bench');
  assert.equal(translate('zh', 'bench.count', { workers: 3, nmax: 5 }), 'N 3 / Nmax 5 人');
  assert.equal(translate('en', 'bench.count', { workers: 3, nmax: 5 }), 'N 3 / Nmax 5 workers');
  // 未知 key 直接回显，缺失语言回退中文，方便发现漏翻
  assert.equal(translate('en', 'missing.key'), 'missing.key');
  assert.equal(hasMessage('en', 'help.body'), true);
  assert.equal(hasMessage('en', 'missing.key'), false);
  assert.equal(isTranslatable('en', 'model.label'), true);
  assert.equal(isTranslatable('en', 'missing.key'), false);
});

test('界面文案：中英文 key 集合一致，占位符一致，非空', () => {
  const zhKeys = messageKeys('zh');
  const enKeys = messageKeys('en');
  assert.deepEqual([...zhKeys].sort(), [...enKeys].sort(), '中文和英文文案的 key 必须一一对应');
  for (const key of zhKeys) {
    const zh = MESSAGES_ZH[key];
    const en = MESSAGES_EN[key];
    assert.equal(typeof zh, 'string', `中文 ${key} 应为字符串`);
    assert.equal(typeof en, 'string', `英文 ${key} 应为字符串`);
    assert.ok(zh.trim(), `中文 ${key} 不能为空`);
    assert.ok(en.trim(), `英文 ${key} 不能为空`);
    assert.deepEqual(placeholders(zh), placeholders(en), `${key} 的中英文占位符应一致`);
    // 语言切换按钮的文案就是目标语言名称，中文版显示 EN、英文版显示 中文
    if (key !== 'lang.switchLabel') {
      assert.equal(CJK.test(en), false, `英文文案 ${key} 不应包含中文：${en}`);
    }
  }
});

test('界面文案：HTML 与脚本里引用的 key 都存在', async () => {
  const htmlFiles = ['../src/index.html', '../src/community/index.html'];
  const jsFiles = ['../src/js/ui.js', '../src/community/community.js'];
  const used = new Set();

  for (const file of htmlFiles) {
    const html = await readFile(new URL(file, import.meta.url), 'utf8');
    for (const match of html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) used.add(match[1]);
    for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
      for (const pair of match[1].split(';')) {
        const key = pair.slice(pair.indexOf(':') + 1).trim();
        if (key) used.add(key);
      }
    }
  }

  for (const file of jsFiles) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    for (const match of source.matchAll(/\b(?:t|tr)\(([^)]*)\)/g)) {
      for (const keyMatch of match[1].matchAll(/'([a-zA-Z][\w]*(?:\.[\w]+)+)'/g)) used.add(keyMatch[1]);
    }
  }
  // 公式树节点用 key 字段描述标签，同样需要检查中英文文案齐全
  const formulaTreeSource = await readFile(new URL('../src/js/formula-tree.js', import.meta.url), 'utf8');
  for (const match of formulaTreeSource.matchAll(/'(formulaTree\.[A-Za-z]+)'/g)) used.add(match[1]);

  assert.ok(used.size > 100, '应扫描到足够的界面文案 key');
  for (const key of used) {
    assert.ok(hasMessage('zh', key), `缺少中文文案：${key}`);
    assert.ok(hasMessage('en', key), `缺少英文文案：${key}`);
  }
});

test('英文内容覆盖层：每个内容条目和文本字段都有英文，结构完整', () => {
  // 阶段与子阶段
  assert.deepEqual(Object.keys(EN_CONTENT.stages).map(Number), STAGES.map((s) => s.id));
  for (const stage of STAGES) {
    for (const field of ['label', 'name', 'blurb']) {
      assert.ok(EN_CONTENT.stages[stage.id]?.[field], `阶段 ${stage.id} 缺少英文 ${field}`);
    }
  }
  assert.deepEqual(Object.keys(EN_CONTENT.subStages).sort(), SUB_STAGES.map((s) => s.id).sort());
  for (const stage of SUB_STAGES) {
    for (const field of ['title', 'blurb']) {
      assert.ok(EN_CONTENT.subStages[stage.id]?.[field], `子阶段 ${stage.id} 缺少英文 ${field}`);
    }
  }

  // 社会层级
  assert.deepEqual(Object.keys(EN_CONTENT.socialTiers).map(Number), SOCIAL_TIERS.map((t) => t.tier));
  for (const tier of SOCIAL_TIERS) {
    assert.ok(EN_CONTENT.socialTiers[tier.tier]?.name, `层级 ${tier.tier} 缺少英文 name`);
    assert.ok(EN_CONTENT.socialTiers[tier.tier]?.blurb, `层级 ${tier.tier} 缺少英文 blurb`);
    if (tier.story) assert.ok(EN_CONTENT.socialTiers[tier.tier]?.story, `层级 ${tier.tier} 缺少英文 story`);
  }

  // 发现札记
  assert.deepEqual(Object.keys(EN_CONTENT.discoveryNotes || {}).sort(), DISCOVERY_NOTES.map((n) => n.id).sort());
  for (const note of DISCOVERY_NOTES) {
    assert.ok(note.title?.trim() && note.text?.trim(), `札记 ${note.id} 缺少中文 title/text`);
    const en = EN_CONTENT.discoveryNotes?.[note.id];
    assert.ok(en?.title?.trim() && en?.text?.trim(), `札记 ${note.id} 缺少英文 title/text`);
  }

  // 模型与合同
  assert.deepEqual(Object.keys(EN_CONTENT.models || {}).sort(), MODELS.map((m) => m.id).sort());
  for (const model of MODELS) {
    assert.ok(model.name?.trim(), `模型 ${model.id} 缺少中文 name`);
    assert.ok(EN_CONTENT.models?.[model.id]?.name?.trim(), `模型 ${model.id} 缺少英文 name`);
  }
  assert.deepEqual(Object.keys(EN_CONTENT.contracts || {}).sort(), CONTRACTS.map((c) => c.id).sort());
  for (const contract of CONTRACTS) {
    assert.ok(contract.title?.trim() && contract.text?.trim(), `合同 ${contract.id} 缺少中文 title/text`);
    const en = EN_CONTENT.contracts?.[contract.id];
    assert.ok(en?.title?.trim() && en?.text?.trim(), `合同 ${contract.id} 缺少英文 title/text`);
  }

  assert.deepEqual(Object.keys(EN_CONTENT.eraTransitions || {}).sort(), ERA_TRANSITIONS.map((t) => t.id).sort());
  for (const transition of ERA_TRANSITIONS) {
    assert.ok(transition.title?.trim() && transition.text?.trim(), `跃迁 ${transition.id} 缺少中文 title/text`);
    const en = EN_CONTENT.eraTransitions?.[transition.id];
    assert.ok(en?.title?.trim() && en?.text?.trim(), `跃迁 ${transition.id} 缺少英文 title/text`);
  }

  // 能力因子
  for (const key of Object.keys(FACTOR_INFO)) {
    assert.ok(EN_CONTENT.factorInfo?.[key]?.name, `因子 ${key} 缺少英文 name`);
    assert.ok(EN_CONTENT.factorInfo?.[key]?.desc, `因子 ${key} 缺少英文 desc`);
  }

  // 科技（主线 + 支线）
  assert.deepEqual(Object.keys(EN_CONTENT.technologies).sort(), TECHNOLOGIES.map((t) => t.id).sort());
  for (const tech of TECHNOLOGIES) {
    const en = EN_CONTENT.technologies[tech.id];
    assert.ok(en, `科技 ${tech.id} 缺少英文条目`);
    assert.ok(en.name?.trim(), `科技 ${tech.id} 缺少英文 name`);
    assert.ok(en.description?.trim(), `科技 ${tech.id} 缺少英文 description`);
    if (tech.kind === 'side') assert.ok(en.sideNote?.trim(), `支线 ${tech.id} 缺少英文 sideNote`);
    if (tech.kind === 'main') {
      assert.ok(tech.scratchpad, `主线 ${tech.id} 缺少 scratchpad`);
      assert.ok(en.scratchpad?.title?.trim(), `科技 ${tech.id} 的 scratchpad 缺少英文 title`);
      assert.ok(en.scratchpad?.caption?.trim(), `科技 ${tech.id} 的 scratchpad 缺少英文 caption`);
      assert.ok(
        SCRATCHPAD_TEMPLATES.includes(tech.scratchpad.template),
        `科技 ${tech.id} 的模板 ${tech.scratchpad.template} 不存在`,
      );
    }
  }

  // 商店商品与设施
  assert.deepEqual(Object.keys(EN_CONTENT.shopItems).sort(), SHOP_ITEMS.map((i) => i.id).sort());
  for (const item of SHOP_ITEMS) {
    const en = EN_CONTENT.shopItems[item.id];
    assert.ok(en, `商品 ${item.id} 缺少英文条目`);
    for (const field of ['tag', 'name', 'description', 'unit', 'cta']) {
      assert.ok(en[field]?.trim(), `商品 ${item.id} 缺少英文 ${field}`);
    }
    if (Array.isArray(item.levels)) {
      assert.ok(Array.isArray(en.levels), `设施 ${item.id} 缺少英文 levels`);
      assert.equal(en.levels.length, item.levels.length, `设施 ${item.id} 的英文 levels 长度应一致`);
      en.levels.forEach((level, index) => {
        assert.ok(level.name?.trim() && level.text?.trim(), `设施 ${item.id} 第 ${index + 1} 级缺少英文文案`);
      });
    }
  }
});

test('英文配置：localizedConfig("en") 全部为英文字符串，中文配置保持原样', () => {
  assert.equal(localizedConfig('zh'), DEFAULT_CONFIG);
  const en = localizedConfig('en');
  assert.equal(en.technologies.length, TECHNOLOGIES.length);
  assert.equal(en.shopItems.length, SHOP_ITEMS.length);
  assert.equal(en.socialTiers.length, SOCIAL_TIERS.length);

  // 不含未解析的对象，也没有遗留中文
  const leftovers = [];
  for (const [path, value] of walkStrings(en, 'config', [])) {
    if (CJK.test(value)) leftovers.push(`${path}: ${value}`);
  }
  assert.deepEqual(leftovers, [], `英文配置里不应残留中文：${leftovers.slice(0, 5).join(' | ')}`);

  const zhLeftovers = [];
  for (const [path, value] of walkStrings(localizedConfig('zh'), 'config', [])) {
    if (CJK.test(value)) zhLeftovers.push(`${path}: ${value}`);
  }
  assert.ok(zhLeftovers.length > 50, '中文配置应保留中文文案');

  // 示例：关键内容确为英文且 engine 能直接使用字符串
  const firstTech = en.technologies[0];
  assert.equal(firstTech.name, 'Finger Counting');
  assert.equal(typeof en.factorInfo.N.name, 'string');
  assert.equal(en.socialTiers[4].name, 'Human Computation Factory');
  assert.equal(en.shopItems.find((item) => item.id === 'fire-pit').levels.length, 5);
  assert.equal(en.subStages[0].title, 'Primitive Counting');
});

test('草稿纸与层级插画：每个模板和场景都能用英文渲染且不残留中文', () => {
  const en = localizedConfig('en');
  for (const tech of en.technologies) {
    if (!tech.scratchpad) continue;
    const html = renderScratchpad(tech.scratchpad.template, tech.scratchpad.data, 'en');
    assert.match(html, /class="sp/, `英文草稿纸 ${tech.id} 应正常渲染`);
    assert.equal(CJK.test(html), false, `英文草稿纸 ${tech.id} 不应残留中文`);
  }
  // 未知模板给出可读提示
  assert.equal(CJK.test(renderScratchpad('missing-template', {}, 'en')), false);
  assert.match(renderScratchpad('missing-template', {}, 'zh'), /还没有草稿/);

  for (const scene of TIER_SCENE_NAMES) {
    const html = renderTierScene(scene, 'en');
    assert.match(html, /<svg/, `英文层级插画 ${scene} 应正常渲染`);
    assert.equal(CJK.test(html), false, `英文层级插画 ${scene} 不应残留中文`);
  }
});

test('数字格式：英文使用 K / M / B / T，中文使用万 / 亿，默认保持中文', () => {
  assert.equal(formatAmount(1500), '1,500');
  assert.equal(formatAmount(1500, 'en'), '1.5K');
  assert.equal(formatAmount(12000), '1.2万');
  assert.equal(formatAmount(12000, 'en'), '12K');
  assert.equal(formatAmount(250000000), '2.5亿');
  assert.equal(formatAmount(250000000, 'en'), '250M');
  assert.equal(formatAmount(3200000000000), '3.2万亿');
  assert.equal(formatAmount(3200000000000, 'en'), '3.2T');
  assert.equal(formatTps(1800, 'en'), '1.8K');
  assert.equal(formatTps(1800), '1,800');
  assert.equal(formatFactor('P', 1200, 'en'), '1.2K');
  assert.equal(formatFactor('P', 1200), '1,200');
});

test('草稿本：英文默认草稿名可读且能被后续编号识别', () => {
  const lib = createEmptyLibrary(DEFAULT_CONFIG, 100, 'Draft 1');
  assert.equal(lib.saves[0].name, 'Draft 1');
  const second = addSave(lib, DEFAULT_CONFIG, 200, 'Draft 2');
  assert.equal(second.name, 'Draft 2');
  const raw = JSON.stringify(lib);
  const restored = sanitizeLibrary(raw, DEFAULT_CONFIG, 300, (n) => `Draft ${n}`);
  assert.equal(restored.saves.length, 2);
  assert.equal(restored.nextSeq, 3);
  // 删光后补的新页使用调用方给的命名函数
  removeSave(restored, 'd1', DEFAULT_CONFIG, 400, (n) => `Draft ${n}`);
  const last = removeSave(restored, 'd2', DEFAULT_CONFIG, 500, (n) => `Draft ${n}`);
  assert.ok(last.removed);
  assert.ok(last.replacement);
  assert.equal(last.replacement.name, 'Draft 3');
  assert.equal(restored.saves.length, 1);

  // 默认名 草稿 N 切到英文界面时显示为 Draft N，自定义名称不受影响
  const zhLib = { version: 1, activeId: 'd1', nextSeq: 3, saves: [
    { id: 'd1', name: '草稿 1', createdAt: 0, updatedAt: 0, state: createEmptyLibrary(DEFAULT_CONFIG, 0).saves[0].state },
    { id: 'd2', name: '主线冲刺', createdAt: 0, updatedAt: 0, state: createEmptyLibrary(DEFAULT_CONFIG, 0).saves[0].state },
  ] };
  const renamed = sanitizeLibrary(JSON.stringify(zhLib), DEFAULT_CONFIG, 0, (n) => `Draft ${n}`);
  assert.equal(renamed.saves[0].name, 'Draft 1');
  assert.equal(renamed.saves[1].name, '主线冲刺');
});
