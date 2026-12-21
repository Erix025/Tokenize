// 界面层：只负责把引擎状态画到草稿纸上，并把点击送回引擎。
// 科技卡片、商店卡片、社会层级、草稿本和草稿纸示意图都按配置数据生成。
import { localizedConfig } from '../content/index.js';
import { detectLang, translate, applyStaticTranslations, setLang } from '../i18n/index.js';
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
  getNotebookProgress,
  techEra,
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
  exportLibrary,
  importLibrary,
} from './saves.js';
import { formatAmount, formatFactor, formatDelta, formatTps } from './format.js';
import { renderScratchpad, renderTierScene } from './scratchpad.js';
import { buildFormulaTree } from './formula-tree.js';

const LANG = detectLang();
const cfg = localizedConfig(LANG);
const t = (key, params) => translate(LANG, key, params);
const listSep = t('list.sep');
const noteById = new Map((cfg.discoveryNotes || []).map((note) => [note.id, note]));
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

function defaultSaveName(n) {
  return t('save.defaultName', { n });
}

function loadLocalLibrary() {
  const now = Date.now();
  try {
    const rawLibrary = localStorage.getItem(LIBRARY_KEY);
    if (rawLibrary) {
      const lib = sanitizeLibrary(rawLibrary, cfg, now, defaultSaveName);
      if (lib) return { lib, migratedLegacy: false };
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const lib = libraryFromLegacy(legacy, cfg, now, defaultSaveName(1));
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
  return { lib: createEmptyLibrary(cfg, now, defaultSaveName(1)), migratedLegacy: false };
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
const modelBurdenValEl = $('#model-burden-val');
const modelNameEl = $('#model-name');
const modelMetaEl = $('#model-meta');
const nmxNoteEl = $('#nmx-note');
const powerNoteEl = $('#power-note');
const formulaTreeEl = $('#formula-tree');
const formulaTreeToggleEl = $('#formula-tree-toggle');
const flowTpsEl = $('#flow-tps');
const miniEls = {};
for (const key of ['n', 'p', 'e', 'b', 'm', 'tps', 'nmax', 'tokens', 'cash', 'keep', 'income']) {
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
const exportBtn = $('#export-btn');
const importBtn = $('#import-btn');
const importFileEl = $('#import-file');
const helpBtn = $('#help-btn');
const langBtn = $('#lang-btn');
const claimLangBtn = $('#claim-lang-btn');
const helpLayer = $('#help-layer');
const helpCloseBtn = $('#help-close');
const workLayer = $('#work-layer');
const workKickerEl = $('#work-kicker');
const workTitleEl = $('#work-title');
const workBodyEl = $('#work-body');
const workCloseBtn = $('#work-close');
const workOkBtn = $('#work-ok');
const notesProgressEl = $('#notes-progress');
const notesListEl = $('#notes-list');
const discoveryLayer = $('#discovery-layer');
const discoveryBodyEl = $('#discovery-body');
const discoveryCloseBtn = $('#discovery-close');
const discoveryOkBtn = $('#discovery-ok');
const contractLayer = $('#contract-layer');
const contractBodyEl = $('#contract-body');
const contractCloseBtn = $('#contract-close');
const contractOkBtn = $('#contract-ok');
const transitionLayer = $('#transition-layer');
const transitionBodyEl = $('#transition-body');
const transitionCloseBtn = $('#transition-close');
const transitionOkBtn = $('#transition-ok');
let showGoneShop = false;

// ---------- 视图切换（桌面右侧展开 / 手机 tab） ----------

// 桌面顶栏放侧栏入口（工位常驻所以不放工位）；手机底栏用完整五个 tab。
const VIEW_TABS = [
  { view: 'bench', label: t('tab.bench'), mobile: true, desktop: false },
  { view: 'research', label: t('tab.research'), mobile: true, desktop: true },
  { view: 'shop', label: t('tab.shop'), mobile: true, desktop: true },
  { view: 'notebook', label: t('tab.notebook'), mobile: true, desktop: true },
  { view: 'notes', label: t('tab.notes'), mobile: true, desktop: true },
  { view: 'journey', label: t('tab.journey'), mobile: true, desktop: true },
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
  if (view === 'notes') renderNotes();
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
  if (!tech.prerequisites.length) return t('tech.prereqNone');
  const parts = tech.prerequisites.map((id) => {
    const name = findTech(cfg, id)?.name || id;
    const done = state.researchedIds.includes(id);
    return `${name} ${done ? '✓' : '✗'}`;
  });
  return t('tech.prereqList', { list: parts.join(listSep) });
}

function mainlineStep(tech) {
  const list = cfg.technologies.filter((entry) => entry.kind === 'main' && entry.stage === tech.stage);
  return list.indexOf(tech) + 1;
}

// 把特殊效果（支线或满级设施）整理成可读的文字片段。
function describeEffectParts(effect) {
  const e = effect || {};
  const parts = [];
  if (e.pBonusPer5Workers) parts.push(t('effect.pBonusPer5Workers', { pct: Math.round(e.pBonusPer5Workers * 100) }));
  if (e.researchDiscount) parts.push(t('effect.researchDiscount', { pct: Math.round(e.researchDiscount * 100) }));
  if (e.sideEduShield) parts.push(t('effect.sideEduShield'));
  if (e.tierDiscount) parts.push(t('effect.tierDiscount', { pct: Math.round(e.tierDiscount * 100) }));
  if (e.eduPriceDiscount) parts.push(t('effect.eduPriceDiscount', { pct: Math.round(e.eduPriceDiscount * 100) }));
  if (e.shopGrowthReduce) parts.push(t('effect.shopGrowthReduce', { n: e.shopGrowthReduce }));
  if (e.workspaceBonus) parts.push(t('effect.workspaceBonus', { n: e.workspaceBonus }));
  if (e.eduDropReduce) parts.push(t('effect.eduDropReduce', { n: e.eduDropReduce }));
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
  if (e.pBonusPer5Workers) return t('short.pBonus', { pct: Math.round(e.pBonusPer5Workers * 100) });
  if (e.researchDiscount) return t('short.research', { pct: Math.round(e.researchDiscount * 100) });
  if (e.sideEduShield) return t('short.sideEdu');
  if (e.tierDiscount) return t('short.tier', { pct: Math.round(e.tierDiscount * 100) });
  if (e.eduPriceDiscount) return t('short.edu', { pct: Math.round(e.eduPriceDiscount * 100) });
  if (e.shopGrowthReduce) return t('short.shopGrowth', { n: e.shopGrowthReduce });
  if (e.workspaceBonus) return t('short.workspace', { n: e.workspaceBonus });
  if (e.eduDropReduce) return t('short.eduDrop', { n: e.eduDropReduce });
  return '';
}

function buildTechEffectNode(tech) {
  const fragment = document.createDocumentFragment();
  fragment.append(t('tech.effectPrefix'));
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
    nameWrap.append(make('span', 'tech-step', t('tech.step', { step: mainlineStep(tech) })));
  } else {
    nameWrap.append(make('span', 'tech-step tech-step-side', t('tech.sideStep')));
  }
  nameWrap.append(make('h4', 'tech-name', tech.name));
  const costEl = make('span', 'tech-cost', tech.initial ? t('tech.initialCost') : `${formatAmount(getTechCost(state, tech, cfg), LANG)} Token`);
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
  const btnLabel = make('span', null, t('tech.research'));
  btn.append(btnLabel);
  foot.append(statusEl, btn);

  const stamp = make('span', 'stamp-done', tech.initial ? t('tech.stampStart') : t('tech.stampDone'));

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
    const oldNames = expired.map((item) => item.name).join(listSep);
    setText(eduNoteEl, t('tech.eduExpired', { names: oldNames }));
    return;
  }
  const drop = getResearchEduDrop(state, tech, cfg);
  if (drop > 0) {
    setText(eduNoteEl, t('tech.eduDrop', { drop }));
  } else {
    setText(eduNoteEl, t('tech.eduNoDrop'));
  }
}

function renderTechCard(entry) {
  const { tech, card, costEl, eduNoteEl, prereqEl, statusEl, btn, btnLabel, stamp } = entry;
  const status = getTechStatus(state, tech, cfg);

  setFlag(card, 'is-researched', status.researched);
  setFlag(card, 'is-ready', status.available && status.affordable);
  setFlag(card, 'is-short', status.available && !status.affordable);

  if (costEl) {
    setText(costEl, tech.initial ? t('tech.initialCost') : `${formatAmount(getTechCost(state, tech, cfg), LANG)} Token`);
  }
  setText(prereqEl, prereqText(tech));
  renderTechEduNote(tech, eduNoteEl);

  if (status.researched) {
    setText(statusEl, tech.initial ? t('tech.statusInitial') : t('tech.statusDone'));
    btn.hidden = true;
    setText(stamp, tech.initial ? t('tech.stampStart') : t('tech.stampDone'));
    return;
  }

  btn.hidden = false;
  if (status.affordable) {
    setText(statusEl, t('tech.statusReady'));
    setText(btnLabel, t('tech.research'));
    btn.classList.remove('is-short');
    btn.setAttribute('aria-disabled', 'false');
  } else {
    setText(statusEl, t('tech.statusShort'));
    setText(btnLabel, t('tech.research'));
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
  const unresearchedMain = mainTechs.filter((tech) => !state.researchedIds.includes(tech.id));
  // 时代跃迁后优先展示当前时代新开启的主线，未点满的旧时代主线在之后仍可继续
  const sameEraMain = unresearchedMain.filter((tech) => techEra(tech) === state.stage);
  const nextMain = sameEraMain[0] || unresearchedMain[0] || null;
  let prevMain = null;
  if (nextMain) {
    const idx = mainTechs.indexOf(nextMain);
    prevMain = mainTechs.slice(0, idx).reverse().find((tech) => state.researchedIds.includes(tech.id)) || null;
  } else {
    prevMain = mainTechs[mainTechs.length - 1];
  }

  if (!nextMain) {
    setText(researchNextEl, t('research.allDone'));
  } else {
    const status = getTechStatus(state, nextMain, cfg);
    if (status.available && status.affordable) {
      setText(researchNextEl, t('research.nextReady', { name: nextMain.name }));
    } else {
      setText(
        researchNextEl,
        t('research.nextCost', { name: nextMain.name, cost: formatAmount(getTechCost(state, nextMain, cfg), LANG) }),
      );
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
      make('span', 'frontier-progress', stage ? t('research.progress', { done: stageDone, total: stageMain.length }) : ''),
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
      chain.append(make('span', 'frontier-done', t('research.mainDone')));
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
  const name = info?.name || item.factor;
  if (effect.power) return t('shop.effectPower', { n: formatAmount(effect.power, LANG) });
  if (effect.workers) return t('shop.effectWorkers', { factor: item.factor, name, n: formatAmount(effect.workers, LANG) });
  if (effect.workspace) return t('shop.effectWorkspace', { n: formatAmount(effect.workspace, LANG) });
  if (effect.educationLevels) {
    return t('shop.effectEducation', { factor: item.factor, name, n: formatAmount(effect.educationLevels, LANG) });
  }
  if (effect.bPerLevel) return t('shop.effectOrganization', { factor: item.factor, name, n: formatAmount(effect.bPerLevel, LANG) });
  return t('shop.effectGeneric', { factor: item.factor });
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
  const effectEl = make('div', 'impact-effect', `${t('shop.impactPrefix')}${describeShopEffect(item)}`);
  const maxEffectText = describeFacilityMaxEffect(item);
  const maxEffectEl = maxEffectText ? make('div', 'impact-max', t('shop.maxEffect', { text: maxEffectText })) : null;
  const hintEl = make('div', 'impact-hint', t('shop.hintReady'));
  impact.append(effectEl);
  if (maxEffectEl) impact.append(maxEffectEl);
  impact.append(hintEl);

  const buyRow = make('div', 'shop-buy');
  const btn = make('button', 'pencil-btn buy-btn');
  btn.type = 'button';
  btn.dataset.action = 'buy';
  btn.dataset.id = item.id;
  const ctaEl = make('span', null, item.cta || t('shop.ctaDefault'));
  const costEl = make('span', 'buy-cost', '');
  btn.append(ctaEl, ' · ', costEl, ` ${t('unit.cash')}`);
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
  const countText = `${count}${capped ? ` / ${preview.maxLevel}` : ''}`;
  setText(ownedEl, t('shop.owned', { count: countText, unit: item.unit || t('unit.times') }));
  setText(costEl, formatAmount(preview.cost, LANG));

  if (Array.isArray(item.levels) && item.levels.length > 0) {
    const currentLevel = count > 0 ? item.levels[Math.min(count, item.levels.length) - 1] : null;
    const nextLevel = item.levels[count] || null;
    if (nextLevel && !preview.maxed) {
      setText(descEl, t('shop.levelNext', { level: count + 1, name: nextLevel.name, text: nextLevel.text }));
    } else if (currentLevel) {
      setText(descEl, t('shop.levelCurrent', { level: count, name: currentLevel.name, text: currentLevel.text }));
    }
    if (ctaEl) {
      if (preview.current && !preview.maxed && nextLevel) {
        setText(ctaEl, t('shop.upgradeTo', { level: count + 1, name: nextLevel.name }));
      } else {
        setText(ctaEl, item.cta || t('shop.ctaDefault'));
      }
    }
  } else {
    setText(descEl, item.description);
  }

  if (maxEffectEl) {
    const maxText = describeFacilityMaxEffect(item);
    setText(maxEffectEl, t(preview.maxed ? 'shop.maxEffectActive' : 'shop.maxEffect', { text: maxText }));
    setFlag(maxEffectEl, 'is-active', preview.maxed);
  }

  let hint = t('shop.hintReady');
  let hintOk = true;
  if (!preview.current) {
    hint = t('shop.hintRetired');
    hintOk = false;
  } else if (preview.obsolete) {
    hint = t('shop.hintObsolete');
    hintOk = false;
  } else if (preview.maxed) {
    hint = item.maxLevelEffect ? t('shop.hintMaxedEffect') : t('shop.hintMaxed');
    hintOk = false;
  } else if (!preview.cashOk) {
    hint = t('shop.hintNoCash');
    hintOk = false;
  } else if (preview.blockReason === 'workspace') {
    hint = t('shop.hintNoWorkspace');
    hintOk = false;
  } else if (preview.blockReason === 'tier') {
    hint = t('shop.hintTierCap');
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
const SHOP_FACTOR_RANK = { N: 0, Nmax: 1, E: 2, B: 3, PWR: 4 };
let shopOrderSig = '';

function sortShopCards() {
  const grid = shopTiersEl.querySelector('.shop-grid');
  if (!grid) return;
  const ranked = Array.from(shopEls.values()).map((entry) => {
    const preview = previewShopPurchase(state, entry.item.id, cfg);
    const isWelfare = entry.item.factor === 'B' && entry.item.tag === t('shop.tagWelfare');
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
  title.append(tier.name, ' ', make('small', null, t('shop.tierHead', { count: items.length })));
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
    const stateEl = make('span', 'tier-step-state', t('tier.locked'));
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
    setText(nameEl, locked ? t('mystery.tier') : tier.name);
    setText(stateEl, isCurrent ? t('tier.current') : isDone ? t('tier.passed') : t('tier.locked'));
  }

  const info = getTierUpgradeInfo(state, cfg);
  const { title, desc, req, btn } = tierUpgradeEls;
  if (info.maxed) {
    setText(title, t('tier.titleCurrent', { id: info.currentTier.id, name: info.currentTier.name }));
    setText(desc, t('tier.descMaxed', { n: info.currentTier.tierCapacity }));
    setText(req, '');
    btn.hidden = true;
    return;
  }

  const next = info.nextTier;
  const discountNote =
    info.tierDiscount > 0
      ? t('tier.discountNote', {
          pct: Math.round(info.tierDiscount * 100),
          cost: formatAmount(info.baseCost, LANG),
        })
      : '';
  setText(title, t('tier.titleNext', { id: next.id }));
  setText(
    desc,
    info.techMet
      ? t('tier.descReady')
      : t('tier.descMissing', { names: info.missingNames.join(listSep) }),
  );
  const costText = `${formatAmount(info.cost, LANG)}${discountNote}`;
  setText(req, info.techMet ? t('tier.reqReady', { cost: costText }) : t('tier.reqMissing', { cost: costText }));
  setFlag(req, 'is-met', info.techMet);
  btn.hidden = false;
  setText(btn, t('tier.upgradeBtn', { cost: formatAmount(info.cost, LANG) }));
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
      ? `<div class="scratch-side"><span class="scratch-side-label">${t('scratch.sideLabel')}</span>${sides
          .map((side) => `<span class="side-chip">${side.sideNote || side.name}</span>`)
          .join('')}</div>`
      : '';
    const times = t('scratch.mathTimes');
    scratchPanelEl.innerHTML = `
      <article class="scratch-card">
        <span class="card-tape" aria-hidden="true"></span>
        <header class="scratch-head">
          <div>
            <p class="scratch-kicker">${t('scratch.panelKicker')}</p>
            <h3 class="scratch-title">${scratch.title || latest.name}</h3>
          </div>
          <span class="scratch-stage">${stage ? `${stage.id} · ${stage.title}` : ''}</span>
        </header>
        <div class="scratch-visual">${renderScratchpad(scratch.template, scratch.data, LANG)}</div>
        <p class="scratch-caption">${scratch.caption || latest.description}</p>
        ${sideHtml}
        <div class="scratch-math">
          <div class="scratch-per">${t('scratch.mathPrefix')}<b data-sp="p"></b>${times}<b data-sp="e"></b>${times}<b data-sp="b"></b> = <b class="scratch-per-val" data-sp="per"></b>${t('scratch.mathUnit')}</div>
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
  const rates = computeRates(state, cfg);
  const per = f.P * f.E * f.B;
  const set = (selector, text) => setText(scratchPanelEl.querySelector(selector), text);
  set('[data-sp="p"]', formatFactor('P', f.P, LANG));
  set('[data-sp="e"]', formatFactor('E', f.E, LANG));
  set('[data-sp="b"]', formatFactor('B', f.B, LANG));
  set('[data-sp="per"]', per >= 1000 ? formatAmount(per, LANG) : per.toFixed(2));
  set(
    '[data-sp="note"]',
    t('scratch.perNote', {
      p: formatFactor('P', f.P, LANG),
      n: f.N,
      base: formatTps(f.tps, LANG),
      burden: formatFactor('M', rates.computeBurden, LANG),
      tps: formatTps(rates.effectiveTps, LANG),
    }),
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
      workerBenchEl.append(make('span', 'bench-empty', t('bench.empty')));
    } else {
      for (let i = 0; i < shown; i += 1) {
        const btn = make('button', 'worker-person');
        btn.type = 'button';
        btn.dataset.workerIndex = String(i);
        btn.style.setProperty('--tilt', `${((i % 5) - 2) * 1.4}deg`);
        btn.setAttribute('aria-label', t('bench.personAria', { n: i + 1 }));
        btn.setAttribute('aria-controls', 'scratch-panel');
        btn.setAttribute('aria-expanded', scratchOpen ? 'true' : 'false');
        btn.innerHTML = personSvg(i);
        workerBenchEl.append(btn);
      }
      if (workers > MAX_VISUAL_WORKERS) {
        workerBenchEl.append(make('span', 'bench-more', t('bench.more', { n: workers - MAX_VISUAL_WORKERS })));
      }
    }
    if (scratchOpen) updatePersonAria();
  } else if (workers > MAX_VISUAL_WORKERS) {
    setText(workerBenchEl.querySelector('.bench-more'), t('bench.more', { n: workers - MAX_VISUAL_WORKERS }));
  }

  if (workers === 0 && scratchOpen) closeScratchpad();

  setText(benchCountEl, t('bench.count', { workers, nmax: cap.nmax }));
  benchCountEl.title = t('bench.countTitle', { tier: cap.tierCap, workspace: cap.workspaceCapacity });
  setText(benchTierChipEl, t('bench.tierChip', { id: cap.tier.id, name: cap.tier.name, cap: cap.tierCap }));
  setText(nmxNoteEl, t('bench.nmaxNote', { tier: cap.tierCap, workspace: cap.workspaceCapacity, nmax: cap.nmax }));
  setText(miniEls.nmax, String(cap.nmax));

  if (workers === 0) {
    benchWarningEl.hidden = true;
    setText(benchHintEl, t('bench.hintEmpty'));
  } else {
    setText(benchHintEl, hoverQuery.matches ? t('bench.hintHover') : t('bench.hintTap'));
    if (cap.full) {
      benchWarningEl.hidden = false;
      setText(benchWarningEl, t('bench.warningFull', { workers, nmax: cap.nmax }));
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
  if (!ts) return t('time.justNow');
  const d = new Date(ts);
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const time = `${hh}:${mm}`;
  if (d.toDateString() === now.toDateString()) return t('time.today', { time });
  const date =
    LANG === 'zh'
      ? `${d.getMonth() + 1} 月 ${d.getDate()} 日`
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return t('time.date', { date, time });
}

function saveSummary(entry) {
  const st = entry.state;
  const cap = computeCapacity(st, cfg);
  if (!st.firstHandsClaimed) {
    return {
      line: t('save.summaryNotClaimed', { tier: `${cap.tier.id} ${cap.tier.name}` }),
      sub: t('save.summaryNotClaimedSub'),
    };
  }
  const factors = computeFactors(st, cfg);
  const rates = computeRates(st, cfg);
  const mainTotal = cfg.technologies.filter((tech) => tech.kind === 'main').length;
  const mainDone = cfg.technologies.filter((tech) => tech.kind === 'main' && st.researchedIds.includes(tech.id)).length;
  const where = st.stage >= 1 ? t('save.summaryStageDone') : `${cap.tier.id} ${cap.tier.name}`;
  const line = t('save.summaryLine', {
    where,
    done: mainDone,
    total: mainTotal,
    n: factors.N,
    nmax: cap.nmax,
    tps: formatTps(rates.effectiveTps, LANG),
  });
  const sub = `P ${formatFactor('P', factors.P, LANG)} · E ${formatFactor('E', factors.E, LANG)} · B ${formatFactor('B', factors.B, LANG)}`;
  return { line, sub };
}

function updateDraftChip() {
  const entry = getActiveSave(library);
  const name = entry ? entry.name : t('save.fallbackName');
  setText(draftChipEl, name);
  draftChipEl.title = t('topbar.draftTitle', { name });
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
    if (active) top.append(make('span', 'save-badge', t('save.active')));

    const summary = saveSummary(entry);
    const summaryEl = make('p', 'save-summary', summary.line);
    const subEl = make('p', 'save-sub', summary.sub);
    const metaEl = make('p', 'save-meta', t('save.lastSaved', { time: formatSavedAt(entry.updatedAt) }));

    const actions = make('div', 'save-actions');
    if (!active) {
      const switchBtn = make('button', 'mini-btn save-btn save-switch', t('save.switch'));
      switchBtn.type = 'button';
      switchBtn.dataset.saveAction = 'switch';
      switchBtn.dataset.saveId = entry.id;
      actions.append(switchBtn);
    }
    const renameBtn = make('button', 'mini-btn save-btn', t('save.rename'));
    renameBtn.type = 'button';
    renameBtn.dataset.saveAction = 'rename';
    renameBtn.dataset.saveId = entry.id;
    const deleteBtn = make('button', 'mini-btn save-btn danger', t('save.delete'));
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
  input.setAttribute('aria-label', t('save.nameInputAria'));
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
        showToast(t('toast.renamed', { name: renamed.name }), 'ok');
      } else {
        showToast(t('toast.nameEmpty'), 'error');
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
  showToast(t('toast.switched', { name: target.name }), 'ok');
}

function doCreateSave() {
  flushActiveSave();
  const entry = addSave(library, cfg, Date.now(), defaultSaveName(library.nextSeq));
  library.activeId = entry.id;
  state = entry.state;
  syncDerived(state, cfg);
  resetUiForStateChange();
  saveState('new-save');
  renderAll();
  setView('bench');
  showToast(t('toast.created', { name: entry.name }), 'ok');
}

function askDeleteSave(id) {
  const entry = findSave(library, id);
  if (!entry) return;
  const isLast = library.saves.length === 1;
  openConfirm({
    title: t('confirm.deleteTitle', { name: entry.name }),
    desc: isLast ? t('confirm.deleteLastDesc') : t('confirm.deleteDesc'),
    confirmLabel: t('confirm.deleteBtn'),
    onConfirm: () => {
      const wasActive = library.activeId === id;
      const result = removeSave(library, id, cfg, Date.now(), defaultSaveName);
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
      showToast(t('toast.deleted', { name: entry.name }), 'ok');
    },
  });
}

const IMPORT_ERROR_KEYS = {
  'invalid-json': 'import.error.invalidJson',
  'unsupported-format': 'import.error.unsupportedFormat',
  'unsupported-version': 'import.error.unsupportedVersion',
  empty: 'import.error.empty',
  'no-valid-saves': 'import.error.noValidSaves',
  'invalid-format': 'import.error.invalidFormat',
};

function exportNotebook() {
  flushActiveSave();
  const raw = exportLibrary(library, Date.now());
  const blob = new Blob([raw], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const link = document.createElement('a');
  link.href = url;
  link.download = `tokenize-notebook-${stamp}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  showToast(t('toast.exported'), 'ok');
}

async function handleImportFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    flushActiveSave();
    const result = importLibrary(library, text, cfg, Date.now(), defaultSaveName);
    if (!result.ok) {
      showToast(t(IMPORT_ERROR_KEYS[result.code] || 'import.error.unknown'), 'error');
      return;
    }
    saveState('import');
    renderNotebook();
    showToast(t('toast.imported', { count: result.added.length }), 'ok');
  } catch {
    showToast(t('import.error.read'), 'error');
  } finally {
    importFileEl.value = '';
  }
}

function askResetCurrentDraft() {
  const entry = getActiveSave(library);
  openConfirm({
    title: t('confirm.resetTitle', { name: entry.name }),
    desc: t('confirm.resetDesc'),
    confirmLabel: t('confirm.resetBtn'),
    onConfirm: () => {
      state = createInitialState(cfg);
      syncDerived(state, cfg);
      resetUiForStateChange();
      saveState('reset');
      renderAll();
      renderNotebook();
      setView('bench');
      showToast(t('toast.reset'), 'ok');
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
  if (!result) return t('error.failed');
  if (result.resource === 'cash') return t('error.cash', { n: formatAmount(result.shortfall, LANG) });
  if (result.resource === 'tokens') return t('error.tokens', { n: formatAmount(result.shortfall, LANG) });
  if (result.resource === 'workspace') return t('error.workspace', { n: formatAmount(result.shortfall, LANG) });
  if (result.resource === 'tier') return t('error.tier');
  if (result.eraLocked) return t('error.eraLocked');
  if (result.tierLocked) return t('error.tierLocked');
  if (result.maxed) return t('error.maxed');
  if (result.obsolete) return t('error.obsolete');
  if (result.locked) return t('error.locked');
  if (result.retired) return t('error.retired');
  if (result.missingPrerequisites) return t('error.prereq');
  if (result.missingTechs) return t('error.missingTechs');
  if (result.code === 'already-claimed') return t('error.alreadyClaimed');
  if (result.code === 'already-researched') return t('error.alreadyResearched');
  if (result.code === 'no-tech') return t('error.noTech');
  if (result.code === 'no-item') return t('error.noItem');
  if (result.code === 'max-tier') return t('error.maxTier');
  if (result.code === 'bad-ratio') return t('error.badRatio');
  if (result.code === 'bad-speed') return t('error.badSpeed');
  return t('error.failed');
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

  for (const key of FACTOR_KEYS) setText(factorValEls[key], formatFactor(key, factors[key], LANG));
  setText(modelBurdenValEl, formatFactor('M', rates.computeBurden, LANG));
  setText(tpsBigEl, formatTps(rates.effectiveTps, LANG));
  setText(flowTpsEl, formatTps(rates.effectiveTps, LANG));
  setText(miniEls.n, formatFactor('N', factors.N, LANG));
  setText(miniEls.p, formatFactor('P', factors.P, LANG));
  setText(miniEls.e, formatFactor('E', factors.E, LANG));
  setText(miniEls.b, formatFactor('B', factors.B, LANG));
  setText(miniEls.m, formatFactor('M', rates.computeBurden, LANG));
  setText(miniEls.tps, formatTps(rates.effectiveTps, LANG));
  if (rates.model) {
    setText(modelNameEl, rates.model.name);
    modelNameEl.title = rates.model.params || '';
    setText(
      modelMetaEl,
      t('model.meta', {
        burden: rates.model.computeBurden,
        price: formatAmount(rates.model.tokenPrice, LANG),
      }),
    );
  }
  if (powerNoteEl) {
    const power = rates.power;
    if (power && power.active) {
      powerNoteEl.hidden = false;
      const status = power.ratedPower <= 0 ? t('power.none') : power.limited ? t('power.limited') : t('power.enough');
      setText(
        powerNoteEl,
        `${t('power.note', {
          rated: formatAmount(power.ratedPower, LANG),
          output: formatAmount(power.outputFactor, LANG),
          efficiency: formatAmount(power.efficiency, LANG),
          capacity: formatAmount(power.capacity, LANG),
          base: formatAmount(power.baseCompute, LANG),
        })} · ${status}`,
      );
    } else {
      powerNoteEl.hidden = true;
    }
  }
  const perSec = t('unit.perSec');

  setText(tokensValEl, formatAmount(state.tokens, LANG));
  setText(tokensKeepRateEl, `+${formatAmount(rates.keepRate, LANG)} ${perSec}`);
  setText(totalTokensEl, formatAmount(state.totalTokens, LANG));
  setText(cashValEl, formatAmount(state.cash, LANG));
  setText(cashIncomeRateEl, `+${formatAmount(rates.incomeRate, LANG)} ${perSec}`);
  setText(totalCashEl, formatAmount(state.totalCash, LANG));
  setText(miniEls.tokens, formatAmount(state.tokens, LANG));
  setText(miniEls.cash, formatAmount(state.cash, LANG));
  setText(miniEls.keep, `+${formatAmount(rates.keepRate, LANG)}${perSec}`);
  setText(miniEls.income, `+${formatAmount(rates.incomeRate, LANG)}${perSec}`);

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
  setText(sellRateEl, `+${formatAmount(rates.incomeRate, LANG)} ${perSec}`);
  setText(keepRateEl, `+${formatAmount(rates.keepRate, LANG)} ${perSec}`);
  setText(sliderReadoutEl, t('flow.readout', { keep: keepPct, sell: sellPct }));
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
    state.stage >= 1
      ? t('stage.labelDone', { stage: stage0.label, nextLabel: nextStage.label, nextName: nextStage.name })
      : t('stage.labelCurrent', { label: stage0.label, name: stage0.name }),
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
  rulerHead.append(make('h3', null, t('journey.rulerTitle')), readoutEl);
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
  const flagEl = make('span', 'jruler-flag', t('journey.now'));
  bar.append(markerEl, flagEl);
  inner.prepend(bar);
  rulerCard.append(rulerHead, inner);

  const mini = make('div', 'jruler-mini');
  mini.append(make('span', 'jruler-mini-label', t('journey.tiersLabel')));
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
  techHead.append(make('h3', null, t('journey.techTitle')), make('span', 'journey-head-note', t('journey.techNote')));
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
      const multEl = make('span', 'jnode-mult', tech.initial ? t('journey.start') : `P ×${tech.effect?.pMultiplier ?? 1}`);
      node.append(make('span', 'jnode-step', t('journey.stepN', { n: idx + 1 })), nameEl, multEl);
      chain.append(node);
      journeyEls.techNodes.set(tech.id, { node, tech, kind: 'main', nameEl, multEl, realTitle: tech.description });
    });
    block.append(chain, make('div', 'jscale'));

    if (sideTechs.length) {
      const sides = make('div', 'jsides');
      sides.append(make('span', 'jsides-label', t('journey.sideLabel')));
      for (const tech of sideTechs) {
        const side = make('div', 'jside');
        side.dataset.techId = tech.id;
        const anchor = findTech(cfg, tech.prerequisites[0]);
        const realTitle = `${tech.description}${anchor ? t('journey.anchor', { name: anchor.name }) : ''}`;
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
  tierHead.append(make('h3', null, t('journey.tierTitle')), make('span', 'journey-head-note', t('journey.tierNote')));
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
      row.title = maxEffectText
        ? t('journey.maxEffectRow', { desc: item.description, effect: maxEffectText })
        : item.description;
      const main = make('div', 'jitem-main');
      const itemEffectText = maxEffectText
        ? `${describeShopEffect(item)}${t('journey.itemMaxSuffix', { effect: maxEffectText })}`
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
    t('journey.summaryMain', { done: mainDone, total: mainTechs.length }),
    t('journey.summarySide', { done: sideDone, total: sideTechs.length }),
    `${cap.tier.id} ${cap.tier.name}`,
    state.stage >= 1 ? t('journey.stageDone') : t('journey.stageInProgress'),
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
    setText(ruler.flag, mainDone >= ruler.mainTotal ? t('journey.allDone') : t('journey.stepFlag', { n: mainDone + 1 }));
    setText(ruler.readout, t('journey.rulerReadout', { done: mainDone, total: ruler.mainTotal }));
    for (const { stage, tag } of ruler.stageTags) {
      const mts = cfg.technologies.filter((tech) => tech.stage === stage.id && tech.kind === 'main');
      const md = stageMainDone.get(stage.id) || 0;
      const started = md > 0 || stage.id === activeStageId;
      setFlag(tag, 'is-done', md === mts.length);
      setText(tag, started ? `${stage.id}${md === mts.length ? ' ✓' : ''}` : `${stage.id} ？`);
      tag.title = started ? `${stage.id} ${stage.title}` : t('journey.stageLockedBlurb');
    }
    for (const { tier, dot } of ruler.dotEls) {
      setFlag(dot, 'is-past', tier.tier < state.socialTier);
      setFlag(dot, 'is-current', tier.tier === state.socialTier);
      setFlag(dot, 'is-locked', tier.tier > state.socialTier);
      setText(dot, tier.tier <= state.socialTier ? tier.id : '?');
    }
    setText(
      ruler.miniText,
      t('journey.tierLine', {
        id: cap.tier.id,
        name: cap.tier.name,
        passed: state.socialTier - 1,
        total: cfg.socialTiers.length,
        current: state.socialTier,
      }),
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
      setText(nameEl, kind === 'side' ? t('journey.lockedSide') : t('journey.lockedMain'));
      if (multEl) setText(multEl, t('journey.lockedSide'));
      if (metaEl) setText(metaEl, '');
      node.classList.remove('is-clickable');
      node.removeAttribute('role');
      node.removeAttribute('tabindex');
      node.title = t('journey.lockedTitle');
    } else {
      setText(nameEl, tech.name);
      if (multEl) setText(multEl, tech.initial ? t('journey.start') : `P ×${tech.effect?.pMultiplier ?? 1}`);
      if (metaEl) {
        const sideEffect = shortTechEffect(tech);
        setText(metaEl, `P ×${tech.effect?.pMultiplier ?? 1}${sideEffect ? ` · ${sideEffect}` : ''}`);
      }
      node.classList.add('is-clickable');
      node.setAttribute('role', 'button');
      node.tabIndex = 0;
      node.title = kind === 'main' ? t('journey.clickMain', { title: realTitle }) : t('journey.clickSide', { title: realTitle });
    }
  }

  for (const { stage, block, progEl, mainTechs: mts, sideTechs: sts, titleEl, blurbEl } of journeyEls.stages.values()) {
    const md = stageMainDone.get(stage.id) || 0;
    const sd = sts.filter((tech) => state.researchedIds.includes(tech.id)).length;
    const started = md > 0 || stage.id === activeStageId;
    setText(
      progEl,
      t('journey.stageProgress', { done: md, total: mts.length }) +
        (sts.length ? t('journey.stageSideProgress', { done: sd, total: sts.length }) : ''),
    );
    setFlag(block, 'is-complete', md === mts.length && sd === sts.length);
    setFlag(block, 'is-active', md < mts.length && md > 0);
    setFlag(block, 'is-unstarted', !started);
    setText(titleEl, started ? stage.title : t('journey.unstartedTitle'));
    setText(blurbEl, started ? stage.blurb : t('journey.stageLockedBlurb'));
  }

  for (const { card, stampEl, tier, titleEl, blurbEl, listEl } of journeyEls.tiers.values()) {
    const past = tier.tier < state.socialTier;
    const current = tier.tier === state.socialTier;
    const locked = tier.tier > state.socialTier;
    setFlag(card, 'is-past', past);
    setFlag(card, 'is-current', current);
    setFlag(card, 'is-locked', locked);
    setText(stampEl, current ? t('tier.current') : past ? t('tier.passed') : t('tier.notReached'));
    setText(titleEl, locked ? t('mystery.tier') : tier.name);
    setText(blurbEl, locked ? t('journey.tierLockedBlurb') : tier.blurb);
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
    let label = t('journey.itemNone');
    if (count > 0) {
      label = t('journey.itemOwned', {
        count,
        max: Number.isFinite(item.maxLevel) ? `/${item.maxLevel}` : '',
      });
      if (Array.isArray(item.levels) && item.levels[count - 1]) {
        label += ` · ${item.levels[count - 1].name}`;
      }
      if (obsolete) label += t('journey.itemExpired');
      else if (past) label += t('journey.itemRetired');
      else if (maxed) label += t('journey.itemMaxed');
    } else if (past) {
      label = t('journey.itemNotOwnedThen');
    }
    setText(ownedEl, label);
  }
}

// ---------- 可折叠数值公式树 ----------

let formulaTreeOpen = false;
const formulaTreeExpanded = new Set();

function formatTreeNodeValue(node) {
  switch (node.format) {
    case 'tps':
      return formatTps(node.value, LANG);
    case 'amount':
      return formatAmount(node.value, LANG);
    case 'percent':
      return `${Math.round(node.value * 100)}%`;
    case 'number':
      return String(Math.round(node.value));
    case 'factor':
      return formatFactor('P', node.value, LANG);
    default:
      return formatAmount(node.value, LANG);
  }
}

function renderFormulaTreeNode(node, path = '') {
  const key = path ? `${path}.${node.id}` : node.id;
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const expanded = formulaTreeExpanded.has(key);
  const label = t(node.labelKey, node.detailParams);
  const wrap = make('div', `ft-node${node.isBottleneck ? ' is-bottleneck' : ''}`);
  wrap.dataset.nodeId = key;

  const row = make('div', 'ft-row');
  if (hasChildren) {
    const btn = make('button', 'ft-toggle', expanded ? '▾' : '▸');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.setAttribute('aria-controls', `ft-children-${key.replace(/\./g, '-')}`);
    btn.setAttribute('aria-label', t('formulaTree.toggleAria', { label }));
    btn.addEventListener('click', () => {
      if (formulaTreeExpanded.has(key)) formulaTreeExpanded.delete(key);
      else formulaTreeExpanded.add(key);
      renderFormulaTree();
    });
    row.append(btn);
  } else {
    row.append(make('span', 'ft-spacer', ''));
  }
  row.append(make('span', 'ft-label', label));
  if (hasChildren) {
    const opText = node.op === 'min' ? 'min' : node.op === 'div' ? '÷' : node.op === 'mul' ? '×' : '=';
    row.append(make('span', 'ft-op', opText));
  }
  if (node.isBottleneck) row.append(make('span', 'ft-bottleneck-badge', t('formulaTree.bottleneckBadge')));
  row.append(make('span', 'ft-value', formatTreeNodeValue(node)));
  wrap.append(row);
  if (node.hintKey) wrap.append(make('p', 'ft-hint', t(node.hintKey)));
  if (hasChildren) {
    const childrenWrap = make('div', 'ft-children');
    childrenWrap.id = `ft-children-${key.replace(/\./g, '-')}`;
    childrenWrap.hidden = !expanded;
    childrenWrap.dataset.op = node.op || 'mul';
    for (const child of node.children) childrenWrap.append(renderFormulaTreeNode(child, key));
    wrap.append(childrenWrap);
  }
  return wrap;
}

function renderFormulaTree() {
  if (!formulaTreeEl || !formulaTreeToggleEl) return;
  formulaTreeEl.hidden = !formulaTreeOpen;
  formulaTreeToggleEl.setAttribute('aria-expanded', formulaTreeOpen ? 'true' : 'false');
  setText(formulaTreeToggleEl, t(formulaTreeOpen ? 'formulaTree.hide' : 'formulaTree.show'));
  if (!formulaTreeOpen) return;
  const tree = buildFormulaTree(state, cfg);
  formulaTreeEl.textContent = '';
  const roots = make('div', 'ft-roots');
  for (const root of tree.roots) roots.append(renderFormulaTreeNode(root));
  formulaTreeEl.append(roots);
}

function renderCards() {
  renderFormulaTree();
  renderResearchMeta();
  for (const entry of techEls.values()) renderTechCard(entry);

  buildShopTiers();
  for (const entry of shopEls.values()) renderShopCard(entry);
  renderTierTrack();
  renderShopVisibility();
  sortShopCards();
  if (activeView === 'notes') renderNotes();
  if (activeView === 'journey') renderJourney();
}

// ---------- 发现札记与事件反馈 ----------

function buildNoteCard(note, discovered) {
  const card = make(
    'article',
    `note-card${discovered ? ' is-found' : ' is-locked'}${note.key ? ' is-key' : ''}`,
  );
  card.dataset.noteId = note.id;
  const head = make('div', 'note-head');
  head.append(make('h4', 'note-title', discovered ? note.title : t('notes.lockedTitle')));
  if (note.key) head.append(make('span', 'note-key-badge', t('notes.keyBadge')));
  card.append(head);
  card.append(make('p', 'note-text', discovered ? note.text : t('notes.lockedHint')));
  return card;
}

function discoveredNotes(noteIds) {
  const ids = Array.isArray(noteIds) ? noteIds : [];
  return ids.map((id) => noteById.get(id)).filter(Boolean);
}

function renderNotes() {
  if (!notesProgressEl || !notesListEl) return;
  notesProgressEl.textContent = '';
  notesListEl.textContent = '';
  const allNotes = cfg.discoveryNotes || [];
  if (allNotes.length === 0) {
    notesProgressEl.append(make('p', 'notes-empty', t('notes.empty')));
    return;
  }
  const progress = getNotebookProgress(state, cfg);
  notesProgressEl.append(
    make('span', 'goal-chip', t('notes.progress', { found: progress.found, total: progress.total })),
  );
  notesProgressEl.append(
    make('span', 'goal-chip', t('notes.keyProgress', { found: progress.keyFound, total: progress.keyTotal })),
  );
  if (progress.keyComplete) {
    notesProgressEl.append(make('span', 'goal-chip notes-complete-chip', t('notes.keyComplete')));
  }

  const eras = [...new Set(allNotes.map((note) => note.era ?? 0))];
  for (const era of eras) {
    const stage = cfg.stages.find((entry) => entry.id === era);
    const group = make('section', 'note-group');
    group.append(
      make(
        'h3',
        'note-group-title',
        stage ? t('stage.labelCurrent', { label: stage.label, name: stage.name }) : String(era),
      ),
    );
    const grid = make('div', 'note-grid');
    for (const note of allNotes.filter((entry) => (entry.era ?? 0) === era)) {
      grid.append(buildNoteCard(note, state.discoveredNoteIds.includes(note.id)));
    }
    group.append(grid);
    notesListEl.append(group);
  }
}

function openDiscoveryModal(noteIds) {
  const notes = discoveredNotes(noteIds);
  if (!notes.length) return;
  discoveryBodyEl.textContent = '';
  const grid = make('div', 'note-grid note-grid-modal');
  for (const note of notes) grid.append(buildNoteCard(note, true));
  discoveryBodyEl.append(grid);
  discoveryLayer.hidden = false;
  discoveryOkBtn.focus();
}

function closeDiscoveryModal() {
  if (discoveryLayer.hidden) return;
  discoveryLayer.hidden = true;
}

function openContractModal(records) {
  const valid = (records || []).filter((record) => record && record.contract);
  if (!valid.length) return;
  contractBodyEl.textContent = '';
  for (const record of valid) {
    const card = make('article', 'contract-card');
    card.append(make('h4', 'contract-card-title', record.contract.title));
    card.append(make('p', 'contract-card-text', record.contract.text));
    if (record.model) {
      card.append(
        make(
          'p',
          'contract-card-model',
          t('contract.modelInfo', {
            name: record.model.name,
            params: record.model.params || '',
            burden: record.model.computeBurden,
            price: formatAmount(record.model.tokenPrice, LANG),
          }),
        ),
      );
    }
    contractBodyEl.append(card);
  }
  contractLayer.hidden = false;
  contractOkBtn.focus();
}

function closeContractModal() {
  if (contractLayer.hidden) return;
  contractLayer.hidden = true;
}

function showContractFeedback(contracts) {
  if (!Array.isArray(contracts) || contracts.length === 0) return;
  openContractModal(contracts);
}

function openTransitionModal(records) {
  const valid = (records || []).filter((record) => record && record.transition);
  if (!valid.length) return;
  transitionBodyEl.textContent = '';
  for (const record of valid) {
    const card = make('article', 'contract-card transition-card');
    card.append(make('h4', 'contract-card-title', record.transition.title));
    card.append(make('p', 'contract-card-text', record.transition.text));
    transitionBodyEl.append(card);
  }
  transitionLayer.hidden = false;
  transitionOkBtn.focus();
}

function closeTransitionModal() {
  if (transitionLayer.hidden) return;
  transitionLayer.hidden = true;
}

function showTransitionFeedback(transitions) {
  if (!Array.isArray(transitions) || transitions.length === 0) return;
  openTransitionModal(transitions);
}

// 有工作内容弹窗时把新札记嵌进弹窗正文；否则单独弹出发现札记弹窗。
function showDiscoveryFeedback(noteIds, container = null) {
  const notes = discoveredNotes(noteIds);
  if (!notes.length) return;
  if (container) {
    const block = make('section', 'discovery-inline');
    block.append(make('h4', 'discovery-inline-title', t('discovery.inlineTitle')));
    for (const note of notes) block.append(buildNoteCard(note, true));
    container.append(block);
    return;
  }
  openDiscoveryModal(noteIds);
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
    setText(shopHistoryToggleEl, t(showGoneShop ? 'shop.historyHide' : 'shop.historyShow', { n: gone }));
  }
  if (shopEmptyEl) {
    shopEmptyEl.hidden = visible !== 0;
    setText(shopEmptyEl, t('shop.empty'));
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
        ? t('notebook.localStatusSaved', { time: formatSavedAt(lastSavedAt) })
        : t('notebook.localStatus'),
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

function openConfirm({ title, desc, confirmLabel = t('reset.confirm'), onConfirm }) {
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
  closeDiscoveryModal();
  closeContractModal();
  closeTransitionModal();
  lastScratchKey = '';
  renderedPersons = -1;
  lastBench = { n: -1, nmax: -1 };
  wasComplete = state.stage >= 1;
}

// ---------- 工作内容弹窗（主科技研究完成 / 来时路回看） ----------

function buildResearchDetail(result) {
  if (!result) return '';
  if (result.tech?.completesStage) {
    return t(techEra(result.tech) >= 1 ? 'work.detailStage1Done' : 'work.detailStageDone');
  }
  const { before, after } = result;
  const parts = [
    t('work.detailP', {
      before: formatFactor('P', before.P, LANG),
      after: formatFactor('P', after.P, LANG),
    }),
  ];
  if (result.educationExpired) {
    const names = (result.expiredEducationIds || [])
      .map((id) => cfg.shopItems.find((item) => item.id === id)?.name || id)
      .join(listSep);
    if ((result.educationBefore || 0) > 0) {
      parts.push(
        t('work.detailExpiredWithEdu', {
          names,
          before: result.educationBefore,
          after: formatFactor('E', after.E, LANG),
        }),
      );
    } else {
      parts.push(t('work.detailExpiredNoEdu', { names }));
    }
  } else if (after.E < before.E - 1e-9) {
    parts.push(
      t('work.detailEduDrop', {
        before: formatFactor('E', before.E, LANG),
        after: formatFactor('E', after.E, LANG),
      }),
    );
  }
  return parts.join(t('work.detailSep'));
}

function openWorkModal(tech, { mode = 'journey', result = null } = {}) {
  const stage = cfg.subStages.find((entry) => entry.id === tech.stage);
  const stageLabel = stage ? `${stage.id} ${stage.title}` : '';
  workBodyEl.textContent = '';

  if (tech.kind === 'main' && tech.scratchpad) {
    const scratch = tech.scratchpad;
    const step = mainlineStep(tech);
    const researched = state.researchedIds.includes(tech.id);
    let kicker = t('work.kickerNext', { step });
    if (mode === 'researched') kicker = t('work.kickerDone', { step });
    else if (researched) kicker = t('work.kickerJourney', { step });
    setText(workKickerEl, kicker);
    setText(workTitleEl, scratch.title || tech.name);
    const meta = make('p', 'work-meta', `${tech.name}${stageLabel ? ` · ${stageLabel}` : ''}`);
    const visual = make('div', 'work-visual');
    visual.innerHTML = renderScratchpad(scratch.template, scratch.data, LANG);
    const caption = make('p', 'work-caption', scratch.caption || tech.description);
    const effects = describeTechEffects(tech);
    workBodyEl.append(meta, visual, caption);
    const detail = buildResearchDetail(result);
    if (detail) workBodyEl.append(make('p', 'work-detail', detail));
    if (effects.length) workBodyEl.append(make('p', 'work-meta', `${t('work.effectPrefix')}${effects.join(' · ')}`));
    showDiscoveryFeedback(result?.newNotes, workBodyEl);
  } else {
    setText(
      workKickerEl,
      stageLabel ? t('work.kickerSideWithStage', { stage: stageLabel }) : t('work.kickerSide', { stage: '' }),
    );
    setText(workTitleEl, tech.name);
    workBodyEl.append(make('p', 'work-caption', tech.description));
    const effects = describeTechEffects(tech);
    const extra = effects.filter((part) => !part.startsWith('P ×'));
    if (extra.length) workBodyEl.append(make('p', 'work-meta', `${t('work.effectPrefix')}${extra.join(' · ')}`));
    else if (effects.length) workBodyEl.append(make('p', 'work-meta', `${t('work.effectPrefix')}${effects.join(' · ')}`));
    if (tech.sideNote) workBodyEl.append(make('p', 'work-meta', t('work.sideHelper', { note: tech.sideNote })));
  }

  workLayer.hidden = false;
  workOkBtn.focus();
}

function closeWorkModal() {
  if (workLayer.hidden) return;
  workLayer.hidden = true;
}

function openTierModal(tier, newNotes = []) {
  workBodyEl.textContent = '';
  setText(workKickerEl, t('work.tierKicker', { id: tier.id }));
  setText(workTitleEl, tier.name);
  const visual = make('div', 'work-visual');
  visual.innerHTML = renderTierScene(tier.scene, LANG);
  const story = make('p', 'work-caption', tier.story || tier.blurb);
  const items = cfg.shopItems.filter((item) => item.tier === tier.tier).map((item) => item.name);
  const meta = make('p', 'work-meta', t('work.tierMeta', { cap: tier.tierCapacity, items: items.join(listSep) }));
  workBodyEl.append(visual, story, meta);
  showDiscoveryFeedback(newNotes, workBodyEl);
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
  showToast(t('toast.claimed'), 'ok');
  saveState('claim');
  showDiscoveryFeedback(result.newNotes);
  showContractFeedback(result.newContracts);
  showTransitionFeedback(result.newTransitions);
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
    openWorkModal(result.tech, { mode: 'researched', result });
  } else {
    showToast(t('toast.researched', { name: result.tech.name }), 'ok');
    showDiscoveryFeedback(result.newNotes);
  }
  showContractFeedback(result.newContracts);
  showTransitionFeedback(result.newTransitions);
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
  if (Array.isArray(result.item.levels)) showToast(t('toast.levelUp', { name: result.item.name, level: count }), 'ok');
  else showToast(t('toast.bought', { name: result.item.name }), 'ok');
  saveState(`buy:${result.item.id}`);
  showDiscoveryFeedback(result.newNotes);
  showContractFeedback(result.newContracts);
  showTransitionFeedback(result.newTransitions);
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
  openTierModal(result.tier, result.newNotes);
  showContractFeedback(result.newContracts);
  showTransitionFeedback(result.newTransitions);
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
  let message = t('toast.ratio', { sell: pct, keep: keepPct });
  if (sellEfficiency > 1 + 1e-9) message += t('toast.ratioCashBonus', { pct: Math.round((sellEfficiency - 1) * 100) });
  else if (keepEfficiency > 1 + 1e-9) message += t('toast.ratioTokenBonus', { pct: Math.round((keepEfficiency - 1) * 100) });
  showToast(message, 'ok');
}

function applySpeed(speed) {
  const result = setSpeed(state, speed, cfg);
  renderAll();
  if (result.ok) {
    showToast(t('toast.speed', { speed }), 'ok');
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
  // 带新的查询参数打开页面，确保拿到新的 index.html 和带版本号的脚本 / 样式
  const url = new URL(location.href);
  url.searchParams.set('_v', String(Date.now()));
  location.href = url.toString();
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
exportBtn.addEventListener('click', exportNotebook);
importBtn.addEventListener('click', () => importFileEl.click());
importFileEl.addEventListener('change', () => {
  const file = importFileEl.files && importFileEl.files[0];
  if (file) handleImportFile(file);
});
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

function switchLanguage() {
  saveState();
  const next = LANG === 'zh' ? 'en' : 'zh';
  setLang(next);
  // 地址里已有 ?lang= 时同步改成目标语言，避免刷新后被旧参数覆盖
  const url = new URL(location.href);
  url.searchParams.set('lang', next);
  location.href = url.toString();
}

formulaTreeToggleEl.addEventListener('click', () => {
  formulaTreeOpen = !formulaTreeOpen;
  renderFormulaTree();
});

langBtn.addEventListener('click', switchLanguage);
if (claimLangBtn) claimLangBtn.addEventListener('click', switchLanguage);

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
discoveryCloseBtn.addEventListener('click', closeDiscoveryModal);
discoveryOkBtn.addEventListener('click', closeDiscoveryModal);
discoveryLayer.addEventListener('click', (event) => {
  if (event.target === discoveryLayer) closeDiscoveryModal();
});
contractCloseBtn.addEventListener('click', closeContractModal);
contractOkBtn.addEventListener('click', closeContractModal);
contractLayer.addEventListener('click', (event) => {
  if (event.target === contractLayer) closeContractModal();
});
transitionCloseBtn.addEventListener('click', closeTransitionModal);
transitionOkBtn.addEventListener('click', closeTransitionModal);
transitionLayer.addEventListener('click', (event) => {
  if (event.target === transitionLayer) closeTransitionModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!transitionLayer.hidden) closeTransitionModal();
  else if (!contractLayer.hidden) closeContractModal();
  else if (!discoveryLayer.hidden) closeDiscoveryModal();
  else if (!workLayer.hidden) closeWorkModal();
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

applyStaticTranslations(LANG);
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
