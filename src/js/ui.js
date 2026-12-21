// 界面层：只负责把引擎状态画到草稿纸上，并把点击送回引擎。
// 科技卡片、商店卡片、社会层级、草稿本和草稿纸示意图都按配置数据生成。
import { DEFAULT_CONFIG } from '../content/index.js';
import {
  createInitialState,
  claimFirstHands,
  computeFactors,
  computeRates,
  computeSplitEfficiency,
  computeCapacity,
  tick,
  setSaleRatio,
  setSpeed,
  previewShopPurchase,
  buyShopItem,
  researchTech,
  getTechStatus,
  getTechCost,
  getResearchEduDrop,
  getTierUpgradeInfo,
  upgradeSocialTier,
  getScratchpadTech,
  getRecentSideTechs,
  sanitizeState,
  findTech,
  syncDerived,
} from './engine.js';
import {
  LIBRARY_KEY,
  LEGACY_KEY,
  createEmptyLibrary,
  sanitizeLibrary,
  serializeLibrary,
  libraryFromLegacy,
  getActiveSave,
  findSave,
  addSave,
  removeSave,
  renameSave,
} from './saves.js';
import { formatAmount, formatFactor, formatDelta, formatTps } from './format.js';
import { renderScratchpad, renderTierScene } from './scratchpad.js';

const cfg = DEFAULT_CONFIG;
const FACTOR_KEYS = ['N', 'P', 'E', 'B'];
const MAX_VISUAL_WORKERS = 10;
const CARD_RENDER_INTERVAL = 300;

const narrowQuery = window.matchMedia('(max-width: 960px)');
const hoverQuery = window.matchMedia('(hover: hover)');

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}

function setFlag(node, className, on) {
  if (node) node.classList.toggle(className, Boolean(on));
}

// ---------- 草稿本（多存档，本地保存） ----------

function loadLocalLibrary() {
  const now = Date.now();
  try {
    const rawLibrary = localStorage.getItem(LIBRARY_KEY);
    if (rawLibrary) {
      const lib = sanitizeLibrary(rawLibrary, cfg, now);
      if (lib) return { lib, migratedLegacy: false };
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const lib = libraryFromLegacy(legacy, cfg, now);
      if (lib) {
        try {
          localStorage.setItem(LIBRARY_KEY, serializeLibrary(lib));
          localStorage.removeItem(LEGACY_KEY);
        } catch {
          // 旧键清不掉不影响使用
        }
        return { lib, migratedLegacy: true };
      }
    }
  } catch {
    // 浏览器禁用本地存储时按新草稿本处理
  }
  return { lib: createEmptyLibrary(cfg, now), migratedLegacy: false };
}

const localLoaded = loadLocalLibrary();
let library = localLoaded.lib;
let activeEntry = getActiveSave(library);
let state = sanitizeState(activeEntry.state, cfg);
activeEntry.state = state;
syncDerived(state, cfg);
let lastSavedAt = 0;

// ---------- 元素引用 ----------

const appEl = $('#app');
const stageLabelEl = $('#stage-label');
const draftChipEl = $('#draft-chip');
const topTabsEl = $('#top-tabs');
const bottomTabsEl = $('#bottom-tabs');
const resetLayer = $('#reset-layer');
const resetTitleEl = $('#reset-title');
const resetDescEl = $('#reset-desc');
const resetCancelBtn = $('#reset-cancel');
const resetConfirmBtn = $('#reset-confirm');
const toastEl = $('#toast');
const claimOverlay = $('#claim-overlay');
const claimBtn = $('#claim-btn');
const saveListEl = $('#save-list');
const localStatusEl = $('#local-status');
const updateChipEl = $('#update-chip');

const formulaEls = {};
const factorValEls = {};
const factorPopEls = {};
for (const key of FACTOR_KEYS) {
  formulaEls[key] = $(`[data-factor="${key}"]`);
  factorValEls[key] = $(`[data-val="${key}"]`);
  factorPopEls[key] = $(`[data-pop="${key}"]`);
}
const tpsBigEl = $('#tps-big');
const nmxNoteEl = $('#nmx-note');
const flowTpsEl = $('#flow-tps');
const miniEls = {};
for (const key of ['n', 'p', 'e', 'b', 'tps', 'nmax', 'tokens', 'cash', 'keep', 'income']) {
  miniEls[key] = $(`[data-mini="${key}"]`);
}

const tokensValEl = $('#tokens-val');
const tokensKeepRateEl = $('#tokens-keep-rate');
const totalTokensEl = $('#total-tokens');
const cashValEl = $('#cash-val');
const cashIncomeRateEl = $('#cash-income-rate');
const totalCashEl = $('#total-cash');
const sellPctEl = $('#sell-pct');
const keepPctEl = $('#keep-pct');
const sellFocusEl = $('#sell-focus');
const keepFocusEl = $('#keep-focus');
const sellRateEl = $('#sell-rate');
const keepRateEl = $('#keep-rate');
const sliderReadoutEl = $('#slider-readout');
const sliderEl = $('#sale-slider');
const ratioButtons = $$('.ratio-buttons [data-ratio]');

const speedBox = $('#speed-buttons');

const benchCountEl = $('#bench-count');
const benchTierChipEl = $('#bench-tier-chip');
const benchHintEl = $('#bench-hint');
const benchShellEl = $('#bench-shell');
const workerBenchEl = $('#worker-bench');
const benchWarningEl = $('#bench-warning');
const scratchPanelEl = $('#scratch-panel');

const stageCompleteEl = $('#stage-complete');
const researchNextEl = $('#research-next');
const researchBodyEl = $('#research-body');
const frontierEl = $('#research-frontier');
const researchSidesEl = $('#research-sides');
const sideCardsEl = $('#research-side-cards');
const tierTrackEl = $('#tier-track');
const shopTiersEl = $('#shop-tiers');
const journeySummaryEl = $('#journey-summary');
const journeyBodyEl = $('#journey-body');
const shopEmptyEl = $('#shop-empty');
const shopHistoryEl = $('#shop-history');
const shopHistoryToggleEl = $('#shop-history-toggle');
const helpBtn = $('#help-btn');
const helpLayer = $('#help-layer');
const helpCloseBtn = $('#help-close');
const workLayer = $('#work-layer');
const workKickerEl = $('#work-kicker');
const workTitleEl = $('#work-title');
const workBodyEl = $('#work-body');
const workCloseBtn = $('#work-close');
const workOkBtn = $('#work-ok');
let showGoneShop = false;

// ---------- 视图切换（桌面右侧展开 / 手机 tab） ----------

// 桌面顶栏放侧栏入口（工位常驻所以不放工位）；手机底栏用完整五个 tab。
const VIEW_TABS = [
  { view: 'bench', label: '工位', mobile: true, desktop: false },
  { view: 'research', label: '研究所', mobile: true, desktop: true },
  { view: 'shop', label: '商店', mobile: true, desktop: true },
  { view: 'notebook', label: '草稿本', mobile: true, desktop: true },
  { view: 'journey', label: '来时路', mobile: true, desktop: true },
];

let activeView = 'bench';

function buildTabs(container, isMobile) {
  container.textContent = '';
  for (const tab of VIEW_TABS) {
    if (isMobile ? !tab.mobile : !tab.desktop) continue;
    const btn = make('button', `tab-btn tab-${tab.view}`, tab.label);
    btn.type = 'button';
    btn.dataset.viewTab = tab.view;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', 'false');
    container.append(btn);
  }
}

function setView(view) {
  if (!VIEW_TABS.some((tab) => tab.view === view)) view = 'bench';
  activeView = view;
  appEl.dataset.view = view;
  for (const btn of $$('[data-view-tab]')) {
    const on = btn.dataset.viewTab === view;
    setFlag(btn, 'is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  const panel = $(`.view[data-view="${view}"]`);
  if (panel) panel.scrollTop = 0;
  if (view === 'notebook') renderNotebook();
  if (view === 'journey') renderJourney();
}

function onTabClick(view) {
  if (view === 'bench') {
    setView('bench');
    return;
  }
  if (narrowQuery.matches) {
    setView(view);
    return;
  }
  // 桌面：从右侧展开；再点一次当前面板则收起
  setView(activeView === view ? 'bench' : view);
}

// ---------- 研究所：只展示眼前这一步（上一个已掌握 + 下一个主线 + 可选支线） ----------

const techEls = new Map();
const frontierVisible = [];
let lastFrontierSig = '';

function prereqText(tech) {
  if (!tech.prerequisites.length) return '无需前置';
  const parts = tech.prerequisites.map((id) => {
    const name = findTech(cfg, id)?.name || id;
    const done = state.researchedIds.includes(id);
    return `${name} ${done ? '✓' : '✗'}`;
  });
  return `前置：${parts.join('、')}`;
}

function mainlineStep(tech) {
  const list = cfg.technologies.filter((entry) => entry.kind === 'main' && entry.stage === tech.stage);
  return list.indexOf(tech) + 1;
}

// 把特殊效果（支线或满级设施）整理成可读的文字片段。
function describeEffectParts(effect) {
  const e = effect || {};
  const parts = [];
  if (e.pBonusPer5Workers) parts.push(`每 5 名计算员 P +${Math.round(e.pBonusPer5Workers * 100)}%`);
  if (e.researchDiscount) parts.push(`后续研究成本 −${Math.round(e.researchDiscount * 100)}%`);
  if (e.sideEduShield) parts.push('支线研究不再降教育');
  if (e.tierDiscount) parts.push(`层级升级费 −${Math.round(e.tierDiscount * 100)}%`);
  if (e.eduPriceDiscount) parts.push(`教育商品 −${Math.round(e.eduPriceDiscount * 100)}%`);
  if (e.shopGrowthReduce) parts.push(`商店涨价率 −${e.shopGrowthReduce}`);
  if (e.workspaceBonus) parts.push(`工位容量 +${e.workspaceBonus}`);
  if (e.eduDropReduce) parts.push(`研究时教育等级少降 ${e.eduDropReduce} 级`);
  return parts;
}

// 把科技的全部效果（P 乘数与支线特殊效果）整理成可读的文字片段。
function describeTechEffects(tech) {
  const e = tech.effect || {};
  const parts = [];
  if ((e.pMultiplier ?? 1) > 1 || tech.initial) parts.push(`P ×${e.pMultiplier ?? 1}`);
  return parts.concat(describeEffectParts(e));
}

function describeFacilityMaxEffect(item) {
  if (!item.maxLevelEffect) return '';
  return describeEffectParts(item.maxLevelEffect).join(' · ');
}

function shortTechEffect(tech) {
  const e = tech.effect || {};
  if (e.pBonusPer5Workers) return `每5人P+${Math.round(e.pBonusPer5Workers * 100)}%`;
  if (e.researchDiscount) return `研究−${Math.round(e.researchDiscount * 100)}%`;
  if (e.sideEduShield) return '支线不降教育';
  if (e.tierDiscount) return `升级−${Math.round(e.tierDiscount * 100)}%`;
  if (e.eduPriceDiscount) return `教育−${Math.round(e.eduPriceDiscount * 100)}%`;
  if (e.shopGrowthReduce) return `涨价率−${e.shopGrowthReduce}`;
  if (e.workspaceBonus) return `工位+${e.workspaceBonus}`;
  if (e.eduDropReduce) return `教育少降${e.eduDropReduce}`;
  return '';
}

function buildTechEffectNode(tech) {
  const fragment = document.createDocumentFragment();
  fragment.append('效果：');
  const parts = describeTechEffects(tech);
  parts.forEach((part, index) => {
    if (index > 0) fragment.append(' · ');
    if (index === 0 && part.startsWith('P ×')) fragment.append(make('b', null, part));
    else fragment.append(part);
  });
  return fragment;
}

function buildTechCard(tech) {
  const card = make('article', `tech-card${tech.kind === 'side' ? ' tech-side' : ''}`);
  card.dataset.techId = tech.id;

  const top = make('div', 'tech-top');
  const nameWrap = make('div', 'tech-name-wrap');
  if (tech.kind === 'main') {
    nameWrap.append(make('span', 'tech-step', `主线 · 第 ${mainlineStep(tech)} 步`));
  } else {
    nameWrap.append(make('span', 'tech-step tech-step-side', '支线 · 可选效率'));
  }
  nameWrap.append(make('h4', 'tech-name', tech.name));
  const costEl = make('span', 'tech-cost', tech.initial ? '起点科技' : `${formatAmount(getTechCost(state, tech, cfg))} Token`);
  top.append(nameWrap, costEl);

  const descEl = make('p', 'tech-desc', tech.description);

  const meta = make('div', 'tech-meta');
  const effectEl = make('span', 'tech-effect');
  effectEl.append(buildTechEffectNode(tech));
  const prereqEl = make('span', 'tech-prereq');
  const eduNoteEl = make('span', 'tech-edu-note', '');
  meta.append(effectEl, prereqEl, eduNoteEl);

  const foot = make('div', 'tech-foot');
  const statusEl = make('span', 'tech-status');
  const btn = make('button', 'pencil-btn research-btn');
  btn.type = 'button';
  btn.dataset.action = 'research';
  btn.dataset.id = tech.id;
  const btnLabel = make('span', null, '研究');
  btn.append(btnLabel);
  foot.append(statusEl, btn);

  const stamp = make('span', 'stamp-done', tech.initial ? '起点' : '已掌握');

  card.append(top, descEl, meta, foot, stamp);
  techEls.set(tech.id, { tech, card, costEl, eduNoteEl, prereqEl, statusEl, btn, btnLabel, stamp });

  renderTechCard(techEls.get(tech.id));
  return card;
}

function renderTechEduNote(tech, eduNoteEl) {
  if (!eduNoteEl) return;
  if (tech.initial) {
    setText(eduNoteEl, '');
    return;
  }
  const expired = cfg.shopItems.filter(
    (item) => item.effect?.educationLevels && item.expiresAtTech === tech.id,
  );
  if (expired.length > 0) {
    const oldNames = expired.map((item) => item.name).join('、');
    setText(
      eduNoteEl,
      `新阶段开始：研究后旧的教育方式（${oldNames}）失效，教育等级清零、E 回到 0.50，需要升级社会组织换新的教育方式`,
    );
    return;
  }
  const drop = getResearchEduDrop(state, tech, cfg);
  if (drop > 0) {
    setText(eduNoteEl, `新方法更复杂：研究后 E 教育利用率下降 ${drop} 级，需要再补教育`);
  } else {
    setText(eduNoteEl, '研究后不会降低教育等级');
  }
}

function renderTechCard(entry) {
  const { tech, card, costEl, eduNoteEl, prereqEl, statusEl, btn, btnLabel, stamp } = entry;
  const status = getTechStatus(state, tech, cfg);

  setFlag(card, 'is-researched', status.researched);
  setFlag(card, 'is-ready', status.available && status.affordable);
  setFlag(card, 'is-short', status.available && !status.affordable);

  if (costEl) {
    setText(costEl, tech.initial ? '起点科技' : `${formatAmount(getTechCost(state, tech, cfg))} Token`);
  }
  setText(prereqEl, prereqText(tech));
  renderTechEduNote(tech, eduNoteEl);

  if (status.researched) {
    setText(statusEl, tech.initial ? '开局自带 · 起点' : '已掌握 · 不再消耗 Token');
    btn.hidden = true;
    setText(stamp, tech.initial ? '起点' : '已掌握');
    return;
  }

  btn.hidden = false;
  if (status.affordable) {
    setText(statusEl, 'Token 够了，可以研究');
    setText(btnLabel, '研究');
    btn.classList.remove('is-short');
    btn.setAttribute('aria-disabled', 'false');
  } else {
    setText(statusEl, 'Token 还不够，攒一攒');
    setText(btnLabel, '研究');
    btn.classList.add('is-short');
    btn.setAttribute('aria-disabled', 'true');
  }
}

function buildResearch() {
  techEls.clear();
  frontierVisible.length = 0;
  lastFrontierSig = '';
  for (const tech of cfg.technologies) buildTechCard(tech);
  frontierEl.textContent = '';
  sideCardsEl.textContent = '';
  renderResearchMeta();
}

function renderResearchMeta() {
  const mainTechs = cfg.technologies.filter((tech) => tech.kind === 'main');
  const nextMain = mainTechs.find((tech) => !state.researchedIds.includes(tech.id)) || null;
  let prevMain = null;
  if (nextMain) {
    const idx = mainTechs.indexOf(nextMain);
    if (idx > 0) prevMain = mainTechs[idx - 1];
  } else {
    prevMain = mainTechs[mainTechs.length - 1];
  }

  if (!nextMain) {
    setText(researchNextEl, '主线全部完成 · 第零阶段毕业');
  } else {
    const status = getTechStatus(state, nextMain, cfg);
    if (status.available && status.affordable) {
      setText(researchNextEl, `下一步主线：${nextMain.name} · 可以研究了！`);
    } else {
      setText(researchNextEl, `下一步主线：${nextMain.name}（${formatAmount(getTechCost(state, nextMain, cfg))} Token）`);
    }
  }

  // 可选支线：前置已完成、还没研究的支线（任意子阶段都列出来，避免错过）
  const availableSides = cfg.technologies.filter(
    (tech) =>
      tech.kind === 'side' &&
      !state.researchedIds.includes(tech.id) &&
      (tech.prerequisites || []).every((id) => state.researchedIds.includes(id)),
  );

  const activeStageId = nextMain ? nextMain.stage : cfg.subStages[cfg.subStages.length - 1].id;
  const sig = `${prevMain ? prevMain.id : ''}|${nextMain ? nextMain.id : ''}|${availableSides.map((side) => side.id).join(',')}`;
  if (sig !== lastFrontierSig) {
    lastFrontierSig = sig;
    frontierEl.textContent = '';
    sideCardsEl.textContent = '';
    frontierVisible.length = 0;
    for (const entry of techEls.values()) entry.card.classList.remove('is-prev', 'is-next');

    const stage = cfg.subStages.find((entry) => entry.id === activeStageId);
    const stageMain = mainTechs.filter((tech) => tech.stage === activeStageId);
    const stageDone = stageMain.filter((tech) => state.researchedIds.includes(tech.id)).length;

    const head = make('header', 'frontier-head');
    const titles = make('div', 'frontier-titles');
    titles.append(
      make('h3', 'frontier-title', stage ? stage.title : ''),
      make('p', 'frontier-blurb', stage ? stage.blurb : ''),
    );
    head.append(
      make('span', 'stage-id', stage ? stage.id : ''),
      titles,
      make('span', 'frontier-progress', stage ? `主线 ${stageDone}/${stageMain.length}` : ''),
    );
    frontierEl.append(head);

    const chain = make('div', 'frontier-chain');
    if (prevMain) {
      const entry = techEls.get(prevMain.id);
      if (entry) {
        entry.card.classList.add('is-prev');
        frontierVisible.push(entry);
        chain.append(entry.card);
      }
    }
    if (prevMain && nextMain) chain.append(make('span', 'frontier-arrow', '→'));
    if (nextMain) {
      const entry = techEls.get(nextMain.id);
      if (entry) {
        entry.card.classList.add('is-next');
        frontierVisible.push(entry);
        chain.append(entry.card);
      }
    } else {
      chain.append(make('span', 'frontier-done', '主线已经全部完成，接下来就是毕业了。'));
    }
    frontierEl.append(chain);

    for (const tech of availableSides) {
      const entry = techEls.get(tech.id);
      if (!entry) continue;
      frontierVisible.push(entry);
      sideCardsEl.append(entry.card);
    }
    researchSidesEl.hidden = availableSides.length === 0;
  }

  for (const entry of frontierVisible) renderTechCard(entry);
}

// ---------- 商店：社会层级 + 分层的商品 ----------

const shopEls = new Map();
let builtShopTier = -1;

function describeShopEffect(item) {
  const effect = item.effect || {};
  const info = cfg.factorInfo[item.factor];
  if (effect.workers) return `使 ${item.factor} ${info.name} +${formatAmount(effect.workers)} / 次`;
  if (effect.workspace) return `工位容量 +${formatAmount(effect.workspace)} / 次（Nmax = min(层级上限, 工位容量)）`;
  if (effect.educationLevels) return `使 ${item.factor} ${info.name} +${formatAmount(effect.educationLevels)} 级（更接近 1）`;
  if (effect.bPerLevel) return `使 ${item.factor} ${info.name} +${formatAmount(effect.bPerLevel)} / 级`;
  return `影响 ${item.factor}`;
}

function buildShopCard(item) {
  const card = make('article', 'shop-card');
  card.dataset.shopId = item.id;

  const top = make('div', 'shop-top');
  const tag = make('span', `cat-tag cat-${item.factor.toLowerCase()}`, item.tag || item.factor);
  const ownedEl = make('span', 'owned', '');
  top.append(tag, ownedEl);

  const nameEl = make('h4', 'shop-name', item.name);
  const descEl = make('p', 'shop-desc', item.description);

  const impact = make('div', 'shop-impact');
  const effectEl = make('div', 'impact-effect', `影响：${describeShopEffect(item)}`);
  const maxEffectText = describeFacilityMaxEffect(item);
  const maxEffectEl = maxEffectText ? make('div', 'impact-max', `满级效果：${maxEffectText}`) : null;
  const hintEl = make('div', 'impact-hint', '现在就能买');
  impact.append(effectEl);
  if (maxEffectEl) impact.append(maxEffectEl);
  impact.append(hintEl);

  const buyRow = make('div', 'shop-buy');
  const btn = make('button', 'pencil-btn buy-btn');
  btn.type = 'button';
  btn.dataset.action = 'buy';
  btn.dataset.id = item.id;
  const ctaEl = make('span', null, item.cta || '购买');
  const costEl = make('span', 'buy-cost', '');
  btn.append(ctaEl, ' · ', costEl, ' 现金');
  buyRow.append(btn);

  card.append(top, nameEl, descEl, impact, buyRow);
  shopEls.set(item.id, { item, card, ownedEl, descEl, hintEl, maxEffectEl, btn, ctaEl, costEl });

  renderShopCard(shopEls.get(item.id));
  return card;
}

function renderShopCard(entry) {
  const { item, card, ownedEl, descEl, hintEl, maxEffectEl, btn, ctaEl, costEl } = entry;
  const preview = previewShopPurchase(state, item.id, cfg);
  if (!preview) return;

  const count = state.purchasedCounts[item.id] || 0;
  const capped = Number.isFinite(preview.maxLevel);
  setText(ownedEl, `已有 ${count}${capped ? ` / ${preview.maxLevel}` : ''} ${item.unit || '次'}`);
  setText(costEl, formatAmount(preview.cost));

  if (Array.isArray(item.levels) && item.levels.length > 0) {
    const currentLevel = count > 0 ? item.levels[Math.min(count, item.levels.length) - 1] : null;
    const nextLevel = item.levels[count] || null;
    if (nextLevel && !preview.maxed) {
      setText(descEl, `下一级 Lv.${count + 1}「${nextLevel.name}」：${nextLevel.text}`);
    } else if (currentLevel) {
      setText(descEl, `Lv.${count}「${currentLevel.name}」：${currentLevel.text}`);
    }
    if (ctaEl) {
      if (preview.current && !preview.maxed && nextLevel) {
        setText(ctaEl, `升到 ${count + 1} 级 · ${nextLevel.name}`);
      } else {
        setText(ctaEl, item.cta || '购买');
      }
    }
  } else {
    setText(descEl, item.description);
  }

  if (maxEffectEl) {
    const maxText = describeFacilityMaxEffect(item);
    setText(maxEffectEl, preview.maxed ? `满级效果已生效：${maxText}` : `满级效果：${maxText}`);
    setFlag(maxEffectEl, 'is-active', preview.maxed);
  }

  let hint = '现在就能买';
  let hintOk = true;
  if (!preview.current) {
    hint = '旧层级商品，已被当前组织取代';
    hintOk = false;
  } else if (preview.obsolete) {
    hint = '旧教育已随科技阶段过时，升级社会组织后换新的教育方式';
    hintOk = false;
  } else if (preview.maxed) {
    hint = item.maxLevelEffect ? '已满级，配套效果已生效' : '已满级，不能继续加';
    hintOk = false;
  } else if (!preview.cashOk) {
    hint = '现金不够，攒一攒';
    hintOk = false;
  } else if (preview.blockReason === 'workspace') {
    hint = '工位已满，先扩建工位或升级社会组织';
    hintOk = false;
  } else if (preview.blockReason === 'tier') {
    hint = '已到当前层级的人力上限，先升级社会组织';
    hintOk = false;
  }
  setText(hintEl, hint);
  setFlag(hintEl, 'is-ok', hintOk);

  const gone =
    preview.maxed ||
    preview.obsolete ||
    (preview.factor === 'Nmax' && preview.blockReason === 'tier');
  setFlag(card, 'is-gone', gone);
  setFlag(card, 'is-maxed', preview.maxed);
  setFlag(card, 'is-obsolete', preview.obsolete);
  setFlag(card, 'is-ready', preview.canBuy);
  setFlag(card, 'is-short', preview.current && !preview.maxed && !preview.obsolete && !preview.cashOk);
  setFlag(
    card,
    'is-blocked',
    preview.current && !preview.maxed && !preview.obsolete && preview.cashOk && preview.capacityBlocked,
  );
  setFlag(btn, 'is-short', !preview.canBuy);
  btn.setAttribute('aria-disabled', preview.canBuy ? 'false' : 'true');
}

// 商店排序：可购买的排在最上面；同类商品按人力、工位、教育、设施（组织、福利）的默认顺序排列。
const SHOP_FACTOR_RANK = { N: 0, Nmax: 1, E: 2, B: 3 };
let shopOrderSig = '';

function sortShopCards() {
  const grid = shopTiersEl.querySelector('.shop-grid');
  if (!grid) return;
  const ranked = Array.from(shopEls.values()).map((entry) => {
    const preview = previewShopPurchase(state, entry.item.id, cfg);
    const isWelfare = entry.item.factor === 'B' && entry.item.tag === '福利';
    return {
      entry,
      canBuy: preview && preview.canBuy ? 0 : 1,
      factor: SHOP_FACTOR_RANK[entry.item.factor] ?? 9,
      tag: isWelfare ? 1 : 0,
      order: cfg.shopItems.indexOf(entry.item),
    };
  });
  ranked.sort((a, b) => a.canBuy - b.canBuy || a.factor - b.factor || a.tag - b.tag || a.order - b.order);
  const sig = ranked.map(({ entry }) => entry.item.id).join(',');
  if (sig === shopOrderSig) return;
  shopOrderSig = sig;
  for (const { entry } of ranked) grid.append(entry.card);
}

function buildShopTiers() {
  if (builtShopTier === state.socialTier) return;
  if (builtShopTier !== -1) showGoneShop = false;
  builtShopTier = state.socialTier;
  shopOrderSig = '';
  shopTiersEl.textContent = '';
  shopEls.clear();

  // 商店只卖当前社会组织层级的商品：升级后旧层级设施退场，由新一层取代。
  const tier = cfg.socialTiers.find((entry) => entry.tier === state.socialTier);
  if (!tier) return;
  const items = cfg.shopItems.filter((item) => item.tier === tier.tier);
  if (!items.length) return;

  const block = make('section', 'shop-tier-block');
  block.dataset.tier = String(tier.tier);
  const head = make('header', 'shop-tier-head');
  const badge = make('span', 'stage-id', tier.id);
  const title = make('h3', 'shop-tier-title');
  title.append(tier.name, ' ', make('small', null, `当前层级 · ${items.length} 件商品`));
  head.append(badge, title);

  const grid = make('div', 'shop-grid');
  for (const item of items) grid.append(buildShopCard(item));
  block.append(head, grid);
  shopTiersEl.append(block);
}

// ---------- 社会层级轨道与升级卡片 ----------

const tierStepEls = [];
let tierUpgradeEls = null;

function buildTierTrack() {
  tierTrackEl.textContent = '';
  tierStepEls.length = 0;

  const steps = make('div', 'tier-steps');
  for (const tier of cfg.socialTiers) {
    const step = make('div', 'tier-step');
    step.dataset.tier = String(tier.tier);
    const idEl = make('span', 'tier-step-id', tier.id);
    const nameEl = make('span', 'tier-step-name', tier.name);
    const stateEl = make('span', 'tier-step-state', '未解锁');
    step.append(idEl, nameEl, stateEl);
    steps.append(step);
    tierStepEls.push({ tier, step, nameEl, stateEl });
  }

  const card = make('div', 'tier-upgrade');
  const info = make('div', 'tier-upgrade-info');
  const title = make('h3', 'tier-upgrade-title');
  const desc = make('p', 'tier-upgrade-desc');
  info.append(title, desc);
  const action = make('div', 'tier-upgrade-action');
  const req = make('span', 'tier-upgrade-req');
  const btn = make('button', 'pencil-btn tier-btn');
  btn.type = 'button';
  action.append(req, btn);
  card.append(info, action);
  tierTrackEl.append(steps, card);
  tierUpgradeEls = { title, desc, req, btn };

  renderTierTrack();
}

function renderTierTrack() {
  for (const { tier, step, nameEl, stateEl } of tierStepEls) {
    const isCurrent = tier.tier === state.socialTier;
    const isDone = tier.tier < state.socialTier;
    const locked = tier.tier > state.socialTier;
    setFlag(step, 'is-current', isCurrent);
    setFlag(step, 'is-done', isDone);
    setFlag(step, 'is-locked', locked);
    setText(nameEl, locked ? '？？？' : tier.name);
    setText(stateEl, isCurrent ? '当前' : isDone ? '已走过' : '未解锁');
  }

  const info = getTierUpgradeInfo(state, cfg);
  const { title, desc, req, btn } = tierUpgradeEls;
  if (info.maxed) {
    setText(title, `当前社会组织：${info.currentTier.id} ${info.currentTier.name}`);
    setText(desc, `已是最高层级，人力上限 ${info.currentTier.tierCapacity} 人。`);
    setText(req, '');
    btn.hidden = true;
    return;
  }

  const next = info.nextTier;
  const discountNote =
    info.tierDiscount > 0
      ? `（支线折扣 −${Math.round(info.tierDiscount * 100)}%，原价 ${formatAmount(info.baseCost)}）`
      : '';
  setText(title, `下一层级：${next.id} ？？？`);
  setText(
    desc,
    info.techMet
      ? '升级后解锁这一层的组织、商品和新的教育方式。'
      : `需要先完成主线科技「${info.missingNames.join('、')}」。`,
  );
  setText(
    req,
    info.techMet
      ? `升级费 ${formatAmount(info.cost)}${discountNote}`
      : `里程碑未达成 · 升级费 ${formatAmount(info.cost)}${discountNote}`,
  );
  setFlag(req, 'is-met', info.techMet);
  btn.hidden = false;
  setText(btn, `升级 · ${formatAmount(info.cost)} 现金`);
  setFlag(btn, 'is-short', !info.canUpgrade);
  btn.setAttribute('aria-disabled', info.canUpgrade ? 'false' : 'true');
}

// ---------- 工位小人与个人草稿纸 ----------

function personSvg(index) {
  const hairPaths = [
    'M13 18 C 15 6 29 6 31 18',
    'M13 18 C 15 7 29 7 31 18 M22 6 C 25 1 30 3 28 8',
    'M12 16 C 16 8 28 8 32 16 M13 13 C 19 10 25 10 31 13',
    'M14 17 C 13 5 31 5 30 17 M16 10 L 28 10',
  ];
  const hair = hairPaths[index % hairPaths.length];
  return `<svg viewBox="0 0 44 58" class="person-svg" aria-hidden="true" focusable="false">
    <path class="p-fill" d="M9 56 C 9 43 13 35 22 35 C 31 35 35 43 35 56 Z" />
    <circle class="p-fill" cx="22" cy="20" r="10" />
    <path class="p-line" d="${hair}" />
    <path class="p-line" d="M12 43 C 7 45 5 49 4 53 M32 43 C 37 45 39 49 40 53" />
    <circle class="p-eye" cx="18.5" cy="21" r="1.2" />
    <circle class="p-eye" cx="25.5" cy="21" r="1.2" />
    <path class="p-line" d="M19 25.5 C 21 27.5 23 27.5 25 25.5" />
    <g transform="rotate(-10 34 46)">
      <rect class="p-paper" x="28" y="39" width="13" height="16" rx="1.4" />
      <path class="p-paper-line" d="M31 44 h7 M31 47.5 h7 M31 51 h4" />
    </g>
  </svg>`;
}

let renderedPersons = -1;
let lastBench = { n: -1, nmax: -1 };
let benchFlashTimer = null;

let scratchOpen = false;
let scratchPinned = false;
let scratchPinnedBy = null;
let lastScratchKey = '';

function updatePersonAria() {
  for (const person of $$('.worker-person', workerBenchEl)) {
    person.setAttribute('aria-expanded', scratchOpen ? 'true' : 'false');
  }
}

function renderScratchpadPanel(force = false) {
  if (!scratchOpen) return;
  const latest = getScratchpadTech(state, cfg);
  const sides = getRecentSideTechs(state, cfg, 4);
  const scratch = latest.scratchpad || {
    template: latest.id,
    title: latest.name,
    caption: latest.description,
    data: {},
  };
  const stage = cfg.subStages.find((entry) => entry.id === latest.stage);
  const key = `${latest.id}|${sides.map((side) => side.id).join(',')}`;

  if (force || key !== lastScratchKey) {
    const changed = lastScratchKey !== '' && key !== lastScratchKey;
    lastScratchKey = key;
    const sideHtml = sides.length
      ? `<div class="scratch-side"><span class="scratch-side-label">辅助技巧</span>${sides
          .map((side) => `<span class="side-chip">${side.sideNote || side.name}</span>`)
          .join('')}</div>`
      : '';
    scratchPanelEl.innerHTML = `
      <article class="scratch-card">
        <span class="card-tape" aria-hidden="true"></span>
        <header class="scratch-head">
          <div>
            <p class="scratch-kicker">计算员的草稿纸 · 当前生产方式</p>
            <h3 class="scratch-title">${scratch.title || latest.name}</h3>
          </div>
          <span class="scratch-stage">${stage ? `${stage.id} · ${stage.title}` : ''}</span>
        </header>
        <div class="scratch-visual">${renderScratchpad(scratch.template, scratch.data)}</div>
        <p class="scratch-caption">${scratch.caption || latest.description}</p>
        ${sideHtml}
        <div class="scratch-math">
          <div class="scratch-per">实际单人产能 = P × E × B = <b data-sp="p"></b> × <b data-sp="e"></b> × <b data-sp="b"></b> = <b class="scratch-per-val" data-sp="per"></b> Token/秒</div>
          <p class="scratch-per-note" data-sp="note"></p>
        </div>
      </article>`;
    if (changed) {
      scratchPanelEl.classList.remove('scratch-refresh');
      void scratchPanelEl.offsetWidth;
      scratchPanelEl.classList.add('scratch-refresh');
    }
  }

  const f = computeFactors(state, cfg);
  const per = f.P * f.E * f.B;
  const set = (selector, text) => setText(scratchPanelEl.querySelector(selector), text);
  set('[data-sp="p"]', formatFactor('P', f.P));
  set('[data-sp="e"]', formatFactor('E', f.E));
  set('[data-sp="b"]', formatFactor('B', f.B));
  set('[data-sp="per"]', per >= 1000 ? formatAmount(per) : per.toFixed(2));
  set(
    '[data-sp="note"]',
    `理论单人产能 P = ${formatFactor('P', f.P)}；实际单人产能 = P × E × B；全工位 N = ${f.N}，合计 TPS = ${formatTps(f.tps)} Token/秒。`,
  );
}

function openScratchpad() {
  if (scratchOpen) return;
  scratchOpen = true;
  scratchPanelEl.hidden = false;
  renderScratchpadPanel(true);
  updatePersonAria();
}

function closeScratchpad() {
  if (!scratchOpen) return;
  scratchOpen = false;
  scratchPinned = false;
  scratchPinnedBy = null;
  scratchPanelEl.hidden = true;
  scratchPanelEl.classList.remove('scratch-refresh');
  updatePersonAria();
}

function renderBench() {
  const cap = computeCapacity(state, cfg);
  const workers = cap.workers;
  const shown = Math.min(workers, MAX_VISUAL_WORKERS);

  if (shown !== renderedPersons) {
    renderedPersons = shown;
    workerBenchEl.textContent = '';
    if (shown === 0) {
      workerBenchEl.append(make('span', 'bench-empty', '工位空着。领取第一双手后，这里会出现第一位计算员。'));
    } else {
      for (let i = 0; i < shown; i += 1) {
        const btn = make('button', 'worker-person');
        btn.type = 'button';
        btn.dataset.workerIndex = String(i);
        btn.style.setProperty('--tilt', `${((i % 5) - 2) * 1.4}deg`);
        btn.setAttribute('aria-label', `查看第 ${i + 1} 位计算员的草稿纸`);
        btn.setAttribute('aria-controls', 'scratch-panel');
        btn.setAttribute('aria-expanded', scratchOpen ? 'true' : 'false');
        btn.innerHTML = personSvg(i);
        workerBenchEl.append(btn);
      }
      if (workers > MAX_VISUAL_WORKERS) {
        workerBenchEl.append(make('span', 'bench-more', `还有 ${workers - MAX_VISUAL_WORKERS} 位在其他工位`));
      }
    }
    if (scratchOpen) updatePersonAria();
  } else if (workers > MAX_VISUAL_WORKERS) {
    setText(workerBenchEl.querySelector('.bench-more'), `还有 ${workers - MAX_VISUAL_WORKERS} 位在其他工位`);
  }

  if (workers === 0 && scratchOpen) closeScratchpad();

  setText(benchCountEl, `N ${workers} / Nmax ${cap.nmax} 人`);
  benchCountEl.title = `层级上限 C_tier = ${cap.tierCap}，工位容量 C_workspace = ${cap.workspaceCapacity}`;
  setText(benchTierChipEl, `${cap.tier.id} ${cap.tier.name} · 层级上限 ${cap.tierCap}`);
  setText(nmxNoteEl, `Nmax = min(层级上限 ${cap.tierCap}, 工位 ${cap.workspaceCapacity}) = ${cap.nmax}`);
  setText(miniEls.nmax, String(cap.nmax));

  if (workers === 0) {
    benchWarningEl.hidden = true;
    setText(benchHintEl, '领取第一双手后，这里会出现第一位计算员。');
  } else {
    setText(benchHintEl, hoverQuery.matches ? '悬停查看草稿纸' : '点按小人查看草稿纸');
    if (cap.full) {
      benchWarningEl.hidden = false;
      setText(
        benchWarningEl,
        `工位已满（N ${workers} / Nmax ${cap.nmax}），去商店扩建工位或升级社会组织层级。`,
      );
    } else {
      benchWarningEl.hidden = true;
    }
  }

  if (lastBench.n !== workers || lastBench.nmax !== cap.nmax) {
    if (lastBench.n !== -1) {
      benchCountEl.classList.remove('flash');
      void benchCountEl.offsetWidth;
      benchCountEl.classList.add('flash');
      clearTimeout(benchFlashTimer);
      benchFlashTimer = setTimeout(() => benchCountEl.classList.remove('flash'), 1600);
    }
    lastBench = { n: workers, nmax: cap.nmax };
  }

  renderScratchpadPanel(false);
}

// ---------- 草稿本面板 ----------

function formatSavedAt(ts) {
  if (!ts) return '刚刚';
  const d = new Date(ts);
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (d.toDateString() === now.toDateString()) return `今天 ${hh}:${mm}`;
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${hh}:${mm}`;
}

function saveSummary(entry) {
  const st = entry.state;
  const cap = computeCapacity(st, cfg);
  if (!st.firstHandsClaimed) {
    return {
      line: `${cap.tier.id} ${cap.tier.name} · 还没有领取第一双手`,
      sub: '点进这一页，从 0 元领取第一双手开始。',
    };
  }
  const factors = computeFactors(st, cfg);
  const mainTotal = cfg.technologies.filter((tech) => tech.kind === 'main').length;
  const mainDone = cfg.technologies.filter((tech) => tech.kind === 'main' && st.researchedIds.includes(tech.id)).length;
  const where = st.stage >= 1 ? '第零阶段已完成' : `${cap.tier.id} ${cap.tier.name}`;
  const line = `${where} · 主线 ${mainDone}/${mainTotal} · N ${factors.N}/${cap.nmax} · TPS ${formatTps(factors.tps)}`;
  const sub = `P ${formatFactor('P', factors.P)} · E ${formatFactor('E', factors.E)} · B ${formatFactor('B', factors.B)}`;
  return { line, sub };
}

function updateDraftChip() {
  const entry = getActiveSave(library);
  setText(draftChipEl, entry ? entry.name : '草稿 1');
  draftChipEl.title = `当前草稿：${entry ? entry.name : '草稿 1'} · 点击打开草稿本`;
}

function renderNotebook() {
  updateDraftChip();
  saveListEl.textContent = '';
  for (const entry of library.saves) {
    const active = entry.id === library.activeId;
    const card = make('article', `save-card${active ? ' is-active' : ''}`);
    card.dataset.saveId = entry.id;

    const top = make('div', 'save-top');
    const nameEl = make('h3', 'save-name', entry.name);
    top.append(nameEl);
    if (active) top.append(make('span', 'save-badge', '正在用'));

    const summary = saveSummary(entry);
    const summaryEl = make('p', 'save-summary', summary.line);
    const subEl = make('p', 'save-sub', summary.sub);
    const metaEl = make('p', 'save-meta', `最近保存 ${formatSavedAt(entry.updatedAt)}`);

    const actions = make('div', 'save-actions');
    if (!active) {
      const switchBtn = make('button', 'mini-btn save-btn save-switch', '切换到这一页');
      switchBtn.type = 'button';
      switchBtn.dataset.saveAction = 'switch';
      switchBtn.dataset.saveId = entry.id;
      actions.append(switchBtn);
    }
    const renameBtn = make('button', 'mini-btn save-btn', '改名');
    renameBtn.type = 'button';
    renameBtn.dataset.saveAction = 'rename';
    renameBtn.dataset.saveId = entry.id;
    const deleteBtn = make('button', 'mini-btn save-btn danger', '删除');
    deleteBtn.type = 'button';
    deleteBtn.dataset.saveAction = 'delete';
    deleteBtn.dataset.saveId = entry.id;
    actions.append(renameBtn, deleteBtn);

    card.append(top, summaryEl, subEl, metaEl, actions);
    saveListEl.append(card);
  }
}

function startRenameSave(id) {
  const card = saveListEl.querySelector(`.save-card[data-save-id="${id}"]`);
  const entry = findSave(library, id);
  if (!card || !entry) return;
  const nameEl = card.querySelector('.save-name');
  if (!nameEl) return;

  const input = make('input', 'save-name-input');
  input.type = 'text';
  input.value = entry.name;
  input.maxLength = 24;
  input.setAttribute('aria-label', '草稿名称');
  nameEl.replaceWith(input);
  input.focus();
  input.select();

  let finished = false;
  const commit = (apply) => {
    if (finished) return;
    finished = true;
    if (apply) {
      if (renameSave(library, id, input.value)) {
        const renamed = findSave(library, id);
        saveState('rename');
        showToast(`已改名为「${renamed.name}」`, 'ok');
      } else {
        showToast('名字不能为空', 'error');
      }
    }
    renderNotebook();
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit(true);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      commit(false);
    }
  });
  input.addEventListener('blur', () => commit(true));
}

function doSwitchSave(id) {
  if (id === library.activeId) return;
  const target = findSave(library, id);
  if (!target) return;

  flushActiveSave();
  library.activeId = target.id;
  state = sanitizeState(target.state, cfg);
  target.state = state;
  syncDerived(state, cfg);
  resetUiForStateChange();
  saveState('switch');
  renderAll();
  setView('bench');
  showToast(`已切换到「${target.name}」`, 'ok');
}

function doCreateSave() {
  flushActiveSave();
  const entry = addSave(library, cfg, Date.now());
  library.activeId = entry.id;
  state = entry.state;
  syncDerived(state, cfg);
  resetUiForStateChange();
  saveState('new-save');
  renderAll();
  setView('bench');
  showToast(`已新建「${entry.name}」`, 'ok');
}

function askDeleteSave(id) {
  const entry = findSave(library, id);
  if (!entry) return;
  const isLast = library.saves.length === 1;
  openConfirm({
    title: `删除「${entry.name}」？`,
    desc: isLast
      ? '这是草稿本里最后一页，删除后会补上一页全新的空草稿。'
      : '这一页的 Token、现金、科技、社会组织和商店进度都会被清空，无法恢复。',
    confirmLabel: '删除',
    onConfirm: () => {
      const wasActive = library.activeId === id;
      const result = removeSave(library, id, cfg, Date.now());
      if (!result.removed) return;
      if (wasActive) {
        const next = getActiveSave(library);
        state = sanitizeState(next.state, cfg);
        next.state = state;
        syncDerived(state, cfg);
        resetUiForStateChange();
        renderAll();
        setView('bench');
      }
      saveState('delete');
      renderNotebook();
      showToast(`已删除「${entry.name}」`, 'ok');
    },
  });
}

function askResetCurrentDraft() {
  const entry = getActiveSave(library);
  openConfirm({
    title: `清空「${entry.name}」？`,
    desc: '这一页的 Token、现金、科技、社会组织和商店进度都会清空，无法恢复。其他草稿不受影响。',
    confirmLabel: '清空重来',
    onConfirm: () => {
      state = createInitialState(cfg);
      syncDerived(state, cfg);
      resetUiForStateChange();
      saveState('reset');
      renderAll();
      renderNotebook();
      setView('bench');
      showToast('当前草稿已清空', 'ok');
    },
  });
}

// ---------- 倍速按钮 ----------

function buildSpeedButtons() {
  speedBox.textContent = '';
  for (const speed of cfg.speedOptions) {
    const btn = make('button', 'speed-btn', `${speed}×`);
    btn.type = 'button';
    btn.dataset.speed = String(speed);
    speedBox.append(btn);
  }
}

function renderSpeedButtons() {
  for (const btn of $$('.speed-btn', speedBox)) {
    const active = Number(btn.dataset.speed) === state.speed;
    setFlag(btn, 'is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

// ---------- 提示、闪动与渲染 ----------

let toastTimer = null;

// 失败提示只保留简短原因，详细说明放在帮助文档里。
function shortError(result) {
  if (!result) return '操作失败';
  if (result.resource === 'cash') return `现金不足，还差 ${formatAmount(result.shortfall)}`;
  if (result.resource === 'tokens') return `Token 不足，还差 ${formatAmount(result.shortfall)}`;
  if (result.resource === 'workspace') return `工位不足，还差 ${result.shortfall} 个`;
  if (result.resource === 'tier') return '已到层级人力上限';
  if (result.maxed) return '已经满级';
  if (result.obsolete) return '教育方式已过时，先升级社会组织';
  if (result.locked) return '尚未解锁，先升级社会组织';
  if (result.retired) return '旧层级商品已退场';
  if (result.missingPrerequisites) return '前置科技未完成';
  if (result.missingTechs) return '主线里程碑未达成';
  return String(result.message || '操作失败').split(/[，。；：]/)[0];
}

function showToast(message, type = 'ok') {
  toastEl.textContent = message;
  toastEl.className = `toast toast-${type}`;
  toastEl.hidden = false;
  void toastEl.offsetWidth;
  toastEl.classList.add('toast-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, type === 'win' ? 6000 : 3600);
}

function shake(node) {
  if (!node) return;
  node.classList.remove('shake');
  void node.offsetWidth;
  node.classList.add('shake');
  setTimeout(() => node.classList.remove('shake'), 480);
}

const flashTimers = {};

function flashFactors(before, after) {
  for (const key of FACTOR_KEYS) {
    if (Math.abs(after[key] - before[key]) <= 1e-9) continue;
    const holder = formulaEls[key];
    if (!holder) continue;
    holder.classList.remove('flash');
    void holder.offsetWidth;
    holder.classList.add('flash');
    const pop = factorPopEls[key];
    if (pop) pop.textContent = formatDelta(key, before[key], after[key]);
    clearTimeout(flashTimers[key]);
    flashTimers[key] = setTimeout(() => holder.classList.remove('flash'), 1900);
  }
  if (Math.abs(after.tps - before.tps) > 1e-9) {
    tpsBigEl.classList.remove('tps-flash');
    void tpsBigEl.offsetWidth;
    tpsBigEl.classList.add('tps-flash');
    clearTimeout(flashTimers.tps);
    flashTimers.tps = setTimeout(() => tpsBigEl.classList.remove('tps-flash'), 1900);
  }
}

let wasComplete = state.stage >= 1;

function renderHud() {
  const factors = computeFactors(state, cfg);
  const rates = computeRates(state, cfg);

  for (const key of FACTOR_KEYS) setText(factorValEls[key], formatFactor(key, factors[key]));
  setText(tpsBigEl, formatTps(factors.tps));
  setText(flowTpsEl, formatTps(factors.tps));
  setText(miniEls.n, formatFactor('N', factors.N));
  setText(miniEls.p, formatFactor('P', factors.P));
  setText(miniEls.e, formatFactor('E', factors.E));
  setText(miniEls.b, formatFactor('B', factors.B));
  setText(miniEls.tps, formatTps(factors.tps));

  setText(tokensValEl, formatAmount(state.tokens));
  setText(tokensKeepRateEl, `+${formatAmount(rates.keepRate)} /秒`);
  setText(totalTokensEl, formatAmount(state.totalTokens));
  setText(cashValEl, formatAmount(state.cash));
  setText(cashIncomeRateEl, `+${formatAmount(rates.incomeRate)} /秒`);
  setText(totalCashEl, formatAmount(state.totalCash));
  setText(miniEls.tokens, formatAmount(state.tokens));
  setText(miniEls.cash, formatAmount(state.cash));
  setText(miniEls.keep, `+${formatAmount(rates.keepRate)}/秒`);
  setText(miniEls.income, `+${formatAmount(rates.incomeRate)}/秒`);

  const sellPct = Math.round(state.saleRatio * 100);
  const keepPct = 100 - sellPct;
  setText(sellPctEl, `${sellPct}%`);
  setText(keepPctEl, `${keepPct}%`);
  const sellFocusPct = Math.round((rates.sellEfficiency - 1) * 100);
  const keepFocusPct = Math.round((rates.keepEfficiency - 1) * 100);
  if (sellFocusEl) {
    sellFocusEl.hidden = sellFocusPct <= 0;
    setText(sellFocusEl, `+${sellFocusPct}%`);
  }
  if (keepFocusEl) {
    keepFocusEl.hidden = keepFocusPct <= 0;
    setText(keepFocusEl, `+${keepFocusPct}%`);
  }
  setText(sellRateEl, `+${formatAmount(rates.incomeRate)} /秒`);
  setText(keepRateEl, `+${formatAmount(rates.keepRate)} /秒`);
  setText(sliderReadoutEl, `自留 ${keepPct}% · 出售 ${sellPct}%`);
  if (Number(sliderEl.value) !== sellPct) sliderEl.value = String(sellPct);
  sliderEl.style.setProperty('--fill', `${sellPct}%`);
  for (const btn of ratioButtons) {
    const target = Number(btn.dataset.ratio) / 100;
    setFlag(btn, 'is-active', Math.abs(state.saleRatio - target) < 0.005);
  }

  renderSpeedButtons();

  const stage0 = cfg.stages[0];
  const nextStage = cfg.stages[1];
  setText(
    stageLabelEl,
    state.stage >= 1 ? `${stage0.label}已完成 · ${nextStage.label}：${nextStage.name}` : `${stage0.label} · ${stage0.name}`,
  );
  const complete = state.stage >= 1;
  if (complete && !wasComplete) {
    stageCompleteEl.hidden = false;
    stageCompleteEl.classList.remove('just-done');
    void stageCompleteEl.offsetWidth;
    stageCompleteEl.classList.add('just-done');
  } else {
    stageCompleteEl.hidden = !complete;
  }
  wasComplete = complete;

  claimOverlay.hidden = state.firstHandsClaimed;
  document.body.classList.toggle('has-started', state.firstHandsClaimed);

  renderBench();
}

// ---------- 来时路：把走过的科技与社会组织路径画成一棵树 ----------

const journeyEls = { built: false, techNodes: new Map(), stages: new Map(), tiers: new Map(), items: new Map() };

function buildJourney() {
  journeyBodyEl.textContent = '';
  journeyEls.techNodes.clear();
  journeyEls.stages.clear();
  journeyEls.tiers.clear();
  journeyEls.items.clear();

  // 主线路程尺：把主线 32 步铺成一把尺子，一步一厘米
  const mainTechList = cfg.technologies.filter((tech) => tech.kind === 'main');
  const rulerCard = make('section', 'jruler-card');
  const rulerHead = make('header', 'jruler-head');
  const readoutEl = make('span', 'jruler-readout', '');
  rulerHead.append(make('h3', null, '主线路程尺'), readoutEl);
  const inner = make('div', 'jruler-inner');
  const bar = make('div', 'jruler-bar');
  const fillEl = make('div', 'jruler-fill');
  bar.append(fillEl);
  const stageTags = [];
  let cum = 0;
  for (const stage of cfg.subStages) {
    const count = mainTechList.filter((tech) => tech.stage === stage.id).length;
    const startPct = (cum / mainTechList.length) * 100;
    const tick = make('span', 'jruler-bound');
    tick.style.left = `${startPct}%`;
    bar.append(tick);
    const tag = make('span', `jruler-stage-tag${cum === 0 ? ' is-first' : ''}`);
    tag.style.left = `${startPct}%`;
    tag.append(make('b', null, stage.id), ' ', stage.title);
    inner.append(tag);
    stageTags.push({ stage, tag });
    cum += count;
  }
  for (let n = 0; n <= mainTechList.length; n += 4) {
    const num = make('span', `jruler-num${n === 0 ? ' is-first' : ''}${n === mainTechList.length ? ' is-last' : ''}`, String(n));
    num.style.left = `${(n / mainTechList.length) * 100}%`;
    inner.append(num);
  }
  const markerEl = make('div', 'jruler-marker');
  markerEl.setAttribute('aria-hidden', 'true');
  const flagEl = make('span', 'jruler-flag', '现在');
  bar.append(markerEl, flagEl);
  inner.prepend(bar);
  rulerCard.append(rulerHead, inner);

  const mini = make('div', 'jruler-mini');
  mini.append(make('span', 'jruler-mini-label', '社会组织'));
  const dots = make('div', 'jruler-tier-dots');
  const dotEls = [];
  for (const tier of cfg.socialTiers) {
    if (dots.childNodes.length) dots.append(make('span', 'jruler-tier-link'));
    const dot = make('span', 'jruler-tier-dot', tier.id);
    dots.append(dot);
    dotEls.push({ tier, dot });
  }
  const miniText = make('span', 'jruler-mini-text', '');
  mini.append(dots, miniText);
  rulerCard.append(mini);
  journeyBodyEl.append(rulerCard);
  journeyEls.ruler = {
    readout: readoutEl,
    fill: fillEl,
    marker: markerEl,
    flag: flagEl,
    stageTags,
    dotEls,
    miniText,
    mainTotal: mainTechList.length,
  };

  // 科技之路
  const techSection = make('section', 'journey-section');
  const techHead = make('header', 'journey-head');
  techHead.append(make('h3', null, '科技之路'), make('span', 'journey-head-note', '点开节点查看当时的工作内容'));
  techSection.append(techHead);
  const techList = make('div', 'journey-stages');
  cfg.subStages.forEach((stage, stageIndex) => {
    const block = make('article', 'jstage');
    block.dataset.stage = stage.id;
    const head = make('header', 'jstage-head');
    const titles = make('div', 'jstage-titles');
    const stageTitleEl = make('h4', 'jstage-title', stage.title);
    const stageBlurbEl = make('p', 'jstage-blurb', stage.blurb);
    titles.append(stageTitleEl, stageBlurbEl);
    const progEl = make('span', 'jstage-progress', '');
    head.append(make('span', 'stage-id', stage.id), titles, progEl);
    block.append(head);

    const mainTechs = cfg.technologies.filter((tech) => tech.stage === stage.id && tech.kind === 'main');
    const sideTechs = cfg.technologies.filter((tech) => tech.stage === stage.id && tech.kind === 'side');
    const chain = make('div', 'jchain');
    mainTechs.forEach((tech, idx) => {
      if (idx > 0) chain.append(make('span', 'jarrow', '→'));
      const node = make('div', 'jnode');
      node.dataset.techId = tech.id;
      node.title = tech.description;
      const nameEl = make('b', 'jnode-name', tech.name);
      const multEl = make('span', 'jnode-mult', tech.initial ? '起点' : `P ×${tech.effect?.pMultiplier ?? 1}`);
      node.append(make('span', 'jnode-step', `第 ${idx + 1} 步`), nameEl, multEl);
      chain.append(node);
      journeyEls.techNodes.set(tech.id, { node, tech, kind: 'main', nameEl, multEl, realTitle: tech.description });
    });
    block.append(chain, make('div', 'jscale'));

    if (sideTechs.length) {
      const sides = make('div', 'jsides');
      sides.append(make('span', 'jsides-label', '支线'));
      for (const tech of sideTechs) {
        const side = make('div', 'jside');
        side.dataset.techId = tech.id;
        const anchor = findTech(cfg, tech.prerequisites[0]);
        const realTitle = `${tech.description}${anchor ? `（挂在「${anchor.name}」旁）` : ''}`;
        side.title = realTitle;
        const sideNameEl = make('b', 'jside-name', tech.name);
        const sideEffect = shortTechEffect(tech);
        const sideMetaText = `P ×${tech.effect?.pMultiplier ?? 1}${sideEffect ? ` · ${sideEffect}` : ''}`;
        const sideMetaEl = make('span', 'jside-meta', sideMetaText);
        side.append(make('span', 'jside-mark', '↳'), sideNameEl, sideMetaEl);
        journeyEls.techNodes.set(tech.id, {
          node: side,
          tech,
          kind: 'side',
          nameEl: sideNameEl,
          metaEl: sideMetaEl,
          realTitle,
        });
        sides.append(side);
      }
      block.append(sides);
    }

    techList.append(block);
    if (stageIndex < cfg.subStages.length - 1) techList.append(make('div', 'jstage-arrow', '↓'));
    journeyEls.stages.set(stage.id, {
      stage,
      block,
      progEl,
      mainTechs,
      sideTechs,
      titleEl: stageTitleEl,
      blurbEl: stageBlurbEl,
    });
  });
  techSection.append(techList);
  journeyBodyEl.append(techSection);

  // 社会组织之路
  const tierSection = make('section', 'journey-section');
  const tierHead = make('header', 'journey-head');
  tierHead.append(make('h3', null, '社会组织之路'), make('span', 'journey-head-note', '每升一层，旧设施退场，新设施接上'));
  tierSection.append(tierHead);
  const tierList = make('div', 'journey-tiers');
  cfg.socialTiers.forEach((tier, idx) => {
    if (idx > 0) tierList.append(make('div', 'jstage-arrow', '↓'));
    const card = make('article', 'jtier');
    card.dataset.tier = String(tier.tier);
    const head = make('header', 'jtier-head');
    const titles = make('div', 'jtier-titles');
    const tierTitleEl = make('h4', 'jtier-title', tier.name);
    const tierBlurbEl = make('p', 'jtier-blurb', tier.blurb);
    titles.append(tierTitleEl, tierBlurbEl);
    const stampEl = make('span', 'jtier-state', '');
    head.append(make('span', 'stage-id', tier.id), titles, stampEl);
    card.append(head);

    const list = make('div', 'jitem-list');
    for (const item of cfg.shopItems.filter((entry) => entry.tier === tier.tier)) {
      const row = make('div', 'jitem');
      row.dataset.shopId = item.id;
      const maxEffectText = describeFacilityMaxEffect(item);
      row.title = maxEffectText ? `${item.description} 满级效果：${maxEffectText}` : item.description;
      const main = make('div', 'jitem-main');
      const itemEffectText = maxEffectText
        ? `${describeShopEffect(item)} · 满级：${maxEffectText}`
        : describeShopEffect(item);
      main.append(make('b', 'jitem-name', item.name), make('span', 'jitem-effect', itemEffectText));
      const ownedEl = make('span', 'jitem-owned', '');
      row.append(main, ownedEl);
      list.append(row);
      journeyEls.items.set(item.id, { row, ownedEl, item, tier });
    }
    card.append(list);
    tierList.append(card);
    journeyEls.tiers.set(tier.tier, { card, stampEl, tier, titleEl: tierTitleEl, blurbEl: tierBlurbEl, listEl: list });
  });
  tierSection.append(tierList);
  journeyBodyEl.append(tierSection);

  journeyEls.built = true;
  renderJourney();
}

function renderJourney() {
  if (!journeyEls.built) return;
  const cap = computeCapacity(state, cfg);
  const techs = cfg.technologies;
  const mainTechs = techs.filter((tech) => tech.kind === 'main');
  const sideTechs = techs.filter((tech) => tech.kind === 'side');
  const mainDone = mainTechs.filter((tech) => state.researchedIds.includes(tech.id)).length;
  const sideDone = sideTechs.filter((tech) => state.researchedIds.includes(tech.id)).length;

  journeySummaryEl.textContent = '';
  for (const text of [
    `主线 ${mainDone} / ${mainTechs.length}`,
    `支线 ${sideDone} / ${sideTechs.length}`,
    `${cap.tier.id} ${cap.tier.name}`,
    state.stage >= 1 ? '第零阶段已完成' : '第零阶段进行中',
  ]) {
    journeySummaryEl.append(make('span', 'goal-chip', text));
  }

  const stageMainDone = new Map();
  let activeStageId = null;
  for (const { stage, mainTechs: mts } of journeyEls.stages.values()) {
    const md = mts.filter((tech) => state.researchedIds.includes(tech.id)).length;
    stageMainDone.set(stage.id, md);
    if (activeStageId === null && md < mts.length) activeStageId = stage.id;
  }

  const ruler = journeyEls.ruler;
  if (ruler) {
    const pct = ruler.mainTotal > 0 ? (mainDone / ruler.mainTotal) * 100 : 0;
    ruler.fill.style.width = `${pct}%`;
    ruler.marker.style.left = `${pct}%`;
    ruler.flag.style.left = `${pct}%`;
    setFlag(ruler.flag, 'is-left', pct < 14);
    setFlag(ruler.flag, 'is-right', pct > 86);
    setText(ruler.flag, mainDone >= ruler.mainTotal ? '走完啦' : `现在 · 第 ${mainDone + 1} 步`);
    setText(ruler.readout, `已丈量 ${mainDone} / ${ruler.mainTotal} 步 · 约 ${mainDone} 厘米`);
    for (const { stage, tag } of ruler.stageTags) {
      const mts = cfg.technologies.filter((tech) => tech.stage === stage.id && tech.kind === 'main');
      const md = stageMainDone.get(stage.id) || 0;
      const started = md > 0 || stage.id === activeStageId;
      setFlag(tag, 'is-done', md === mts.length);
      setText(tag, started ? `${stage.id}${md === mts.length ? ' ✓' : ''}` : `${stage.id} ？`);
      tag.title = started ? `${stage.id} ${stage.title}` : '还没走到这个子阶段';
    }
    for (const { tier, dot } of ruler.dotEls) {
      setFlag(dot, 'is-past', tier.tier < state.socialTier);
      setFlag(dot, 'is-current', tier.tier === state.socialTier);
      setFlag(dot, 'is-locked', tier.tier > state.socialTier);
      setText(dot, tier.tier <= state.socialTier ? tier.id : '?');
    }
    setText(
      ruler.miniText,
      `${cap.tier.id} ${cap.tier.name} · 已走过 ${state.socialTier - 1} / ${cfg.socialTiers.length} 层（当前第 ${state.socialTier} 层）`,
    );
  }

  for (const { node, tech, kind, nameEl, multEl, metaEl, realTitle } of journeyEls.techNodes.values()) {
    const researched = state.researchedIds.includes(tech.id);
    const unlocked = (tech.prerequisites || []).every((id) => state.researchedIds.includes(id));
    const locked = !researched && !unlocked;
    setFlag(node, 'is-done', researched);
    setFlag(node, 'is-open', !researched && unlocked);
    setFlag(node, 'is-locked', locked);
    if (locked) {
      // 还没走到的科技用问号代替，保持神秘
      setText(nameEl, kind === 'side' ? '？' : '？？？');
      if (multEl) setText(multEl, '？');
      if (metaEl) setText(metaEl, '');
      node.classList.remove('is-clickable');
      node.removeAttribute('role');
      node.removeAttribute('tabindex');
      node.title = '还没走到这里，继续往前就会揭晓。';
    } else {
      setText(nameEl, tech.name);
      if (multEl) setText(multEl, tech.initial ? '起点' : `P ×${tech.effect?.pMultiplier ?? 1}`);
      if (metaEl) {
        const sideEffect = shortTechEffect(tech);
        setText(metaEl, `P ×${tech.effect?.pMultiplier ?? 1}${sideEffect ? ` · ${sideEffect}` : ''}`);
      }
      node.classList.add('is-clickable');
      node.setAttribute('role', 'button');
      node.tabIndex = 0;
      node.title = kind === 'main' ? `${realTitle} · 点击查看当时的工作内容` : `${realTitle} · 点击查看说明`;
    }
  }

  for (const { stage, block, progEl, mainTechs: mts, sideTechs: sts, titleEl, blurbEl } of journeyEls.stages.values()) {
    const md = stageMainDone.get(stage.id) || 0;
    const sd = sts.filter((tech) => state.researchedIds.includes(tech.id)).length;
    const started = md > 0 || stage.id === activeStageId;
    setText(progEl, `主线 ${md}/${mts.length}` + (sts.length ? ` · 支线 ${sd}/${sts.length}` : ''));
    setFlag(block, 'is-complete', md === mts.length && sd === sts.length);
    setFlag(block, 'is-active', md < mts.length && md > 0);
    setFlag(block, 'is-unstarted', !started);
    setText(titleEl, started ? stage.title : '？？？');
    setText(blurbEl, started ? stage.blurb : '走到这里时才会揭晓。');
  }

  for (const { card, stampEl, tier, titleEl, blurbEl, listEl } of journeyEls.tiers.values()) {
    const past = tier.tier < state.socialTier;
    const current = tier.tier === state.socialTier;
    const locked = tier.tier > state.socialTier;
    setFlag(card, 'is-past', past);
    setFlag(card, 'is-current', current);
    setFlag(card, 'is-locked', locked);
    setText(stampEl, current ? '当前' : past ? '已走过' : '未到达');
    setText(titleEl, locked ? '？？？' : tier.name);
    setText(blurbEl, locked ? '升级到这一层时才会揭晓。' : tier.blurb);
    if (listEl) listEl.hidden = locked;
  }

  for (const { row, ownedEl, item, tier } of journeyEls.items.values()) {
    const count = state.purchasedCounts[item.id] || 0;
    const maxed = Number.isFinite(item.maxLevel) && count >= item.maxLevel;
    const past = tier.tier < state.socialTier;
    const obsolete = Boolean(
      item.effect?.educationLevels && item.expiresAtTech && state.researchedIds.includes(item.expiresAtTech),
    );
    setFlag(row, 'is-owned', count > 0);
    setFlag(row, 'is-empty', count === 0);
    setFlag(row, 'is-maxed', maxed);
    setFlag(row, 'is-retired', (past || obsolete) && count > 0);
    let label = '未置办';
    if (count > 0) {
      label = `已购 ${count}${Number.isFinite(item.maxLevel) ? `/${item.maxLevel}` : ''}`;
      if (Array.isArray(item.levels) && item.levels[count - 1]) {
        label += ` · ${item.levels[count - 1].name}`;
      }
      if (obsolete) label += ' · 已失效';
      else if (past) label += ' · 已退场';
      else if (maxed) label += ' · 满级';
    } else if (past) {
      label = '当时未置办';
    }
    setText(ownedEl, label);
  }
}

function renderCards() {
  renderResearchMeta();
  for (const entry of techEls.values()) renderTechCard(entry);

  buildShopTiers();
  for (const entry of shopEls.values()) renderShopCard(entry);
  renderTierTrack();
  renderShopVisibility();
  sortShopCards();
  if (activeView === 'journey') renderJourney();
}

function renderShopVisibility() {
  let gone = 0;
  let visible = 0;
  for (const entry of shopEls.values()) {
    if (entry.card.classList.contains('is-gone')) gone += 1;
    else visible += 1;
  }
  const block = shopTiersEl.querySelector('.shop-tier-block');
  if (block) block.classList.toggle('show-gone', showGoneShop);
  if (shopHistoryEl) shopHistoryEl.hidden = gone === 0;
  if (gone > 0) {
    setText(shopHistoryToggleEl, showGoneShop ? `收起已置办齐的设施（${gone}）` : `展开已置办齐的设施（${gone}）`);
  }
  if (shopEmptyEl) {
    shopEmptyEl.hidden = visible !== 0;
    setText(shopEmptyEl, '这一层都置办齐了，升级后换新设施。');
  }
}

function renderAll() {
  renderHud();
  renderCards();
}

// ---------- 本地保存 ----------

function flushActiveSave(now = Date.now()) {
  const entry = getActiveSave(library);
  if (!entry) return;
  entry.state = state;
  entry.updatedAt = now;
  library.activeId = entry.id;
}

function writeLocalCache() {
  try {
    localStorage.setItem(LIBRARY_KEY, serializeLibrary(library));
  } catch {
    // 浏览器禁用本地存储时，游戏仍能在当前页面继续运行
  }
}

function updateLocalUi() {
  if (localStatusEl) {
    setText(
      localStatusEl,
      lastSavedAt
        ? `本地存档：已自动保存 ${formatSavedAt(lastSavedAt)}`
        : '本地存档：自动保存在当前浏览器',
    );
  }
  updateDraftChip();
}

let saveSoonTimer = null;

function saveState() {
  clearTimeout(saveSoonTimer);
  saveSoonTimer = null;
  flushActiveSave();
  lastSavedAt = Date.now();
  writeLocalCache();
  updateLocalUi();
}

function saveSoon() {
  clearTimeout(saveSoonTimer);
  saveSoonTimer = setTimeout(() => saveState(), 300);
}

let pendingConfirm = null;

function openConfirm({ title, desc, confirmLabel = '确定', onConfirm }) {
  pendingConfirm = onConfirm;
  setText(resetTitleEl, title);
  setText(resetDescEl, desc);
  setText(resetConfirmBtn, confirmLabel);
  resetLayer.hidden = false;
  resetCancelBtn.focus();
}

function closeConfirm() {
  resetLayer.hidden = true;
  pendingConfirm = null;
}

function resetUiForStateChange() {
  clearTimeout(saveSoonTimer);
  builtShopTier = -1;
  shopOrderSig = '';
  showGoneShop = false;
  lastFrontierSig = '';
  closeScratchpad();
  closeWorkModal();
  lastScratchKey = '';
  renderedPersons = -1;
  lastBench = { n: -1, nmax: -1 };
  wasComplete = state.stage >= 1;
}

// ---------- 工作内容弹窗（主科技研究完成 / 来时路回看） ----------

function openWorkModal(tech, { mode = 'journey', note = '' } = {}) {
  const stage = cfg.subStages.find((entry) => entry.id === tech.stage);
  const stageLabel = stage ? `${stage.id} ${stage.title}` : '';
  workBodyEl.textContent = '';

  if (tech.kind === 'main' && tech.scratchpad) {
    const scratch = tech.scratchpad;
    const step = mainlineStep(tech);
    const researched = state.researchedIds.includes(tech.id);
    let kicker = `下一步的工作内容 · 主线第 ${step} 步`;
    if (mode === 'researched') kicker = `研究完成 · 工作内容变了 · 主线第 ${step} 步`;
    else if (researched) kicker = `当时的工作内容 · 主线第 ${step} 步`;
    setText(workKickerEl, kicker);
    setText(workTitleEl, scratch.title || tech.name);
    const meta = make('p', 'work-meta', `${tech.name}${stageLabel ? ` · ${stageLabel}` : ''}`);
    const visual = make('div', 'work-visual');
    visual.innerHTML = renderScratchpad(scratch.template, scratch.data);
    const caption = make('p', 'work-caption', scratch.caption || tech.description);
    const effects = describeTechEffects(tech);
    workBodyEl.append(meta, visual, caption);
    if (note) {
      const detail = note.replace(/^研究完成「[^」]+」[：!！]?\s*/, '');
      if (detail) workBodyEl.append(make('p', 'work-detail', detail));
    }
    if (effects.length) workBodyEl.append(make('p', 'work-meta', `效果：${effects.join(' · ')}`));
  } else {
    setText(workKickerEl, `支线${stageLabel ? ` · ${stageLabel}` : ''}`);
    setText(workTitleEl, tech.name);
    workBodyEl.append(make('p', 'work-caption', tech.description));
    const effects = describeTechEffects(tech);
    const extra = effects.filter((part) => !part.startsWith('P ×'));
    if (extra.length) workBodyEl.append(make('p', 'work-meta', `效果：${extra.join(' · ')}`));
    else if (effects.length) workBodyEl.append(make('p', 'work-meta', `效果：${effects.join(' · ')}`));
    if (tech.sideNote) workBodyEl.append(make('p', 'work-meta', `草稿纸辅助：${tech.sideNote}`));
  }

  workLayer.hidden = false;
  workOkBtn.focus();
}

function closeWorkModal() {
  if (workLayer.hidden) return;
  workLayer.hidden = true;
}

function openTierModal(tier) {
  workBodyEl.textContent = '';
  setText(workKickerEl, `社会组织升级 · ${tier.id}`);
  setText(workTitleEl, tier.name);
  const visual = make('div', 'work-visual');
  visual.innerHTML = renderTierScene(tier.scene);
  const story = make('p', 'work-caption', tier.story || tier.blurb);
  const items = cfg.shopItems.filter((item) => item.tier === tier.tier).map((item) => item.name);
  const meta = make('p', 'work-meta', `层级上限 ${tier.tierCapacity} 人 · 新设施：${items.join('、')}`);
  workBodyEl.append(visual, story, meta);
  workLayer.hidden = false;
  workOkBtn.focus();
}

function openHelpModal() {
  helpLayer.hidden = false;
  helpCloseBtn.focus();
}

function closeHelpModal() {
  helpLayer.hidden = true;
}

// ---------- 操作 ----------

function doClaim() {
  const before = computeFactors(state, cfg);
  const result = claimFirstHands(state, cfg);
  if (!result.ok) {
    showToast(shortError(result), 'error');
    return;
  }
  renderAll();
  flashFactors(before, computeFactors(state, cfg));
  showToast('已领取第一双手', 'ok');
  saveState('claim');
}

function doResearch(techId, card) {
  const before = computeFactors(state, cfg);
  const result = researchTech(state, techId, cfg);
  if (!result.ok) {
    showToast(shortError(result), 'error');
    shake(card);
    return;
  }
  renderAll();
  flashFactors(before, result.after);
  saveState(`research:${result.tech.id}`);
  if (result.tech.kind === 'main') {
    openWorkModal(result.tech, { mode: 'researched', note: result.message });
  } else {
    showToast(`已研究「${result.tech.name}」`, 'ok');
  }
  if (result.stageCompleted) {
    if (narrowQuery.matches) setView('bench');
    setTimeout(() => stageCompleteEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 250);
  }
}

function doBuy(itemId, card) {
  const before = computeFactors(state, cfg);
  const result = buyShopItem(state, itemId, cfg);
  if (!result.ok) {
    showToast(shortError(result), 'error');
    shake(card);
    return;
  }
  renderAll();
  flashFactors(before, result.after);
  const count = state.purchasedCounts[result.item.id] || 0;
  if (Array.isArray(result.item.levels)) showToast(`「${result.item.name}」升到 ${count} 级`, 'ok');
  else showToast(`已购买「${result.item.name}」`, 'ok');
  saveState(`buy:${result.item.id}`);
}

function doUpgradeTier() {
  const result = upgradeSocialTier(state, cfg);
  if (!result.ok) {
    showToast(shortError(result), 'error');
    shake(tierUpgradeEls.btn);
    return;
  }
  renderAll();
  saveState(`tier:${result.tier.tier}`);
  openTierModal(result.tier);
}

function applySaleRatio(ratio, announce = false, event = null) {
  const result = setSaleRatio(state, ratio);
  renderHud();
  saveSoon(event);
  if (!announce) return;
  if (!result.ok) {
    showToast(shortError(result), 'error');
    return;
  }
  const pct = Math.round(state.saleRatio * 100);
  const keepPct = 100 - pct;
  const { sellEfficiency, keepEfficiency } = computeSplitEfficiency(state.saleRatio, cfg);
  let message = `出售 ${pct}% · 自留 ${keepPct}%`;
  if (sellEfficiency > 1 + 1e-9) message += `（现金 +${Math.round((sellEfficiency - 1) * 100)}%）`;
  else if (keepEfficiency > 1 + 1e-9) message += `（Token +${Math.round((keepEfficiency - 1) * 100)}%）`;
  showToast(message, 'ok');
}

function applySpeed(speed) {
  const result = setSpeed(state, speed, cfg);
  renderAll();
  if (result.ok) {
    showToast(`时间流速 ${speed}×`, 'ok');
    saveState('speed');
  } else {
    showToast(shortError(result), 'error');
  }
}

// ---------- 新版本提示 ----------

let pageVersionStamp = null;
let updatePrompted = false;

async function checkVersion() {
  if (updatePrompted) return;
  try {
    const response = await fetch('./version.json', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    if (!data || !data.stamp) return;
    if (pageVersionStamp === null) {
      pageVersionStamp = data.stamp;
      return;
    }
    if (data.stamp !== pageVersionStamp) {
      updatePrompted = true;
      updateChipEl.hidden = false;
    }
  } catch {
    // 离线或没有 version.json 时忽略
  }
}

updateChipEl.addEventListener('click', () => {
  saveState();
  location.reload();
});

// ---------- 事件绑定 ----------

claimBtn.addEventListener('click', doClaim);

for (const nav of [topTabsEl, bottomTabsEl]) {
  nav.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-view-tab]');
    if (btn) onTabClick(btn.dataset.viewTab);
  });
}

for (const btn of $$('[data-view-close]')) {
  btn.addEventListener('click', () => setView('bench'));
}

draftChipEl.addEventListener('click', () => onTabClick('notebook'));

researchBodyEl.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action="research"]');
  if (!btn) return;
  doResearch(btn.dataset.id, btn.closest('.tech-card'));
});

journeyBodyEl.addEventListener('click', (event) => {
  const node = event.target.closest('[data-tech-id].is-clickable');
  if (!node) return;
  const tech = findTech(cfg, node.dataset.techId);
  if (tech) openWorkModal(tech, { mode: 'journey' });
});

journeyBodyEl.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const node = event.target.closest('[data-tech-id].is-clickable');
  if (!node) return;
  event.preventDefault();
  const tech = findTech(cfg, node.dataset.techId);
  if (tech) openWorkModal(tech, { mode: 'journey' });
});

shopTiersEl.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action="buy"]');
  if (!btn) return;
  doBuy(btn.dataset.id, btn.closest('.shop-card'));
});

tierTrackEl.addEventListener('click', (event) => {
  const btn = event.target.closest('.tier-btn');
  if (btn) doUpgradeTier();
});

saveListEl.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-save-action]');
  if (!btn) return;
  const { saveId, saveAction } = btn.dataset;
  if (saveAction === 'switch') doSwitchSave(saveId);
  else if (saveAction === 'rename') startRenameSave(saveId);
  else if (saveAction === 'delete') askDeleteSave(saveId);
});

$('#new-save-btn').addEventListener('click', doCreateSave);
shopHistoryToggleEl.addEventListener('click', () => {
  showGoneShop = !showGoneShop;
  renderCards();
});
$('#reset-btn').addEventListener('click', askResetCurrentDraft);

workerBenchEl.addEventListener('click', (event) => {
  const person = event.target.closest('.worker-person');
  if (!person) return;
  if (scratchOpen && scratchPinned && scratchPinnedBy === person) {
    closeScratchpad();
  } else {
    scratchPinned = true;
    scratchPinnedBy = person;
    if (!scratchOpen) {
      scratchOpen = true;
      scratchPanelEl.hidden = false;
      renderScratchpadPanel(true);
      updatePersonAria();
    } else {
      renderScratchpadPanel(true);
    }
  }
});

benchShellEl.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse') return;
  const person = event.target.closest('.worker-person');
  if (person) openScratchpad();
});

benchShellEl.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse') return;
  if (!scratchPinned) closeScratchpad();
});

document.addEventListener('pointerdown', (event) => {
  if (!scratchOpen || !scratchPinned) return;
  if (!benchShellEl.contains(event.target)) closeScratchpad();
});

sliderEl.addEventListener('input', () => {
  applySaleRatio(Number(sliderEl.value) / 100);
});
sliderEl.addEventListener('change', () => {
  saveState('ratio');
});

for (const btn of ratioButtons) {
  btn.addEventListener('click', () => applySaleRatio(Number(btn.dataset.ratio) / 100, true, 'ratio'));
}

speedBox.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-speed]');
  if (btn) applySpeed(Number(btn.dataset.speed));
});

resetCancelBtn.addEventListener('click', closeConfirm);
resetConfirmBtn.addEventListener('click', () => {
  const run = pendingConfirm;
  pendingConfirm = null;
  resetLayer.hidden = true;
  if (run) run();
});
resetLayer.addEventListener('click', (event) => {
  if (event.target === resetLayer) closeConfirm();
});

helpBtn.addEventListener('click', openHelpModal);
helpCloseBtn.addEventListener('click', closeHelpModal);
helpLayer.addEventListener('click', (event) => {
  if (event.target === helpLayer) closeHelpModal();
});

workCloseBtn.addEventListener('click', closeWorkModal);
workOkBtn.addEventListener('click', closeWorkModal);
workLayer.addEventListener('click', (event) => {
  if (event.target === workLayer) closeWorkModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!workLayer.hidden) closeWorkModal();
  else if (!helpLayer.hidden) closeHelpModal();
  else if (!resetLayer.hidden) closeConfirm();
  else if (scratchOpen) closeScratchpad();
  else if (activeView !== 'bench') setView('bench');
});

let lastFrame = performance.now();
let lastSaveAt = performance.now();
let lastCardsAt = performance.now();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveState();
  } else {
    lastFrame = performance.now();
    checkVersion();
  }
});
window.addEventListener('pagehide', () => {
  saveState();
});

// ---------- 启动与主循环 ----------

buildTabs(topTabsEl, false);
buildTabs(bottomTabsEl, true);
buildResearch();
buildTierTrack();
buildJourney();
buildSpeedButtons();
setView('bench');
renderAll();
updateLocalUi();
checkVersion();
setInterval(checkVersion, 60000);

// 调参用：带 ?debug 打开时可以在控制台查看和替换状态。
if (new URLSearchParams(location.search).has('debug')) {
  window.__tokenize = {
    snapshot: () => JSON.parse(JSON.stringify(state)),
    factors: () => computeFactors(state, cfg),
    capacity: () => computeCapacity(state, cfg),
    library: () => JSON.parse(JSON.stringify(library)),
    replaceState: (next) => {
      state = sanitizeState(next, cfg);
      resetUiForStateChange();
      renderAll();
    },
    save: () => saveState(),
    checkVersion: () => checkVersion(),
  };
}

function frame(now) {
  const dt = Math.min(Math.max((now - lastFrame) / 1000, 0), 1); // 单步最多 1 秒：切回后台不补算离线收益
  lastFrame = now;
  tick(state, dt, cfg);
  renderHud();
  if (now - lastCardsAt >= CARD_RENDER_INTERVAL) {
    lastCardsAt = now;
    renderCards();
  }
  if (now - lastSaveAt > 2500) {
    lastSaveAt = now;
    saveState();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
