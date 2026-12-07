#!/usr/bin/env node
'use strict';

/**
 * hunt — terminal client for the Access Control Bug Hunt lab.
 *
 *   node hunt                       interactive shell
 *   node hunt <command> [args...]   run one command and exit
 *
 * Cookies are kept in .hunt-session.json so one-shot commands share a session.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execFile } = require('child_process');
const T = require('./src/term');
const { c } = T;

/* ------------------------------------------------------------------ */
/* Options & session                                                   */
/* ------------------------------------------------------------------ */

const argv = process.argv.slice(2);
let BASE = process.env.HUNT_URL || `http://127.0.0.1:${process.env.PORT || 3000}`;
const urlIdx = argv.indexOf('--url');
if (urlIdx >= 0) { BASE = argv[urlIdx + 1] || BASE; argv.splice(urlIdx, 2); }
BASE = BASE.replace(/\/+$/, '');
const YES = argv.includes('--yes') || argv.includes('-y');
for (const f of ['--yes', '-y']) { const i = argv.indexOf(f); if (i >= 0) argv.splice(i, 1); }

const SESSION_FILE = path.join(__dirname, '.hunt-session.json');
const session = { cookies: {}, pending: [] };
try {
  const saved = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  if (saved.base === BASE) Object.assign(session, { cookies: saved.cookies || {}, pending: saved.pending || [] });
} catch { /* no session yet */ }
const saveSession = () => {
  try { fs.writeFileSync(SESSION_FILE, JSON.stringify({ base: BASE, ...session }, null, 2)); } catch { /* read-only fs */ }
};

let INTERACTIVE = false;
let rl = null;
let lastState = null;
const out = (...lines) => console.log(lines.join('\n'));
const blank = () => console.log();
const info = (msg) => out(`  ${c.cyan('ℹ')} ${msg}`);
const ok = (msg) => out(`  ${c.green('✓')} ${msg}`);
const warn = (msg) => out(`  ${c.yellow('!')} ${msg}`);
const fail = (msg) => out(`  ${c.red('✗')} ${msg}`);

class CliError extends Error {}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

async function request(method, urlPath, { body, headers = {} } = {}) {
  const h = { ...headers };
  const jar = Object.entries(session.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  if (jar) h.Cookie = jar;
  if (body !== undefined && !Object.keys(h).some((k) => k.toLowerCase() === 'content-type')) h['Content-Type'] = 'application/json';
  const t0 = process.hrtime.bigint();
  let res;
  try {
    res = await fetch(BASE + urlPath, { method, headers: h, body: ['GET', 'HEAD'].includes(method) ? undefined : body, redirect: 'manual' });
  } catch (e) {
    throw new CliError(`Can't reach the lab at ${c.bold(BASE)} (${e.cause?.code || e.message}).\n    Start it in another terminal with ${c.cyan('npm start')}, or pass ${c.cyan('--url <address>')}.`);
  }
  for (const sc of res.headers.getSetCookie()) {
    const [pair, ...attrs] = sc.split(';');
    const i = pair.indexOf('=');
    const name = pair.slice(0, i).trim();
    const value = pair.slice(i + 1).trim();
    if (attrs.some((a) => /^\s*max-age=0\s*$/i.test(a)) || value === '') delete session.cookies[name];
    else session.cookies[name] = value;
  }
  saveSession();
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  return {
    method, path: urlPath, status: res.status, statusText: res.statusText, ok: res.ok,
    headers: [...res.headers.entries()], text, data,
    ms: Number((process.hrtime.bigint() - t0) / 1000000n), size: Buffer.byteLength(text)
  };
}

async function api(method, urlPath, bodyObj) {
  return request(method, urlPath, { body: bodyObj === undefined ? undefined : JSON.stringify(bodyObj) });
}

async function getState() {
  const r = await api('GET', '/api/lab/state');
  lastState = r.data;
  return lastState;
}
async function getChallenges() {
  const r = await api('GET', '/api/lab/challenges');
  return Array.isArray(r.data) ? r.data : [];
}

async function findChallenge(ref) {
  const list = await getChallenges();
  if (!ref) throw new CliError(`Which challenge? Use a number (1-${list.length}) or an id. Try ${c.cyan('challenges')}.`);
  const n = Number(ref);
  const ch = Number.isInteger(n) && n >= 1 && n <= list.length ? list[n - 1] : list.find((x) => x.id === ref);
  if (!ch) throw new CliError(`No challenge "${ref}". Try ${c.cyan('challenges')} to see the list.`);
  return { ch, index: list.indexOf(ch) + 1, list };
}

/* ------------------------------------------------------------------ */
/* Argument parsing                                                    */
/* ------------------------------------------------------------------ */

/** Shell-like tokenizer that keeps raw JSON objects/arrays intact. */
function tokenize(line) {
  const tokens = [];
  let i = 0;
  while (i < line.length) {
    while (i < line.length && /\s/.test(line[i])) i++;
    if (i >= line.length) break;
    if (line[i] === '{' || line[i] === '[') {
      const start = i;
      let depth = 0;
      let inStr = false;
      for (; i < line.length; i++) {
        const ch = line[i];
        if (inStr) { if (ch === '\\') i++; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true;
        else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') { depth--; if (depth === 0) { i++; break; } }
      }
      tokens.push(line.slice(start, i));
      continue;
    }
    let tok = '';
    while (i < line.length && !/\s/.test(line[i])) {
      const ch = line[i];
      if (ch === '"' || ch === "'") {
        const q = ch;
        i++;
        while (i < line.length && line[i] !== q) {
          if (q === '"' && line[i] === '\\' && i + 1 < line.length) i++;
          tok += line[i++];
        }
        i++;
      } else { tok += ch; i++; }
    }
    tokens.push(tok);
  }
  return tokens;
}

/** Accepts strict JSON, or the "{role:admin}" form PowerShell produces after stripping quotes. */
function parseJsonBody(raw) {
  try { return JSON.parse(raw); } catch { /* try relaxed */ }
  const relaxed = raw
    .replace(/([{,]\s*)([A-Za-z_$][\w$-]*)\s*:/g, '$1"$2":')
    .replace(/:\s*([^,"{}[\]\s][^,{}[\]]*?)\s*(?=[,}\]])/g, (m, v) => (/^(true|false|null|-?\d+(\.\d+)?)$/.test(v) ? `:${v}` : `:${JSON.stringify(v)}`));
  try { return JSON.parse(relaxed); } catch { throw new CliError(`Body is not valid JSON: ${raw}\n    Tip: use ${c.cyan('key=value')} and ${c.cyan('key:=123')} pairs instead.`); }
}

function parseLoose(v) {
  try { return JSON.parse(v); } catch { return v; }
}

function parseRequestArgs(tokens) {
  const headers = {};
  const fields = {};
  let verbose = false;
  let raw = false;
  let body;
  let hasFields = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    let m;
    if (t === '-v' || t === '--verbose') { verbose = true; continue; }
    if (t === '--raw') { raw = true; continue; }
    if (t === '-H' || t === '--header') {
      const h = tokens[++i] || '';
      const k = h.indexOf(':');
      if (k < 1) throw new CliError(`Header must look like ${c.cyan('"Name: value"')}`);
      headers[h.slice(0, k).trim()] = h.slice(k + 1).trim();
      continue;
    }
    if (/^[[{]/.test(t)) { body = parseJsonBody(t); continue; }
    if ((m = t.match(/^([^=:\s]+):=(.*)$/s))) { fields[m[1]] = parseLoose(m[2]); hasFields = true; continue; }
    if ((m = t.match(/^([^=:\s]+)=(.*)$/s))) { fields[m[1]] = m[2]; hasFields = true; continue; }
    if ((m = t.match(/^([A-Za-z0-9-]+):(.*)$/s))) { headers[m[1]] = m[2].trim(); continue; }
    throw new CliError(`Don't understand "${t}".\n    Use ${c.cyan('key=value')} (string), ${c.cyan('key:=json')} (number/bool), ${c.cyan('Header:value')}, ${c.cyan('-H "Header: value"')} or a JSON body.`);
  }
  if (hasFields) body = { ...(body && typeof body === 'object' ? body : {}), ...fields };
  return { headers, verbose, raw, body: body === undefined ? undefined : JSON.stringify(body) };
}

function normalizePath(p) {
  if (!p) throw new CliError(`Missing path, e.g. ${c.cyan('get /api/me')}`);
  // Git Bash (MSYS) rewrites "/api/x" into "C:/Program Files/Git/api/x" — undo that.
  p = p.replace(/^[A-Za-z]:[\\/](?:.*?[\\/])?Git[\\/]/i, '/');
  if (/^https?:\/\//i.test(p)) {
    const u = new URL(p);
    if (u.origin !== new URL(BASE).origin) throw new CliError(`Only the lab (${BASE}) is in scope.`);
    return u.pathname + u.search;
  }
  return '/' + p.replace(/^\/+/, '');
}

/* ------------------------------------------------------------------ */
/* Output helpers                                                      */
/* ------------------------------------------------------------------ */

function printResponse(r, { verbose = false, raw = false, sentHeaders = {}, sentBody } = {}) {
  blank();
  if (verbose) {
    out(`  ${c.gray('›')} ${T.method(r.method)} ${c.bold(r.path)}`);
    for (const [k, v] of Object.entries(sentHeaders)) out(`  ${c.gray('›')} ${c.indigo(k)}: ${v}`);
    if (sentBody) out(`  ${c.gray('›')} ${c.gray(sentBody)}`);
    blank();
  }
  out(`  ${T.status(r.status, r.statusText)}  ${c.gray('·')}  ${T.method(r.method)} ${c.white(r.path)}  ${c.gray(`· ${r.ms} ms · ${r.size} B`)}`);
  if (verbose) {
    blank();
    for (const [k, v] of r.headers) out(`  ${c.indigo(T.padEnd(k, 24))} ${c.gray(v)}`);
  }
  blank();
  if (raw || r.data === null) {
    const text = r.text || c.gray('(empty body)');
    out(text.split('\n').map((l) => '  ' + T.markFlags(l)).join('\n'));
  } else {
    out(T.json(r.data));
  }
  announceFlags(r.text);
}

function announceFlags(text) {
  const flags = [...new Set(String(text || '').match(T.FLAG_RE) || [])];
  if (!flags.length) { blank(); return; }
  for (const f of flags) if (!session.pending.includes(f)) session.pending.push(f);
  saveSession();
  blank();
  const how = INTERACTIVE ? `type ${c.cyan(c.bold('submit'))} to claim it` : `run ${c.cyan(c.bold('node hunt submit'))} to claim it`;
  out(T.box([...flags.map((f) => c.bgFlag(c.bold(` ${f} `))), '', c.gray('Nice find! ') + how], { title: '⚑ FLAG CAPTURED', color: c.green }));
  blank();
}

function header(title, subtitle = '') {
  blank();
  out(`  ${c.violet('▍')}${c.bold(title)}${subtitle ? '  ' + c.gray(subtitle) : ''}`);
  blank();
}

function requireLogin() {
  if (lastState && !lastState.user) throw new CliError(`You are not signed in. Run ${c.cyan('login')} first.`);
}

async function confirm(question) {
  if (YES) return true;
  if (!INTERACTIVE) throw new CliError(`This needs confirmation. Re-run with ${c.cyan('--yes')}.`);
  return new Promise((resolve) => rl.question(`  ${c.yellow('?')} ${question} ${c.gray('(y/N)')} `, (a) => resolve(/^y(es)?$/i.test(a.trim()))));
}

/* ------------------------------------------------------------------ */
/* Commands                                                            */
/* ------------------------------------------------------------------ */

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

const COMMANDS = {
  help: { group: 'General', usage: 'help [command]', desc: 'Show this help', run: cmdHelp },
  status: { group: 'General', usage: 'status', desc: 'Score, progress and lab mode', run: cmdStatus },
  open: { group: 'General', usage: 'open', desc: 'Open the web UI in your browser', run: cmdOpen },
  clear: { group: 'General', usage: 'clear', desc: 'Clear the screen', run: async () => console.clear() },
  exit: { group: 'General', usage: 'exit', desc: 'Leave the shell', run: async () => { if (rl) rl.close(); } },

  login: { group: 'Portal', usage: 'login [name] [password]', desc: 'Sign in (john, or John Israel Molejon / john123)', run: cmdLogin },
  logout: { group: 'Portal', usage: 'logout', desc: 'Sign out', run: cmdLogout },
  whoami: { group: 'Portal', usage: 'whoami', desc: 'Show your portal account', run: cmdWhoami },

  get: { group: 'Requests', usage: 'get <path> [options]', desc: 'Send a GET request', run: (a) => cmdRequest('GET', a) },
  post: { group: 'Requests', usage: 'post <path> [body]', desc: 'Send a POST request', run: (a) => cmdRequest('POST', a) },
  put: { group: 'Requests', usage: 'put <path> [body]', desc: 'Send a PUT request', run: (a) => cmdRequest('PUT', a) },
  patch: { group: 'Requests', usage: 'patch <path> [body]', desc: 'Send a PATCH request', run: (a) => cmdRequest('PATCH', a) },
  delete: { group: 'Requests', usage: 'delete <path>', desc: 'Send a DELETE request', run: (a) => cmdRequest('DELETE', a) },
  head: { group: 'Requests', usage: 'head <path>', desc: 'Send a HEAD request', run: (a) => cmdRequest('HEAD', a) },
  options: { group: 'Requests', usage: 'options <path>', desc: 'Send an OPTIONS request', run: (a) => cmdRequest('OPTIONS', a) },
  cookies: { group: 'Requests', usage: 'cookies', desc: 'List cookies (decodes Base64 values)', run: cmdCookies },
  cookie: { group: 'Requests', usage: 'cookie <name> <value>', desc: 'Set or change a cookie', run: cmdCookie },
  decode: { group: 'Requests', usage: 'decode <base64>', desc: 'Base64-decode a value', run: cmdDecode },
  encode: { group: 'Requests', usage: 'encode <text>', desc: 'Base64-encode a value', run: cmdEncode },

  challenges: { group: 'Challenges', usage: 'challenges', desc: 'List all challenges', run: cmdChallenges },
  challenge: { group: 'Challenges', usage: 'challenge <n|id>', desc: 'Objective, hints and write-up', run: cmdChallenge },
  hint: { group: 'Challenges', usage: 'hint <n|id>', desc: 'Reveal the next hint (costs points)', run: cmdHint },
  submit: { group: 'Challenges', usage: 'submit [FLAG{...}]', desc: 'Submit a flag (no argument = flags you just found)', run: cmdSubmit },

  mode: { group: 'Lab', usage: 'mode [vulnerable|patched]', desc: 'Show or switch the server mode', run: cmdMode },
  activity: { group: 'Lab', usage: 'activity [count]', desc: 'Requests the server received from you', run: cmdActivity },
  reset: { group: 'Lab', usage: 'reset [all]', desc: 'Restore portal data (all = also clear progress)', run: cmdReset }
};
const ALIASES = { '?': 'help', quit: 'exit', q: 'exit', ls: 'challenges', list: 'challenges', show: 'challenge', ch: 'challenge', me: 'whoami', st: 'status', log: 'activity', cls: 'clear', del: 'delete' };

async function cmdHelp([topic]) {
  if (topic) {
    const name = ALIASES[topic] || topic;
    const cmd = COMMANDS[name];
    if (!cmd) throw new CliError(`Unknown command "${topic}".`);
    header(cmd.usage);
    out(`  ${cmd.desc}`);
    if (cmd.group === 'Requests' && METHODS.includes(name)) out('', ...REQUEST_HELP);
    blank();
    return;
  }
  header('Access Control Bug Hunt — terminal client', INTERACTIVE ? '' : 'usage: node hunt <command> [args]');
  const groups = {};
  for (const [, cmd] of Object.entries(COMMANDS)) (groups[cmd.group] = groups[cmd.group] || []).push(cmd);
  for (const [g, cmds] of Object.entries(groups)) {
    out(`  ${c.violet(c.bold(g.toUpperCase()))}`);
    for (const cmd of cmds) out(`    ${c.cyan(T.padEnd(cmd.usage, 30))} ${c.gray(cmd.desc)}`);
    blank();
  }
  out(...REQUEST_HELP);
  blank();
}

const REQUEST_HELP = [
  `  ${c.violet(c.bold('REQUEST SYNTAX'))}`,
  `    ${c.white('key=value')}            ${c.gray('string field in the JSON body')}`,
  `    ${c.white('key:=123')}             ${c.gray('raw JSON field (numbers, true/false, objects)')}`,
  `    ${c.white('{"key":"value"}')}      ${c.gray('a full JSON body')}`,
  `    ${c.white('Header-Name:value')}    ${c.gray('request header  (or  -H "Header-Name: value")')}`,
  `    ${c.white('-v')}                   ${c.gray('show request & response headers')}`,
  `    ${c.white('--raw')}                ${c.gray('print the body without formatting')}`,
  '',
  `  ${c.violet(c.bold('EXAMPLES'))}`,
  `    ${c.cyan('get /api/me')}`,
  `    ${c.cyan('get /api/documents/12')}`,
  `    ${c.cyan('patch /api/me title="Senior Engineer"')}`,
  `    ${c.cyan('post /api/account/email userId:=2 email=john@northwind.example')}`,
  `    ${c.cyan('get /robots.txt')}`
];

async function cmdStatus() {
  const st = await getState();
  const list = await getChallenges();
  const solved = Object.keys(st.solved).length;
  const hints = Object.values(st.hints).reduce((a, b) => a + b, 0);
  const next = list.find((x) => !x.solved);
  const mode = st.secure ? c.green(c.bold('PATCHED')) : c.red(c.bold('VULNERABLE'));
  const lines = [
    `${c.gray('Player   ')} ${st.user ? `${c.bold(st.user.name)} ${c.gray(`(${st.user.username}, ${st.user.role})`)}` : c.yellow('not signed in')}`,
    `${c.gray('Mode     ')} ${mode}`,
    `${c.gray('Score    ')} ${c.bold(String(st.score))} ${c.gray(`/ ${st.maxScore}`)}`,
    `${c.gray('Progress ')} ${T.bar(solved / st.total)} ${c.bold(`${solved}/${st.total}`)}`,
    `${c.gray('Hints    ')} ${hints} used  ${c.gray('·')}  ${st.attempts} flag submission${st.attempts === 1 ? '' : 's'}`
  ];
  if (next) lines.push('', `${c.gray('Up next  ')} ${c.cyan(`#${list.indexOf(next) + 1}`)} ${c.bold(next.title)} ${c.gray('·')} ${T.difficulty(next.difficulty)}`);
  else lines.push('', c.green(c.bold('All flags captured! Switch to patched mode and verify the fixes.')));
  blank();
  out(T.box(lines, { title: 'ACCESS CONTROL BUG HUNT', minWidth: 54 }));
  blank();
}

async function cmdLogin(args) {
  // "login John Israel Molejon john123" → name = all words but the last, password = last word.
  // "login John Israel Molejon" / "login john" / "login" → default password for the player.
  let user = 'john';
  let password = 'john123';
  if (args.length > 1 && /\d/.test(args[args.length - 1])) {
    user = args.slice(0, -1).join(' ');
    password = args[args.length - 1];
  } else if (args.length) {
    user = args.join(' ');
  }
  const r = await api('POST', '/api/auth/login', { username: user, password });
  if (!r.ok) throw new CliError((r.data && r.data.error) || `Login failed (${r.status}).`);
  await getState();
  blank();
  ok(`Signed in as ${c.bold(r.data.user.name)} ${c.gray(`· ${r.data.user.title} · user #${r.data.user.id} · role ${r.data.user.role}`)}`);
  info(`Try ${c.cyan('challenges')} to see your targets, or ${c.cyan('get /api/me')} to start exploring.`);
  blank();
}

async function cmdLogout() {
  await api('POST', '/api/auth/logout');
  await getState();
  blank(); ok('Signed out.'); blank();
}

async function cmdWhoami() {
  const r = await api('GET', '/api/me');
  if (r.status === 401) throw new CliError(`Not signed in. Run ${c.cyan('login')}.`);
  const u = r.data;
  blank();
  out(T.box([
    `${c.bold(u.name)}  ${c.gray(`@${u.username} · #${u.id}`)}`,
    c.gray(`${u.title} · ${u.department}`),
    '',
    `${c.gray('Role     ')} ${u.role === 'admin' ? c.red(c.bold(u.role)) : c.bold(u.role)}`,
    `${c.gray('Email    ')} ${u.email}`,
    `${c.gray('Phone    ')} ${u.phone}`,
    `${c.gray('Location ')} ${u.location}`
  ], { title: 'NORTHWIND PORTAL · YOUR ACCOUNT', color: c.blue, minWidth: 50 }));
  blank();
}

async function cmdRequest(method, args) {
  const [p, ...rest] = args;
  const urlPath = normalizePath(p);
  const opts = parseRequestArgs(rest);
  if (opts.body !== undefined && ['GET', 'HEAD'].includes(method)) warn(`${method} requests can't carry a body — it will be ignored.`);
  const r = await request(method, urlPath, { body: opts.body, headers: opts.headers });
  printResponse(r, { verbose: opts.verbose, raw: opts.raw, sentHeaders: opts.headers, sentBody: opts.body });
  if (r.status === 401 && urlPath.startsWith('/api/')) info(`You're not signed in — run ${c.cyan('login')} first.`);
}

function decodeCookieValue(v) {
  let s = v;
  try { s = decodeURIComponent(v); } catch { /* raw */ }
  try {
    const decoded = Buffer.from(s, 'base64').toString('utf8');
    if (/^[\x20-\x7e]+$/.test(decoded) && /^[{[]/.test(decoded)) return decoded;
  } catch { /* not base64 */ }
  return null;
}

async function cmdCookies() {
  header('Cookie jar', BASE);
  const entries = Object.entries(session.cookies);
  if (!entries.length) { info('No cookies yet. Run login.'); blank(); return; }
  for (const [k, v] of entries) {
    out(`  ${c.indigo(c.bold(T.padEnd(k, 10)))} ${k === 'lab_sid' ? c.gray(v.slice(0, 12) + '…  (HttpOnly lab session)') : v}`);
    const d = decodeCookieValue(v);
    if (d) out(`  ${' '.repeat(10)} ${c.gray('↳ base64 →')} ${c.teal(d)}`);
  }
  blank();
}

async function cmdCookie([name, ...valueParts]) {
  if (!name) return cmdCookies();
  const value = valueParts.join(' ');
  if (!value) throw new CliError(`Usage: ${c.cyan('cookie <name> <value>')}   (use ${c.cyan('cookie <name> --delete')} to remove)`);
  if (value === '--delete') { delete session.cookies[name]; saveSession(); blank(); ok(`Cookie ${c.bold(name)} removed.`); blank(); return; }
  if (name === 'lab_sid') warn('Changing lab_sid switches you to a different lab session.');
  session.cookies[name] = encodeURIComponent(value).replace(/%3D/g, '=');
  saveSession();
  blank();
  ok(`Cookie ${c.bold(name)} set to ${c.teal(value)}`);
  const d = decodeCookieValue(value);
  if (d) out(`    ${c.gray('↳ decodes to')} ${c.teal(d)}`);
  blank();
}

async function cmdDecode(args) {
  const v = args.join(' ');
  if (!v) throw new CliError(`Usage: ${c.cyan('decode <base64>')}`);
  let s = v;
  try { s = decodeURIComponent(v); } catch { /* raw */ }
  const decoded = Buffer.from(s, 'base64').toString('utf8');
  blank();
  out(`  ${c.gray('base64 ')} ${s}`);
  out(`  ${c.gray('text   ')} ${c.teal(c.bold(decoded))}`);
  blank();
}

async function cmdEncode(args) {
  const v = args.join(' ');
  if (!v) throw new CliError(`Usage: ${c.cyan('encode <text>')}`);
  blank();
  out(`  ${c.gray('text   ')} ${v}`);
  out(`  ${c.gray('base64 ')} ${c.teal(c.bold(Buffer.from(v, 'utf8').toString('base64')))}`);
  blank();
}

async function cmdChallenges() {
  const list = await getChallenges();
  const st = lastState || (await getState());
  header('Challenges', `${Object.keys(st.solved).length}/${list.length} solved · ${st.score}/${st.maxScore} pts`);
  out(T.table([
    { label: '#', get: (x) => c.gray(String(list.indexOf(x) + 1)), align: 'right' },
    { label: ' ', get: (x) => (x.solved ? c.green('✓') : c.gray('○')) },
    { label: 'CHALLENGE', get: (x) => (x.solved ? c.green(x.title) : c.bold(x.title)) },
    { label: 'CATEGORY', get: (x) => c.gray(x.category), max: 38 },
    { label: 'LEVEL', get: (x) => T.difficulty(x.difficulty) },
    { label: 'POINTS', get: (x) => String(x.points), align: 'right' },
    { label: 'HINTS', get: (x) => c.gray(`${x.hints.length}/${x.hintCount}`), align: 'right' }
  ], list));
  blank();
  info(`Details: ${c.cyan('challenge <n>')}   Hint: ${c.cyan('hint <n>')}   Flag: ${c.cyan('submit FLAG{...}')}`);
  blank();
}

async function cmdChallenge([ref]) {
  const { ch, index } = await findChallenge(ref);
  const W = Math.min(T.termWidth() - 8, 92);
  const lines = [
    `${c.gray(`#${String(index).padStart(2, '0')}`)}  ${T.difficulty(ch.difficulty)}  ${c.gray('·')}  ${ch.points} pts  ${c.gray('·')}  ${c.gray(ch.category)}${ch.solved ? '  ' + c.green(c.bold('✓ SOLVED')) : ''}`,
    '',
    c.violet(c.bold('OBJECTIVE')),
    ...T.wrap(ch.objective, W),
    '',
    ...T.wrap(c.gray(ch.summary), W)
  ];
  lines.push('', c.yellow(c.bold('HINTS')));
  if (ch.hints.length) ch.hints.forEach((h, i) => T.wrap(h, W - 4).forEach((l, j) => lines.push(`${j ? '   ' : c.yellow(`${i + 1}. `)} ${l}`)));
  else lines.push(c.gray(ch.solved ? 'Solved without hints. Nice.' : `None revealed. ${ch.hintCount} available — "hint ${index}" (−${ch.hintCost} pts each).`));
  if (!ch.solved && ch.hints.length && ch.hints.length < ch.hintCount) lines.push(c.gray(`${ch.hintCount - ch.hints.length} more available — "hint ${index}"`));
  blank();
  out(T.box(lines, { title: ch.title.toUpperCase(), minWidth: Math.min(W, 70) }));

  if (ch.writeup) {
    const w = ch.writeup;
    header('Write-up');
    for (const [label, text] of [['Vulnerability', w.vulnerability], ['Impact', w.impact], ['Remediation', w.fix]]) {
      T.wrap(text, W - 16).forEach((l, i) => out(`  ${i ? ' '.repeat(14) : c.gray(T.padEnd(label, 14))}${l}`));
    }
    blank();
    out(`  ${c.red(c.bold('✗ VULNERABLE'))}`);
    out(w.vulnerableCode.split('\n').map((l) => `  ${c.red('│')} ${c.gray(l)}`).join('\n'));
    blank();
    out(`  ${c.green(c.bold('✓ SECURE'))}`);
    out(w.secureCode.split('\n').map((l) => `  ${c.green('│')} ${l}`).join('\n'));
    blank();
    info(`Run ${c.cyan('mode patched')} and replay your exploit to confirm the fix.`);
  } else {
    blank();
    out(`  ${c.gray('🔒 The write-up unlocks when you capture this flag.')}`);
  }
  blank();
}

async function cmdHint([ref]) {
  const { ch, index } = await findChallenge(ref);
  if (ch.solved) { blank(); info(`"${ch.title}" is already solved — see ${c.cyan(`challenge ${index}`)}.`); blank(); return; }
  if (ch.hints.length >= ch.hintCount) { blank(); info('All hints for this challenge are already revealed:'); ch.hints.forEach((h, i) => out(`    ${c.yellow(`${i + 1}.`)} ${h}`)); blank(); return; }
  const r = await api('POST', '/api/lab/hint', { id: ch.id });
  if (!r.ok) throw new CliError((r.data && r.data.error) || 'Could not reveal a hint.');
  blank();
  out(T.box(T.wrap(r.data.hint, 70), { title: `HINT ${r.data.used}/${ch.hintCount} · ${ch.title}`, color: c.yellow }));
  out(`  ${c.gray(`−${ch.hintCost} pts from this challenge's reward`)}`);
  blank();
}

async function cmdSubmit(args) {
  let flags = args.filter(Boolean);
  if (!flags.length) {
    flags = [...session.pending];
    if (!flags.length) throw new CliError(`No flag given and none found yet. Usage: ${c.cyan('submit FLAG{...}')}`);
  }
  const order = (await getChallenges()).map((x) => x.id);
  blank();
  for (const flag of flags) {
    const r = await api('POST', '/api/lab/submit', { flag });
    session.pending = session.pending.filter((f) => f !== flag);
    if (r.data && r.data.correct) {
      if (r.data.already) info(`${c.bold(r.data.title)} was already solved.`);
      else {
        out(T.box([
          `${c.green(c.bold('✓ CORRECT'))}  ${c.bold(r.data.title)}`,
          `${c.gray('Score is now')} ${c.bold(String(r.data.score))}`,
          c.gray(`Write-up unlocked — run "challenge ${order.indexOf(r.data.id) + 1}"`)
        ], { title: 'CHALLENGE SOLVED', color: c.green }));
      }
    } else {
      fail(`${c.bold(flag)} — ${(r.data && r.data.error) || 'incorrect'}`);
    }
  }
  saveSession();
  const st = await getState();
  blank();
  out(`  ${T.bar(Object.keys(st.solved).length / st.total)}  ${c.bold(`${Object.keys(st.solved).length}/${st.total}`)} solved  ${c.gray('·')}  ${c.bold(String(st.score))}/${st.maxScore} pts`);
  blank();
}

async function cmdMode([m]) {
  let st = await getState();
  if (m) {
    const want = /^(patched|secure|fixed|on)$/i.test(m) ? true : /^(vulnerable|vuln|off)$/i.test(m) ? false : /^toggle$/i.test(m) ? !st.secure : null;
    if (want === null) throw new CliError(`Usage: ${c.cyan('mode vulnerable')} or ${c.cyan('mode patched')}`);
    await api('POST', '/api/lab/mode', { secure: want });
    st = await getState();
  }
  blank();
  if (st.secure) {
    out(`  ${c.green('●')} Mode: ${c.green(c.bold('PATCHED'))}  ${c.gray('— the server runs the fixed code; exploits should be blocked.')}`);
  } else {
    out(`  ${c.red('●')} Mode: ${c.red(c.bold('VULNERABLE'))}  ${c.gray('— every bug is live.')}`);
  }
  blank();
}

async function cmdActivity([n = '15']) {
  const r = await api('GET', '/api/lab/activity');
  const rows = (Array.isArray(r.data) ? r.data : []).slice(0, Math.max(1, Number(n) || 15));
  header('Activity', 'requests the server received from this lab session');
  if (!rows.length) { info('No traffic yet.'); blank(); return; }
  out(T.table([
    { label: 'TIME', get: (e) => c.gray(new Date(e.t).toLocaleTimeString()) },
    { label: 'METHOD', get: (e) => T.method(e.method) },
    { label: 'PATH', get: (e) => e.path, max: 48 },
    { label: 'STATUS', get: (e) => T.status(e.status) },
    { label: 'DURATION', get: (e) => c.gray(`${e.ms} ms`), align: 'right' },
    { label: 'MODE', get: (e) => (e.mode === 'patched' ? c.green(e.mode) : c.red(e.mode)) }
  ], rows));
  blank();
}

async function cmdReset([scope]) {
  const all = scope === 'all';
  if (all && !(await confirm('Reset ALL progress (flags, hints, score)?'))) { info('Cancelled.'); return; }
  await api('POST', '/api/lab/reset', { scope: all ? 'all' : 'world' });
  if (all) { session.pending = []; saveSession(); }
  await getState();
  blank();
  ok(all ? 'Lab fully reset — fresh start.' : 'Portal data restored (users, emails, roles, documents). Your flags are kept.');
  blank();
}

async function cmdOpen() {
  const url = BASE + '/';
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  execFile(cmd, args, () => {});
  blank(); ok(`Opening ${c.underline(url)}`); blank();
}

/* ------------------------------------------------------------------ */
/* Dispatcher / REPL                                                   */
/* ------------------------------------------------------------------ */

async function run(tokens) {
  if (!tokens.length) return;
  const name = ALIASES[tokens[0].toLowerCase()] || tokens[0].toLowerCase();
  const cmd = COMMANDS[name];
  if (!cmd) {
    const close = Object.keys(COMMANDS).filter((k) => k.startsWith(name.slice(0, 2)));
    throw new CliError(`Unknown command "${tokens[0]}".${close.length ? ` Did you mean ${close.map((x) => c.cyan(x)).join(', ')}?` : ''} Type ${c.cyan('help')}.`);
  }
  if (cmd.group === 'Challenges' || name === 'whoami') { if (!lastState) await getState(); requireLogin(); }
  await cmd.run(tokens.slice(1));
}

function prompt() {
  const st = lastState;
  const who = st && st.user ? c.violet(c.bold(st.user.username)) : c.gray('guest');
  const mode = !st ? '' : st.secure ? c.green(' patched') : c.red(' vulnerable');
  const score = st ? c.gray(` ${st.score}/${st.maxScore}`) : '';
  return `${who}${c.gray('@northwind')}${mode}${score} ${c.violet('❯')} `;
}

function banner(st) {
  const solved = st ? Object.keys(st.solved).length : 0;
  blank();
  out(T.box([
    c.bold('Access Control Bug Hunt') + c.gray('  ·  terminal client'),
    c.gray('Find and exploit broken access control (OWASP A01)'),
    '',
    `${c.gray('Lab     ')} ${BASE}`,
    `${c.gray('Player  ')} ${st && st.user ? c.bold(st.user.name) : c.yellow('not signed in — type "login"')}`,
    `${c.gray('Mode    ')} ${st && st.secure ? c.green('patched') : c.red('vulnerable')}`,
    `${c.gray('Progress')} ${T.bar(solved / (st ? st.total : 8), 20)} ${solved}/${st ? st.total : 8}`,
    '',
    `${c.cyan('help')} ${c.gray('commands')}   ${c.cyan('challenges')} ${c.gray('targets')}   ${c.cyan('exit')} ${c.gray('quit')}`
  ], { title: '◆ ACL BUG HUNT', minWidth: 56 }));
  blank();
}

function completer(line) {
  const words = [...Object.keys(COMMANDS), ...Object.keys(ALIASES)];
  const parts = line.split(/\s+/);
  if (parts.length <= 1) {
    const hits = words.filter((w) => w.startsWith(line));
    return [hits.length ? hits : words, line];
  }
  const paths = ['/api/me', '/api/users', '/api/users/', '/api/documents', '/api/documents/', '/api/account/email', '/api/reports/payroll', '/robots.txt'];
  const last = parts[parts.length - 1];
  const hits = paths.filter((p) => p.startsWith(last));
  return [hits, last];
}

async function interactive() {
  INTERACTIVE = true;
  let st = null;
  try { st = await getState(); } catch (e) { if (e instanceof CliError) { blank(); fail(e.message); blank(); process.exit(1); } throw e; }
  banner(st);
  rl = readline.createInterface({ input: process.stdin, output: process.stdout, completer, historySize: 200 });
  rl.setPrompt(prompt());
  rl.prompt();
  let busy = Promise.resolve();
  rl.on('line', (line) => {
    busy = busy.then(async () => {
      try {
        await run(tokenize(line.trim()));
        if (line.trim()) await getState().catch(() => {});
      } catch (e) {
        blank();
        fail(e instanceof CliError ? e.message : `Unexpected error: ${e.message}`);
        blank();
      }
      if (!rl.closed) { rl.setPrompt(prompt()); rl.prompt(); }
    });
  });
  rl.on('close', () => {
    busy.then(() => {
      blank(); out(`  ${c.gray('Happy hunting. 👋')}`); blank();
      process.stdin.destroy();
      setTimeout(() => process.exit(0), 50).unref(); // exit after handles finish closing
    });
  });
}

(async () => {
  if (!argv.length) return interactive();
  try {
    await getState();
    await run(argv);
  } catch (e) {
    blank();
    fail(e instanceof CliError ? e.message : `Unexpected error: ${e.stack}`);
    blank();
    process.exitCode = 1;
  }
})();
