// 轻量 i18n：语言检测与保存、文案查询、静态 DOM 翻译。
// 不依赖游戏内容数据，社区页面也可以直接复用。
import { MESSAGES_ZH } from './messages.zh.js';
import { MESSAGES_EN } from './messages.en.js';

export const LANGUAGES = ['zh', 'en'];
export const DEFAULT_LANG = 'zh';
export const LANG_KEY = 'gc:tokenize:lang';

const MESSAGES = { zh: MESSAGES_ZH, en: MESSAGES_EN };

export function normalizeLang(value) {
  if (typeof value !== 'string') return null;
  const lowered = value.toLowerCase();
  if (lowered.startsWith('zh')) return 'zh';
  if (lowered.startsWith('en')) return 'en';
  return null;
}

// 语言优先级：?lang= 参数 → 本地保存 → 浏览器语言 → 中文。
export function detectLang() {
  try {
    const urlLang = normalizeLang(new URLSearchParams(location.search).get('lang'));
    if (urlLang) return urlLang;
  } catch {
    // 非浏览器环境忽略
  }
  try {
    const stored = normalizeLang(localStorage.getItem(LANG_KEY));
    if (stored) return stored;
  } catch {
    // 禁用本地存储时忽略
  }
  try {
    if (typeof navigator !== 'undefined') {
      const navLang = normalizeLang(navigator.language);
      if (navLang) return navLang;
    }
  } catch {
    // 忽略
  }
  return DEFAULT_LANG;
}

export function setLang(lang) {
  const next = normalizeLang(lang) || DEFAULT_LANG;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    // 禁用本地存储时只在当前页面生效
  }
  return next;
}

export function htmlLang(lang) {
  return lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en' : lang;
}

export function translate(lang, key, params) {
  const catalog = MESSAGES[lang] || MESSAGES[DEFAULT_LANG];
  let text = catalog[key];
  if (text === undefined) text = MESSAGES[DEFAULT_LANG][key];
  if (text === undefined) return key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined || params[name] === null ? match : String(params[name]),
  );
}

export function hasMessage(lang, key) {
  return Boolean(MESSAGES[lang] && Object.prototype.hasOwnProperty.call(MESSAGES[lang], key));
}

// 当前语言或回退语言里存在该 key 时才覆盖静态节点；避免新旧资源缓存错配时把 key 名直接显示出来
export function isTranslatable(lang, key) {
  return hasMessage(lang, key) || hasMessage(DEFAULT_LANG, key);
}

export function messageKeys(lang) {
  return Object.keys(MESSAGES[lang] || {});
}

// 给带 data-i18n / data-i18n-html / data-i18n-attr 的静态节点套上当前语言。
// data-i18n-attr 形如 "aria-label:key1;title:key2"。
export function applyStaticTranslations(lang) {
  if (typeof document === 'undefined') return;
  const t = (key, params) => translate(lang, key, params);
  document.documentElement.lang = htmlLang(lang);
  for (const node of document.querySelectorAll('[data-i18n]')) {
    if (isTranslatable(lang, node.dataset.i18n)) node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll('[data-i18n-html]')) {
    if (isTranslatable(lang, node.dataset.i18nHtml)) node.innerHTML = t(node.dataset.i18nHtml);
  }
  for (const node of document.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of node.dataset.i18nAttr.split(';')) {
      const sep = pair.indexOf(':');
      if (sep === -1) continue;
      const attr = pair.slice(0, sep).trim();
      const key = pair.slice(sep + 1).trim();
      if (attr && key && isTranslatable(lang, key)) node.setAttribute(attr, t(key));
    }
  }
}
