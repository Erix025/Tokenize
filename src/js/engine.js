// 游戏规则与数值计算。这里不碰 DOM，所有函数只操作普通对象，方便单测。
import { DEFAULT_CONFIG } from '../content/index.js';
import { formatAmount, formatFactor } from './format.js';

const FORMULA_FACTORS = ['N', 'P', 'E', 'B'];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function ok(message, extra = {}) {
  return { ok: true, message, ...extra };
}

function fail(message, extra = {}) {
  return { ok: false, message, ...extra };
}

export function findTech(cfg, id) {
  return cfg.technologies.find((tech) => tech.id === id) || null;
}

export function findShopItem(cfg, id) {
  return cfg.shopItems.find((item) => item.id === id) || null;
}

export function findSocialTier(cfg, tier) {
  return cfg.socialTiers.find((entry) => entry.tier === tier) || null;
}

export function findSubStage(cfg, id) {
  return cfg.subStages.find((entry) => entry.id === id) || null;
}

export function createInitialState(cfg = DEFAULT_CONFIG) {
  const purchasedCounts = {};
  for (const item of cfg.shopItems) purchasedCounts[item.id] = 0;
  const researchedIds = cfg.technologies.filter((tech) => tech.initial).map((tech) => tech.id);
  return {
    version: cfg.saveVersion,
    cash: 0,
    tokens: 0,
    totalTokens: 0,
    totalCash: 0,
    workers: 0,
    baseProductivity: cfg.economy.baseProductivity,
    educationLevel: 0,
    organizationLevel: 0,
    saleRatio: cfg.economy.baseSaleRatio,
    speed: 1,
    researchedIds,
    purchasedCounts,
    firstHandsClaimed: false,
    stage: 0,
    socialTier: 1,
    workspaceCapacity: cfg.economy.baseWorkspaceCapacity,
    ratedPower: 0,
    discoveredNoteIds: [],
    triggeredEventIds: [],
    activeModelId: cfg.models?.[0]?.id || 'model-trial',
    triggeredContractIds: [],
    triggeredTransitionIds: [],
  };
}

// ---------- 时代跃迁 ----------

export function techEra(tech) {
  const match = /^(\d+)/.exec(String(tech?.stage || ''));
  return match ? Number(match[1]) : 0;
}

export function evaluateTransitions(state, cfg = DEFAULT_CONFIG) {
  if (!Array.isArray(state.triggeredTransitionIds)) state.triggeredTransitionIds = [];
  const triggered = [];
  for (const transition of cfg.eraTransitions || []) {
    if (!transition || !transition.id) continue;
    if (state.triggeredTransitionIds.includes(transition.id)) continue;
    const fromStage = transition.fromStage ?? 0;
    const toStage = transition.toStage ?? fromStage + 1;
    if (state.stage < fromStage) continue;
    if (state.stage >= toStage) {
      // 旧存档已经处于更高阶段：只补记标记，不重复弹出突破奖励
      state.triggeredTransitionIds.push(transition.id);
      continue;
    }
    if (state.stage !== fromStage) continue;
    const era = transition.requiresEra ?? fromStage;
    if (!isKeyNotebookComplete(state, cfg, era)) continue;
    state.stage = Math.max(state.stage, toStage);
    state.triggeredTransitionIds.push(transition.id);
    triggered.push({ id: transition.id, transition });
  }
  return { transitions: triggered };
}

export function isMechanicalShopUnlocked(state, cfg = DEFAULT_CONFIG) {
  const tech = (cfg.technologies || []).find((entry) => entry.unlocksMechanicalShop);
  return Boolean(tech && state.researchedIds.includes(tech.id));
}

// ---------- 模型、计算负担与外星合同 ----------

export function getCurrentModel(state, cfg = DEFAULT_CONFIG) {
  const models = cfg.models || [];
  return (
    models.find((model) => model.id === state.activeModelId) ||
    models[0] || { id: 'model-trial', name: '', params: '', computeBurden: 1, tokenPrice: cfg.economy.tokenPrice }
  );
}

// 机械时代独立动力：解锁后实际算力 = min(基础算力, 额定动力 × 出力系数 × 能效)。
// 手摇阶段（未解锁）不受动力上限约束；多余动力不会凭空产生算力。
export function computePower(state, cfg = DEFAULT_CONFIG) {
  const powerCfg = cfg.power || {};
  const unlockIds = powerCfg.unlockTechIds || [];
  const unlocked = unlockIds.length > 0 && unlockIds.some((id) => state.researchedIds.includes(id));
  const counts = deriveCounts(state, cfg);
  const mods = getTechModifiers(state, cfg);
  const outputFactor = clamp((powerCfg.baseOutputFactor ?? 1) + (mods.powerOutputBonus || 0), 0, 1);
  const efficiency = clamp((powerCfg.baseEfficiency ?? 1) + (mods.powerEfficiencyBonus || 0), 0, 1);
  const ratedPower = counts.ratedPower;
  const capacity = ratedPower * outputFactor * efficiency;
  const baseCompute = computeFactors(state, cfg).tps;
  const active = unlocked;
  const actualCompute = active ? Math.min(baseCompute, capacity) : baseCompute;
  const epsilon = cfg.economy?.epsilon ?? 1e-9;
  return {
    unlocked,
    active,
    ratedPower,
    outputFactor,
    efficiency,
    capacity,
    baseCompute,
    actualCompute,
    limited: active && capacity + epsilon < baseCompute,
  };
}

export function computeEffectiveTps(state, cfg = DEFAULT_CONFIG) {
  const model = getCurrentModel(state, cfg);
  const burden = Number.isFinite(model.computeBurden) && model.computeBurden > 0 ? model.computeBurden : 1;
  return computePower(state, cfg).actualCompute / burden;
}

// 按有效 TPS 验收一次性外星合同；触发后交付新模型，改变计算负担与单价。
export function evaluateContracts(state, cfg = DEFAULT_CONFIG) {
  if (!Array.isArray(state.triggeredContractIds)) state.triggeredContractIds = [];
  const models = cfg.models || [];
  if (!state.activeModelId || !models.some((model) => model.id === state.activeModelId)) {
    state.activeModelId = models[0]?.id || 'model-trial';
  }
  const triggered = [];
  const epsilon = cfg.economy?.epsilon ?? 1e-9;
  for (const contract of cfg.contracts || []) {
    if (!contract || !contract.id || !Number.isFinite(contract.acceptanceTps)) continue;
    if (state.triggeredContractIds.includes(contract.id)) continue;
    if (contract.modelId && contract.modelId !== state.activeModelId) continue;
    const currentModel = getCurrentModel(state, cfg);
    const burden =
      Number.isFinite(currentModel.computeBurden) && currentModel.computeBurden > 0
        ? currentModel.computeBurden
        : 1;
    const tps = computeFactors(state, cfg).tps / burden;
    if (tps + epsilon < contract.acceptanceTps) continue;
    state.triggeredContractIds.push(contract.id);
    if (contract.deliverModelId && models.some((model) => model.id === contract.deliverModelId)) {
      state.activeModelId = contract.deliverModelId;
    }
    triggered.push({ id: contract.id, contract, model: getCurrentModel(state, cfg), tps });
  }
  return { contracts: triggered };
}

// ---------- 发现事件与札记 ----------

function eventTriggerMet(state, trigger) {
  if (!trigger || typeof trigger !== 'object') return false;
  if (trigger.type === 'claim') return state.firstHandsClaimed === true;
  if (trigger.type === 'research') return state.researchedIds.includes(trigger.techId);
  if (trigger.type === 'purchase') {
    return (state.purchasedCounts?.[trigger.itemId] || 0) >= (trigger.count || 1);
  }
  if (trigger.type === 'tier') return state.socialTier >= (trigger.tier || 1);
  return false;
}

// 按当前进度评估一次性事件：已触发的不再重复，新札记写入 state。
export function evaluateEvents(state, cfg = DEFAULT_CONFIG) {
  if (!Array.isArray(state.triggeredEventIds)) state.triggeredEventIds = [];
  if (!Array.isArray(state.discoveredNoteIds)) state.discoveredNoteIds = [];
  const events = [];
  const notes = [];
  for (const event of cfg.discoveryEvents || []) {
    if (!event || !event.id) continue;
    if (state.triggeredEventIds.includes(event.id)) continue;
    if (!eventTriggerMet(state, event.trigger)) continue;
    state.triggeredEventIds.push(event.id);
    const granted = [];
    for (const noteId of event.notes || []) {
      if (!state.discoveredNoteIds.includes(noteId)) {
        state.discoveredNoteIds.push(noteId);
        granted.push(noteId);
        notes.push(noteId);
      }
    }
    events.push({ id: event.id, notes: granted });
  }
  return { events, notes };
}

// 札记进度：可按时代筛选；关键札记集齐时 keyComplete 为 true，供后续时代进程读取。
export function getNotebookProgress(state, cfg = DEFAULT_CONFIG, options = {}) {
  const allNotes = cfg.discoveryNotes || [];
  const notes =
    options.era === undefined ? allNotes : allNotes.filter((note) => note.era === options.era);
  const keyNotes = notes.filter((note) => note.key);
  const discovered = new Set(Array.isArray(state.discoveredNoteIds) ? state.discoveredNoteIds : []);
  const found = notes.filter((note) => discovered.has(note.id)).length;
  const keyFound = keyNotes.filter((note) => discovered.has(note.id)).length;
  return {
    total: notes.length,
    found,
    keyTotal: keyNotes.length,
    keyFound,
    keyComplete: keyNotes.length > 0 && keyFound === keyNotes.length,
  };
}

export function isKeyNotebookComplete(state, cfg = DEFAULT_CONFIG, era) {
  return getNotebookProgress(state, cfg, era === undefined ? {} : { era }).keyComplete;
}

function accumulateModifiers(mods, effect) {
  if (!effect) return;
  if (effect.pBonusPer5Workers) mods.pBonusPer5Workers += effect.pBonusPer5Workers;
  if (effect.researchDiscount) mods.researchDiscount += effect.researchDiscount;
  if (effect.sideEduShield) mods.sideEduShield = true;
  if (effect.tierDiscount) mods.tierDiscount += effect.tierDiscount;
  if (effect.eduPriceDiscount) mods.eduPriceDiscount += effect.eduPriceDiscount;
  if (effect.shopGrowthReduce) mods.shopGrowthReduce += effect.shopGrowthReduce;
  if (effect.workspaceBonus) mods.workspaceBonus += effect.workspaceBonus;
  if (effect.eduDropReduce) mods.eduDropReduce += effect.eduDropReduce;
  if (effect.powerBonus) mods.powerBonus += effect.powerBonus;
  if (effect.powerOutputBonus) mods.powerOutputBonus += effect.powerOutputBonus;
  if (effect.powerEfficiencyBonus) mods.powerEfficiencyBonus += effect.powerEfficiencyBonus;
}

// 汇总已研究科技和已满级 B 类设施的特殊效果。
export function getTechModifiers(state, cfg = DEFAULT_CONFIG) {
  const mods = {
    pBonusPer5Workers: 0,
    researchDiscount: 0,
    sideEduShield: false,
    tierDiscount: 0,
    eduPriceDiscount: 0,
    shopGrowthReduce: 0,
    workspaceBonus: 0,
    eduDropReduce: 0,
    powerBonus: 0,
    powerOutputBonus: 0,
    powerEfficiencyBonus: 0,
  };
  for (const tech of cfg.technologies) {
    if (!state.researchedIds.includes(tech.id)) continue;
    accumulateModifiers(mods, tech.effect);
  }
  for (const item of cfg.shopItems) {
    if (!item.maxLevelEffect) continue;
    const count = state.purchasedCounts?.[item.id] || 0;
    if (!Number.isFinite(item.maxLevel) || count < item.maxLevel) continue;
    accumulateModifiers(mods, item.maxLevelEffect);
  }
  mods.researchDiscount = clamp(mods.researchDiscount, 0, 0.6);
  mods.tierDiscount = clamp(mods.tierDiscount, 0, 0.6);
  mods.eduPriceDiscount = clamp(mods.eduPriceDiscount, 0, 0.8);
  mods.shopGrowthReduce = clamp(mods.shopGrowthReduce, 0, 0.5);
  return mods;
}

// 专精加成：自留或出售超过 50% 后，主导去向的产出效率线性提高，100% 时达到 focusBonus。
export function computeSplitEfficiency(ratio, cfg = DEFAULT_CONFIG) {
  const r = clamp(ratio, 0, 1);
  const focus = Math.max(0, cfg.economy.focusBonus || 0);
  const sellExcess = Math.max(0, (r - 0.5) / 0.5);
  const keepExcess = Math.max(0, (0.5 - r) / 0.5);
  return {
    sellEfficiency: 1 + focus * sellExcess,
    keepEfficiency: 1 + focus * keepExcess,
  };
}

// 由「第一双手 + 已购商品 + 社会组织层级」推导派生字段。
// Nmax = min(C_tier, C_workspace)，实际 N 不会超过 Nmax。
export function deriveCounts(state, cfg = DEFAULT_CONFIG) {
  let workersRaw = state.firstHandsClaimed ? 1 : 0;
  let organizationLevel = 0;
  let workspaceCapacity = cfg.economy.baseWorkspaceCapacity;
  let ratedPower = 0;

  for (const item of cfg.shopItems) {
    const count = state.purchasedCounts?.[item.id] || 0;
    if (!count) continue;
    const effect = item.effect || {};
    if (effect.workers) workersRaw += effect.workers * count;
    if (effect.workspace) workspaceCapacity += effect.workspace * count;
    if (effect.bPerLevel) organizationLevel += count;
    if (effect.power) ratedPower += effect.power * count;
  }
  const mods = getTechModifiers(state, cfg);
  workspaceCapacity += mods.workspaceBonus;
  ratedPower += mods.powerBonus;

  const tier = findSocialTier(cfg, state.socialTier) || cfg.socialTiers[0];
  const tierCap = tier?.tierCapacity ?? 1;
  const nmax = Math.min(tierCap, workspaceCapacity);
  const workers = Math.min(workersRaw, nmax);

  return {
    workers,
    workersRaw,
    organizationLevel,
    workspaceCapacity,
    tierCap,
    nmax,
    ratedPower,
  };
}

// educationLevel 不由已购商品推导：购买教育商品会直接加级，研究新科技会让它下降。
export function syncDerived(state, cfg = DEFAULT_CONFIG) {
  const counts = deriveCounts(state, cfg);
  state.workers = counts.workers;
  state.organizationLevel = counts.organizationLevel;
  state.workspaceCapacity = counts.workspaceCapacity;
  state.ratedPower = counts.ratedPower;
  const edu = Number(state.educationLevel);
  state.educationLevel = Number.isFinite(edu) && edu > 0 ? Math.round(edu) : 0;
  return state;
}

export function computeCapacity(state, cfg = DEFAULT_CONFIG) {
  const counts = deriveCounts(state, cfg);
  const tier = findSocialTier(cfg, state.socialTier) || cfg.socialTiers[0];
  return {
    tier,
    tierCap: counts.tierCap,
    workspaceCapacity: counts.workspaceCapacity,
    nmax: counts.nmax,
    workers: counts.workers,
    workersRaw: counts.workersRaw,
    remaining: Math.max(0, counts.nmax - counts.workers),
    full: counts.workers >= counts.nmax,
  };
}

export function computeEducation(level, cfg = DEFAULT_CONFIG) {
  const { educationLoss, educationDecay } = cfg.economy;
  const raw = 1 - educationLoss * Math.pow(educationDecay, Math.max(0, level));
  return Math.min(1, raw);
}

// TPS = N × P × E × B
export function computeFactors(state, cfg = DEFAULT_CONFIG) {
  const counts = deriveCounts(state, cfg);

  let productivityMultiplier = 1;
  for (const tech of cfg.technologies) {
    if (state.researchedIds.includes(tech.id)) {
      productivityMultiplier *= tech.effect?.pMultiplier ?? 1;
    }
  }

  let organization = cfg.economy.baseOrganization;
  for (const item of cfg.shopItems) {
    const bonus = item.effect?.bPerLevel;
    if (bonus) organization += bonus * (state.purchasedCounts[item.id] || 0);
  }

  const N = counts.workers;
  const { pBonusPer5Workers } = getTechModifiers(state, cfg);
  const workerGroups = Math.floor(N / 5);
  const P =
    state.baseProductivity * productivityMultiplier * (1 + pBonusPer5Workers * workerGroups);
  const E = computeEducation(state.educationLevel, cfg);
  const B = organization;
  return { N, P, E, B, tps: N * P * E * B };
}

export function computeRates(state, cfg = DEFAULT_CONFIG) {
  const factors = computeFactors(state, cfg);
  const ratio = clamp(state.saleRatio, 0, 1);
  const model = getCurrentModel(state, cfg);
  const computeBurden =
    Number.isFinite(model.computeBurden) && model.computeBurden > 0 ? model.computeBurden : 1;
  const power = computePower(state, cfg);
  const actualCompute = power.actualCompute;
  const effectiveTps = actualCompute / computeBurden;
  const price = Number.isFinite(model.tokenPrice) ? model.tokenPrice : cfg.economy.tokenPrice;
  const { sellEfficiency, keepEfficiency } = computeSplitEfficiency(ratio, cfg);
  const sellRate = effectiveTps * ratio * sellEfficiency;
  const keepRate = effectiveTps * (1 - ratio) * keepEfficiency;
  return {
    ...factors,
    baseTps: factors.tps,
    actualCompute,
    power,
    powerLimited: power.limited,
    effectiveTps,
    computeBurden,
    model,
    price,
    sellRate,
    keepRate,
    incomeRate: sellRate * price,
    sellEfficiency,
    keepEfficiency,
  };
}

// 推进 dt 秒真实时间。产量 = TPS × dt × speed；生产后按 saleRatio 分配，
// 超过 50% 的去向额外获得专精加成，其余进入另一侧。
export function tick(state, dtSeconds, cfg = DEFAULT_CONFIG) {
  const dt = Number.isFinite(dtSeconds) && dtSeconds > 0 ? dtSeconds : 0;
  const empty = { produced: 0, sold: 0, retained: 0, income: 0 };
  if (dt === 0) return empty;

  const rates = computeRates(state, cfg);
  if (!(rates.effectiveTps > 0)) return empty;

  const raw = rates.effectiveTps * dt * state.speed;
  const ratio = clamp(state.saleRatio, 0, 1);
  const { sellEfficiency, keepEfficiency } = computeSplitEfficiency(ratio, cfg);
  const sold = raw * ratio * sellEfficiency;
  const retained = raw * (1 - ratio) * keepEfficiency;
  const produced = sold + retained;
  const income = sold * rates.price;

  state.tokens += retained;
  state.cash += income;
  state.totalTokens += produced;
  state.totalCash += income;
  return { produced, sold, retained, income };
}

export function claimFirstHands(state, cfg = DEFAULT_CONFIG) {
  if (state.firstHandsClaimed) {
    return fail('第一双手已经领取过了，不能重复领取。', { code: 'already-claimed' });
  }
  state.firstHandsClaimed = true;
  syncDerived(state, cfg);
  const discoveries = evaluateEvents(state, cfg);
  const contractResult = evaluateContracts(state, cfg);
  const transitionResult = evaluateTransitions(state, cfg);
  return ok('0 元领取了第一双手！从掰手指开始，自动生产 Token。', {
    newEvents: discoveries.events,
    newNotes: discoveries.notes,
    newContracts: contractResult.contracts,
    newTransitions: transitionResult.transitions,
    stageCompleted: transitionResult.transitions.some(({ transition }) => (transition.toStage ?? 0) >= 1),
  });
}

// ---------- 商店 ----------

export function getShopCost(state, itemOrId, cfg = DEFAULT_CONFIG) {
  const item = typeof itemOrId === 'string' ? findShopItem(cfg, itemOrId) : itemOrId;
  if (!item) return Infinity;
  const count = state.purchasedCounts[item.id] || 0;
  const mods = getTechModifiers(state, cfg);
  const growth =
    mods.shopGrowthReduce > 0 ? Math.max(1.01, item.costGrowth - mods.shopGrowthReduce) : item.costGrowth;
  let cost = item.baseCost * Math.pow(growth, count);
  if (item.effect?.educationLevels) {
    cost *= 1 - mods.eduPriceDiscount;
  }
  return cost;
}

// 研究成本：受支线的 researchDiscount 影响。
export function getTechCost(state, techOrId, cfg = DEFAULT_CONFIG) {
  const tech = typeof techOrId === 'string' ? findTech(cfg, techOrId) : techOrId;
  if (!tech) return Infinity;
  return (tech.cost || 0) * (1 - getTechModifiers(state, cfg).researchDiscount);
}

// 研究后教育等级下降多少：受 sideEduShield 与 eduDropReduce 影响。
export function getResearchEduDrop(state, tech, cfg = DEFAULT_CONFIG) {
  if (!tech) return 0;
  const mods = getTechModifiers(state, cfg);
  if (mods.sideEduShield && tech.kind === 'side') return 0;
  return Math.max(0, (tech.eduDrop ?? 1) - mods.eduDropReduce);
}

export function isShopItemUnlocked(state, itemOrId, cfg = DEFAULT_CONFIG) {
  const item = typeof itemOrId === 'string' ? findShopItem(cfg, itemOrId) : itemOrId;
  if (!item) return false;
  return item.tier <= state.socialTier;
}

export function isShopItemCurrent(state, itemOrId, cfg = DEFAULT_CONFIG) {
  const item = typeof itemOrId === 'string' ? findShopItem(cfg, itemOrId) : itemOrId;
  if (!item) return false;
  return item.tier === state.socialTier;
}

export function getShopItemsForTier(cfg, tier) {
  return cfg.shopItems.filter((item) => item.tier === tier);
}

export function previewShopPurchase(state, itemId, cfg = DEFAULT_CONFIG) {
  const item = findShopItem(cfg, itemId);
  if (!item) return null;

  const unlockTier = findSocialTier(cfg, item.tier);
  const unlock = item.tier <= state.socialTier;
  const current = item.tier === state.socialTier;
  const retired = item.tier < state.socialTier;
  const maxLevel = Number.isFinite(item.maxLevel) ? item.maxLevel : Infinity;
  const count = state.purchasedCounts[itemId] || 0;
  const maxed = count >= maxLevel;
  // 教育方式会随科技阶段更替：对应的里程碑科技研究完成后，旧教育过时，不能再买也不再计入 E
  const obsolete = Boolean(
    item.effect?.educationLevels && item.expiresAtTech && state.researchedIds.includes(item.expiresAtTech),
  );
  const cost = getShopCost(state, item, cfg);
  const beforeFactors = computeFactors(state, cfg);
  const beforeCap = computeCapacity(state, cfg);

  const clone = {
    ...state,
    educationLevel: state.educationLevel + (item.effect?.educationLevels || 0),
    purchasedCounts: {
      ...state.purchasedCounts,
      [itemId]: count + 1,
    },
  };
  const afterFactors = computeFactors(clone, cfg);
  const afterCap = computeCapacity(clone, cfg);
  const beforePower = item.factor === 'PWR' ? computePower(state, cfg) : null;
  const afterPower = item.factor === 'PWR' ? computePower(clone, cfg) : null;

  const cashOk = state.cash + cfg.economy.epsilon >= cost;
  const cashShortfall = Math.max(0, cost - state.cash);

  const addWorkers = item.effect?.workers || 0;
  const workspaceShortfall =
    addWorkers > 0 && beforeCap.workers + addWorkers > beforeCap.nmax
      ? beforeCap.workers + addWorkers - beforeCap.nmax
      : 0;
  const factor = item.factor;
  const atTierCap = factor === 'Nmax' && beforeCap.nmax >= beforeCap.tierCap;
  const capacityBlocked = workspaceShortfall > 0 || atTierCap;
  const blockReason = workspaceShortfall > 0 ? 'workspace' : atTierCap ? 'tier' : null;
  const from =
    factor === 'Nmax' ? beforeCap.nmax : factor === 'PWR' ? beforePower.ratedPower : beforeFactors[factor];
  let to = factor === 'Nmax' ? afterCap.nmax : factor === 'PWR' ? afterPower.ratedPower : afterFactors[factor];
  let tpsTo = factor === 'PWR' ? computeRates(clone, cfg).effectiveTps : afterFactors.tps;
  if (workspaceShortfall > 0 && addWorkers > 0) {
    // 工位不足时，按“工位够的话”展示预期变化，旁边会提示还差几个工位
    const potentialWorkers = beforeCap.workers + addWorkers;
    to = potentialWorkers;
    tpsTo = potentialWorkers * beforeFactors.P * beforeFactors.E * beforeFactors.B;
  }
  const capacityShortfall = workspaceShortfall;

  return {
    item,
    cost,
    count,
    maxLevel,
    maxed,
    unlock,
    current,
    retired,
    obsolete,
    unlockTier,
    cashOk,
    cashShortfall,
    capacityBlocked,
    capacityShortfall,
    blockReason,
    atTierCap,
    canBuy: unlock && current && !maxed && !obsolete && cashOk && !capacityBlocked,
    factor,
    before: beforeFactors,
    after: afterFactors,
    beforeCap,
    afterCap,
    from,
    to,
    tpsFrom: beforeFactors.tps,
    tpsTo,
  };
}

export function buyShopItem(state, itemId, cfg = DEFAULT_CONFIG) {
  const preview = previewShopPurchase(state, itemId, cfg);
  if (!preview) return fail('没有这个商品。', { code: 'no-item' });
  const { item } = preview;

  if (!preview.unlock) {
    return fail('这个商品还没有解锁：先提升社会组织层级。', { locked: true });
  }

  if (preview.retired) {
    return fail(
      `「${item.name}」属于旧的组织层级「${preview.unlockTier?.id || ''} ${preview.unlockTier?.name || ''}」，已经被当前组织取代，不再出售。`,
      { retired: true },
    );
  }

  if (preview.obsolete) {
    return fail(
      `「${item.name}」的教育方式已经过时了：科技进入新阶段后旧教育失效，升级社会组织后改用新的教育方式吧。`,
      { obsolete: true },
    );
  }

  if (preview.maxed) {
    return fail(
      `「${item.name}」已经升到最高 ${preview.maxLevel} 级，不能再加。等社会组织升级后换更强的设施吧。`,
      { maxed: true, maxLevel: preview.maxLevel },
    );
  }

  if (!preview.cashOk) {
    return fail(
      `现金不足：买「${item.name}」还差 ${formatAmount(preview.cashShortfall)} 现金。`,
      { resource: 'cash', shortfall: preview.cashShortfall, cost: preview.cost },
    );
  }

  if (preview.capacityBlocked) {
    if (preview.blockReason === 'tier') {
      return fail(
        `已到当前社会组织层级的人力上限（C_tier ${preview.beforeCap.tierCap}）：先提升社会组织层级，再来扩建工位。`,
        { resource: 'tier', tierCap: preview.beforeCap.tierCap },
      );
    }
    return fail(
      `工位不足：买「${item.name}」还需要 ${preview.capacityShortfall} 个工位（N ${preview.beforeCap.workers} / Nmax ${preview.beforeCap.nmax}）。先去扩建工位，或提升社会组织层级。`,
      { resource: 'workspace', shortfall: preview.capacityShortfall },
    );
  }

  state.cash = Math.max(0, state.cash - preview.cost);
  state.purchasedCounts[itemId] = preview.count + 1;
  if (item.effect?.educationLevels) {
    state.educationLevel = Math.max(0, state.educationLevel + item.effect.educationLevels);
  }
  syncDerived(state, cfg);
  const discoveries = evaluateEvents(state, cfg);
  const contractResult = evaluateContracts(state, cfg);
  const transitionResult = evaluateTransitions(state, cfg);
  const after = computeFactors(state, cfg);
  const capacity = computeCapacity(state, cfg);

  const factor = item.factor;
  const label = cfg.factorInfo[factor]?.name || factor;
  const message = `买下「${item.name}」：${factor} ${label} ${formatFactor(factor, preview.from)} → ${formatFactor(factor, preview.to)}`;

  return ok(message, {
    item,
    cost: preview.cost,
    factor,
    before: preview.before,
    after,
    from: preview.from,
    to: preview.to,
    changedFactors: diffFactors(preview.before, after),
    capacity,
    newEvents: discoveries.events,
    newNotes: discoveries.notes,
    newContracts: contractResult.contracts,
    newTransitions: transitionResult.transitions,
    stageCompleted: transitionResult.transitions.some(({ transition }) => (transition.toStage ?? 0) >= 1),
  });
}

// ---------- 社会组织层级 ----------

export function getTierUpgradeInfo(state, cfg = DEFAULT_CONFIG) {
  const currentTier = findSocialTier(cfg, state.socialTier) || cfg.socialTiers[0];
  const nextTier = findSocialTier(cfg, state.socialTier + 1);
  if (!nextTier) {
    return {
      maxed: true,
      currentTier,
      nextTier: null,
      missingTechs: [],
      missingNames: [],
      techMet: true,
      cost: 0,
      affordable: false,
      cashShortfall: 0,
      canUpgrade: false,
    };
  }
  const missingTechs = (nextTier.milestoneTechs || []).filter((id) => !state.researchedIds.includes(id));
  const missingNames = missingTechs.map((id) => findTech(cfg, id)?.name || id);
  const tierDiscount = getTechModifiers(state, cfg).tierDiscount;
  const baseCost = nextTier.upgradeCost || 0;
  const cost = baseCost * (1 - tierDiscount);
  const affordable = state.cash + cfg.economy.epsilon >= cost;
  const techMet = missingTechs.length === 0;
  return {
    maxed: false,
    currentTier,
    nextTier,
    missingTechs,
    missingNames,
    techMet,
    baseCost,
    tierDiscount,
    cost,
    affordable,
    cashShortfall: Math.max(0, cost - state.cash),
    canUpgrade: techMet && affordable,
  };
}

export function upgradeSocialTier(state, cfg = DEFAULT_CONFIG) {
  const info = getTierUpgradeInfo(state, cfg);
  if (info.maxed) {
    return fail('已经是第零阶段最高的社会组织形态：人工计算工坊。', { code: 'max-tier' });
  }
  const { nextTier } = info;
  if (!info.techMet) {
    return fail(
      `还不能升级到下一层级：需要先完成主线科技 ${info.missingNames.join('、')}。`,
      { missingTechs: info.missingTechs },
    );
  }
  if (!info.affordable) {
    return fail(
      `现金不足：升级到下一层级还差 ${formatAmount(info.cashShortfall)} 现金。`,
      { resource: 'cash', shortfall: info.cashShortfall, cost: info.cost },
    );
  }

  const beforeCap = computeCapacity(state, cfg);
  state.cash = Math.max(0, state.cash - info.cost);
  state.socialTier = nextTier.tier;
  syncDerived(state, cfg);
  const discoveries = evaluateEvents(state, cfg);
  const contractResult = evaluateContracts(state, cfg);
  const transitionResult = evaluateTransitions(state, cfg);
  const afterCap = computeCapacity(state, cfg);

  return ok(
    `社会组织升级为「${nextTier.name}」：层级人力上限 C_tier ${beforeCap.tierCap} → ${afterCap.tierCap}。旧层级商品由这一层的新商品取代，已买到的 B 类加成仍然有效；新一层的教育方式现在可以用了。`,
    {
      tier: nextTier,
      beforeTierCap: beforeCap.tierCap,
      afterTierCap: afterCap.tierCap,
      capacity: afterCap,
      newEvents: discoveries.events,
      newNotes: discoveries.notes,
      newContracts: contractResult.contracts,
      newTransitions: transitionResult.transitions,
      stageCompleted: transitionResult.transitions.some(({ transition }) => (transition.toStage ?? 0) >= 1),
    },
  );
}

// ---------- 研究所 ----------

export function getTechStatus(state, tech, cfg = DEFAULT_CONFIG) {
  const researched = state.researchedIds.includes(tech.id);
  const missingPrerequisites = (tech.prerequisites || []).filter(
    (id) => !state.researchedIds.includes(id),
  );
  const cost = getTechCost(state, tech, cfg);
  const progress = researched ? 1 : cost > 0 ? clamp(state.tokens / cost, 0, 1) : 1;
  const affordable = state.tokens + cfg.economy.epsilon >= cost;
  const eraLocked = techEra(tech) > state.stage;
  const tierLocked = Number.isFinite(tech.minTier) && state.socialTier < tech.minTier;
  let status = 'available';
  if (researched) status = 'researched';
  else if (eraLocked) status = 'locked';
  else if (tierLocked) status = 'locked';
  else if (missingPrerequisites.length > 0) status = 'locked';
  return {
    status,
    researched,
    locked: status === 'locked',
    eraLocked,
    tierLocked,
    available: status === 'available',
    affordable,
    shortfall: Math.max(0, cost - state.tokens),
    progress,
    cost,
    missingPrerequisites,
    missingNames: missingPrerequisites.map((id) => findTech(cfg, id)?.name || id),
  };
}

export function researchTech(state, techId, cfg = DEFAULT_CONFIG) {
  const tech = findTech(cfg, techId);
  if (!tech) return fail('没有这个科技。', { code: 'no-tech' });

  if (state.researchedIds.includes(techId)) {
    return fail(`「${tech.name}」已经研究过了，不用重复研究。`, { code: 'already-researched' });
  }

  if (techEra(tech) > state.stage) {
    return fail('新的计算方式尚未开启：先串联当前时代的关键札记。', { eraLocked: true });
  }

  if (Number.isFinite(tech.minTier) && state.socialTier < tech.minTier) {
    return fail(`需要先把社会组织升级到第 ${tech.minTier} 层。`, { tierLocked: true, minTier: tech.minTier });
  }

  const missing = (tech.prerequisites || []).filter((id) => !state.researchedIds.includes(id));
  if (missing.length > 0) {
    // 不直接报出未解锁科技的名字，保持神秘
    return fail(`缺少前置科技：还有 ${missing.length} 项没有完成。`, { missingPrerequisites: missing });
  }

  const cost = getTechCost(state, tech, cfg);
  if (state.tokens + cfg.economy.epsilon < cost) {
    const shortfall = cost - state.tokens;
    return fail(
      `Token 库存不足：研究「${tech.name}」还差 ${formatAmount(shortfall)} Token。`,
      { resource: 'tokens', shortfall, cost },
    );
  }

  const before = computeFactors(state, cfg);
  const eduDrop = getResearchEduDrop(state, tech, cfg);
  state.tokens = Math.max(0, state.tokens - cost);
  state.researchedIds.push(techId);
  const educationBefore = state.educationLevel;
  const expiredEducation = cfg.shopItems.filter(
    (item) => item.effect?.educationLevels && item.expiresAtTech === techId,
  );
  if (expiredEducation.length > 0) {
    // 科技进入新阶段：旧的教育方式整体失效（教育等级清零，E 回到 0.50），倒逼社会组织升级换新教育
    state.educationLevel = 0;
  } else if (eduDrop > 0) {
    // 新方法更复杂，已有的教育水平要打折扣，需要继续补教育
    state.educationLevel = Math.max(0, state.educationLevel - eduDrop);
  }
  syncDerived(state, cfg);
  const discoveries = evaluateEvents(state, cfg);
  const contractResult = evaluateContracts(state, cfg);
  const transitionResult = evaluateTransitions(state, cfg);
  const after = computeFactors(state, cfg);

  let message = `研究完成「${tech.name}」：P 单人理论产能 ${formatFactor('P', before.P)} → ${formatFactor('P', after.P)}`;
  if (expiredEducation.length > 0) {
    const oldNames = expiredEducation.map((item) => item.name).join('、');
    message +=
      educationBefore > 0
        ? `；旧的教育方式（${oldNames}）过时了：教育等级 ${educationBefore} → 0，E 回到 ${formatFactor('E', after.E)}，升级社会组织后改用新的教育方式`
        : `；旧的教育方式（${oldNames}）过时了，升级社会组织后改用新的教育方式`;
  } else if (after.E < before.E - 1e-9) {
    message += `；新方法要重新学，E 教育利用率 ${formatFactor('E', before.E)} → ${formatFactor('E', after.E)}`;
  }
  if (tech.completesStage) {
    message =
      techEra(tech) >= 1
        ? `研究完成「${tech.name}」：第一阶段主线科技已全部掌握，机械计算时代走到终局；新的动力仍在等待被发现。`
        : `研究完成「${tech.name}」：第零阶段主线科技已全部掌握，下一时代需要把关键札记串联起来后才会开启。`;
  }
  return ok(message, {
    tech,
    cost,
    before,
    after,
    eduDrop,
    educationBefore,
    educationAfter: state.educationLevel,
    educationExpired: expiredEducation.length > 0,
    expiredEducationIds: expiredEducation.map((item) => item.id),
    changedFactors: diffFactors(before, after),
    stageCompleted: transitionResult.transitions.some(({ transition }) => (transition.toStage ?? 0) >= 1),
    mainlineCompleted: Boolean(tech.completesStage),
    newEvents: discoveries.events,
    newNotes: discoveries.notes,
    newContracts: contractResult.contracts,
    newTransitions: transitionResult.transitions,
  });
}

// ---------- 草稿纸用：当前主线方法与最近的支线 ----------

export function getScratchpadTech(state, cfg = DEFAULT_CONFIG) {
  let latest = null;
  for (const tech of cfg.technologies) {
    if (tech.kind === 'main' && state.researchedIds.includes(tech.id)) latest = tech;
  }
  return latest || cfg.technologies.find((tech) => tech.initial) || cfg.technologies[0];
}

export function getRecentSideTechs(state, cfg = DEFAULT_CONFIG, limit = 4) {
  const latest = getScratchpadTech(state, cfg);
  const latestIndex = cfg.technologies.indexOf(latest);
  return cfg.technologies
    .map((tech, index) => ({ tech, index }))
    .filter(({ tech }) => tech.kind === 'side' && state.researchedIds.includes(tech.id))
    .sort((a, b) => {
      const sameStageA = a.tech.stage === latest.stage ? 0 : 1;
      const sameStageB = b.tech.stage === latest.stage ? 0 : 1;
      if (sameStageA !== sameStageB) return sameStageA - sameStageB;
      return Math.abs(a.index - latestIndex) - Math.abs(b.index - latestIndex);
    })
    .slice(0, limit)
    .map(({ tech }) => tech);
}

export function diffFactors(before, after) {
  return FORMULA_FACTORS.filter((key) => Math.abs(after[key] - before[key]) > 1e-9);
}

export function setSaleRatio(state, ratio, cfg = DEFAULT_CONFIG) {
  if (!Number.isFinite(ratio)) return fail('出售比例必须是 0% 到 100% 之间的数。', { code: 'bad-ratio' });
  state.saleRatio = clamp(ratio, 0, 1);
  let message = `出售比例调整为 ${Math.round(state.saleRatio * 100)}%，只影响之后的产出。`;
  const { sellEfficiency, keepEfficiency } = computeSplitEfficiency(state.saleRatio, cfg);
  if (sellEfficiency > 1 + 1e-9) {
    message += `出售专精：现金效率 +${Math.round((sellEfficiency - 1) * 100)}%。`;
  } else if (keepEfficiency > 1 + 1e-9) {
    message += `自留专精：Token 效率 +${Math.round((keepEfficiency - 1) * 100)}%。`;
  }
  return ok(message);
}

export function setSpeed(state, speed, cfg = DEFAULT_CONFIG) {
  if (!cfg.speedOptions.includes(speed)) {
    return fail(`倍速只能选 ${cfg.speedOptions.map((n) => `${n}×`).join('、')}。`, { code: 'bad-speed' });
  }
  state.speed = speed;
  return ok(`时间流速切换为 ${speed}×，生产和收益一起加速。`);
}

// ---------- 存档 ----------

export function serializeState(state, now = Date.now(), cfg = DEFAULT_CONFIG) {
  return JSON.stringify({ version: cfg.saveVersion, savedAt: now, state });
}

function safeNonNegative(value, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function sanitizeState(src, cfg = DEFAULT_CONFIG) {
  const fresh = createInitialState(cfg);
  const input = src && typeof src === 'object' ? src : {};
  const maxTier = cfg.socialTiers.reduce((max, tier) => Math.max(max, tier.tier), 1);

  const state = {
    ...fresh,
    version: cfg.saveVersion,
    cash: safeNonNegative(input.cash),
    tokens: safeNonNegative(input.tokens),
    totalTokens: safeNonNegative(input.totalTokens),
    totalCash: safeNonNegative(input.totalCash),
    baseProductivity:
      typeof input.baseProductivity === 'number' &&
      Number.isFinite(input.baseProductivity) &&
      input.baseProductivity > 0
        ? input.baseProductivity
        : cfg.economy.baseProductivity,
    saleRatio:
      typeof input.saleRatio === 'number' && Number.isFinite(input.saleRatio)
        ? clamp(input.saleRatio, 0, 1)
        : fresh.saleRatio,
    speed: cfg.speedOptions.includes(input.speed) ? input.speed : 1,
    firstHandsClaimed: input.firstHandsClaimed === true,
    socialTier:
      Number.isInteger(input.socialTier) && input.socialTier >= 1
        ? Math.min(input.socialTier, maxTier)
        : 1,
    stage: Number.isInteger(input.stage) && input.stage >= 0 ? input.stage : 0,
    researchedIds: [],
    purchasedCounts: {},
    discoveredNoteIds: [],
    triggeredEventIds: [],
    activeModelId: cfg.models?.[0]?.id || 'model-trial',
    triggeredContractIds: [],
    triggeredTransitionIds: [],
  };

  const validTechIds = new Set(cfg.technologies.map((tech) => tech.id));
  const researched = [...fresh.researchedIds];
  const seen = new Set(researched);
  if (Array.isArray(input.researchedIds)) {
    for (const id of input.researchedIds) {
      if (typeof id === 'string' && validTechIds.has(id) && !seen.has(id)) {
        researched.push(id);
        seen.add(id);
      }
    }
  }
  state.researchedIds = researched;

  let legacyEducation = 0;
  for (const item of cfg.shopItems) {
    const raw = input.purchasedCounts?.[item.id];
    const rawCount = Number.isInteger(raw) && raw >= 0 ? raw : 0;
    const cap = Number.isFinite(item.maxLevel) ? item.maxLevel : Infinity;
    const count = Math.min(rawCount, cap);
    state.purchasedCounts[item.id] = count;
    if (item.effect?.educationLevels) legacyEducation += item.effect.educationLevels * count;
  }

  // 旧版 B 类设施合并成设施后，把旧设施的已购等级按 B 贡献折算到新设施
  if (Array.isArray(cfg.legacyFacilityMigration) && input.purchasedCounts && typeof input.purchasedCounts === 'object') {
    const legacyCounts = input.purchasedCounts;
    for (const entry of cfg.legacyFacilityMigration) {
      const target = cfg.shopItems.find((item) => item.id === entry.to);
      if (!target || !target.effect?.bPerLevel) continue;
      if (state.purchasedCounts[target.id] > 0) continue;
      let legacyB = 0;
      for (const [legacyId, bPerLevel] of Object.entries(entry.from || {})) {
        const raw = legacyCounts[legacyId];
        const buyCount = Number.isInteger(raw) && raw > 0 ? Math.min(raw, 5) : 0;
        legacyB += buyCount * bPerLevel;
      }
      if (legacyB > 0) {
        const cap = Number.isFinite(target.maxLevel) ? target.maxLevel : Infinity;
        state.purchasedCounts[target.id] = clamp(Math.round(legacyB / target.effect.bPerLevel), 0, cap);
      }
    }
  }

  // 新版存档直接保存当前有效教育等级；旧存档没有该字段时按已购教育商品折算。
  state.educationLevel =
    typeof input.educationLevel === 'number' && Number.isFinite(input.educationLevel) && input.educationLevel >= 0
      ? Math.round(input.educationLevel)
      : legacyEducation;

  // 只有「已解锁且未过时」的教育商品才算数：旧层级的教育已失效，被科技淘汰的教育也会清零（顺便清理旧存档里跨阶段累计的教育等级）
  let validEduBuys = 0;
  for (const item of cfg.shopItems) {
    if (!item.effect?.educationLevels) continue;
    if (item.tier > state.socialTier) continue;
    if (item.expiresAtTech && state.researchedIds.includes(item.expiresAtTech)) continue;
    validEduBuys += state.purchasedCounts[item.id] * item.effect.educationLevels;
  }
  state.educationLevel = Math.min(state.educationLevel, validEduBuys);

  state.stage = Math.min(state.stage, 999);

  // 旧存档没有札记字段时默认为空，并按已完成进度补触发事件，避免卡死
  const validNoteIds = new Set((cfg.discoveryNotes || []).map((note) => note.id));
  const validEventIds = new Set((cfg.discoveryEvents || []).map((event) => event.id));
  const seenNotes = new Set();
  if (Array.isArray(input.discoveredNoteIds)) {
    for (const id of input.discoveredNoteIds) {
      if (typeof id === 'string' && validNoteIds.has(id) && !seenNotes.has(id)) {
        state.discoveredNoteIds.push(id);
        seenNotes.add(id);
      }
    }
  }
  const seenEvents = new Set();
  if (Array.isArray(input.triggeredEventIds)) {
    for (const id of input.triggeredEventIds) {
      if (typeof id === 'string' && validEventIds.has(id) && !seenEvents.has(id)) {
        state.triggeredEventIds.push(id);
        seenEvents.add(id);
      }
    }
  }

  const validModelIds = new Set((cfg.models || []).map((model) => model.id));
  state.activeModelId =
    typeof input.activeModelId === 'string' && validModelIds.has(input.activeModelId)
      ? input.activeModelId
      : cfg.models?.[0]?.id || 'model-trial';
  const validContractIds = new Set((cfg.contracts || []).map((contract) => contract.id));
  const seenContracts = new Set();
  if (Array.isArray(input.triggeredContractIds)) {
    for (const id of input.triggeredContractIds) {
      if (typeof id === 'string' && validContractIds.has(id) && !seenContracts.has(id)) {
        state.triggeredContractIds.push(id);
        seenContracts.add(id);
      }
    }
  }

  const validTransitionIds = new Set((cfg.eraTransitions || []).map((transition) => transition.id));
  const seenTransitions = new Set();
  if (Array.isArray(input.triggeredTransitionIds)) {
    for (const id of input.triggeredTransitionIds) {
      if (typeof id === 'string' && validTransitionIds.has(id) && !seenTransitions.has(id)) {
        state.triggeredTransitionIds.push(id);
        seenTransitions.add(id);
      }
    }
  }

  syncDerived(state, cfg);
  evaluateEvents(state, cfg);
  evaluateContracts(state, cfg);
  evaluateTransitions(state, cfg);
  return state;
}

export function deserializeState(raw, cfg = DEFAULT_CONFIG) {
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;

  const version = parsed.version;
  if (typeof version === 'number' && version > cfg.saveVersion) return null;

  const source = parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
  return sanitizeState(source, cfg);
}
