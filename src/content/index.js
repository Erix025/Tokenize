// 游戏内容与数值的统一出口。引擎和界面只依赖配置对象，不直接关心内容怎么分文件。
// 写自己的故事线时，通常只需要改这个目录下的数据文件。
// 默认（中文）数据仍以原始字符串保存；英文通过 locales/en.js 覆盖层合并得到，见 localizedConfig。
import { EN_CONTENT } from './locales/en.js';

export const SAVE_VERSION = 3;
export const SAVE_KEY = 'gc:tokenize:save';

export { ECONOMY, SPEED_OPTIONS, FACTOR_INFO } from './economy.js';
export { STAGES, SUB_STAGES } from './stages.js';
export { SOCIAL_TIERS } from './tiers.js';
export { TECHNOLOGIES } from './technologies.js';
export { SHOP_ITEMS } from './shop.js';
export { LEGACY_FACILITY_MIGRATION } from './legacy.js';
export { DISCOVERY_NOTES, DISCOVERY_EVENTS } from './discoveries.js';
export { MODELS, CONTRACTS } from './models.js';
export { ERA_TRANSITIONS } from './transitions.js';
export { POWER } from './power.js';

import { ECONOMY, SPEED_OPTIONS, FACTOR_INFO } from './economy.js';
import { STAGES, SUB_STAGES } from './stages.js';
import { SOCIAL_TIERS } from './tiers.js';
import { TECHNOLOGIES } from './technologies.js';
import { SHOP_ITEMS } from './shop.js';
import { LEGACY_FACILITY_MIGRATION } from './legacy.js';
import { DISCOVERY_NOTES, DISCOVERY_EVENTS } from './discoveries.js';
import { MODELS, CONTRACTS } from './models.js';
import { ERA_TRANSITIONS } from './transitions.js';
import { POWER } from './power.js';

export const DEFAULT_CONFIG = Object.freeze({
  economy: ECONOMY,
  speedOptions: SPEED_OPTIONS,
  factorInfo: FACTOR_INFO,
  stages: STAGES,
  subStages: SUB_STAGES,
  socialTiers: SOCIAL_TIERS,
  technologies: TECHNOLOGIES,
  shopItems: SHOP_ITEMS,
  legacyFacilityMigration: LEGACY_FACILITY_MIGRATION,
  discoveryNotes: DISCOVERY_NOTES,
  discoveryEvents: DISCOVERY_EVENTS,
  models: MODELS,
  contracts: CONTRACTS,
  eraTransitions: ERA_TRANSITIONS,
  power: POWER,
  saveVersion: SAVE_VERSION,
  saveKey: SAVE_KEY,
});

export const CONTENT_LANGUAGES = ['zh', 'en'];

function deepMerge(base, overlay) {
  if (overlay === undefined) return base;
  if (overlay === null || typeof overlay !== 'object') return overlay;
  if (Array.isArray(overlay)) {
    return overlay.map((item) => deepMerge(Array.isArray(item) ? [] : {}, item));
  }
  const out = base && typeof base === 'object' && !Array.isArray(base) ? { ...base } : {};
  for (const [key, value] of Object.entries(overlay)) {
    out[key] = deepMerge(out[key], value);
  }
  return out;
}

function overlayList(list, table, keyOf) {
  return list.map((entry) => {
    const extra = table ? table[keyOf(entry)] : null;
    return extra ? deepMerge(entry, extra) : entry;
  });
}

// 返回指定语言的完整配置；未知或缺少翻译的语言回退到中文原始数据。
export function localizedConfig(lang = 'zh', base = DEFAULT_CONFIG) {
  if (lang !== 'en') return base;
  return {
    ...base,
    stages: overlayList(base.stages, EN_CONTENT.stages, (entry) => entry.id),
    subStages: overlayList(base.subStages, EN_CONTENT.subStages, (entry) => entry.id),
    socialTiers: overlayList(base.socialTiers, EN_CONTENT.socialTiers, (entry) => entry.tier),
    technologies: overlayList(base.technologies, EN_CONTENT.technologies, (entry) => entry.id),
    shopItems: overlayList(base.shopItems, EN_CONTENT.shopItems, (entry) => entry.id),
    factorInfo: Object.fromEntries(
      Object.entries(base.factorInfo).map(([key, info]) => [
        key,
        EN_CONTENT.factorInfo?.[key] ? { ...info, ...EN_CONTENT.factorInfo[key] } : info,
      ]),
    ),
    discoveryNotes: overlayList(base.discoveryNotes || [], EN_CONTENT.discoveryNotes, (entry) => entry.id),
    models: overlayList(base.models || [], EN_CONTENT.models, (entry) => entry.id),
    contracts: overlayList(base.contracts || [], EN_CONTENT.contracts, (entry) => entry.id),
    eraTransitions: overlayList(base.eraTransitions || [], EN_CONTENT.eraTransitions, (entry) => entry.id),
  };
}
