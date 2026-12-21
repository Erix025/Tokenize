// 数字显示。所有显示都走这里，方便统一调整精度。

function trimZeros(text) {
  return text.replace(/\.?0+$/, '');
}

// 资源、成本、速率用：小数字保留最多两位小数，大数字用千分位或万 / 亿（英文用 K / M / B / T）。
export function formatAmount(value, lang = 'zh') {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const n = Math.abs(value);
  if (lang === 'en') {
    if (n >= 1e12) return sign + trimZeros((n / 1e12).toFixed(2)) + 'T';
    if (n >= 1e9) return sign + trimZeros((n / 1e9).toFixed(2)) + 'B';
    if (n >= 1e6) return sign + trimZeros((n / 1e6).toFixed(2)) + 'M';
    if (n >= 1e3) return sign + trimZeros((n / 1e3).toFixed(2)) + 'K';
  } else {
    if (n >= 1e12) return sign + trimZeros((n / 1e12).toFixed(2)) + '万亿';
    if (n >= 1e8) return sign + trimZeros((n / 1e8).toFixed(2)) + '亿';
    if (n >= 1e4) return sign + trimZeros((n / 1e4).toFixed(2)) + '万';
  }
  if (n >= 1000) return sign + Math.round(n).toLocaleString('en-US');
  if (n >= 100) return sign + trimZeros(n.toFixed(1));
  return sign + String(Math.round(n * 100) / 100);
}

// 公式里的因子用：N / Nmax 显示整数，其余保留两位小数（接近 1 的利用率多留几位，避免直接显示成 1.00）。
export function formatFactor(factor, value, lang = 'zh') {
  if (!Number.isFinite(value)) return '0';
  if (factor === 'N' || factor === 'Nmax') return String(Math.round(value));
  const abs = Math.abs(value);
  if (abs >= 1000) return formatAmount(value, lang);
  if (abs > 0.995 && abs < 1) return value.toFixed(4);
  return value.toFixed(2);
}

export function formatTps(value, lang = 'zh') {
  if (!Number.isFinite(value)) return '0.00';
  if (Math.abs(value) >= 1000) return formatAmount(value, lang);
  return value.toFixed(2);
}

// 公式变化时飘出来的小标注：如 +1、×1.50。
export function formatDelta(factor, before, after) {
  if (factor === 'N' || factor === 'Nmax') {
    const diff = Math.round(after - before);
    return (diff >= 0 ? '+' : '') + diff;
  }
  if (before > 0) {
    const ratio = after / before;
    if (Math.abs(ratio - 1) > 1e-9) return `×${ratio.toFixed(2)}`;
  }
  const diff = after - before;
  return (diff >= 0 ? '+' : '') + diff.toFixed(2);
}

export function formatPercent(ratio) {
  return `${Math.round(ratio * 100)}%`;
}
