/* Access Control Bug Hunt — client application (no build step, no dependencies). */
// TODO(dev): remove the debug shortcut to /api/admin/config before the v4.12 release.
'use strict';

(() => {
  /* ================================================================ */
  /* Utilities                                                        */
  /* ================================================================ */

  const ICONS = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    circle: '<circle cx="12" cy="12" r="10"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    cookie: '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/>',
    bug: '<rect x="8" y="6" width="8" height="14" rx="4"/><path d="m19 7-3 2"/><path d="m5 7 3 2"/><path d="m19 19-3-2"/><path d="m5 19 3-2"/><path d="M20 13h-4"/><path d="M4 13h4"/><path d="m10 4 1 2"/><path d="m14 4-1 2"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    replay: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'
  };
  const icon = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const initials = (name) => {
    const parts = String(name || '?').split(/\s+/).filter(Boolean);
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };
  const money = (n) => (typeof n === 'number' ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) : esc(n));
  const timeAgo = (t) => {
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 5) return 'just now';
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    return `${Math.floor(s / 3600)}h ago`;
  };
  const diffClass = (d) => `badge-${String(d).toLowerCase()}`;
  const statusClass = (s) => `status status-${String(s)[0] || 0}`;
  const FLAG_RE = /FLAG\{[A-Za-z0-9_\-]+\}/g;
  const markFlags = (html) => html.replace(FLAG_RE, (f) => `<span class="flag">${f}</span>`);

  function highlightJson(json) {
    const re = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(json))) {
      out += esc(json.slice(last, m.index));
      if (m[1]) out += `<span class="${m[2] ? 'k' : 's'}">${markFlags(esc(m[1]))}</span>${m[2] ? esc(m[2]) : ''}`;
      else if (m[3]) out += `<span class="b">${m[3]}</span>`;
      else if (m[4]) out += '<span class="z">null</span>';
      else out += `<span class="n">${m[5]}</span>`;
      last = re.lastIndex;
    }
    return out + esc(json.slice(last));
  }
  function prettyBody(data, text) {
    if (data !== null && typeof data === 'object') return highlightJson(JSON.stringify(data, null, 2));
    return markFlags(esc(text || '(empty body)'));
  }

  const b64encode = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str)));
  const b64decode = (str) => new TextDecoder().decode(Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/').trim()), (c) => c.charCodeAt(0)));

  function readCookies() {
    return document.cookie.split(';').map((c) => c.trim()).filter(Boolean).map((c) => {
      const i = c.indexOf('=');
      const name = i < 0 ? c : c.slice(0, i);
      let value = i < 0 ? '' : c.slice(i + 1);
      try { value = decodeURIComponent(value); } catch { /* keep raw */ }
      return { name, value };
    });
  }
  function cookieRole() {
    const c = readCookies().find((x) => x.name === 'acl_role');
    if (!c) return null;
    try { return JSON.parse(b64decode(c.value)).role || null; } catch { return null; }
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast({ type: 'success', title: 'Copied to clipboard' }); }
    catch { toast({ type: 'error', title: 'Copy failed', msg: 'Your browser blocked clipboard access.' }); }
  }

  /* ================================================================ */
  /* HTTP                                                             */
  /* ================================================================ */

  async function http(method, path, { body, headers = {} } = {}) {
    const opts = { method, headers: { ...headers }, credentials: 'same-origin' };
    if (body !== undefined && body !== null && body !== '' && !['GET', 'HEAD'].includes(method)) {
      opts.body = typeof body === 'string' ? body : JSON.stringify(body);
      if (!Object.keys(opts.headers).some((h) => h.toLowerCase() === 'content-type')) opts.headers['Content-Type'] = 'application/json';
    }
    const t0 = performance.now();
    let res;
    try { res = await fetch(path, opts); } catch (e) {
      return { method, path, status: 0, statusText: 'Network error', ok: false, data: { error: e.message }, text: e.message, headers: [], ms: 0, size: 0 };
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    return {
      method, path, status: res.status, statusText: res.statusText, ok: res.ok, data, text,
      headers: [...res.headers.entries()], ms: Math.round(performance.now() - t0), size: new Blob([text]).size
    };
  }
  const labApi = async (method, path, body) => (await http(method, path, { body })).data;

  /* ================================================================ */
  /* State                                                            */
  /* ================================================================ */

  const S = {
    state: null,
    challenges: [],
    route: 'overview',
    portalTab: 'profile',
    filters: { status: 'all', diff: 'all' },
    console: { method: 'GET', path: '/api/me', headers: '', body: '', tab: 'headers', respTab: 'body', resp: null, loading: false },
    history: [],
    lastPortalReq: null,
    openChallenge: null,
    seenFlags: new Set(JSON.parse(sessionStorage.getItem('acl_seen') || '[]')),
    activity: []
  };
  const rememberFlag = (f) => { S.seenFlags.add(f); sessionStorage.setItem('acl_seen', JSON.stringify([...S.seenFlags])); };

  async function refreshState() {
    const [state, challenges] = await Promise.all([labApi('GET', '/api/lab/state'), labApi('GET', '/api/lab/challenges')]);
    S.state = state;
    S.challenges = Array.isArray(challenges) ? challenges : [];
  }

  function scanForFlags(text) {
    if (!text) return;
    const found = [...new Set(String(text).match(FLAG_RE) || [])];
    for (const flag of found) {
      if (S.seenFlags.has(flag)) continue;
      rememberFlag(flag);
      toast({
        type: 'flag', title: 'Flag captured!', msg: flag, timeout: 0,
        actions: [
          { label: 'Submit now', action: 'submit-found', data: { flag }, primary: true },
          { label: 'Copy', action: 'copy', data: { text: flag } }
        ]
      });
    }
  }

  /* ================================================================ */
  /* Toasts & modals                                                  */
  /* ================================================================ */

  function toast({ type = 'info', title, msg = '', actions = [], timeout = 4200 }) {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const ico = { success: 'checkCircle', error: 'alert', info: 'info', flag: 'flag' }[type] || 'info';
    el.innerHTML = `${icon(ico)}<div style="flex:1;min-width:0"><b>${esc(title)}</b>${msg ? `<span>${esc(msg)}</span>` : ''}${
      actions.length ? `<div class="actions">${actions.map((a) => `<button class="btn btn-sm ${a.primary ? 'btn-primary' : ''}" data-action="${a.action}" ${Object.entries(a.data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${esc(a.label)}</button>`).join('')}</div>` : ''
    }</div><button class="close" aria-label="Dismiss">${icon('x').replace('<svg', '<svg width="16" height="16"')}</button>`;
    el.querySelector('.close').onclick = () => el.remove();
    el.addEventListener('click', (e) => { if (e.target.closest('[data-action]')) setTimeout(() => el.remove(), 0); });
    $('#toasts').appendChild(el);
    if (timeout) setTimeout(() => el.remove(), timeout);
  }

  function openModal(html, { center = false } = {}) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop ${center ? 'center' : ''}" data-backdrop>${html}</div>`;
    document.body.style.overflow = 'hidden';
    const first = root.querySelector('input, textarea, button.btn-primary');
    if (first && center) first.focus();
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
    S.openChallenge = null;
  }

  /* ================================================================ */
  /* Routing                                                          */
  /* ================================================================ */

  const ROUTES = {
    overview: ['Overview', 'Your progress at a glance'],
    challenges: ['Challenges', 'Find and exploit broken access control'],
    portal: ['Target Portal', 'portal.northwind.example — the application in scope'],
    console: ['HTTP Console', 'Craft and replay requests against the target'],
    activity: ['Activity', 'Every request your lab received'],
    guide: ['Guide', 'Rules of engagement and how the lab works']
  };

  function parseRoute() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    S.route = ROUTES[parts[0]] ? parts[0] : 'overview';
    if (S.route === 'portal') S.portalTab = parts[1] || 'profile';
  }

  function render() {
    if (!S.state) return;
    if (!S.state.user) return renderLogin();
    renderShell();
  }

  /* ================================================================ */
  /* Login                                                            */
  /* ================================================================ */

  function renderLogin() {
    $('#app').innerHTML = `
      <div class="auth">
        <section class="auth-hero">
          <div class="brand"><div class="brand-mark">${icon('shieldCheck')}</div><div>Access Control Bug Hunt<small>Security Training Lab</small></div></div>
          <div>
            <span class="badge badge-accent">${icon('zap').replace('<svg', '<svg width="12" height="12"')} OWASP Top 10 · A01:2021</span>
            <h1>Hunt down <span>broken access control</span> before attackers do.</h1>
            <p class="lead">Sign in to the Northwind employee portal as a regular user, then find the places where it lets you do more than you should. Every bug hides a flag.</p>
            <div class="auth-features">
              <div class="auth-feature"><div class="ico">${icon('target')}</div><div><strong>8 realistic challenges</strong><span>IDOR, privilege escalation, forced browsing, verb tampering and more.</span></div></div>
              <div class="auth-feature"><div class="ico">${icon('terminal')}</div><div><strong>Built-in HTTP console</strong><span>Craft requests, edit cookies and decode tokens without extra tooling.</span></div></div>
              <div class="auth-feature"><div class="ico">${icon('wrench')}</div><div><strong>Break it, then fix it</strong><span>Flip to Patched mode to verify the fixes and read side-by-side code write-ups.</span></div></div>
            </div>
          </div>
          <div class="auth-foot">Intentionally vulnerable application. Run it locally and only attack your own lab instance.</div>
        </section>
        <section class="auth-panel">
          <div class="auth-card">
            <h2>Sign in to Northwind Portal</h2>
            <p class="sub">Use the employee account issued to you for this engagement.</p>
            <form data-form="login" autocomplete="off">
              <label class="field">Username or full name<input class="input" name="username" placeholder="john or John Israel Molejon" required autofocus /></label>
              <label class="field">Password<input class="input" name="password" type="password" required /></label>
              <div class="form-error" id="login-error"></div>
              <button class="btn btn-primary btn-block" type="submit" style="height:40px">Sign in ${icon('arrowRight')}</button>
            </form>
            <div class="creds">
              <div><div class="dim" style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;font-weight:600">Test account · John Israel Molejon</div><code>john</code> / <code>john123</code></div>
              <button class="btn btn-sm" data-action="fill-creds">Use it</button>
            </div>
          </div>
        </section>
      </div>`;
  }

  /* ================================================================ */
  /* Shell                                                            */
  /* ================================================================ */

  function renderShell() {
    const st = S.state;
    const solvedCount = Object.keys(st.solved).length;
    const pct = Math.round((solvedCount / st.total) * 100);
    const [title, crumb] = ROUTES[S.route];
    const nav = (route, ico, label, extra = '') =>
      `<a href="#/${route}" class="${S.route === route ? 'active' : ''}">${icon(ico)}<span>${label}</span>${extra}</a>`;

    $('#app').innerHTML = `
      <div class="shell">
        <aside class="sidebar" id="sidebar">
          <div class="brand"><div class="brand-mark">${icon('shieldCheck')}</div><div>ACL Bug Hunt<small>Training Lab</small></div></div>
          <nav class="nav">
            <div class="nav-label">Lab</div>
            ${nav('overview', 'grid', 'Overview')}
            ${nav('challenges', 'flag', 'Challenges', `<span class="count">${solvedCount}/${st.total}</span>`)}
            <div class="nav-label">Tools</div>
            ${nav('portal', 'globe', 'Target Portal')}
            ${nav('console', 'terminal', 'HTTP Console')}
            ${nav('activity', 'activity', 'Activity')}
            <div class="nav-label">Help</div>
            ${nav('guide', 'book', 'Guide')}
          </nav>
          <div class="sidebar-foot">
            <div class="progress-mini">
              <div class="row between"><span>Lab progress</span><span class="mono">${pct}%</span></div>
              <div class="bar"><i style="width:${pct}%"></i></div>
            </div>
            <div class="row" style="margin-top:14px;gap:6px">
              <button class="btn btn-sm" style="flex:1" data-action="reset-world" title="Restore all portal data (users, emails, roles)">${icon('refresh')} Reset data</button>
              <button class="btn btn-sm btn-ghost" data-action="logout" title="Sign out">${icon('logout')}</button>
            </div>
          </div>
        </aside>
        <div class="main">
          <header class="topbar">
            <button class="btn btn-ghost menu-btn" data-action="toggle-menu" aria-label="Menu">${icon('menu')}</button>
            <div><h1>${title}</h1><div class="crumb">${crumb}</div></div>
            <div class="spacer"></div>
            <div class="mode-switch ${st.secure ? 'secure' : 'vuln'}" title="Toggle between the vulnerable and patched versions of the portal">
              <span class="lbl">Mode: <strong>${st.secure ? 'Patched' : 'Vulnerable'}</strong></span>
              <button class="toggle" role="switch" aria-checked="${st.secure}" aria-label="Patched mode" data-action="toggle-mode"></button>
            </div>
            <div class="score-pill" title="Score">${icon('trophy')}${st.score} / ${st.maxScore}</div>
            <button class="btn btn-primary" data-action="open-submit">${icon('flag')}<span>Submit flag</span></button>
            <div class="user-chip"><div class="avatar">${esc(initials(st.user.name))}</div><div class="meta"><b>${esc(st.user.name)}</b><span>${esc(st.user.role)}</span></div></div>
          </header>
          <main class="content" id="view"></main>
        </div>
      </div>`;
    VIEWS[S.route]();
  }

  /* ================================================================ */
  /* Views                                                            */
  /* ================================================================ */

  const VIEWS = {};

  VIEWS.overview = () => {
    const st = S.state;
    const solved = Object.keys(st.solved).length;
    const hintsUsed = Object.values(st.hints).reduce((a, b) => a + b, 0);
    const C = 2 * Math.PI * 50;
    const frac = solved / st.total;
    const next = S.challenges.find((c) => !c.solved);
    const cats = {};
    for (const c of S.challenges) {
      cats[c.difficulty] = cats[c.difficulty] || { total: 0, solved: 0 };
      cats[c.difficulty].total++;
      if (c.solved) cats[c.difficulty].solved++;
    }

    $('#view').innerHTML = `
      <section class="card hero">
        <div>
          <h2>${solved === st.total ? 'Every flag captured — impressive work.' : `Welcome back, ${esc(st.user.name.split(' ')[0])}.`}</h2>
          <p>${solved === st.total
            ? 'Now switch to <b>Patched mode</b> and replay your exploits to confirm each fix holds.'
            : 'You are signed in to the Northwind Portal as a regular employee. Explore it, watch the requests it makes, and find where the server forgets to check who you are.'}</p>
          <div class="row wrap">
            ${next ? `<button class="btn btn-primary" data-action="open-challenge" data-id="${next.id}">${icon('target')} Next: ${esc(next.title)}</button>` : ''}
            <a class="btn" href="#/portal">${icon('globe')} Open portal</a>
            <a class="btn btn-ghost" href="#/console">${icon('terminal')} HTTP console</a>
          </div>
        </div>
        <div class="ring">
          <svg width="118" height="118" viewBox="0 0 118 118"><circle cx="59" cy="59" r="50" fill="none" stroke="#1f2637" stroke-width="10"/>
            <circle cx="59" cy="59" r="50" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/>
            <defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#6d72f6"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs></svg>
          <div class="ring-label"><div><b>${solved}/${st.total}</b><span>solved</span></div></div>
        </div>
      </section>

      <section class="grid grid-4">
        <div class="card stat"><div class="label">${icon('trophy')} Score</div><div class="value">${st.score} <small>/ ${st.maxScore}</small></div><div class="sub">Hints reduce a challenge's reward</div></div>
        <div class="card stat"><div class="label">${icon('flag')} Flags</div><div class="value">${solved} <small>of ${st.total}</small></div><div class="sub">${st.attempts} submission${st.attempts === 1 ? '' : 's'} so far</div></div>
        <div class="card stat"><div class="label">${icon('bulb')} Hints used</div><div class="value">${hintsUsed}</div><div class="sub">${hintsUsed ? 'Learning is the point' : 'Flying solo'}</div></div>
        <div class="card stat"><div class="label">${icon(st.secure ? 'lock' : 'unlock')} Mode</div><div class="value" style="color:var(--${st.secure ? 'green' : 'red'})">${st.secure ? 'Patched' : 'Vulnerable'}</div><div class="sub">${st.secure ? 'Fixes applied — exploits should fail' : 'All bugs are live'}</div></div>
      </section>

      <section class="split">
        <div class="card">
          <div class="card-head"><div><h3>Challenge board</h3><p>Click a challenge for its objective, hints and write-up</p></div><a class="btn btn-sm" href="#/challenges">View all</a></div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th style="width:36px"></th><th>Challenge</th><th>Difficulty</th><th style="text-align:right">Points</th></tr></thead>
            <tbody>${S.challenges.map((c) => `
              <tr style="cursor:pointer" data-action="open-challenge" data-id="${c.id}">
                <td style="color:var(--${c.solved ? 'green' : 'text-3'})">${icon(c.solved ? 'checkCircle' : 'circle').replace('<svg', '<svg width="18" height="18"')}</td>
                <td><b style="font-weight:600">${esc(c.title)}</b><div class="dim" style="font-size:12px">${esc(c.category)}</div></td>
                <td><span class="badge ${diffClass(c.difficulty)}">${c.difficulty}</span></td>
                <td style="text-align:right" class="mono">${c.points}</td>
              </tr>`).join('')}</tbody>
          </table></div>
        </div>
        <div class="stack" style="gap:18px">
          <div class="card">
            <div class="card-head"><h3>By difficulty</h3></div>
            <div class="card-body" style="padding-top:8px;padding-bottom:8px">
              ${['Easy', 'Medium', 'Hard'].filter((d) => cats[d]).map((d) => `
                <div class="cat-row"><span><span class="badge ${diffClass(d)}">${d}</span></span><span class="mono dim">${cats[d].solved}/${cats[d].total}</span>
                <div class="bar"><i style="width:${(cats[d].solved / cats[d].total) * 100}%"></i></div></div>`).join('')}
            </div>
          </div>
          <div class="card">
            <div class="card-head"><h3>How to play</h3></div>
            <div class="card-body steps">
              <div class="step"><div><b>Explore the portal</b><span>Use it like a normal employee and note every request shown under the page.</span></div></div>
              <div class="step"><div><b>Tamper in the console</b><span>Change IDs, methods, headers, bodies and cookies.</span></div></div>
              <div class="step"><div><b>Capture &amp; submit flags</b><span>Flags look like <code>FLAG{...}</code>. The lab spots them for you.</span></div></div>
              <div class="step"><div><b>Verify the fix</b><span>Toggle Patched mode and confirm the exploit is blocked.</span></div></div>
            </div>
          </div>
        </div>
      </section>`;
  };

  VIEWS.challenges = () => {
    const f = S.filters;
    const list = S.challenges.filter((c) =>
      (f.status === 'all' || (f.status === 'solved' ? c.solved : !c.solved)) && (f.diff === 'all' || c.difficulty === f.diff));
    const chip = (group, value, label) =>
      `<button class="chip ${f[group] === value ? 'active' : ''}" data-action="filter" data-group="${group}" data-value="${value}">${label}</button>`;

    $('#view').innerHTML = `
      <div class="toolbar">
        <div class="chips">${chip('status', 'all', 'All')}${chip('status', 'unsolved', 'Open')}${chip('status', 'solved', 'Solved')}</div>
        <div class="chips">${chip('diff', 'all', 'Any difficulty')}${chip('diff', 'Easy', 'Easy')}${chip('diff', 'Medium', 'Medium')}${chip('diff', 'Hard', 'Hard')}</div>
      </div>
      ${list.length ? `<div class="ch-grid">${list.map((c) => {
        const n = S.challenges.indexOf(c) + 1;
        return `
        <button class="card ch-card ${c.solved ? 'solved' : ''}" data-action="open-challenge" data-id="${c.id}">
          <div class="top"><span class="ch-num">#${String(n).padStart(2, '0')}</span>${c.solved ? `<span class="badge badge-solved">${icon('check').replace('<svg', '<svg width="12" height="12"')} Solved</span>` : `<span class="badge ${diffClass(c.difficulty)}">${c.difficulty}</span>`}</div>
          <div><h3>${esc(c.title)}</h3><div class="cat">${esc(c.category)}</div></div>
          <p>${esc(c.summary)}</p>
          <div class="foot"><span>${c.hints.length ? `${c.hints.length}/${c.hintCount} hints used` : `${c.hintCount} hints available`}</span><span class="pts">${c.points} pts</span></div>
        </button>`;
      }).join('')}</div>` : `<div class="card empty">${icon('flag')}<div>No challenges match these filters.</div></div>`}`;
  };

  /* ---------------- Challenge drawer ---------------- */

  function renderChallengeDrawer(id) {
    const c = S.challenges.find((x) => x.id === id);
    if (!c) return;
    S.openChallenge = id;
    const n = S.challenges.indexOf(c) + 1;
    const remaining = c.hintCount - c.hints.length;
    const w = c.writeup;
    openModal(`
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="ch-title">
        <div class="drawer-head">
          <div>
            <div class="row wrap" style="gap:6px"><span class="ch-num">CHALLENGE #${String(n).padStart(2, '0')}</span><span class="badge ${diffClass(c.difficulty)}">${c.difficulty}</span><span class="badge badge-neutral">${c.points} pts</span>${c.solved ? '<span class="badge badge-solved">Solved</span>' : ''}</div>
            <h2 id="ch-title">${esc(c.title)}</h2>
            <div class="dim">${esc(c.category)}</div>
          </div>
          <button class="btn btn-ghost" data-action="close-modal" aria-label="Close">${icon('x')}</button>
        </div>
        <div class="drawer-body">
          <div>
            <div class="section-title">Objective</div>
            <div class="objective">${icon('target')}<div>${esc(c.objective)}</div></div>
            <p class="muted" style="margin-top:12px">${esc(c.summary)}</p>
          </div>

          <div>
            <div class="row between" style="margin-bottom:10px"><div class="section-title" style="margin:0">Hints</div>
              ${remaining > 0 && !c.solved ? `<button class="btn btn-sm" data-action="reveal-hint" data-id="${c.id}">${icon('bulb')} Reveal hint ${c.hints.length + 1}/${c.hintCount} <span class="dim">(−${c.hintCost} pts)</span></button>` : ''}
            </div>
            <div class="stack" style="gap:8px">
              ${c.hints.length ? c.hints.map((h, i) => `<div class="hint"><b>${i + 1}</b><div>${esc(h)}</div></div>`).join('') : `<div class="dim" style="font-size:13px">${c.solved ? 'Solved without hints. Nice.' : 'No hints revealed yet. Try on your own first!'}</div>`}
            </div>
          </div>

          <div>
            <div class="section-title">Flag</div>
            ${c.solved
              ? `<div class="solved-banner">${icon('checkCircle')}<div><b>Challenge solved</b><div style="font-size:12.5px;opacity:.85">Captured ${new Date(c.solvedAt).toLocaleString()}</div></div></div>`
              : `<form data-form="flag" class="row" style="align-items:stretch">
                  <input type="hidden" name="id" value="${c.id}" />
                  <input class="input mono" name="flag" placeholder="FLAG{...}" autocomplete="off" required />
                  <button class="btn btn-primary" type="submit" style="height:38px">${icon('send')} Submit</button>
                </form>`}
          </div>

          ${w ? `
          <div>
            <div class="section-title">Write-up</div>
            <dl class="kv">
              <dt>Vulnerability</dt><dd>${esc(w.vulnerability)}</dd>
              <dt>Impact</dt><dd>${esc(w.impact)}</dd>
              <dt>Remediation</dt><dd>${esc(w.fix)}</dd>
            </dl>
          </div>
          <div class="code-compare">
            <div class="code-block bad"><div class="label">${icon('x').replace('<svg', '<svg width="14" height="14"')} Vulnerable</div><pre><code>${esc(w.vulnerableCode)}</code></pre></div>
            <div class="code-block good"><div class="label">${icon('check').replace('<svg', '<svg width="14" height="14"')} Secure</div><pre><code>${esc(w.secureCode)}</code></pre></div>
          </div>
          <div class="note">${icon('info')}<span>Switch to <b>Patched mode</b> in the top bar and replay your exploit — the server now runs the secure version of this logic.</span></div>`
          : `<div class="note">${icon('lock')}<span>The full write-up with vulnerable vs. secure code unlocks once you capture this flag.</span></div>`}

          <div class="row wrap">
            <a class="btn" href="#/portal" data-action="close-modal-nav">${icon('globe')} Open portal</a>
            <a class="btn" href="#/console" data-action="close-modal-nav">${icon('terminal')} Open console</a>
          </div>
        </div>
      </aside>`);
  }

  function openSubmitDialog(prefill = '') {
    openModal(`
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="sub-title">
        <form data-form="flag">
          <div class="dialog-head"><h3 id="sub-title">Submit a flag</h3><p class="muted" style="font-size:13px;margin-top:4px">The lab works out which challenge it belongs to.</p></div>
          <div class="dialog-body"><input class="input mono" name="flag" placeholder="FLAG{...}" value="${esc(prefill)}" autocomplete="off" required /></div>
          <div class="dialog-foot"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">${icon('send')} Submit</button></div>
        </form>
      </div>`, { center: true });
  }

  async function submitFlag(flag, expectedId) {
    const r = await http('POST', '/api/lab/submit', { body: { flag, id: expectedId } });
    if (r.data && r.data.correct) {
      rememberFlag(flag);
      const wasOpen = S.openChallenge;
      await refreshState();
      if (r.data.already) toast({ type: 'info', title: 'Already solved', msg: `"${r.data.title}" was captured earlier.` });
      else toast({ type: 'success', title: `Solved: ${r.data.title}`, msg: r.data.note || `Score is now ${r.data.score}. The write-up is unlocked.`, timeout: 6000 });
      render();
      if (wasOpen || !r.data.already) renderChallengeDrawer(r.data.id);
      return true;
    }
    toast({ type: 'error', title: 'Incorrect flag', msg: (r.data && r.data.error) || 'Try again.' });
    return false;
  }

  /* ---------------- Target portal ---------------- */

  function portalTabs() {
    const tabs = [['profile', 'My Profile'], ['documents', 'Documents'], ['directory', 'Directory'], ['settings', 'Settings']];
    const role = cookieRole();
    if (role === 'manager' || role === 'admin') tabs.push(['manager', 'Manager Tools']);
    if (S.state.user.role === 'admin') tabs.push(['admin', 'Admin']);
    return tabs;
  }

  VIEWS.portal = () => {
    const tabs = portalTabs();
    if (!tabs.some(([t]) => t === S.portalTab)) S.portalTab = 'profile';
    $('#view').innerHTML = `
      <div class="note" style="margin-bottom:-6px">${icon('info')}<span>This is the <b>target application</b>. Use it normally — each action shows the underlying API request in the strip below the page, ready to replay in the HTTP Console.</span></div>
      <div class="browser">
        <div class="browser-bar"><div class="dots"><i></i><i></i><i></i></div><div class="urlbar">${icon('lock')}https://portal.northwind.example/${esc(S.portalTab)}</div></div>
        <div class="portal-head">
          <div class="portal-logo"><i>N</i>Northwind</div>
          <nav class="portal-nav">${tabs.map(([t, l]) => `<a href="#/portal/${t}" class="${S.portalTab === t ? 'active' : ''} ${['manager', 'admin'].includes(t) ? 'special' : ''}">${l}</a>`).join('')}</nav>
        </div>
        <div class="portal-body" id="portal-body"><div class="p-muted">Loading…</div></div>
        <div class="netstrip" id="netstrip"></div>
      </div>`;
    renderNetstrip();
    PORTAL[S.portalTab]();
  };

  async function preq(method, path, body) {
    const r = await http(method, path, { body });
    S.lastPortalReq = { method, path, body: body === undefined ? '' : JSON.stringify(body, null, 2), status: r.status, ms: r.ms };
    renderNetstrip();
    scanForFlags(r.text);
    return r;
  }

  function renderNetstrip() {
    const el = $('#netstrip');
    if (!el) return;
    const q = S.lastPortalReq;
    el.innerHTML = q
      ? `${icon('activity').replace('<svg', '<svg width="15" height="15"')}<span class="method m-${q.method}">${q.method}</span><span class="path">${esc(q.path)}</span><span class="${statusClass(q.status)}">${q.status}</span><span class="dim">${q.ms} ms</span><span class="spacer"></span><button class="btn btn-sm" data-action="replay-last">${icon('replay')} Replay in console</button>`
      : `${icon('activity').replace('<svg', '<svg width="15" height="15"')}<span class="dim">Requests made by the portal will appear here.</span>`;
  }

  const pbody = () => $('#portal-body');
  const pAlert = (r) => `<div class="p-alert err"><b>${r.status} ${esc(r.statusText)}</b> — ${esc((r.data && r.data.error) || 'Request failed')}</div>`;
  const pField = (label, value) => `<div class="p-field"><span>${label}</span><b>${value}</b></div>`;

  const PORTAL = {};

  PORTAL.profile = async () => {
    const r = await preq('GET', `/api/users/${S.state.user.id}`);
    if (!pbody()) return;
    if (!r.ok) return (pbody().innerHTML = pAlert(r));
    const u = r.data;
    pbody().innerHTML = `
      <div class="p-card"><div class="p-card-body p-profile">
        <div class="avatar lg">${esc(initials(u.name))}</div>
        <div><h2>${esc(u.name)}</h2><div class="p-muted">${esc(u.title)} · ${esc(u.department)}</div></div>
      </div></div>
      <div class="p-card"><div class="p-card-head"><h3>Employee details</h3><span class="p-muted" style="font-size:12px">Employee #${esc(u.id)}</span></div>
        <div class="p-card-body p-grid">
          ${pField('Email', esc(u.email))}${pField('Phone', esc(u.phone))}${pField('Location', esc(u.location))}
          ${pField('Start date', esc(u.startDate))}${pField('Role', esc(u.role))}${pField('Annual salary', money(u.salary))}
        </div></div>
      <div class="p-card"><div class="p-card-head"><h3>About</h3></div><div class="p-card-body">${esc(u.bio)}</div></div>
      <div class="p-card"><div class="p-card-head"><h3>Private HR notes</h3><span class="p-tag Restricted">Visible to you &amp; HR</span></div><div class="p-card-body"><div class="p-note">${esc(u.notes)}</div></div></div>`;
  };

  PORTAL.documents = async () => {
    const r = await preq('GET', '/api/documents');
    if (!pbody()) return;
    if (!r.ok) return (pbody().innerHTML = pAlert(r));
    pbody().innerHTML = `
      <div class="p-card"><div class="p-card-head"><h3>My documents</h3><span class="p-muted" style="font-size:12px">${r.data.length} files</span></div>
        <table class="p-table"><thead><tr><th>ID</th><th>Title</th><th>Classification</th><th>Updated</th><th></th></tr></thead>
        <tbody>${r.data.map((d) => `<tr><td class="mono">${d.id}</td><td><b style="font-weight:600">${esc(d.title)}</b></td><td><span class="p-tag ${esc(d.classification)}">${esc(d.classification)}</span></td><td class="p-muted">${esc(d.updated)}</td><td style="text-align:right"><button class="p-btn" data-action="open-doc" data-id="${d.id}">Open</button></td></tr>`).join('')}</tbody></table>
      </div>
      <div id="doc-view"></div>`;
  };

  async function openDoc(id) {
    const r = await preq('GET', `/api/documents/${id}`);
    const el = $('#doc-view');
    if (!el) return;
    if (!r.ok) return (el.innerHTML = pAlert(r));
    const d = r.data;
    el.innerHTML = `<div class="p-card"><div class="p-card-head"><div><h3>${esc(d.title)}</h3><div class="p-muted" style="font-size:12px">Owner: ${esc(d.owner)} · Updated ${esc(d.updated)}</div></div><span class="p-tag ${esc(d.classification)}">${esc(d.classification)}</span></div>
      <div class="p-card-body"><div class="p-doc">${markFlags(esc(d.content))}</div></div></div>`;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  PORTAL.directory = async () => {
    const r = await preq('GET', '/api/users');
    if (!pbody()) return;
    if (!r.ok) return (pbody().innerHTML = pAlert(r));
    pbody().innerHTML = `
      <div class="p-card"><div class="p-card-head"><h3>Company directory</h3><span class="p-muted" style="font-size:12px">${r.data.length} people</span></div>
      <div class="p-card-body" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px">
        ${r.data.map((u) => `<div class="p-person"><div class="avatar">${esc(initials(u.name))}</div><div><b>${esc(u.name)}</b><span>${esc(u.title)}</span><br><span>${esc(u.department)} · ${esc(u.location)}</span></div><span class="id">#${esc(u.id)}</span></div>`).join('')}
      </div></div>`;
  };

  PORTAL.settings = () => {
    const u = S.state.user;
    pbody().innerHTML = `
      <div class="p-card"><div class="p-card-head"><h3>Edit profile</h3></div><div class="p-card-body">
        <form class="p-form" data-form="profile">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">
            <label>Full name<input class="p-input" name="name" value="${esc(u.name)}" maxlength="80" required /></label>
            <label>Job title<input class="p-input" name="title" value="${esc(u.title)}" maxlength="80" /></label>
            <label>Phone<input class="p-input" name="phone" value="${esc(u.phone)}" maxlength="40" /></label>
          </div>
          <label>Bio<textarea class="p-input" name="bio" maxlength="200">${esc(u.bio)}</textarea></label>
          <div id="profile-msg"></div>
          <div><button class="p-btn primary" type="submit">Save changes</button></div>
        </form>
      </div></div>
      <div class="p-card"><div class="p-card-head"><h3>Change email address</h3><span class="p-muted" style="font-size:12px">Used for password resets</span></div><div class="p-card-body">
        <form class="p-form" data-form="email">
          <label>New email<input class="p-input" name="email" type="email" value="${esc(u.email)}" required /></label>
          <div id="email-msg"></div>
          <div><button class="p-btn primary" type="submit">Update email</button></div>
        </form>
      </div></div>`;
  };

  PORTAL.manager = () => {
    pbody().innerHTML = `
      <div class="p-card"><div class="p-card-head"><h3>Manager tools</h3><span class="p-tag Restricted">Managers only</span></div>
        <div class="p-card-body" style="display:grid;gap:14px"><p class="p-muted">Generate the monthly payroll report for all employees.</p><div><button class="p-btn primary" data-action="load-payroll">Generate payroll report</button></div><div id="payroll"></div></div></div>`;
  };

  async function loadPayroll() {
    const r = await preq('GET', '/api/reports/payroll');
    const el = $('#payroll');
    if (!el) return;
    if (!r.ok) return (el.innerHTML = pAlert(r));
    const d = r.data;
    el.innerHTML = `
      <div class="p-card"><div class="p-card-head"><h3>${esc(d.report)}</h3><b>${money(d.totalAnnual)}</b></div>
        <table class="p-table"><thead><tr><th>Employee</th><th>Department</th><th style="text-align:right">Salary</th></tr></thead>
        <tbody>${d.rows.map((x) => `<tr><td>${esc(x.name)}</td><td class="p-muted">${esc(x.department)}</td><td style="text-align:right">${money(x.salary)}</td></tr>`).join('')}</tbody></table></div>
      ${d._lab ? `<div class="p-alert ok"><b>${esc(d._lab.message)}</b> ${markFlags(esc(d._lab.flag))}</div>` : ''}`;
  }

  PORTAL.admin = async () => {
    const r = await preq('GET', '/api/admin/overview');
    if (!pbody()) return;
    if (!r.ok) return (pbody().innerHTML = pAlert(r));
    pbody().innerHTML = `<div class="p-card"><div class="p-card-head"><h3>Administration</h3><span class="p-tag Confidential">Admin</span></div>
      <div class="p-card-body"><pre class="p-json">${highlightJson(JSON.stringify(r.data, null, 2))}</pre></div></div>`;
  };

  /* ---------------- HTTP console ---------------- */

  const PRESETS = [
    { label: 'Who am I?', method: 'GET', path: '/api/me' },
    { label: 'My profile', method: 'GET', path: '/api/users/2' },
    { label: 'My documents', method: 'GET', path: '/api/documents' },
    { label: 'Open document #12', method: 'GET', path: '/api/documents/12' },
    { label: 'Company directory', method: 'GET', path: '/api/users' },
    { label: 'Update my profile', method: 'PATCH', path: '/api/me', body: { title: 'Senior Software Engineer' } },
    { label: 'Change my email', method: 'POST', path: '/api/account/email', body: { userId: 2, email: 'john@northwind.example' } },
    { label: 'Payroll report', method: 'GET', path: '/api/reports/payroll' },
    { label: 'robots.txt', method: 'GET', path: '/robots.txt' }
  ];
  const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

  VIEWS.console = () => {
    const c = S.console;
    $('#view').innerHTML = `
      <div class="console">
        <div class="stack" style="gap:18px">
          <div class="card">
            <div class="card-head"><div><h3>Request</h3><p>Sent from your browser with your session cookies</p></div>
              <select class="select" style="width:auto;height:32px;font-size:12.5px" data-action-change="preset" aria-label="Load example">
                <option value="">Load example…</option>${PRESETS.map((p, i) => `<option value="${i}">${esc(p.label)}</option>`).join('')}
              </select>
            </div>
            <div class="card-body stack">
              <form data-form="console" class="req-line">
                <select class="select mono" data-bind="method" aria-label="Method">${METHODS.map((m) => `<option ${m === c.method ? 'selected' : ''}>${m}</option>`).join('')}</select>
                <input class="input mono" data-bind="path" value="${esc(c.path)}" placeholder="/api/..." aria-label="Path" spellcheck="false" />
                <button class="btn btn-primary" type="submit" id="send-btn" style="height:38px">${icon('send')} Send</button>
              </form>
            </div>
            <div class="tabs">
              <button class="tab ${c.tab === 'headers' ? 'active' : ''}" data-action="req-tab" data-tab="headers">Headers</button>
              <button class="tab ${c.tab === 'body' ? 'active' : ''}" data-action="req-tab" data-tab="body">Body</button>
            </div>
            <div class="card-body stack">
              ${c.tab === 'headers'
                ? `<textarea class="textarea" data-bind="headers" rows="5" placeholder="Header-Name: value\nX-Example: 123" spellcheck="false">${esc(c.headers)}</textarea>
                   <div class="note">${icon('info')}<span>One header per line. Browsers refuse to send some headers (e.g. <code>Cookie</code>, <code>Host</code>) — edit cookies with the Cookie Jar below instead.</span></div>`
                : `<textarea class="textarea" data-bind="body" rows="7" placeholder='{ "key": "value" }' spellcheck="false">${esc(c.body)}</textarea>
                   <div class="note">${icon('info')}<span>JSON is sent with <code>Content-Type: application/json</code> unless you set another type. Ignored for GET and HEAD.</span></div>`}
            </div>
          </div>

          <div class="card">
            <div class="card-head"><div><h3>${icon('cookie').replace('<svg', '<svg width="16" height="16" style="vertical-align:-3px;margin-right:6px"')}Cookie jar</h3><p>Cookies readable by JavaScript for this site</p></div><button class="btn btn-sm btn-ghost" data-action="refresh-cookies">${icon('refresh')}</button></div>
            <div class="card-body stack" id="cookie-jar"></div>
          </div>

          <div class="card">
            <div class="card-head"><div><h3>Decoder</h3><p>Base64 and URL encoding helpers</p></div></div>
            <div class="card-body stack">
              <textarea class="textarea" id="dec-in" rows="3" placeholder="Paste a value…" spellcheck="false"></textarea>
              <div class="row wrap" style="gap:6px">
                <button class="btn btn-sm" data-action="decode" data-op="b64d">Base64 decode</button>
                <button class="btn btn-sm" data-action="decode" data-op="b64e">Base64 encode</button>
                <button class="btn btn-sm" data-action="decode" data-op="urld">URL decode</button>
                <button class="btn btn-sm" data-action="decode" data-op="urle">URL encode</button>
                <button class="btn btn-sm btn-ghost" data-action="decode" data-op="swap" title="Move output to input">⇅ Swap</button>
              </div>
              <textarea class="textarea" id="dec-out" rows="3" readonly placeholder="Output"></textarea>
            </div>
          </div>
        </div>

        <div class="stack" style="gap:18px">
          <div class="card">
            <div class="card-head"><h3>Response</h3><div class="resp-meta" id="resp-meta"></div></div>
            <div class="tabs">
              <button class="tab ${c.respTab === 'body' ? 'active' : ''}" data-action="resp-tab" data-tab="body">Body</button>
              <button class="tab ${c.respTab === 'headers' ? 'active' : ''}" data-action="resp-tab" data-tab="headers">Headers</button>
            </div>
            <div class="card-body" id="resp"></div>
          </div>
          <div class="card">
            <div class="card-head"><div><h3>History</h3><p>Click to load a previous request</p></div>${S.history.length ? '<button class="btn btn-sm btn-ghost" data-action="clear-history">Clear</button>' : ''}</div>
            <div class="card-body" id="history"></div>
          </div>
        </div>
      </div>`;
    renderResponse();
    renderHistory();
    renderCookieJar();
  };

  function renderResponse() {
    const r = S.console.resp;
    const meta = $('#resp-meta');
    const el = $('#resp');
    if (!el) return;
    if (S.console.loading) { meta.innerHTML = ''; el.innerHTML = '<div class="empty"><div class="spinner" style="margin:0 auto"></div></div>'; return; }
    if (!r) {
      meta.innerHTML = '';
      el.innerHTML = `<div class="empty">${icon('send')}<div>Send a request to see the response here.</div></div>`;
      return;
    }
    meta.innerHTML = `<span class="${statusClass(r.status)}">${r.status} ${esc(r.statusText)}</span><span>${r.ms} ms</span><span>${r.size} B</span>
      <button class="btn btn-sm btn-ghost" data-action="copy-resp" title="Copy body">${icon('copy')}</button>`;
    el.innerHTML = S.console.respTab === 'body'
      ? `<pre class="json">${prettyBody(r.data, r.text)}</pre>`
      : `<div class="hdr-list">${r.headers.map(([k, v]) => `<div><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('') || '<div class="dim">No headers</div>'}</div>`;
  }

  function renderHistory() {
    const el = $('#history');
    if (!el) return;
    el.innerHTML = S.history.length
      ? `<div class="history">${S.history.map((h, i) => `<button data-action="load-history" data-i="${i}"><span class="method m-${h.method}">${h.method}</span><span class="p">${esc(h.path)}</span><span class="${statusClass(h.status)}">${h.status}</span></button>`).join('')}</div>`
      : '<div class="dim" style="font-size:13px">No requests yet.</div>';
  }

  function renderCookieJar() {
    const el = $('#cookie-jar');
    if (!el) return;
    const cookies = readCookies();
    el.innerHTML = (cookies.length
      ? cookies.map((ck, i) => `<div class="cookie-row"><span class="name">${esc(ck.name)}</span><input class="input mono" id="ck-${i}" data-name="${esc(ck.name)}" value="${esc(ck.value)}" spellcheck="false" /><button class="btn btn-sm" data-action="save-cookie" data-i="${i}">Save</button></div>`).join('')
      : '<div class="dim" style="font-size:13px">No script-readable cookies.</div>') +
      `<div class="note">${icon('info')}<span>The session cookie <code>lab_sid</code> is <code>HttpOnly</code>, so JavaScript can't see it — that one is properly protected.</span></div>`;
  }

  function parseHeaderLines(text) {
    const headers = {};
    const blocked = [];
    for (const line of text.split('\n')) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const k = line.slice(0, i).trim();
      const v = line.slice(i + 1).trim();
      if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(k)) continue;
      if (/^(cookie|host|origin|referer|content-length|connection|sec-.*|proxy-.*)$/i.test(k)) { blocked.push(k); continue; }
      headers[k] = v;
    }
    return { headers, blocked };
  }

  async function sendConsole() {
    const c = S.console;
    if (c.loading) return;
    const path = '/' + String(c.path || '').trim().replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '');
    c.path = path;
    const { headers, blocked } = parseHeaderLines(c.headers);
    if (blocked.length) toast({ type: 'info', title: 'Some headers were skipped', msg: `Browsers don't allow scripts to set: ${blocked.join(', ')}` });
    let body = c.body.trim();
    if (body && !['GET', 'HEAD'].includes(c.method) && !Object.keys(headers).some((h) => h.toLowerCase() === 'content-type')) {
      try { JSON.parse(body); } catch { toast({ type: 'info', title: 'Body is not valid JSON', msg: 'It will be sent as-is.' }); }
    }
    c.loading = true;
    const btn = $('#send-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Sending'; }
    renderResponse();
    const r = await http(c.method, path, { body, headers });
    c.loading = false;
    c.resp = r;
    S.history.unshift({ method: c.method, path, headers: c.headers, body: c.body, status: r.status });
    if (S.history.length > 40) S.history.length = 40;
    if (btn) { btn.disabled = false; btn.innerHTML = `${icon('send')} Send`; }
    const pathInput = $('[data-bind="path"]');
    if (pathInput) pathInput.value = path;
    renderResponse();
    renderHistory();
    renderCookieJar();
    scanForFlags(r.text);
    if (r.status === 401) toast({ type: 'error', title: '401 Unauthorized', msg: 'Your portal session is not signed in.' });
  }

  /* ---------------- Activity ---------------- */

  VIEWS.activity = async () => {
    $('#view').innerHTML = `
      <div class="card">
        <div class="card-head"><div><h3>Request log</h3><p>Server-side record of requests to the target API in this lab (latest 150)</p></div><button class="btn btn-sm" data-action="refresh-activity">${icon('refresh')} Refresh</button></div>
        <div class="table-wrap" id="activity"><div class="empty"><div class="spinner" style="margin:0 auto"></div></div></div>
      </div>`;
    const log = await labApi('GET', '/api/lab/activity');
    const el = $('#activity');
    if (!el) return;
    S.activity = Array.isArray(log) ? log : [];
    el.innerHTML = S.activity.length
      ? `<table class="table"><thead><tr><th>Time</th><th>Method</th><th>Path</th><th>Status</th><th>Duration</th><th>Mode</th></tr></thead><tbody>
        ${S.activity.map((e) => `<tr><td class="dim" title="${esc(new Date(e.t).toLocaleString())}">${timeAgo(e.t)}</td><td><span class="method m-${esc(e.method)}">${esc(e.method)}</span></td><td class="mono" style="word-break:break-all">${esc(e.path)}</td><td><span class="${statusClass(e.status)}">${e.status}</span></td><td class="dim mono">${e.ms} ms</td><td><span class="badge ${e.mode === 'patched' ? 'badge-solved' : 'badge-hard'}">${e.mode}</span></td></tr>`).join('')}
        </tbody></table>`
      : `<div class="empty">${icon('activity')}<div>No traffic yet. Use the portal or the console.</div></div>`;
  };

  /* ---------------- Guide ---------------- */

  VIEWS.guide = () => {
    $('#view').innerHTML = `
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><h3>What is broken access control?</h3><span class="badge badge-accent">OWASP A01:2021</span></div>
          <div class="card-body stack muted">
            <p>Access control enforces who may do what. When it is broken, users can read or change data that is not theirs, or perform actions reserved for higher-privileged roles. It has been the #1 web application security risk in the OWASP Top 10 since 2021.</p>
            <p>The classic causes are trusting identifiers or roles sent by the client, hiding features instead of protecting them, and applying checks inconsistently across endpoints and HTTP methods.</p>
            <p><a href="https://owasp.org/Top10/A01_2021-Broken_Access_Control/" target="_blank" rel="noopener noreferrer">Read the OWASP reference →</a></p>
          </div></div>
        <div class="card"><div class="card-head"><h3>Rules of engagement</h3></div>
          <div class="card-body steps">
            <div class="step"><div><b>In scope</b><span>Everything under <code>/api/*</code> on this lab, plus files served by the lab (e.g. <code>/robots.txt</code>, <code>/app.js</code>).</span></div></div>
            <div class="step"><div><b>Out of scope</b><span>The lab control API (<code>/api/lab/*</code>), denial of service, brute forcing, and any system other than your own local instance.</span></div></div>
            <div class="step"><div><b>Your identity</b><span>You are <code>john</code>, a regular employee (user #2). You have no other credentials.</span></div></div>
            <div class="step"><div><b>Flags</b><span>Flags are unique to your lab session and look like <code>FLAG{name_abc123}</code>.</span></div></div>
          </div></div>
        <div class="card"><div class="card-head"><h3>Your toolkit</h3></div>
          <div class="card-body stack muted">
            <p><b style="color:var(--text)">Target Portal</b> — the application under test. The strip under each page shows the exact request it made.</p>
            <p><b style="color:var(--text)">HTTP Console</b> — change the method, path, headers and JSON body of any request. Includes a cookie jar and a Base64/URL decoder.</p>
            <p><b style="color:var(--text)">Activity</b> — the server's own log of what it received from you.</p>
            <p><b style="color:var(--text)">Patched mode</b> — the top-bar switch makes the server run the fixed version of every endpoint, so you can confirm each remediation works.</p>
            <p class="dim">Prefer your own tools? Browser DevTools, curl or an intercepting proxy work too — just reuse your browser's cookies.</p>
          </div></div>
        <div class="card"><div class="card-head"><h3>Lab controls</h3></div>
          <div class="card-body stack">
            <div class="row between wrap"><div><b>Reset portal data</b><div class="dim" style="font-size:12.5px">Restores users, emails, roles and documents. Keeps your flags.</div></div><button class="btn btn-sm" data-action="reset-world">${icon('refresh')} Reset data</button></div>
            <div class="row between wrap" style="padding-top:12px;border-top:1px solid var(--border)"><div><b style="color:var(--red)">Reset everything</b><div class="dim" style="font-size:12.5px">Also clears solved challenges, hints and score.</div></div><button class="btn btn-sm btn-danger" data-action="reset-all">Reset all progress</button></div>
          </div></div>
      </div>`;
  };

  /* ================================================================ */
  /* Actions                                                          */
  /* ================================================================ */

  const ACTIONS = {
    'fill-creds': () => { $('[name=username]').value = 'john'; $('[name=password]').value = 'john123'; $('[name=password]').focus(); },
    'toggle-menu': () => $('#sidebar').classList.toggle('open'),
    logout: async () => {
      await http('POST', '/api/auth/logout');
      S.lastPortalReq = null;
      await refreshState();
      render();
    },
    'toggle-mode': async () => {
      const r = await labApi('POST', '/api/lab/mode', { secure: !S.state.secure });
      S.state.secure = r.secure;
      toast(r.secure
        ? { type: 'success', title: 'Patched mode enabled', msg: 'The server now runs the fixed code. Replay your exploits — they should be blocked.' }
        : { type: 'info', title: 'Vulnerable mode enabled', msg: 'All bugs are live again.' });
      render();
    },
    'open-submit': () => openSubmitDialog(),
    'open-challenge': (el) => renderChallengeDrawer(el.dataset.id),
    'close-modal': () => closeModal(),
    'close-modal-nav': (el) => { closeModal(); location.hash = el.getAttribute('href'); },
    'reveal-hint': async (el) => {
      el.disabled = true;
      const r = await http('POST', '/api/lab/hint', { body: { id: el.dataset.id } });
      if (!r.ok) toast({ type: 'error', title: 'Could not reveal hint', msg: r.data && r.data.error });
      await refreshState();
      renderChallengeDrawer(el.dataset.id);
      if (S.route === 'challenges' || S.route === 'overview') VIEWS[S.route]();
    },
    filter: (el) => { S.filters[el.dataset.group] = el.dataset.value; VIEWS.challenges(); },
    'submit-found': (el) => submitFlag(el.dataset.flag),
    copy: (el) => copyText(el.dataset.text),
    'open-doc': (el) => openDoc(el.dataset.id),
    'load-payroll': () => loadPayroll(),
    'replay-last': () => {
      const q = S.lastPortalReq;
      if (!q) return;
      Object.assign(S.console, { method: q.method, path: q.path, body: q.body, headers: '', tab: q.body ? 'body' : 'headers' });
      location.hash = '#/console';
    },
    'req-tab': (el) => { S.console.tab = el.dataset.tab; VIEWS.console(); },
    'resp-tab': (el) => { S.console.respTab = el.dataset.tab; VIEWS.console(); },
    'load-history': (el) => {
      const h = S.history[Number(el.dataset.i)];
      Object.assign(S.console, { method: h.method, path: h.path, headers: h.headers, body: h.body });
      VIEWS.console();
    },
    'clear-history': () => { S.history = []; VIEWS.console(); },
    'copy-resp': () => S.console.resp && copyText(S.console.resp.text),
    'refresh-cookies': () => renderCookieJar(),
    'save-cookie': (el) => {
      const input = $(`#ck-${el.dataset.i}`);
      const name = input.dataset.name;
      document.cookie = `${name}=${encodeURIComponent(input.value.trim())}; path=/; SameSite=Lax; max-age=43200`;
      toast({ type: 'success', title: `Cookie "${name}" updated`, msg: 'It will be sent with your next request.' });
      renderCookieJar();
    },
    decode: (el) => {
      const inp = $('#dec-in');
      const out = $('#dec-out');
      const v = inp.value;
      try {
        switch (el.dataset.op) {
          case 'b64d': out.value = b64decode(v); break;
          case 'b64e': out.value = b64encode(v); break;
          case 'urld': out.value = decodeURIComponent(v); break;
          case 'urle': out.value = encodeURIComponent(v); break;
          case 'swap': inp.value = out.value; out.value = ''; break;
          default: break;
        }
      } catch { out.value = '⚠ Could not decode this input.'; }
    },
    'refresh-activity': () => VIEWS.activity(),
    'reset-world': async () => {
      if (!confirm('Restore all portal data (users, emails, roles, documents)? Your solved flags are kept.')) return;
      await labApi('POST', '/api/lab/reset', { scope: 'world' });
      S.lastPortalReq = null;
      await refreshState();
      toast({ type: 'success', title: 'Portal data restored' });
      render();
    },
    'reset-all': async () => {
      if (!confirm('Reset ALL progress? Solved challenges, hints and score will be cleared.')) return;
      await labApi('POST', '/api/lab/reset', { scope: 'all' });
      S.seenFlags.clear();
      sessionStorage.removeItem('acl_seen');
      S.history = [];
      S.lastPortalReq = null;
      await refreshState();
      toast({ type: 'success', title: 'Lab reset', msg: 'Fresh start — good hunting.' });
      location.hash = '#/overview';
      render();
    }
  };

  const FORMS = {
    login: async (form) => {
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      const r = await http('POST', '/api/auth/login', { body: { username: form.elements.namedItem('username').value.trim(), password: form.elements.namedItem('password').value } });
      btn.disabled = false;
      if (!r.ok) { $('#login-error').textContent = (r.data && r.data.error) || 'Sign-in failed.'; return; }
      await refreshState();
      if (!location.hash) location.hash = '#/overview';
      render();
      toast({ type: 'success', title: `Signed in as ${r.data.user.name}`, msg: 'Start with the Target Portal and watch the requests.' });
    },
    flag: async (form) => {
      const f = form.elements;
      const flag = f.namedItem('flag').value.trim();
      if (!flag) return;
      const idField = f.namedItem('id');
      const ok = await submitFlag(flag, idField ? idField.value : undefined);
      if (ok && !idField) closeModal();
    },
    console: () => sendConsole(),
    profile: async (form) => {
      const f = form.elements;
      const body = {};
      for (const k of ['name', 'title', 'phone', 'bio']) body[k] = f.namedItem(k).value;
      const r = await preq('PATCH', '/api/me', body);
      const msg = $('#profile-msg');
      if (!r.ok) { msg.innerHTML = pAlert(r); return; }
      await refreshState();
      renderShell();
      const m2 = $('#profile-msg');
      if (m2) m2.innerHTML = '<div class="p-alert ok">Profile saved.</div>';
    },
    email: async (form) => {
      const r = await preq('POST', '/api/account/email', { userId: S.state.user.id, email: form.elements.namedItem('email').value.trim() });
      const msg = $('#email-msg');
      if (!msg) return;
      if (!r.ok) { msg.innerHTML = pAlert(r); return; }
      await refreshState();
      msg.innerHTML = `<div class="p-alert ok">${esc(r.data.message)}</div>`;
    }
  };

  document.addEventListener('click', (e) => {
    if (e.target.matches('[data-backdrop]')) return closeModal();
    const el = e.target.closest('[data-action]');
    if (!el || !ACTIONS[el.dataset.action]) {
      if (e.target.closest('.nav a')) $('#sidebar')?.classList.remove('open');
      return;
    }
    e.preventDefault();
    ACTIONS[el.dataset.action](el, e);
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form || !FORMS[form.dataset.form]) return;
    e.preventDefault();
    FORMS[form.dataset.form](form);
  });

  document.addEventListener('input', (e) => {
    const key = e.target.dataset && e.target.dataset.bind;
    if (key) S.console[key] = e.target.value;
  });

  document.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.actionChange === 'preset' && e.target.value !== '') {
      const p = PRESETS[Number(e.target.value)];
      Object.assign(S.console, {
        method: p.method, path: p.path, headers: '',
        body: p.body ? JSON.stringify(p.body, null, 2) : '', tab: p.body ? 'body' : 'headers'
      });
      VIEWS.console();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#modal-root').innerHTML) closeModal();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && S.route === 'console' && S.state && S.state.user) { e.preventDefault(); sendConsole(); }
  });

  window.addEventListener('hashchange', () => {
    parseRoute();
    if (S.state && S.state.user) { closeModal(); renderShell(); window.scrollTo(0, 0); }
  });

  /* ================================================================ */
  /* Boot                                                             */
  /* ================================================================ */

  (async function boot() {
    parseRoute();
    $('#app').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center"><div class="spinner" style="width:28px;height:28px"></div></div>';
    try {
      await refreshState();
    } catch {
      $('#app').innerHTML = '<div class="empty">Could not reach the lab server. Is it running?</div>';
      return;
    }
    render();
  })();
})();
