#!/usr/bin/env node
// 用几种典型玩法自动跑完主线，检查节奏与逻辑不变量，帮助调平衡和找 bug。
// 用法：node scripts/simulate.mjs [--verbose]
import { DEFAULT_CONFIG } from '../src/content/index.js';
import * as E from '../src/js/engine.js';

const DT = 0.25;
const MAX_TIME = 180 * 60;

function rngFactory(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function verifyState(state, cfg, label) {
  const f = E.computeFactors(state, cfg);
  const cap = E.computeCapacity(state, cfg);
  for (const key of ['cash', 'tokens', 'totalTokens', 'totalCash']) {
    check(Number.isFinite(state[key]) && state[key] >= -1e-6, `${label}: ${key} 非法 ${state[key]}`);
  }
  for (const key of ['N', 'P', 'E', 'B', 'tps']) {
    check(Number.isFinite(f[key]) && f[key] >= 0, `${label}: 因子 ${key} 非法 ${f[key]}`);
  }
  check(cap.workers <= cap.nmax + 1e-9, `${label}: N 超过 Nmax`);
  check(state.workers === cap.workers, `${label}: workers 未同步`);
  check(Number.isInteger(state.educationLevel) && state.educationLevel >= 0, `${label}: educationLevel 非法`);
  for (const item of cfg.shopItems) {
    const count = state.purchasedCounts[item.id] || 0;
    check(Number.isInteger(count) && count >= 0, `${label}: 商品 ${item.id} 数量非法`);
    if (Number.isFinite(item.maxLevel)) {
      check(count <= item.maxLevel, `${label}: 商品 ${item.id} 超过 maxLevel`);
    }
  }
  const unique = new Set(state.researchedIds);
  check(unique.size === state.researchedIds.length, `${label}: researchedIds 有重复`);
}

class Player {
  constructor(profile) {
    this.profile = profile;
    this.cfg = DEFAULT_CONFIG;
    this.state = E.createInitialState(this.cfg);
    E.claimFirstHands(this.state, this.cfg);
    this.t = 0;
    this.gameTime = 0;
    this.rng = rngFactory(profile.seed || 1);
    this.log = {
      tiers: {},
      expires: {},
      sides: {},
      research: {},
      buys: 0,
      maxTokens: 0,
      maxCash: 0,
      actions: 0,
    };
    this.step = 0;
    verifyState(this.state, this.cfg, profile.name);
  }

  nextMain() {
    return this.cfg.technologies.find(
      (tech) => tech.kind === 'main' && !this.state.researchedIds.includes(tech.id),
    );
  }

  availableSides() {
    return this.cfg.technologies.filter(
      (tech) =>
        tech.kind === 'side' &&
        !this.state.researchedIds.includes(tech.id) &&
        (tech.prerequisites || []).every((id) => this.state.researchedIds.includes(id)),
    );
  }

  buyableShopItems() {
    return this.cfg.shopItems
      .filter((item) => item.tier === this.state.socialTier)
      .map((item) => ({ item, preview: E.previewShopPurchase(this.state, item.id, this.cfg) }))
      .filter(({ preview }) => preview && preview.canBuy);
  }

  tryUpgrade() {
    const info = E.getTierUpgradeInfo(this.state, this.cfg);
    if (!info.canUpgrade) return false;
    const res = E.upgradeSocialTier(this.state, this.cfg);
    if (!res.ok) throw new Error(`升级失败：${res.message}`);
    this.log.tiers[res.tier.tier] = this.t;
    this.log.actions += 1;
    this.verify('upgrade');
    return true;
  }

  tryResearch(tech) {
    const res = E.researchTech(this.state, tech.id, this.cfg);
    if (!res.ok) return false;
    this.log.research[tech.id] = this.t;
    if (tech.kind === 'side') this.log.sides[tech.id] = { t: this.t, cost: res.cost };
    if (res.educationExpired) this.log.expires[tech.id] = this.t;
    this.log.actions += 1;
    this.verify('research');
    return true;
  }

  tryBuy(itemId) {
    const before = JSON.stringify(this.state);
    const res = E.buyShopItem(this.state, itemId, this.cfg);
    if (!res.ok) {
      check(JSON.stringify(this.state) === before, `失败购买改变了状态：${itemId}`);
      return false;
    }
    this.log.buys += 1;
    this.log.actions += 1;
    this.verify('buy');
    return true;
  }

  verify(label) {
    verifyState(this.state, this.cfg, `${this.profile.name}${label}@${this.t.toFixed(1)}s`);
  }

  setRatio(ratio) {
    const next = Math.min(1, Math.max(0, ratio));
    if (Math.abs(this.state.saleRatio - next) > 1e-9) {
      const res = E.setSaleRatio(this.state, next, this.cfg);
      if (!res.ok) throw new Error(`设置比例失败：${res.message}`);
    }
  }

  setSpeed(speed) {
    if (this.state.speed !== speed) {
      const res = E.setSpeed(this.state, speed, this.cfg);
      if (!res.ok) throw new Error(`设置倍速失败：${res.message}`);
    }
  }

  ratioForProfile() {
    const p = this.profile;
    const tierInfo = E.getTierUpgradeInfo(this.state, this.cfg);
    const nextMain = this.nextMain();
    if (p.ratio === 'push-cash') {
      const needCash = !tierInfo.maxed && tierInfo.techMet && this.state.cash < tierInfo.cost;
      if (needCash) return 1;
      return 0.5;
    }
    if (p.ratio === 'focus') {
      const needCash = !tierInfo.maxed && tierInfo.techMet && this.state.cash < tierInfo.cost;
      if (needCash) return 1;
      if (nextMain && this.state.tokens < E.getTechCost(this.state, nextMain, this.cfg) * 0.9) return 0.25; // 自留 75%
      return 0.5;
    }
    return 0.5;
  }

  speedForProfile() {
    if (this.profile.speed === 'late-2x') return this.state.socialTier >= 3 ? 2 : 1;
    if (this.profile.speed === 'late-5x') return this.state.socialTier >= 4 ? 5 : 1;
    return 1;
  }

  sideAllowed(side) {
    const mode = this.profile.sides || 'all';
    if (mode === 'all') return true;
    if (mode === 'none') return false;
    if (mode === 'cheap') {
      const nextMain = this.nextMain();
      const nextCost = nextMain ? E.getTechCost(this.state, nextMain, this.cfg) : Infinity;
      return E.getTechCost(this.state, side, this.cfg) <= nextCost * 0.5;
    }
    return true;
  }

  doActions(limited = false) {
    let acted = false;
    let guard = 0;
    while (guard < 50) {
      guard += 1;
      const tierInfo = E.getTierUpgradeInfo(this.state, this.cfg);
      if (tierInfo.canUpgrade && (!limited || this.rng() < 0.85)) {
        if (this.tryUpgrade()) {
          acted = true;
          if (limited) return;
          continue;
        }
      }

      const nextMain = this.nextMain();
      if (nextMain) {
        const status = E.getTechStatus(this.state, nextMain, this.cfg);
        if (status.affordable && (!limited || this.rng() < 0.9)) {
          if (this.tryResearch(nextMain)) {
            acted = true;
            if (limited) return;
            continue;
          }
        }
      }

      const sides = this.availableSides().filter((side) => this.sideAllowed(side));
      if (sides.length) {
        const affordable = sides.filter((side) => E.getTechStatus(this.state, side, this.cfg).affordable);
        if (affordable.length) {
          if (limited && this.rng() > 0.4) {
            // 休闲玩法有时先不买支线
          } else {
            const picked = this.profile.sidesPick === 'random'
              ? affordable[Math.floor(this.rng() * affordable.length)]
              : affordable[0];
            if (this.tryResearch(picked)) {
              acted = true;
              if (limited) return;
              continue;
            }
          }
        }
      }

      let candidates = this.buyableShopItems();
      if (this.profile.shop === 'minimal') {
        candidates = candidates.filter(({ item }) => item.factor === 'N' || item.factor === 'Nmax' || item.factor === 'E');
      }
      if (this.profile.shop === 'no-b') {
        candidates = candidates.filter(({ item }) => item.factor !== 'B');
      }
      if (candidates.length) {
        candidates.sort((a, b) => a.preview.cost - b.preview.cost);
        let picked = candidates[0];
        if (this.profile.shop === 'random') {
          picked = candidates[Math.floor(this.rng() * candidates.length)];
        }
        if (!limited || this.rng() < 0.85) {
          if (this.tryBuy(picked.item.id)) {
            acted = true;
            if (limited) return;
            continue;
          }
        }
      }
      break;
    }
    return acted;
  }

  run() {
    const decisionEvery = Math.max(1, Math.round((this.profile.decisionInterval || DT) / DT));
    // #8 起科技树点满不代表进入下一时代，这里先跑到主线科技全部完成再汇总进度
    while (this.t < MAX_TIME && this.nextMain()) {
      if (this.step % decisionEvery === 0) {
        this.setRatio(this.ratioForProfile());
        this.setSpeed(this.speedForProfile());
        if (this.profile.casual) {
          // 休闲玩家：偶尔整轮跳过，或者只做一个动作
          if (this.rng() > 0.15) this.doActions(true);
        } else {
          this.doActions(false);
        }
      }
      E.tick(this.state, DT, this.cfg);
      this.t += DT;
      this.gameTime += DT * this.state.speed;
      this.step += 1;
      this.log.maxTokens = Math.max(this.log.maxTokens, this.state.tokens);
      this.log.maxCash = Math.max(this.log.maxCash, this.state.cash);
      if (this.step % 8 === 0) this.verify('tick');
    }
    this.verify('end');
    return this.report();
  }

  report() {
    const s = this.state;
    const f = E.computeFactors(s, this.cfg);
    const rates = E.computeRates(s, this.cfg);
    const mainTotal = this.cfg.technologies.filter((tech) => tech.kind === 'main').length;
    const mainDone = this.cfg.technologies.filter(
      (tech) => tech.kind === 'main' && s.researchedIds.includes(tech.id),
    ).length;
    const sidesDone = this.cfg.technologies.filter(
      (tech) => tech.kind === 'side' && s.researchedIds.includes(tech.id),
    ).length;
    const notes = E.getNotebookProgress(s, this.cfg);
    const power = E.computePower(s, this.cfg);
    const sidesTotal = this.cfg.technologies.filter((tech) => tech.kind === 'side').length;
    const keyNotes = (this.cfg.discoveryNotes || [])
      .filter((note) => note.key)
      .map((note) => ({ id: note.id, era: note.era, found: s.discoveredNoteIds.includes(note.id) }));
    return {
      name: this.profile.name,
      finished: mainDone === mainTotal,
      mainDone,
      mainTotal,
      wallTime: this.t,
      gameTime: this.gameTime,
      tierTimes: this.log.tiers,
      expires: this.log.expires,
      sidesDone,
      sidesTotal,
      buys: this.log.buys,
      N: f.N,
      P: f.P,
      E: f.E,
      B: f.B,
      baseTps: f.tps,
      tps: rates.effectiveTps,
      burden: rates.computeBurden,
      price: rates.price,
      powerActive: power.active,
      powerLimited: power.limited,
      powerCapacity: power.capacity,
      powerRated: power.ratedPower,
      modelId: rates.model?.id,
      modelName: rates.model?.name,
      contractIds: s.triggeredContractIds.slice(),
      notesFound: notes.found,
      notesTotal: notes.total,
      keyFound: notes.keyFound,
      keyTotal: notes.keyTotal,
      keyComplete: notes.keyComplete,
      keyNotes,
      tokens: s.tokens,
      cash: s.cash,
      eduLevel: s.educationLevel,
      tier: s.socialTier,
      maxTokens: this.log.maxTokens,
      maxCash: this.log.maxCash,
    };
  }
}

const PROFILES = [
  {
    name: '① 贪心 50/50',
    ratio: 'half',
    sides: 'all',
    shop: 'cheapest',
    decisionInterval: DT,
    seed: 11,
  },
  {
    name: '② 休闲慢节奏 50/50',
    ratio: 'half',
    sides: 'all',
    sidePick: 'random',
    shop: 'random',
    decisionInterval: 4,
    casual: true,
    seed: 22,
  },
  {
    name: '③ 冲层级（现金优先）',
    ratio: 'push-cash',
    sides: 'all',
    shop: 'cheapest',
    decisionInterval: DT,
    speed: 'late-2x',
    seed: 33,
  },
  {
    name: '④ 主线优先（只买便宜支线）',
    ratio: 'half',
    sides: 'cheap',
    shop: 'cheapest',
    decisionInterval: DT,
    seed: 44,
  },
  {
    name: '⑤ 平衡专精 + 后期 5×',
    ratio: 'focus',
    sides: 'all',
    shop: 'cheapest',
    decisionInterval: DT,
    speed: 'late-5x',
    seed: 55,
  },
];

const fmtTime = (s) => `${Math.floor(s / 60)}分${String(Math.round(s % 60)).padStart(2, '0')}秒`;
const fmtNum = (n) => {
  if (!Number.isFinite(n)) return String(n);
  if (n >= 1e8) return `${(n / 1e8).toFixed(2)}亿`;
  if (n >= 1e4) return `${(n / 1e4).toFixed(1)}万`;
  return String(Math.round(n));
};

const results = [];
for (const profile of PROFILES) {
  try {
    const result = new Player(profile).run();
    results.push(result);
    console.log(`\n=== ${result.name} ===`);
    if (!result.finished) {
      console.log(`  未在 ${MAX_TIME / 60} 分钟内完成主线（当前第 ${result.tier} 层，主线 ${result.mainDone}/${result.mainTotal}）`);
    } else {
      console.log(`  完成：真实 ${fmtTime(result.wallTime)}，等效 1× ${fmtTime(result.gameTime)}`);
    }
    console.log(
      `  层级升级：${Object.entries(result.tierTimes)
        .map(([tier, time]) => {
          const info = DEFAULT_CONFIG.socialTiers.find((entry) => entry.tier === Number(tier));
          return `${info ? info.id : tier}@${fmtTime(time)}`;
        })
        .join('  ')}`,
    );
    console.log(
      `  进度：主线 ${result.mainDone}/${result.mainTotal} · 札记 ${result.notesFound}/${result.notesTotal} · 关键札记 ${result.keyFound}/${result.keyTotal}${result.keyComplete ? '（齐）' : ''} · 合同 ${result.contractIds.length ? result.contractIds.join(',') : '无'}`,
    );
    console.log(
      `  关键札记：${result.keyNotes.map((note) => `${note.found ? '✓' : '✗'} ${note.id}`).join('  ')}`,
    );
    console.log(
      `  最终：N ${result.N} · P ${result.P.toFixed(1)} · E ${result.E.toFixed(3)} · B ${result.B.toFixed(2)} · 模型 ${result.modelName}（负担 ÷${result.burden}，单价 ${result.price}）· 有效 TPS ${fmtNum(result.tps)}（基础 ${fmtNum(result.baseTps)}）· 教育 ${result.eduLevel} 级`,
    );
    console.log(
      `  动力：${result.powerActive ? `额定 ${fmtNum(result.powerRated)} · 上限 ${fmtNum(result.powerCapacity)}${result.powerLimited ? '（受限）' : '（充足）'}` : '手摇阶段，未启用独立动力'}`,
    );
    console.log(
      `  余额：Token ${fmtNum(result.tokens)} · 现金 ${fmtNum(result.cash)} · 支线 ${result.sidesDone}/${result.sidesTotal} · 购买 ${result.buys} 次`,
    );
  } catch (error) {
    console.log(`\n=== ${profile.name} 出错 ===\n  ${error.message}`);
    process.exitCode = 1;
  }
}

// 简单随机压力测试：随机尝试各种操作，检查失败操作不改变状态、不产生 NaN 或越界。
function fuzz() {
  const cfg = DEFAULT_CONFIG;
  const rng = rngFactory(999);
  const state = E.createInitialState(cfg);
  E.claimFirstHands(state, cfg);
  state.cash = 10000;
  state.tokens = 10000;
  for (let i = 0; i < 600; i += 1) {
    const roll = rng();
    const before = JSON.stringify(state);
    if (roll < 0.25) {
      const tech = cfg.technologies[Math.floor(rng() * cfg.technologies.length)];
      const res = E.researchTech(state, tech.id, cfg);
      if (!res.ok) check(JSON.stringify(state) === before, `fuzz 研究失败改变了状态：${tech.id}`);
    } else if (roll < 0.5) {
      const item = cfg.shopItems[Math.floor(rng() * cfg.shopItems.length)];
      const res = E.buyShopItem(state, item.id, cfg);
      if (!res.ok) check(JSON.stringify(state) === before, `fuzz 购买失败改变了状态：${item.id}`);
    } else if (roll < 0.6) {
      E.upgradeSocialTier(state, cfg);
    } else if (roll < 0.7) {
      E.setSaleRatio(state, rng(), cfg);
    } else if (roll < 0.78) {
      E.setSpeed(state, [1, 2, 5, 10][Math.floor(rng() * 4)], cfg);
    } else {
      E.tick(state, rng() * 5, cfg);
    }
    verifyState(state, cfg, `fuzz#${i}`);
  }
  // 存档往返清洗
  const roundTrip = E.sanitizeState(JSON.parse(JSON.stringify(state)), cfg);
  verifyState(roundTrip, cfg, 'fuzz-sanitize');
  check(JSON.stringify(roundTrip) === JSON.stringify(state), '存档清洗不一致');
  const restored = E.deserializeState(E.serializeState(state, 0), cfg);
  verifyState(restored, cfg, 'fuzz-restore');
  check(JSON.stringify(restored) === JSON.stringify(state), '存档往返不一致');
}

try {
  fuzz();
  console.log('\n随机压力测试：通过');
} catch (error) {
  console.log(`\n随机压力测试出错：${error.message}`);
  process.exitCode = 1;
}
