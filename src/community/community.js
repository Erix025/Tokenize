// 社区故事线页面：读取 forks.json，支持搜索、按 Star 排序。
const LIST_URL = './forks.json';
const STAR_CACHE_KEY = 'tokenize-community-stars';
const STAR_CACHE_TTL = 10 * 60 * 1000;

const cardsEl = document.querySelector('#cards');
const emptyEl = document.querySelector('#empty');
const errorEl = document.querySelector('#load-error');
const countEl = document.querySelector('#count');
const searchEl = document.querySelector('#search');
const sortEl = document.querySelector('#sort');

let entries = [];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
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
      entry.name,
      entry.author,
      entry.description,
      Array.isArray(entry.tags) ? entry.tags.join(' ') : '',
      entry.repo,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
  const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN', { numeric: true });
  list.sort((a, b) => {
    if (sort === 'name') return byName(a, b);
    if (sort === 'author') {
      return String(a.author || '').localeCompare(String(b.author || ''), 'zh-Hans-CN', { numeric: true }) || byName(a, b);
    }
    return normalizeStars(b.stars) - normalizeStars(a.stars) || byName(a, b);
  });
  return list;
}

function renderCard(entry) {
  const card = el('article', `card${entry.official ? ' is-official' : ''}`);

  const top = el('div', 'card-top');
  top.append(el('h2', 'card-name', entry.name || '未命名故事线'));
  top.append(el('span', `badge${entry.official ? '' : ' community'}`, entry.official ? '官方' : '社区'));
  card.append(top);

  card.append(el('p', 'card-author', `作者：${entry.author || '匿名'}`));
  if (entry.description) card.append(el('p', 'card-desc', entry.description));

  const tags = Array.isArray(entry.tags) ? entry.tags.filter(Boolean) : [];
  if (tags.length) {
    const tagRow = el('div', 'tags');
    for (const tag of tags) tagRow.append(el('span', 'tag', `#${tag}`));
    card.append(tagRow);
  }

  const foot = el('div', 'card-foot');
  const stars = normalizeStars(entry.stars);
  foot.append(el('span', 'stars', `★ ${stars.toLocaleString('en-US')}`));

  const links = el('div', 'card-links');
  const demo = el('a', 'primary', '试玩');
  if (entry.demo) {
    demo.href = entry.demo;
    demo.target = '_blank';
    demo.rel = 'noopener noreferrer';
  } else {
    demo.classList.add('is-disabled');
    demo.setAttribute('aria-disabled', 'true');
    demo.title = '这个故事线还没有提供在线试玩地址';
  }
  const repo = el('a', null, '源码');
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
  countEl.textContent = `共 ${entries.length} 条故事线${list.length !== entries.length ? ` · 匹配 ${list.length} 条` : ''}`;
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
  try {
    const response = await fetch(LIST_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    entries = Array.isArray(data) ? data : Array.isArray(data?.entries) ? data.entries : [];
    render();
    refreshStars();
  } catch (error) {
    errorEl.hidden = false;
    errorEl.textContent = `读取故事线列表失败：${error.message}`;
  }
}

searchEl.addEventListener('input', render);
sortEl.addEventListener('change', render);

init();
