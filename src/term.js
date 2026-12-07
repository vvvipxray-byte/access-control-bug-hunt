'use strict';

/** Tiny terminal styling toolkit (no dependencies). Honors NO_COLOR / FORCE_COLOR. */

const enabled = process.env.FORCE_COLOR ? true : Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const sgr = (open, close) => (s) => (enabled ? `\x1b[${open}m${s}\x1b[${close}m` : String(s));
const c256 = (n) => (s) => (enabled ? `\x1b[38;5;${n}m${s}\x1b[39m` : String(s));

const c = {
  bold: sgr(1, 22), dim: sgr(2, 22), italic: sgr(3, 23), underline: sgr(4, 24), inverse: sgr(7, 27),
  red: sgr(31, 39), green: sgr(32, 39), yellow: sgr(33, 39), blue: sgr(34, 39),
  magenta: sgr(35, 39), cyan: sgr(36, 39), white: sgr(37, 39), gray: sgr(90, 39),
  violet: c256(141), indigo: c256(105), orange: c256(215), teal: c256(80), pink: c256(211), slate: c256(245),
  bgFlag: (s) => (enabled ? `\x1b[48;5;22m\x1b[38;5;121m${s}\x1b[39m\x1b[49m` : String(s))
};

const strip = (s) => String(s).replace(/\x1b\[[0-9;]*m/g, '');
const width = (s) => [...strip(s)].length;
const padEnd = (s, n) => String(s) + ' '.repeat(Math.max(0, n - width(s)));
const padStart = (s, n) => ' '.repeat(Math.max(0, n - width(s))) + String(s);
const termWidth = () => Math.max(60, Math.min(process.stdout.columns || 100, 120));

function truncate(s, n) {
  const plain = strip(s);
  if (plain.length <= n) return s;
  return plain.slice(0, Math.max(0, n - 1)) + '…';
}

/** Word-wrap plain text to a width. */
function wrap(text, w) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (line && width(line) + 1 + width(word) > w) { out.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

/** Rounded box around lines. */
function box(lines, { title = '', color = c.violet, minWidth = 0, indent = 2 } = {}) {
  const inner = Math.max(minWidth, width(title) + 4, ...lines.map(width));
  const pad = ' '.repeat(indent);
  const top = title
    ? `${pad}${color('╭─ ')}${c.bold(title)} ${color('─'.repeat(Math.max(0, inner - width(title) - 1)) + '╮')}`
    : `${pad}${color('╭' + '─'.repeat(inner + 2) + '╮')}`;
  const body = lines.map((l) => `${pad}${color('│')} ${padEnd(l, inner)} ${color('│')}`);
  return [top, ...body, `${pad}${color('╰' + '─'.repeat(inner + 2) + '╯')}`].join('\n');
}

/** Simple aligned table. columns: [{ key, label, align, max }] */
function table(columns, rows, { indent = 2 } = {}) {
  const pad = ' '.repeat(indent);
  const cells = rows.map((r) => columns.map((col) => {
    const v = typeof col.get === 'function' ? col.get(r) : r[col.key];
    return col.max ? truncate(String(v ?? ''), col.max) : String(v ?? '');
  }));
  const widths = columns.map((col, i) => Math.max(width(col.label), ...cells.map((r) => width(r[i]))));
  const fmt = (vals, style = (x) => x) =>
    pad + vals.map((v, i) => (columns[i].align === 'right' ? padStart(v, widths[i]) : padEnd(v, widths[i]))).map(style).join('  ');
  const head = fmt(columns.map((col) => col.label), (x) => c.gray(c.bold(x)));
  const rule = pad + c.gray(widths.map((w) => '─'.repeat(w)).join('  '));
  return [head, rule, ...cells.map((r) => fmt(r))].join('\n');
}

function bar(frac, w = 28) {
  const filled = Math.round(Math.max(0, Math.min(1, frac)) * w);
  return c.indigo('█'.repeat(filled)) + c.gray('░'.repeat(w - filled));
}

const METHOD_COLORS = { GET: c.green, POST: c.yellow, PUT: c.violet, PATCH: c.cyan, DELETE: c.red, HEAD: c.slate, OPTIONS: c.slate };
const method = (m, w = 0) => (METHOD_COLORS[m] || c.white)(c.bold(padEnd(m, w)));
function status(code, text = '') {
  const s = `${code}${text ? ' ' + text : ''}`;
  if (code >= 500 || code === 0) return c.red(c.bold(s));
  if (code >= 400) return c.yellow(c.bold(s));
  if (code >= 300) return c.cyan(c.bold(s));
  return c.green(c.bold(s));
}
const DIFF = { Easy: c.green, Medium: c.yellow, Hard: c.red };
const difficulty = (d) => (DIFF[d] || c.white)(d);

const FLAG_RE = /FLAG\{[A-Za-z0-9_\-]+\}/g;
const markFlags = (s) => s.replace(FLAG_RE, (f) => (enabled ? c.bgFlag(c.bold(` ${f} `)) : f));

/** Pretty, colorized JSON. */
function json(value, indent = 2) {
  const text = JSON.stringify(value, null, 2);
  if (text === undefined) return '';
  const re = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  const colored = text.replace(re, (m, str, colon, bool, nul, num) => {
    if (str) return colon ? c.indigo(str) + colon : markFlags(c.teal(str));
    if (bool) return c.pink(bool);
    if (nul) return c.gray(nul);
    return c.orange(num);
  });
  const pad = ' '.repeat(indent);
  return colored.split('\n').map((l) => pad + l).join('\n');
}

module.exports = { c, enabled, strip, width, padEnd, padStart, truncate, wrap, box, table, bar, method, status, difficulty, json, markFlags, FLAG_RE, termWidth };
