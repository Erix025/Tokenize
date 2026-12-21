// 发现札记与触发事件。
// - DISCOVERY_NOTES：跨时代札记条目。title / text 的中文写在这里，英文在 locales/en.js 的 discoveryNotes 里按 id 对应。
//   era：所属时代（对应 stages 的 id，例如 0 或 1）；key：是否为开启下一时代的关键札记。
// - DISCOVERY_EVENTS：行动触发事件。trigger 支持：
//   { type: 'research', techId } / { type: 'purchase', itemId, count } / { type: 'tier', tier } / { type: 'claim' }
//   每个事件只触发一次；触发后把 notes 里的札记写入草稿本。后续时代可以继续在这里追加条目。
export const DISCOVERY_NOTES = [
  {
    id: 'note-one-to-one',
    era: 0,
    key: false,
    title: '刻痕与羊',
    text: '一只羊配一道刻痕。不用数出总数，数目也能一一对上。',
  },
  {
    id: 'note-fire-pit',
    era: 0,
    key: false,
    title: '火光与影子',
    text: '火塘里的柴添了一根，影子在墙上摇晃，大家手里的活也跟着亮了一截。',
  },
  {
    id: 'note-repeated-addition',
    era: 0,
    key: false,
    title: '重复的加法',
    text: '同一个数加了一遍又一遍，账目越写越长。要是有什么东西能替人重复这一下，大约能省下不少灯油。',
  },
  {
    id: 'note-oral-teaching',
    era: 0,
    key: false,
    title: '反复的口传',
    text: '同样的一句口诀，师傅一天要念上百遍。听得多了，连墙角的风声都像在跟着背。',
  },
  {
    id: 'note-lever',
    era: 0,
    key: true,
    title: '杠杆与支点',
    text: '一根木棍垫在石头下，轻轻一压，就撬起了比人还重的石磨。力气不一定非要来自手臂。',
  },
  {
    id: 'note-flowing-water',
    era: 0,
    key: true,
    title: '水流与转轮',
    text: '水沿着斜坡流下，岸边的轮子一刻也不停地转着。没有人去推，它却始终在转。',
  },
  {
    id: 'note-transmission',
    era: 0,
    key: true,
    title: '转动的传递',
    text: '两块磨盘紧挨着，一块转起来，另一块也跟着转。齿和齿咬在一起，动静就传了过去。',
  },
  {
    id: 'note-hand-at-limit',
    era: 0,
    key: true,
    title: '重复的极限',
    text: '同样的一步运算，一个人做了一万次。手会酸，灯会灭，可答案还在一遍遍等着被算出来。',
  },
  {
    id: 'note-standard-parts',
    era: 1,
    key: false,
    title: '一样长短的齿',
    text: '把两只齿轮并排摆好，齿对齿，居然分毫不差。只要量具不变，哪一只装上去都合适。',
  },
  {
    id: 'note-clock-time',
    era: 1,
    key: false,
    title: '钟声里的工坊',
    text: '钟声一响，分散在各个屋角的工位同时开工；钟声再响，大家又同时收工。',
  },
  {
    id: 'note-power-complaint',
    era: 1,
    key: true,
    title: '无风的日子',
    text: '风停了，帆翼垂下来；水浅了，水轮也只肯慢慢转。机器再好，也只能跟着天气一起停下来。',
  },
  {
    id: 'note-steam-lid',
    era: 1,
    key: true,
    title: '壶盖与蒸汽',
    text: '锅炉房里的水烧开了，白色的气一遍遍顶起壶盖，又落回去。没人去推，它却自己有一股往上冲的劲。',
  },
  {
    id: 'note-automation-limit',
    era: 1,
    key: true,
    title: '会算，却仍要等风',
    text: '工场已经能自己一轮轮算下去，人只负责照看和维护。可它仍要等风、等水，等一口更听话的力气。',
  },
];

export const DISCOVERY_EVENTS = [
  {
    id: 'event-one-to-one',
    trigger: { type: 'research', techId: 'one-to-one' },
    notes: ['note-one-to-one'],
  },
  {
    id: 'event-fire-pit',
    trigger: { type: 'purchase', itemId: 'fire-pit', count: 1 },
    notes: ['note-fire-pit'],
  },
  {
    id: 'event-repeated-addition',
    trigger: { type: 'research', techId: 'multiplication' },
    notes: ['note-repeated-addition'],
  },
  {
    id: 'event-oral-teaching',
    trigger: { type: 'purchase', itemId: 'oral-teaching', count: 1 },
    notes: ['note-oral-teaching'],
  },
  {
    id: 'event-lever',
    trigger: { type: 'tier', tier: 2 },
    notes: ['note-lever'],
  },
  {
    id: 'event-flowing-water',
    trigger: { type: 'research', techId: 'division' },
    notes: ['note-flowing-water'],
  },
  {
    id: 'event-transmission',
    trigger: { type: 'research', techId: 'systems' },
    notes: ['note-transmission'],
  },
  {
    id: 'event-hand-at-limit',
    trigger: { type: 'research', techId: 'matrix-multiplication' },
    notes: ['note-hand-at-limit'],
  },
  {
    id: 'event-standard-parts',
    trigger: { type: 'research', techId: 'standardized-parts' },
    notes: ['note-standard-parts'],
  },
  {
    id: 'event-clock-time',
    trigger: { type: 'tier', tier: 8 },
    notes: ['note-clock-time'],
  },
  {
    id: 'event-power-complaint',
    trigger: { type: 'research', techId: 'shaft-network' },
    notes: ['note-power-complaint'],
  },
  {
    id: 'event-steam-lid',
    trigger: { type: 'research', techId: 'continuous-operation' },
    notes: ['note-steam-lid'],
  },
  {
    id: 'event-automation-limit',
    trigger: { type: 'research', techId: 'automatic-workshop' },
    notes: ['note-automation-limit'],
  },
];
