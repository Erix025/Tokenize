// 游戏内容与数值的统一出口。引擎和界面只依赖 DEFAULT_CONFIG，不直接关心内容怎么分文件。
// 写自己的故事线时，通常只需要改这个目录下的数据文件。
export const SAVE_VERSION = 3;
export const SAVE_KEY = 'gc:tokenize:save';

export { ECONOMY, SPEED_OPTIONS, FACTOR_INFO } from './economy.js';
export { STAGES, SUB_STAGES } from './stages.js';
export { SOCIAL_TIERS } from './tiers.js';
export { TECHNOLOGIES } from './technologies.js';
export { SHOP_ITEMS } from './shop.js';
export { LEGACY_FACILITY_MIGRATION } from './legacy.js';

import { ECONOMY, SPEED_OPTIONS, FACTOR_INFO } from './economy.js';
import { STAGES, SUB_STAGES } from './stages.js';
import { SOCIAL_TIERS } from './tiers.js';
import { TECHNOLOGIES } from './technologies.js';
import { SHOP_ITEMS } from './shop.js';
import { LEGACY_FACILITY_MIGRATION } from './legacy.js';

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
  saveVersion: SAVE_VERSION,
  saveKey: SAVE_KEY,
});
