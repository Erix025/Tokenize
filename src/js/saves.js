// 草稿本：多份独立存档的读写与清洗。不碰 DOM，方便单测。
import { DEFAULT_CONFIG } from '../content/index.js';
import { createInitialState, sanitizeState, deserializeState } from './engine.js';

export const LIBRARY_KEY = 'gc:tokenize:library';
export const LEGACY_KEY = 'gc:tokenize:save';
export const LIBRARY_VERSION = 1;
export const MAX_SAVE_NAME = 24;

function cleanName(name, fallback) {
  if (typeof name !== 'string') return fallback;
  const trimmed = name.replace(/\s+/g, ' ').trim().slice(0, MAX_SAVE_NAME);
  return trimmed || fallback;
}

export function createSaveEntry({ id, name, state, now = 0, createdAt }) {
  return {
    id,
    name: cleanName(name, '草稿'),
    createdAt: Number.isFinite(createdAt) ? createdAt : now,
    updatedAt: now,
    state,
  };
}

export function createEmptyLibrary(cfg = DEFAULT_CONFIG, now = 0, defaultName) {
  const first = createSaveEntry({ id: 'd1', name: defaultName || '草稿 1', state: createInitialState(cfg), now });
  return { version: LIBRARY_VERSION, activeId: first.id, nextSeq: 2, saves: [first] };
}

export function serializeLibrary(library) {
  return JSON.stringify(library);
}

// 容错读取草稿本；结构不可用时返回 null。
// nameFor 可选：按序号生成默认草稿名（给英文界面用），不传时保持中文默认名。
export function sanitizeLibrary(raw, cfg = DEFAULT_CONFIG, now = 0, nameFor = null) {
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (typeof parsed.version === 'number' && parsed.version > LIBRARY_VERSION) return null;
  if (!Array.isArray(parsed.saves)) return null;

  const saves = [];
  const usedIds = new Set();
  let maxSeq = 0;

  const nextFreeId = () => {
    let n = maxSeq + 1;
    while (usedIds.has(`d${n}`)) n += 1;
    maxSeq = n;
    return `d${n}`;
  };

  for (const item of parsed.saves) {
    if (!item || typeof item !== 'object') continue;

    const nameMatch = typeof item.name === 'string' ? /^(?:草稿|Draft)\s*(\d+)$/.exec(item.name.trim()) : null;
    if (nameMatch) maxSeq = Math.max(maxSeq, Number(nameMatch[1]));
    // 默认草稿名（草稿 N / Draft N）跟随当前语言，自定义名称保持不变
    const localizedDefaultName = nameMatch && nameFor ? nameFor(Number(nameMatch[1])) : null;

    let id = typeof item.id === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(item.id) ? item.id : null;
    if (id) {
      const seqMatch = /^d(\d+)$/.exec(id);
      if (seqMatch) maxSeq = Math.max(maxSeq, Number(seqMatch[1]));
    }
    if (!id || usedIds.has(id)) id = nextFreeId();
    usedIds.add(id);

    const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : now;
    const updatedAt = Number.isFinite(item.updatedAt) ? item.updatedAt : createdAt;

    const fallbackName = nameFor ? nameFor(saves.length + 1) : `草稿 ${saves.length + 1}`;
    saves.push({
      id,
      name: cleanName(localizedDefaultName || item.name, fallbackName),
      createdAt,
      updatedAt,
      state: sanitizeState(item.state, cfg),
    });
  }

  if (saves.length === 0) return createEmptyLibrary(cfg, now, nameFor ? nameFor(1) : undefined);

  const fallbackSeq = saves.length + 1;
  const declaredSeq = Number.isInteger(parsed.nextSeq) && parsed.nextSeq > 0 ? parsed.nextSeq : 1;
  const nextSeq = Math.max(declaredSeq, maxSeq + 1, fallbackSeq);

  const activeId = saves.some((save) => save.id === parsed.activeId) ? parsed.activeId : saves[0].id;
  return { version: LIBRARY_VERSION, activeId, nextSeq, saves };
}

// 把旧版单存档（gc:tokenize:save）迁移成只有一页的草稿本。
export function libraryFromLegacy(rawLegacy, cfg = DEFAULT_CONFIG, now = 0, defaultName) {
  if (rawLegacy === null || rawLegacy === undefined) return null;
  const legacyState = deserializeState(rawLegacy, cfg);
  if (!legacyState) return null;
  const library = createEmptyLibrary(cfg, now, defaultName);
  library.saves[0].state = legacyState;
  return library;
}

export function findSave(library, id) {
  return library.saves.find((save) => save.id === id) || null;
}

export function getActiveSave(library) {
  return findSave(library, library.activeId) || library.saves[0] || null;
}

// 新增一份空草稿，返回新条目；调用方负责把它设为 activeId。
export function addSave(library, cfg = DEFAULT_CONFIG, now = 0, name) {
  let seq = library.nextSeq;
  let id = `d${seq}`;
  while (library.saves.some((save) => save.id === id)) {
    seq += 1;
    id = `d${seq}`;
  }
  library.nextSeq = seq + 1;
  const entry = createSaveEntry({
    id,
    name: cleanName(name, `草稿 ${seq}`),
    state: createInitialState(cfg),
    now,
  });
  library.saves.push(entry);
  return entry;
}

// 删除一份草稿；如果删光最后一份，就自动补一份新的空草稿。
export function removeSave(library, id, cfg = DEFAULT_CONFIG, now = 0, nameFor = null) {
  const index = library.saves.findIndex((save) => save.id === id);
  if (index === -1) return { removed: false, replacement: null };
  const [removed] = library.saves.splice(index, 1);
  let replacement = null;
  if (library.saves.length === 0) {
    const replacementName = nameFor ? nameFor(library.nextSeq) : `草稿 ${library.nextSeq}`;
    replacement = createSaveEntry({ id: `d${library.nextSeq}`, name: replacementName, state: createInitialState(cfg), now });
    library.nextSeq += 1;
    library.saves.push(replacement);
  }
  if (!library.saves.some((save) => save.id === library.activeId)) {
    library.activeId = library.saves[0].id;
  }
  return { removed: true, removedEntry: removed, replacement };
}

export function renameSave(library, id, name) {
  const entry = findSave(library, id);
  if (!entry) return false;
  const cleaned = cleanName(name, '');
  if (!cleaned) return false;
  entry.name = cleaned;
  return true;
}
