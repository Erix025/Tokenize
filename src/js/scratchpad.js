// 计算员草稿纸的示意图渲染器。
// 配置里每个主线科技带一个 scratchpad: { template, title, caption, data }，
// 这里按 template 把 data 画成手绘风格的小图。新增模板只需在这里加一个分支。
import { translate } from '../i18n/index.js';

const T = (lang) => (key, params) => translate(lang, key, params);

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svg(viewBox, inner, className = '') {
  return `<svg class="sp-svg ${className}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

function digits(text) {
  return String(text)
    .split('')
    .map((ch) => `<span class="sp-digit">${esc(ch === ' ' ? '&nbsp;' : ch)}</span>`)
    .join('');
}

function verticalSum({ a, op, b, result }) {
  return `
    <div class="sp-vertical" aria-hidden="true">
      <div class="sp-vrow"><span class="sp-vop"></span><span class="sp-vnum">${digits(a)}</span></div>
      <div class="sp-vrow"><span class="sp-vop">${esc(op)}</span><span class="sp-vnum">${digits(b)}</span></div>
      <div class="sp-vrule"></div>
      <div class="sp-vrow sp-vresult"><span class="sp-vop"></span><span class="sp-vnum">${digits(result)}</span></div>
    </div>`;
}

function matrixHtml(rows, { row = -1, col = -1, cellR = -1, cellC = -1 } = {}) {
  const body = rows
    .map(
      (cells, r) => `<div class="sp-mrow">${cells
        .map((value, c) => {
          const hot = (r === row) || (c === col) || (r === cellR && c === cellC);
          return `<span class="sp-mcell${hot ? ' sp-hot' : ''}">${esc(value)}</span>`;
        })
        .join('')}</div>`,
    )
    .join('');
  return `<div class="sp-matrix" role="img" aria-hidden="true">${body}</div>`;
}

function slicePath(cx, cy, r, start, end) {
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
}

const RENDERERS = {
  fingers(data) {
    const counts = data.counts || [1, 2, 3, 4, 5];
    const tips = [
      [70, 54, 'rotate(-24 70 92)'],
      [118, 30, 'rotate(-8 128 88)'],
      [154, 20, 'rotate(0 158 86)'],
      [190, 30, 'rotate(8 188 88)'],
      [232, 50, 'rotate(22 218 94)'],
    ];
    const fingers = tips
      .map(
        ([x, y, rot], i) => `
        <g transform="${rot}">
          <path class="sp-stroke sp-fill" d="M${x - 11} 98 L${x - 10} ${y + 18} Q${x} ${y - 4} ${x + 10} ${y + 18} L${x + 11} 98 Z" />
        </g>`,
      )
      .join('');
    const labels = tips
      .map(([x, y], i) => `<text class="sp-text" x="${x}" y="${y + 6}">${counts[i] ?? i + 1}</text>`)
      .join('');
    return svg(
      '0 0 300 150',
      `<path class="sp-stroke sp-fill" d="M98 92 C94 118 110 140 150 140 C190 140 206 118 202 92 C200 76 178 68 150 68 C122 68 100 76 98 92 Z" />
       ${fingers}${labels}
       <path class="sp-stroke sp-thin" d="M122 108 C136 116 164 116 178 108" />`,
      'sp-hand',
    );
  },

  matching(data, lang = 'zh') {
    const tr = T(lang);
    const pairs = data.pairs || 4;
    const rows = [];
    for (let i = 0; i < pairs; i += 1) {
      const y = 42 + i * 24;
      rows.push(
        `<circle class="sp-stroke sp-fill" cx="78" cy="${y}" r="9" />` +
          `<path class="sp-stroke sp-dash" d="M90 ${y} C 140 ${y - 12}, 182 ${y + 12}, 226 ${y}" />` +
          `<path class="sp-stroke sp-thick" d="M238 ${y - 11} L233 ${y + 11}" />`,
      );
    }
    return svg(
      '0 0 300 150',
      `<text class="sp-text sp-small" x="78" y="22">${esc(data.leftLabel || tr('scratch.matchingLeft'))}</text>
       <text class="sp-text sp-small" x="238" y="22">${esc(data.rightLabel || tr('scratch.matchingRight'))}</text>
       ${rows.join('')}`,
    );
  },

  tally(data) {
    const groups = data.groups || [4, 5];
    let cursor = 42;
    const parts = [];
    for (const size of groups) {
      const startX = cursor;
      for (let i = 0; i < size; i += 1) {
        const x = cursor + i * 13;
        const tilt = (i % 2 === 0 ? -1 : 1) * 3;
        parts.push(`<path class="sp-stroke sp-thick" d="M${x + tilt} 112 L${x - tilt} 38" />`);
      }
      if (size >= 5) {
        parts.push(
          `<path class="sp-stroke sp-thick sp-red" d="M${startX - 8} 96 L${startX + (size - 1) * 13 + 10} 52" />`,
        );
      }
      parts.push(
        `<text class="sp-text sp-small" x="${startX + ((size - 1) * 13) / 2}" y="136">${size}</text>`,
        `<path class="sp-stroke sp-thin" d="M${startX - 6} 118 C ${startX + 20} 112, ${startX + 44} 122, ${startX + (size - 1) * 13 + 6} 116" />`,
      );
      cursor += size * 13 + 46;
    }
    return svg('0 0 300 150', parts.join(''));
  },

  knots(data, lang = 'zh') {
    const tr = T(lang);
    const knots = data.knots || 5;
    const rope = 'M18 86 C 52 50, 86 116, 124 82 S 190 48, 226 84 S 272 112, 288 80';
    const dots = [];
    for (let i = 0; i < knots; i += 1) {
      const x = 58 + i * 46;
      const y = i % 2 === 0 ? 74 : 92;
      dots.push(
        `<circle class="sp-stroke sp-fill sp-knot" cx="${x}" cy="${y}" r="9" />` +
          `<path class="sp-stroke sp-thin" d="M${x - 4} ${y - 3} L${x + 4} ${y + 3} M${x + 4} ${y - 3} L${x - 4} ${y + 3}" />`,
      );
    }
    return svg(
      '0 0 300 150',
      `<path class="sp-stroke sp-thick sp-rope" d="${rope}" />
       ${dots.join('')}
       <text class="sp-text sp-small" x="150" y="136">${esc(data.label || tr('scratch.knotsLabel', { count: knots }))}</text>`,
    );
  },

  notches(data, lang = 'zh') {
    const tr = T(lang);
    const count = data.notches || 7;
    const marks = [];
    for (let i = 0; i < count; i += 1) {
      const x = 58 + i * 27 + (i >= 5 ? 12 : 0);
      marks.push(
        `<path class="sp-stroke sp-thick sp-cut" d="M${x} 48 L${x + 7} 72 L${x - 1} 98" />`,
      );
    }
    return svg(
      '0 0 300 150',
      `<path class="sp-stroke sp-fill sp-bone" d="M48 44 C 30 34, 22 58, 36 72 C 22 88, 32 112, 52 100 C 70 112, 100 108, 120 102 L 236 102 C 258 110, 280 104, 280 86 C 294 72, 288 48, 268 46 C 260 30, 234 30, 222 44 L 68 44 Z" />
       <path class="sp-stroke sp-thin" d="M70 60 L228 60" />
       ${marks.join('')}
       <text class="sp-text sp-small" x="150" y="132">${esc(tr('scratch.notchesCount', { count }))}</text>`,
    );
  },

  symbols(data) {
    const items = (data.items || []).map(
      ([glyph, value]) => `
        <span class="sp-symbol-item">
          <b class="sp-glyph">${esc(glyph)}</b>
          <span class="sp-arrow">→</span>
          <span class="sp-value">${esc(value)}</span>
        </span>`,
    );
    return `<div class="sp sp-symbols">${items.join('')}</div>`;
  },

  zero(data, lang = 'zh') {
    const tr = T(lang);
    const highlight = data.highlight ?? data.digits.indexOf(0);
    return `
      <div class="sp sp-place">
        <div class="sp-place-row">
          ${data.columns.map((c) => `<span class="sp-col-head">${esc(c)}</span>`).join('')}
        </div>
        <div class="sp-place-row sp-place-digits">
          ${data.digits
            .map(
              (d, i) =>
                `<span class="sp-place-cell${i === highlight ? ' sp-zero hl' : ''}">${esc(d)}</span>`,
            )
            .join('')}
        </div>
        <p class="sp-mini-note">${tr('scratch.zeroNote')}</p>
      </div>`;
  },

  placeValue(data) {
    return `
      <div class="sp sp-place">
        <div class="sp-place-row">
          ${data.columns.map((c) => `<span class="sp-col-head">${esc(c)}</span>`).join('')}
        </div>
        <div class="sp-place-row sp-place-digits">
          ${data.digits
            .map((d, i) => `<span class="sp-place-cell${d !== 0 && i > 0 ? ' hl' : ''}">${esc(d)}</span>`)
            .join('')}
        </div>
        <p class="sp-mini-note">${esc(data.expr || '')}</p>
      </div>`;
  },

  writtenExpr(data, lang = 'zh') {
    const tr = T(lang);
    return `
      <div class="sp sp-lines">
        ${(data.lines || [])
          .map((line) => `<div class="sp-line sp-eq-line">${esc(line)}</div>`)
          .join('')}
        <p class="sp-mini-note">${tr('scratch.writtenNote')}</p>
      </div>`;
  },

  addition(data) {
    return `
      <div class="sp sp-calc">
        ${verticalSum({ a: data.a, op: '+', b: data.b, result: data.result })}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  subtraction(data) {
    return `
      <div class="sp sp-calc">
        ${verticalSum({ a: data.a, op: '−', b: data.b, result: data.result })}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  multiplication(data) {
    return `
      <div class="sp sp-calc">
        ${verticalSum({ a: data.a, op: '×', b: data.b, result: data.result })}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  division(data, lang = 'zh') {
    const tr = T(lang);
    const steps = (data.steps || []).map((s) => `<div class="sp-step-line">${esc(s)}</div>`).join('');
    return `
      <div class="sp sp-division">
        <div class="sp-div-top">${esc(tr('scratch.quotient'))} <b>${esc(data.quotient)}</b></div>
        <div class="sp-div-main"><span class="sp-div-divisor">${esc(data.divisor)}</span><span class="sp-div-bracket">)</span><span class="sp-div-dividend">${esc(data.dividend)}</span><span class="sp-div-arrow">→ ${esc(data.quotient)}</span></div>
        <div class="sp-div-steps">${steps}</div>
      </div>`;
  },

  integers(data, lang = 'zh') {
    const tr = T(lang);
    return `
      <div class="sp sp-lines">
        <div class="sp-line">${esc(data.expr)}</div>
        <div class="sp-line sp-soft">= ${esc(data.mid || '')}</div>
        <div class="sp-line sp-eq-line">= ${esc(data.result)}</div>
        <p class="sp-mini-note">${tr('scratch.integerOrder')}</p>
      </div>`;
  },

  fraction(data) {
    const slices = data.slices || data.den || 4;
    const filled = data.filled ?? data.num ?? 3;
    const cx = 70;
    const cy = 70;
    const r = 46;
    let pie = '';
    for (let i = 0; i < slices; i += 1) {
      const start = -Math.PI / 2 + (i * 2 * Math.PI) / slices;
      const end = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / slices;
      pie += `<path class="sp-stroke sp-fill${i < filled ? ' sp-shade' : ''}" d="${slicePath(cx, cy, r, start, end)}" />`;
    }
    return `
      <div class="sp sp-fraction">
        ${svg('0 0 140 140', pie, 'sp-pie')}
        <div class="sp-frac-wrap">
          <span class="sp-frac"><b>${esc(data.num)}</b><i></i><b>${esc(data.den)}</b></span>
          <span class="sp-frac-eq">${esc(data.equation || '')}</span>
        </div>
      </div>`;
  },

  decimal(data) {
    return `
      <div class="sp sp-place">
        <div class="sp-place-row">
          ${data.columns.map((c) => `<span class="sp-col-head">${c === '·' ? '' : esc(c)}</span>`).join('')}
        </div>
        <div class="sp-place-row sp-place-digits">
          ${data.digits
            .map((d, i) => `<span class="sp-place-cell${d === '.' ? ' sp-dot' : i >= 2 ? ' hl' : ''}">${esc(d)}</span>`)
            .join('')}
        </div>
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  negative(data) {
    const from = data.from ?? -3;
    const to = data.to ?? 3;
    const mark = data.mark ?? -2;
    const x0 = 34;
    const x1 = 266;
    const y = 72;
    const step = (x1 - x0) / (to - from);
    const ticks = [];
    for (let v = from; v <= to; v += 1) {
      const x = x0 + (v - from) * step;
      ticks.push(
        `<path class="sp-stroke sp-thin" d="M${x} ${y - 9} L${x} ${y + 9}" />
         <text class="sp-text sp-small" x="${x}" y="${y + 28}">${v}</text>`,
      );
    }
    const mx = x0 + (mark - from) * step;
    return svg(
      '0 0 300 140',
      `<path class="sp-stroke sp-thick" d="M20 ${y} L280 ${y}" />
       <path class="sp-stroke sp-thick" d="M280 ${y} L266 ${y - 7} M280 ${y} L266 ${y + 7}" />
       ${ticks.join('')}
       <circle class="sp-stroke sp-shade-soft" cx="${mx}" cy="${y}" r="13" />
       <text class="sp-text sp-small sp-red-fill" x="150" y="${y - 24}">${esc(data.note || '')}</text>`,
    );
  },

  power(data, lang = 'zh') {
    const tr = T(lang);
    return `
      <div class="sp sp-lines sp-power">
        <div class="sp-line sp-eq-line">${esc(data.base)}<sup>${esc(data.exp)}</sup> = ${esc(data.expansion)} = <b>${esc(data.result)}</b></div>
        <p class="sp-mini-note">${esc(tr('scratch.powerNote', { base: data.base, exp: data.exp }))}</p>
      </div>`;
  },

  unknown(data, lang = 'zh') {
    const tr = T(lang);
    return `
      <div class="sp sp-lines">
        <div class="sp-line">${esc(data.equation)}</div>
        <div class="sp-line sp-soft">${esc(tr('scratch.unknownReverse'))}</div>
        <div class="sp-line sp-eq-line">${esc(data.answer)}</div>
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  linearEq(data, lang = 'zh') {
    const tr = T(lang);
    const steps = data.steps || [];
    return `
      <div class="sp sp-lines">
        ${steps
          .map(
            (line, i) =>
              `<div class="sp-line${i === steps.length - 1 ? ' sp-eq-line' : i > 0 ? ' sp-soft' : ''}">${esc(line)}</div>`,
          )
          .join('<div class="sp-down">↓</div>')}
        <p class="sp-mini-note">${esc(tr('scratch.linearNote'))}</p>
      </div>`;
  },

  systemEq(data) {
    const eqs = data.equations || [];
    return `
      <div class="sp sp-system">
        <div class="sp-brace">{</div>
        <div class="sp-system-eqs">
          ${eqs.map((line) => `<div class="sp-line">${esc(line)}</div>`).join('')}
        </div>
        <div class="sp-system-answer">${esc(data.answer || '')}</div>
      </div>`;
  },

  nineChapters(data, lang = 'zh') {
    const tr = T(lang);
    const chapters = data.chapters || [];
    const highlight = data.highlight ?? 7;
    return `
      <div class="sp sp-chapters">
        ${chapters
          .map(
            (name, i) => `<span class="sp-chapter${i === highlight ? ' hl' : ''}">${i + 1}. ${esc(name)}</span>`,
          )
          .join('')}
        <p class="sp-mini-note">${esc(tr('scratch.nineChaptersNote'))}</p>
      </div>`;
  },

  elimination(data) {
    const rows = (data.rows || [])
      .map(
        (cells) =>
          `<div class="sp-erow">${cells
            .map((c) => `<span class="sp-ecell${c === '|' ? ' sp-bar' : ''}">${esc(c)}</span>`)
            .join('')}</div>`,
      )
      .join('');
    return `
      <div class="sp sp-elimination">
        <div class="sp-etable">${rows}</div>
        <div class="sp-down">↓</div>
        <div class="sp-line sp-eq-line">${esc(data.step || '')}</div>
      </div>`;
  },

  vector(data) {
    const comps = data.components || ['3', '4'];
    return `
      <div class="sp sp-vector">
        ${svg(
          '0 0 170 140',
          `<path class="sp-stroke sp-thin sp-dash" d="M22 116 L150 116 M50 130 L50 14" />
           <path class="sp-stroke sp-thin" d="M150 116 L140 111 M150 116 L140 121 M50 14 L45 24 M50 14 L55 24" />
           <path class="sp-stroke sp-thick sp-red" d="M50 116 L116 46" />
           <path class="sp-stroke sp-thick sp-red" d="M116 46 L104 49 M116 46 L112 58" />
           <text class="sp-text sp-small" x="132" y="132">x</text>
           <text class="sp-text sp-small" x="30" y="26">y</text>`,
          'sp-axes',
        )}
        <div class="sp-vec-col">
          <span class="sp-vec-bracket">(</span>
          ${comps.map((c) => `<b>${esc(c)}</b>`).join('')}
          <span class="sp-vec-bracket">)</span>
        </div>
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  matrix(data) {
    return `
      <div class="sp sp-matrix-wrap">
        ${matrixHtml(data.rows || [])}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  matrixMultiply(data) {
    return `
      <div class="sp sp-matmul">
        ${matrixHtml(data.a || [], { row: 0 })}
        <span class="sp-mat-op">×</span>
        ${matrixHtml(data.b || [], { col: 1 })}
        <span class="sp-mat-op">=</span>
        ${matrixHtml(data.c || [], { cellR: 0, cellC: 1 })}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  dotProduct(data, lang = 'zh') {
    const tr = T(lang);
    const terms = (data.terms || []).map((t) => `<div class="sp-term">${esc(t)}</div>`).join('');
    return `
      <div class="sp sp-dot">
        <div class="sp-line">(${esc((data.a || []).join(', '))}) · (${esc((data.b || []).join(', '))})</div>
        <div class="sp-dot-terms">${terms}</div>
        <div class="sp-dot-sum">${esc(data.sum || '')}</div>
        <p class="sp-mini-note">${esc(tr('scratch.dotNote'))}</p>
      </div>`;
  },

  blockMatrix(data) {
    const blocks = data.blocks || [];
    return `
      <div class="sp sp-blocks">
        ${blocks
          .flat()
          .map((b, i) => `<span class="sp-block sp-block-${i % 4}">${esc(b)}</span>`)
          .join('')}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  verification(data) {
    return `
      <div class="sp sp-verify">
        ${(data.lines || [])
          .map((line) => `<div class="sp-check-line"><span class="sp-check">✓</span>${esc(line)}</div>`)
          .join('')}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  splitting(data) {
    return `
      <div class="sp sp-split">
        ${(data.tasks || [])
          .map(([who, task]) => `<div class="sp-split-row"><b>${esc(who)}</b><span class="sp-arrow">→</span><span>${esc(task)}</span></div>`)
          .join('')}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  pipeline(data) {
    return `
      <div class="sp sp-pipeline">
        ${(data.stations || [])
          .map(
            (name, i) =>
              `<span class="sp-station"><i>${i + 1}</i>${esc(name)}</span>${i < (data.stations || []).length - 1 ? '<span class="sp-pipe-arrow">→</span>' : ''}`,
          )
          .join('')}
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },

  modelInference(data, lang = 'zh') {
    const tr = T(lang);
    return `
      <div class="sp sp-infer">
        <div class="sp-infer-row">
          <span class="sp-infer-io">${esc(data.input || tr('scratch.inferInput'))}</span>
          <span class="sp-pipe-arrow">→</span>
          <span class="sp-infer-layers">
            ${(data.layers || []).map((l) => `<span class="sp-infer-layer">${esc(l)}</span>`).join('')}
          </span>
          <span class="sp-pipe-arrow">→</span>
          <span class="sp-infer-io sp-infer-out">${esc(data.output || tr('scratch.inferOutput'))}</span>
        </div>
        <p class="sp-mini-note">${esc(data.note || '')}</p>
      </div>`;
  },
};

function tierPerson(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <circle class="sp-stroke sp-fill" cx="0" cy="0" r="9" />
    <path class="sp-stroke sp-fill" d="M-12 25 C -12 11 -6 8 0 8 C 6 8 12 11 12 25 Z" />
    <path class="sp-stroke sp-thin" d="M-4 1 h2 M3 1 h2" />
  </g>`;
}

// 社会层级升级弹窗用的插画。
const TIER_SCENES = {
  group: (lang = 'zh') => {
    const tr = T(lang);
    return svg(
      '0 0 360 190',
      `
        <path class="sp-stroke sp-dash" d="M18 170 H342" />
        <text class="sp-text sp-small" x="180" y="24">${esc(tr('tierScene.groupLabel'))}</text>
        <path class="sp-stroke" d="M28 46 C 44 64 20 88 36 110" />
        <circle class="sp-stroke sp-fill" cx="34" cy="60" r="4.2" />
        <circle class="sp-stroke sp-fill" cx="30" cy="78" r="4.2" />
        <circle class="sp-stroke sp-fill" cx="34" cy="96" r="4.2" />
        ${tierPerson(115, 100)}
        ${tierPerson(180, 94)}
        ${tierPerson(245, 100)}
        <rect class="sp-stroke sp-fill" x="70" y="128" width="230" height="20" rx="4" />
        <path class="sp-stroke sp-thin" d="M86 148 V166 M284 148 V166" />
        <circle class="sp-stroke sp-shade" cx="102" cy="120" r="6" />
        <circle class="sp-stroke sp-shade" cx="120" cy="120" r="6" />
        <circle class="sp-stroke sp-fill" cx="138" cy="120" r="6" />
        <rect class="sp-stroke sp-fill" x="250" y="108" width="24" height="14" rx="1.5" transform="rotate(-4 262 115)" />
        <rect class="sp-stroke sp-fill" x="262" y="114" width="24" height="14" rx="1.5" transform="rotate(3 274 121)" />
      `,
      'tier-scene',
    );
  },
  team: (lang = 'zh') => {
    const tr = T(lang);
    return svg(
      '0 0 360 190',
      `
        <path class="sp-stroke sp-dash" d="M18 172 H342" />
        <text class="sp-text sp-small" x="180" y="20">${esc(tr('tierScene.teamLabel'))}</text>
        <rect class="sp-stroke sp-fill" x="120" y="34" width="120" height="44" rx="4" />
        <path class="sp-stroke sp-thin" d="M132 48 H180 M132 60 H172 M132 70 H166" />
        <text class="sp-text sp-small" x="216" y="54">✓</text>
        <text class="sp-text sp-small" x="216" y="69">✓</text>
        ${tierPerson(92, 96, 1.05)}
        <path class="sp-stroke sp-thin" d="M104 106 L128 80" />
        ${tierPerson(44, 114, 0.9)}
        ${tierPerson(148, 114, 0.9)}
        ${tierPerson(212, 114, 0.9)}
        ${tierPerson(316, 114, 0.9)}
        <rect class="sp-stroke sp-fill" x="26" y="140" width="140" height="14" rx="4" />
        <rect class="sp-stroke sp-fill" x="194" y="140" width="140" height="14" rx="4" />
        <path class="sp-stroke sp-thin" d="M38 154 V168 M154 154 V168 M206 154 V168 M322 154 V168" />
        <rect class="sp-stroke sp-fill" x="58" y="126" width="22" height="13" rx="1.5" transform="rotate(-3 69 132)" />
        <rect class="sp-stroke sp-fill" x="226" y="126" width="22" height="13" rx="1.5" transform="rotate(2 237 132)" />
      `,
      'tier-scene',
    );
  },
  workshop: (lang = 'zh') => {
    const tr = T(lang);
    return svg(
      '0 0 360 190',
      `
        <path class="sp-stroke sp-fill" d="M18 62 L180 18 L342 62 Z" />
        <path class="sp-stroke sp-dash" d="M18 62 V174 H342 V62" />
        <text class="sp-text sp-small" x="180" y="46">${esc(tr('tierScene.workshopLabel'))}</text>
        <path class="sp-stroke sp-thin" d="M58 78 H302" />
        <rect class="sp-stroke sp-fill" x="72" y="78" width="20" height="15" rx="1.5" transform="rotate(-5 82 85)" />
        <rect class="sp-stroke sp-fill" x="116" y="78" width="20" height="15" rx="1.5" transform="rotate(4 126 85)" />
        <rect class="sp-stroke sp-fill" x="160" y="78" width="20" height="15" rx="1.5" transform="rotate(-3 170 85)" />
        <text class="sp-text sp-small" x="252" y="98">✓</text>
        ${tierPerson(90, 106, 0.9)}
        ${tierPerson(146, 106, 0.9)}
        ${tierPerson(214, 106, 0.9)}
        ${tierPerson(278, 106, 0.9)}
        <rect class="sp-stroke sp-fill" x="40" y="132" width="130" height="15" rx="4" />
        <rect class="sp-stroke sp-fill" x="190" y="132" width="130" height="15" rx="4" />
        <path class="sp-stroke sp-thin" d="M54 147 V168 M156 147 V168 M204 147 V168 M306 147 V168" />
        <rect class="sp-stroke sp-fill" x="70" y="118" width="22" height="13" rx="1.5" transform="rotate(-3 81 124)" />
        <rect class="sp-stroke sp-fill" x="226" y="118" width="22" height="13" rx="1.5" transform="rotate(3 237 124)" />
        <rect class="sp-stroke sp-fill" x="258" y="118" width="22" height="13" rx="1.5" transform="rotate(-2 269 124)" />
        <ellipse class="sp-stroke sp-shade-soft" cx="326" cy="166" rx="16" ry="8" />
      `,
      'tier-scene',
    );
  },
  factory: (lang = 'zh') => {
    const tr = T(lang);
    return svg(
      '0 0 360 190',
      `
        <path class="sp-stroke sp-fill" d="M14 54 L180 12 L346 54 Z" />
        <path class="sp-stroke sp-dash" d="M22 54 V176 H338 V54" />
        <text class="sp-text sp-small" x="180" y="42">${esc(tr('tierScene.factoryLabel'))}</text>
        <g transform="translate(40 66)">
          <rect class="sp-stroke sp-fill" x="0" y="0" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="14" y="0" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-shade" x="28" y="0" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="0" y="14" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="14" y="14" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="28" y="14" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="0" y="28" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="14" y="28" width="12" height="12" rx="1.5" />
          <rect class="sp-stroke sp-fill" x="28" y="28" width="12" height="12" rx="1.5" />
        </g>
        <path class="sp-stroke sp-thin" d="M94 86 H112" />
        <text class="sp-text sp-small" x="118" y="87">→</text>
        <rect class="sp-stroke sp-fill" x="132" y="72" width="40" height="28" rx="4" />
        <text class="sp-text sp-small" x="152" y="87">${esc(tr('tierScene.stationFetch'))}</text>
        <text class="sp-text sp-small" x="178" y="87">→</text>
        <rect class="sp-stroke sp-fill" x="184" y="72" width="40" height="28" rx="4" />
        <text class="sp-text sp-small" x="204" y="87">${esc(tr('tierScene.stationMultiply'))}</text>
        <text class="sp-text sp-small" x="230" y="87">→</text>
        <rect class="sp-stroke sp-fill" x="236" y="72" width="40" height="28" rx="4" />
        <text class="sp-text sp-small" x="256" y="87">${esc(tr('tierScene.stationAccumulate'))}</text>
        <text class="sp-text sp-small" x="282" y="87">→</text>
        <rect class="sp-stroke sp-fill" x="288" y="72" width="40" height="28" rx="4" />
        <text class="sp-text sp-small" x="308" y="87">${esc(tr('tierScene.stationCopy'))}</text>
        ${tierPerson(56, 130, 0.72)}
        ${tierPerson(86, 130, 0.72)}
        ${tierPerson(116, 130, 0.72)}
        ${tierPerson(146, 130, 0.72)}
        ${tierPerson(214, 130, 0.72)}
        ${tierPerson(244, 130, 0.72)}
        ${tierPerson(274, 130, 0.72)}
        ${tierPerson(304, 130, 0.72)}
        <rect class="sp-stroke sp-fill" x="34" y="144" width="132" height="12" rx="4" />
        <rect class="sp-stroke sp-fill" x="194" y="144" width="132" height="12" rx="4" />
        <path class="sp-stroke sp-thin" d="M46 156 V170 M154 156 V170 M206 156 V170 M314 156 V170" />
      `,
      'tier-scene',
    );
  },
};

export function renderTierScene(scene, lang = 'zh') {
  const renderer = TIER_SCENES[scene];
  return renderer ? renderer(lang) : '';
}

export const TIER_SCENE_NAMES = Object.keys(TIER_SCENES);

export function renderScratchpad(template, data = {}, lang = 'zh') {
  const renderer = RENDERERS[template];
  if (!renderer) {
    const tr = T(lang);
    return `<div class="sp sp-empty">${esc(tr('scratch.empty'))}</div>`;
  }
  return renderer(data || {}, lang);
}

export const SCRATCHPAD_TEMPLATES = Object.keys(RENDERERS);
