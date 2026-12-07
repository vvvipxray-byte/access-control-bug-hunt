'use strict';

/**
 * Access Control Bug Hunt
 * -----------------------
 * An INTENTIONALLY VULNERABLE training lab. Do not deploy it on a public network.
 *
 * Every visitor gets an isolated "lab" (in-memory copy of the Northwind Portal data,
 * per-lab flags, progress and a Vulnerable / Patched mode switch).
 */

const express = require('express');
const crypto = require('crypto');
const path = require('path');
const { CHALLENGES, createWorld } = require('./src/lab-data');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const LAB_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_LABS = 2000;
const PLAYER = {
  username: 'john',
  password: 'john123',
  userId: 2,
  // Any of these sign in as the player (case and extra spaces are ignored).
  logins: ['john', 'John Israel Molejon', 'John Molejon', 'johnisraelmolejon', 'john.molejon', 'john.molejon@northwind.example']
};
const normalizeLogin = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const PLAYER_LOGINS = new Set(PLAYER.logins.map(normalizeLogin));

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', false);
app.use(express.json({ limit: '32kb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

/* ------------------------------------------------------------------ */
/* Lab sessions                                                        */
/* ------------------------------------------------------------------ */

const labs = new Map();

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
  }
  return out;
}

function makeFlags(seed) {
  const flags = {};
  for (const c of CHALLENGES) {
    const tag = crypto.createHmac('sha256', seed).update(c.id).digest('hex').slice(0, 12);
    flags[c.id] = `FLAG{${c.flagTag}_${tag}}`;
  }
  return flags;
}

function pruneLabs() {
  const now = Date.now();
  for (const [id, lab] of labs) if (now - lab.touched > LAB_TTL_MS) labs.delete(id);
  while (labs.size >= MAX_LABS) {
    let oldest = null;
    for (const lab of labs.values()) if (!oldest || lab.touched < oldest.touched) oldest = lab;
    labs.delete(oldest.id);
  }
}

function newLab() {
  pruneLabs();
  const id = crypto.randomBytes(24).toString('hex');
  const seed = crypto.randomBytes(16).toString('hex');
  const flags = makeFlags(seed);
  const lab = {
    id, flags,
    world: createWorld(flags),
    userId: null,
    secure: false,
    solved: {},
    hints: {},
    attempts: 0,
    log: [],
    touched: Date.now()
  };
  labs.set(id, lab);
  return lab;
}

app.use('/api', (req, res, next) => {
  req.cookies = parseCookies(req.headers.cookie);
  let lab = req.cookies.lab_sid && labs.get(req.cookies.lab_sid);
  if (!lab) {
    lab = newLab();
    res.append('Set-Cookie', `lab_sid=${lab.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${LAB_TTL_MS / 1000}`);
  }
  lab.touched = Date.now();
  req.lab = lab;
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Record traffic to the target application (not the lab control API) for the Activity page.
app.use('/api', (req, res, next) => {
  if (req.path.startsWith('/lab')) return next();
  const started = process.hrtime.bigint();
  let flagServed = false;
  const json = res.json.bind(res);
  res.json = (body) => {
    flagServed = Boolean(body && body._lab) || /FLAG\{/.test(JSON.stringify(body) || '');
    return json(body);
  };
  res.on('finish', () => {
    const lab = req.lab;
    const entry = {
      t: Date.now(),
      method: req.method,
      path: req.originalUrl.slice(0, 200),
      status: res.statusCode,
      ms: Number((process.hrtime.bigint() - started) / 1000000n),
      mode: lab.secure ? 'patched' : 'vulnerable'
    };
    lab.log.unshift(entry);
    if (lab.log.length > 150) lab.log.length = 150;
    app.emit('lab-request', { ...entry, lab: lab.id.slice(0, 6), flag: flagServed });
  });
  next();
});

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const currentUser = (req) =>
  req.lab.userId ? req.lab.world.users.find((u) => u.id === req.lab.userId) || null : null;

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required. Sign in to the portal first.' });
  req.user = user;
  next();
}

const isAdmin = (u) => u && u.role === 'admin';
const forbid = (res, error = 'Forbidden') => res.status(403).json({ error });
const labFlag = (req, id) => ({ _lab: { message: 'Vulnerability exploited!', flag: req.lab.flags[id] } });

const directoryView = (u) => ({ id: u.id, name: u.name, title: u.title, department: u.department, location: u.location });
const profileView = (u) => ({
  id: u.id, username: u.username, name: u.name, title: u.title, department: u.department,
  role: u.role, email: u.email, phone: u.phone, location: u.location, startDate: u.startDate,
  salary: u.salary, bio: u.bio, notes: u.notes
});

function roleCookie(user) {
  const value = Buffer.from(JSON.stringify({ uid: user.id, role: user.role })).toString('base64');
  return `acl_role=${encodeURIComponent(value)}; Path=/; SameSite=Lax; Max-Age=${LAB_TTL_MS / 1000}`;
}

function score(lab) {
  let total = 0;
  for (const c of CHALLENGES) {
    if (!lab.solved[c.id]) continue;
    const used = lab.hints[c.id] || 0;
    total += Math.max(Math.round(c.points / 2), c.points - used * c.hintCost);
  }
  return total;
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/* ------------------------------------------------------------------ */
/* Lab control API                                                     */
/* ------------------------------------------------------------------ */

app.get('/api/lab/state', (req, res) => {
  const lab = req.lab;
  const user = currentUser(req);
  res.json({
    user: user ? profileView(user) : null,
    secure: lab.secure,
    solved: lab.solved,
    hints: lab.hints,
    score: score(lab),
    maxScore: CHALLENGES.reduce((s, c) => s + c.points, 0),
    total: CHALLENGES.length,
    attempts: lab.attempts
  });
});

app.get('/api/lab/challenges', (req, res) => {
  const lab = req.lab;
  res.json(CHALLENGES.map((c) => {
    const used = lab.hints[c.id] || 0;
    const solved = Boolean(lab.solved[c.id]);
    return {
      id: c.id, title: c.title, category: c.category, difficulty: c.difficulty, points: c.points,
      hintCost: c.hintCost, summary: c.summary, objective: c.objective,
      hintCount: c.hints.length, hints: c.hints.slice(0, used),
      solved, solvedAt: lab.solved[c.id] || null,
      writeup: solved ? c.writeup : null
    };
  }));
});

app.post('/api/lab/hint', (req, res) => {
  const c = CHALLENGES.find((x) => x.id === req.body?.id);
  if (!c) return res.status(404).json({ error: 'Unknown challenge' });
  const used = req.lab.hints[c.id] || 0;
  if (used >= c.hints.length) return res.status(400).json({ error: 'No more hints for this challenge' });
  req.lab.hints[c.id] = used + 1;
  res.json({ hint: c.hints[used], used: used + 1 });
});

app.post('/api/lab/submit', (req, res) => {
  const lab = req.lab;
  const flag = String(req.body?.flag || '').trim();
  if (!flag) return res.status(400).json({ error: 'Enter a flag' });
  lab.attempts++;
  const match = CHALLENGES.find((c) => safeEqual(lab.flags[c.id], flag));
  if (!match) return res.status(400).json({ correct: false, error: 'That flag is not correct.' });
  const already = Boolean(lab.solved[match.id]);
  if (!already) lab.solved[match.id] = Date.now();
  const expected = req.body?.id;
  res.json({
    correct: true,
    already,
    id: match.id,
    title: match.title,
    note: expected && expected !== match.id ? `Valid flag — it belongs to "${match.title}".` : undefined,
    score: score(lab)
  });
});

app.post('/api/lab/mode', (req, res) => {
  req.lab.secure = Boolean(req.body?.secure);
  res.json({ secure: req.lab.secure });
});

app.post('/api/lab/reset', (req, res) => {
  const lab = req.lab;
  lab.world = createWorld(lab.flags);
  lab.log = [];
  if (req.body?.scope === 'all') {
    lab.solved = {};
    lab.hints = {};
    lab.attempts = 0;
    lab.secure = false;
  }
  if (lab.userId) res.append('Set-Cookie', roleCookie(currentUser(req)));
  res.json({ ok: true, scope: req.body?.scope === 'all' ? 'all' : 'world' });
});

app.get('/api/lab/activity', (req, res) => res.json(req.lab.log));

/* ------------------------------------------------------------------ */
/* Northwind Portal — authentication                                   */
/* ------------------------------------------------------------------ */

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!PLAYER_LOGINS.has(normalizeLogin(username)) || String(password ?? '').trim() !== PLAYER.password) {
    return res.status(401).json({ error: 'Invalid username or password. Use "john" or "John Israel Molejon" with password "john123".' });
  }
  const user = req.lab.world.users.find((u) => u.id === PLAYER.userId);
  req.lab.userId = user.id;
  res.append('Set-Cookie', roleCookie(user));
  res.json({ user: profileView(user) });
});

app.post('/api/auth/logout', (req, res) => {
  req.lab.userId = null;
  res.append('Set-Cookie', 'acl_role=; Path=/; Max-Age=0; SameSite=Lax');
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Northwind Portal — target API (intentionally vulnerable)            */
/* ------------------------------------------------------------------ */

app.get('/api/me', requireAuth, (req, res) => res.json(profileView(req.user)));

// CHALLENGE: mass-assignment
app.patch('/api/me', requireAuth, (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const editable = ['name', 'title', 'phone', 'bio'];
  if (req.lab.secure) {
    for (const k of editable) if (k in body) req.user[k] = String(body[k]).slice(0, 200);
  } else {
    // VULNERABLE: copies every supplied field except the primary key onto the user record.
    for (const [k, v] of Object.entries(body)) {
      if (k === 'id' || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      req.user[k] = typeof v === 'string' ? v.slice(0, 200) : v;
    }
  }
  res.json(profileView(req.user));
});

app.get('/api/users', requireAuth, (req, res) => {
  res.json(req.lab.world.users.map(directoryView));
});

// CHALLENGE: idor-profile
app.get('/api/users/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (req.lab.secure && id !== req.user.id && !isAdmin(req.user)) {
    return forbid(res, 'You can only view your own profile.');
  }
  const user = req.lab.world.users.find((u) => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(profileView(user)); // VULNERABLE (when not patched): no ownership check
});

app.get('/api/documents', requireAuth, (req, res) => {
  res.json(req.lab.world.documents
    .filter((d) => d.ownerId === req.user.id)
    .map(({ id, title, classification, updated }) => ({ id, title, classification, updated })));
});

// CHALLENGE: idor-docs
app.get('/api/documents/:id', requireAuth, (req, res) => {
  const doc = req.lab.world.documents.find((d) => d.id === Number(req.params.id));
  const visible = doc && (!req.lab.secure || doc.ownerId === req.user.id || isAdmin(req.user) || doc.classification === 'Public');
  if (!visible) return res.status(404).json({ error: 'Document not found' });
  const owner = req.lab.world.users.find((u) => u.id === doc.ownerId);
  res.json({ ...doc, owner: owner ? owner.name : 'Former employee' });
});

// CHALLENGE: horizontal-update
app.post('/api/account/email', requireAuth, (req, res) => {
  const email = String(req.body?.email || '').trim();
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  let target = req.user;
  if (req.body?.userId !== undefined && Number(req.body.userId) !== req.user.id) {
    if (req.lab.secure) return forbid(res, 'You can only change your own email address.');
    // VULNERABLE: the account to modify is taken from the request body.
    target = req.lab.world.users.find((u) => u.id === Number(req.body.userId));
    if (!target) return res.status(404).json({ error: 'User not found' });
  }
  target.email = email;
  const payload = { message: `Email updated for ${target.name}.`, user: { id: target.id, name: target.name, email: target.email } };
  if (target.id !== req.user.id) Object.assign(payload, labFlag(req, 'horizontal-update'));
  res.json(payload);
});

// CHALLENGE: cookie-tamper
app.get('/api/reports/payroll', requireAuth, (req, res) => {
  let role = null;
  if (req.lab.secure) {
    role = req.user.role;
  } else {
    // VULNERABLE: role is read from an unsigned, client-controlled cookie.
    try { role = JSON.parse(Buffer.from(req.cookies.acl_role || '', 'base64').toString('utf8')).role; } catch { role = null; }
  }
  if (!['manager', 'admin'].includes(role)) return forbid(res, 'Payroll reports are available to managers only.');
  const rows = req.lab.world.users.map((u) => ({ id: u.id, name: u.name, department: u.department, salary: u.salary }));
  res.json({
    report: 'Payroll — December 2026',
    generatedFor: req.user.name,
    totalAnnual: rows.reduce((s, r) => s + r.salary, 0),
    rows,
    ...(req.user.role === 'manager' || req.user.role === 'admin' ? {} : labFlag(req, 'cookie-tamper'))
  });
});

// CHALLENGE: header-trust
app.get('/api/internal/audit-log', requireAuth, (req, res) => {
  const socketIp = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  let clientIp = socketIp;
  if (!req.lab.secure && req.headers['x-forwarded-for']) {
    // VULNERABLE: trusts a header any client can set.
    clientIp = String(req.headers['x-forwarded-for']).split(',')[0].trim();
  }
  const internal = /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(clientIp);
  if (!internal || (req.lab.secure && !isAdmin(req.user))) {
    return res.status(403).json({ error: 'The audit log is only reachable from the internal network (10.0.0.0/8).', clientIp });
  }
  res.json({
    source: clientIp,
    entries: [
      { at: '2026-12-07T23:14:02Z', actor: 'mreyes', action: 'rotate_api_key', target: 'payments-gateway' },
      { at: '2026-12-07T18:40:51Z', actor: 'dwhitfield', action: 'export', target: 'HR-2291' },
      { at: '2026-12-06T09:02:17Z', actor: 'system', action: 'backup', target: 'portal-db' },
      { at: '2026-12-05T16:28:44Z', actor: 'btran', action: 'login_failed', target: 'vpn' }
    ],
    ...labFlag(req, 'header-trust')
  });
});

// CHALLENGE: forced-browsing (linked only from robots.txt and a comment in app.js)
app.get('/api/admin/config', requireAuth, (req, res) => {
  if (req.lab.secure && !isAdmin(req.user)) return forbid(res, 'Administrator role required.');
  res.json({
    environment: 'production',
    version: '4.12.0',
    sso: { provider: 'northwind-idp', enforced: false },
    featureFlags: { legacyRoleCookie: true, newAuthzService: false },
    adminRoutes: [
      { path: '/api/admin/overview', methods: ['GET'] },
      { path: '/api/admin/users', methods: ['GET'] },
      { path: '/api/admin/users/:id', methods: ['GET', 'PUT', 'DELETE'] }
    ],
    ...labFlag(req, 'forced-browsing')
  });
});

// CHALLENGE: mass-assignment (reward)
app.get('/api/admin/overview', requireAuth, (req, res) => {
  if (!isAdmin(req.user)) return forbid(res, 'Administrator role required.');
  const w = req.lab.world;
  res.json({
    welcome: `Welcome, ${req.user.name}.`,
    stats: { users: w.users.length, documents: w.documents.length, admins: w.users.filter(isAdmin).length },
    ...(req.user.id !== 1 ? labFlag(req, 'mass-assignment') : {})
  });
});

// CHALLENGE: verb-tamper
function adminUsersGuard(req, res, next) {
  if (!req.lab.secure && !['GET', 'POST', 'PUT', 'PATCH'].includes(req.method)) {
    return next(); // VULNERABLE: methods outside the list skip the role check
  }
  if (!isAdmin(req.user)) return forbid(res, 'Administrator role required.');
  next();
}
app.use('/api/admin/users', requireAuth, adminUsersGuard);

app.get('/api/admin/users', (req, res) => res.json(req.lab.world.users.map(profileView)));

app.get('/api/admin/users/:id', (req, res) => {
  const user = req.lab.world.users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(profileView(user));
});

app.put('/api/admin/users/:id', (req, res) => {
  const user = req.lab.world.users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  for (const k of ['name', 'title', 'department', 'role']) if (req.body && k in req.body) user[k] = String(req.body[k]).slice(0, 100);
  res.json(profileView(user));
});

app.delete('/api/admin/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account.' });
  const idx = req.lab.world.users.findIndex((u) => u.id === id);
  if (idx < 0) return res.status(404).json({ error: 'User not found' });
  const [removed] = req.lab.world.users.splice(idx, 1);
  res.json({
    message: `User ${removed.name} (#${removed.id}) deleted.`,
    ...(isAdmin(req.user) ? {} : labFlag(req, 'verb-tamper'))
  });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

/* ------------------------------------------------------------------ */
/* Static UI                                                           */
/* ------------------------------------------------------------------ */

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  const T = require('./src/term');
  const { c } = T;
  const quiet = process.argv.includes('--quiet') || process.env.QUIET === '1';
  const url = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;

  // Live request log for the target API (lab control traffic is hidden).
  if (!quiet) {
    app.on('lab-request', (e) => {
      const time = c.gray(new Date(e.t).toLocaleTimeString('en-GB'));
      const mode = e.mode === 'patched' ? c.green('patched') : c.red('vuln');
      const lab = c.gray(`lab:${e.lab}`);
      console.log(`  ${time}  ${T.method(e.method, 7)} ${T.padEnd(T.truncate(e.path, 44), 44)} ${T.padEnd(T.status(e.status), 3)}  ${c.gray(T.padStart(`${e.ms}ms`, 6))}  ${mode}  ${lab}${e.flag ? '  ' + c.bgFlag(c.bold(' ⚑ flag served ')) : ''}`);
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log();
    console.log(T.box([
      `${c.bold('Access Control Bug Hunt')} ${c.gray('· training lab is running')}`,
      '',
      `${c.gray('Web UI    ')} ${c.cyan(c.underline(url))}`,
      `${c.gray('Login     ')} ${c.bold('john')} ${c.gray('/')} ${c.bold('john123')}`,
      `${c.gray('Terminal  ')} ${c.cyan('node hunt')}  ${c.gray('(in a second terminal)')}`,
      `${c.gray('Stop      ')} ${c.bold('Ctrl + C')}`,
      '',
      c.yellow('! Intentionally vulnerable — keep it on a trusted network.')
    ], { title: '◆ ACL BUG HUNT', minWidth: 58 }));
    console.log();
    if (!quiet) console.log(`  ${c.gray('Live request log')} ${c.gray('(start with --quiet to hide)')}\n`);
  });

  server.on('error', (err) => {
    console.log();
    if (err.code === 'EADDRINUSE') {
      console.log(`  ${c.red('✗')} Port ${c.bold(PORT)} is already in use — the lab (or another app) is already running there.`);
      console.log(`    ${c.gray('•')} If it's the lab, just open ${c.cyan(url)}`);
      console.log(`    ${c.gray('•')} Or use another port:  ${c.cyan('$env:PORT=3001; npm start')}  ${c.gray('(PowerShell)')}`);
      console.log(`                           ${c.cyan('PORT=3001 npm start')}       ${c.gray('(bash)')}`);
    } else {
      console.log(`  ${c.red('✗')} Could not start the server: ${err.message}`);
    }
    console.log();
    process.exit(1);
  });

  const shutdown = () => { console.log(`\n  ${c.gray('Lab stopped. Bye!')}\n`); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = app;
