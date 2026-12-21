// 社区故事线页面：读取 forks.json，支持搜索、按 Star 排序。
import { detectLang, translate, applyStaticTranslations, setLang } from '../i18n/index.js';

const LIST_URL = './forks.json';
const STAR_CACHE_KEY = 'tokenize-community-stars';
const STAR_CACHE_TTL = 10 * 60 * 1000;

const LANG = detectLang();
const t = (key, params) => translate(LANG, key, params);
const LOCALE = LANG === 'zh' ? 'zh-Hans-CN' : 'en-US';

const cardsEl = document.querySelector('#cards');
const emptyEl = document.querySelector('#empty');
const errorEl = document.querySelector('#load-error');
const countEl = document.querySelector('#count');
const searchEl = document.querySelector('#search');
const sortEl = document.querySelector('#sort');
const langBtn = document.querySelector('#lang-btn');

let entries = [];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// 条目字段可以是纯字符串，也可以是 { zh, en } 双语对象（推荐）。
function localized(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value[LANG] ?? value.zh ?? value.en ?? '';
  }
  return value === null || value === undefined ? '' : String(value);
}

function localizedTags(entry) {
  if (!Array.isArray(entry.tags)) return [];
  return entry.tags.map((tag) => localized(tag)).filter(Boolean);
}

function parseRepo(url) {
  const match = /github\.com\/([^/]+)\/([^/#?]+)/i.exec(String(url || ''));
  if (!match) return null;
  return { owner: match[1], repo: match[2].replace(/\.git$/i, '') };
}

function normalizeStars(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
}

function readStarCache() {
  try {
    return JSON.parse(sessionStorage.getItem(STAR_CACHE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeStarCache(cache) {
  try {
    sessionStorage.setItem(STAR_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // 私密模式或禁用存储时忽略缓存
  }
}

function filteredAndSorted() {
  const query = searchEl.value.trim().toLowerCase();
  const sort = sortEl.value;
  const list = entries.filter((entry) => {
    if (!query) return true;
    const haystack = [
      localized(entry.name),
      localized(entry.author),
      localized(entry.description),
      localizedTags(entry).join(' '),
      entry.repo,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
  const byName = (a, b) => localized(a.name).localeCompare(localized(b.name), LOCALE, { numeric: true });
  list.sort((a, b) => {
    if (sort === 'name') return byName(a, b);
    if (sort === 'author') {
      return (
        localized(a.author).localeCompare(localized(b.author), LOCALE, { numeric: true }) || byName(a, b)
      );
    }
    return normalizeStars(b.stars) - normalizeStars(a.stars) || byName(a, b);
  });
  return list;
}

function renderCard(entry) {
  const card = el('article', `card${entry.official ? ' is-official' : ''}`);

  const top = el('div', 'card-top');
  top.append(el('h2', 'card-name', localized(entry.name) || t('community.unnamed')));
  top.append(
    el('span', `badge${entry.official ? '' : ' community'}`, entry.official ? t('community.official') : t('community.community')),
  );
  card.append(top);

  card.append(
    el('p', 'card-author', t('community.by', { author: localized(entry.author) || t('community.anonymous') })),
  );
  const description = localized(entry.description);
  if (description) card.append(el('p', 'card-desc', description));

  const tags = localizedTags(entry);
  if (tags.length) {
    const tagRow = el('div', 'tags');
    for (const tag of tags) tagRow.append(el('span', 'tag', `#${tag}`));
    card.append(tagRow);
  }

  const foot = el('div', 'card-foot');
  const stars = normalizeStars(entry.stars);
  foot.append(el('span', 'stars', `★ ${stars.toLocaleString('en-US')}`));

  const links = el('div', 'card-links');
  const demo = el('a', 'primary', t('community.play'));
  if (entry.demo) {
    demo.href = entry.demo;
    demo.target = '_blank';
    demo.rel = 'noopener noreferrer';
  } else {
    demo.classList.add('is-disabled');
    demo.setAttribute('aria-disabled', 'true');
    demo.title = t('community.noDemoTitle');
  }
  const repo = el('a', null, t('community.source'));
  if (entry.repo) {
    repo.href = entry.repo;
    repo.target = '_blank';
    repo.rel = 'noopener noreferrer';
  } else {
    repo.classList.add('is-disabled');
    repo.setAttribute('aria-disabled', 'true');
  }
  links.append(demo, repo);
  foot.append(links);
  card.append(foot);
  return card;
}

function render() {
  const list = filteredAndSorted();
  cardsEl.textContent = '';
  for (const entry of list) cardsEl.append(renderCard(entry));
  emptyEl.hidden = list.length !== 0 || entries.length === 0;
  countEl.textContent =
    list.length !== entries.length
      ? t('community.countMatch', { total: entries.length, matched: list.length })
      : t('community.count', { total: entries.length });
}

async function refreshStars() {
  const cache = readStarCache();
  const now = Date.now();
  let cacheChanged = false;
  await Promise.allSettled(
    entries.map(async (entry) => {
      const parsed = parseRepo(entry.repo);
      if (!parsed) return;
      const key = `${parsed.owner}/${parsed.repo}`.toLowerCase();
      const cached = cache[key];
      if (cached && now - cached.t < STAR_CACHE_TTL) {
        entry.stars = normalizeStars(cached.stars);
        return;
      }
      const response = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!response.ok) return;
      const data = await response.json();
      if (Number.isFinite(data.stargazers_count)) {
        entry.stars = normalizeStars(data.stargazers_count);
        cache[key] = { t: now, stars: entry.stars };
        cacheChanged = true;
      }
    }),
  );
  if (cacheChanged) writeStarCache(cache);
  render();
}

async function init() {
  applyStaticTranslations(LANG);
  try {
    const response = await fetch(LIST_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    entries = Array.isArray(data) ? data : Array.isArray(data?.entries) ? data.entries : [];
    render();
    refreshStars();
  } catch (error) {
    errorEl.hidden = false;
    errorEl.textContent = t('community.loadError', { message: error.message });
  }
}

langBtn?.addEventListener('click', () => {
  const next = LANG === 'zh' ? 'en' : 'zh';
  setLang(next);
  const url = new URL(location.href);
  url.searchParams.set('lang', next);
  location.href = url.toString();
});
searchEl.addEventListener('input', render);
sortEl.addEventListener('change', render);

init();
