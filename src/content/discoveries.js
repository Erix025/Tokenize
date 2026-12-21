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
    id: 'note-hand-at-limit',
    era: 0,
    key: true,
    title: '重复的极限',
    text: '同样的一步运算，一个人做了一万次。手会酸，灯会灭，可答案还在一遍遍等着被算出来。',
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
    id: 'event-hand-at-limit',
    trigger: { type: 'research', techId: 'model-inference' },
    notes: ['note-hand-at-limit'],
  },
];
