'use strict';

/**
 * Challenge catalogue and seed data for the fictional "Northwind Portal".
 * Flags are generated per lab session (see server.js), so they are not stored here.
 */

const CHALLENGES = [
  {
    id: 'idor-profile',
    flagTag: 'idor_profile',
    title: 'Peeking at Colleagues',
    category: 'IDOR',
    difficulty: 'Easy',
    points: 100,
    hintCost: 15,
    summary: 'Your profile loads from an endpoint that contains your user ID.',
    objective:
      'Read the private HR notes of another employee. Dana Whitfield in HR keeps something interesting in hers.',
    hints: [
      'Open Target Portal → Profile and look at the request shown under the page.',
      'The profile is fetched with GET /api/users/2. What happens if you ask for a different number?',
      'Find Dana in the Directory to learn her ID, then request /api/users/<her id> in the HTTP Console.'
    ],
    writeup: {
      vulnerability:
        'Insecure Direct Object Reference (IDOR). The endpoint trusts the ID in the URL and never checks that the requested record belongs to the signed-in user.',
      impact: 'Any employee can read every other employee\'s salary, contact details and confidential HR notes.',
      fix: 'Authorize every object lookup: only return the record if it belongs to the caller or the caller has a role that allows it.',
      vulnerableCode: `app.get('/api/users/:id', requireAuth, (req, res) => {
  const user = db.users.find(u => u.id === +req.params.id);
  res.json(user);               // no ownership check
});`,
      secureCode: `app.get('/api/users/:id', requireAuth, (req, res) => {
  const id = +req.params.id;
  if (id !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Forbidden' });
  res.json(db.users.find(u => u.id === id));
});`
    }
  },
  {
    id: 'idor-docs',
    flagTag: 'idor_documents',
    title: 'Confidential Archive',
    category: 'IDOR',
    difficulty: 'Easy',
    points: 100,
    hintCost: 15,
    summary: 'Documents use short, sequential numeric IDs.',
    objective: 'Open a confidential board memo that belongs to someone else.',
    hints: [
      'Open one of your own documents and note its ID.',
      'IDs are sequential. Your documents are 12 and 13 — what lives at the lower numbers?',
      'Request GET /api/documents/<n> for n = 1..14 and look for something marked Confidential.'
    ],
    writeup: {
      vulnerability:
        'IDOR on a document store with predictable identifiers. The list endpoint filters by owner, but the detail endpoint does not.',
      impact: 'Confidential board material, contracts and personal files are readable by any authenticated user.',
      fix: 'Enforce the same ownership / sharing rules on the detail endpoint as on the list endpoint. Random IDs (UUIDs) reduce guessing but are NOT an access control on their own.',
      vulnerableCode: `app.get('/api/documents/:id', requireAuth, (req, res) => {
  const doc = db.documents.find(d => d.id === +req.params.id);
  if (!doc) return res.status(404).end();
  res.json(doc);                 // owner never checked
});`,
      secureCode: `app.get('/api/documents/:id', requireAuth, (req, res) => {
  const doc = db.documents.find(d => d.id === +req.params.id);
  if (!doc || (doc.ownerId !== req.user.id && !canRead(req.user, doc)))
    return res.status(404).end(); // don't reveal existence
  res.json(doc);
});`
    }
  },
  {
    id: 'forced-browsing',
    flagTag: 'forced_browsing',
    title: 'Hidden in Plain Sight',
    category: 'Missing Function-Level Access Control',
    difficulty: 'Easy',
    points: 100,
    hintCost: 15,
    summary: 'The UI never links to the admin configuration endpoint. That is not the same as protecting it.',
    objective: 'Find and read the administrator configuration endpoint.',
    hints: [
      'Developers often tell search engines where NOT to look.',
      'Have a look at /robots.txt — and at the comments inside /app.js.',
      'Request GET /api/admin/config while signed in as John.'
    ],
    writeup: {
      vulnerability:
        'Security through obscurity. The admin endpoint is only "hidden" from the UI; the server checks that you are logged in but not that you are an administrator.',
      impact: 'Leaks internal configuration, the list of admin routes and secrets that enable further attacks.',
      fix: 'Every privileged endpoint must enforce authorization on the server, ideally through a deny-by-default middleware applied to the whole /admin router.',
      vulnerableCode: `// "Nobody knows this URL, so it's fine"
app.get('/api/admin/config', requireAuth, (req, res) => {
  res.json(adminConfig);
});`,
      secureCode: `const adminRouter = express.Router();
adminRouter.use(requireAuth, requireRole('admin')); // deny by default
adminRouter.get('/config', (req, res) => res.json(adminConfig));
app.use('/api/admin', adminRouter);`
    }
  },
  {
    id: 'mass-assignment',
    flagTag: 'mass_assignment',
    title: 'Promote Yourself',
    category: 'Privilege Escalation',
    difficulty: 'Medium',
    points: 200,
    hintCost: 30,
    summary: 'The profile editor only shows harmless fields. The API might accept more.',
    objective: 'Escalate your own account to administrator, then open the Admin overview (GET /api/admin/overview).',
    hints: [
      'Save your profile in Target Portal → Settings and inspect the request body.',
      'Look at the fields returned by GET /api/me. Which one controls permissions?',
      'Send PATCH /api/me with a JSON body containing {"role": "admin"}, then request /api/admin/overview.'
    ],
    writeup: {
      vulnerability:
        'Mass assignment. The handler copies the whole request body onto the user object, so clients can set fields the form never exposes — including role.',
      impact: 'Vertical privilege escalation: any user can become an administrator.',
      fix: 'Allow-list the fields a user may change (name, title, phone, bio). Never bind request bodies directly to persistence models.',
      vulnerableCode: `app.patch('/api/me', requireAuth, (req, res) => {
  Object.assign(req.user, req.body);   // role, id, salary... all writable
  res.json(req.user);
});`,
      secureCode: `const EDITABLE = ['name', 'title', 'phone', 'bio'];
app.patch('/api/me', requireAuth, (req, res) => {
  for (const k of EDITABLE)
    if (k in req.body) req.user[k] = String(req.body[k]).slice(0, 200);
  res.json(publicView(req.user));
});`
    }
  },
  {
    id: 'cookie-tamper',
    flagTag: 'client_side_role',
    title: 'Trust Issues',
    category: 'Client-Side Authorization',
    difficulty: 'Medium',
    points: 200,
    hintCost: 30,
    summary: 'The portal decides what you are allowed to see using data stored in your browser.',
    objective: 'Access the payroll report reserved for managers (GET /api/reports/payroll).',
    hints: [
      'Look at the cookies the portal sets when you log in (HTTP Console → Cookie Jar).',
      'The acl_role cookie is Base64-encoded JSON. Decode it with the Decoder tool.',
      'Change "role" to "manager", re-encode it, save the cookie and request /api/reports/payroll.'
    ],
    writeup: {
      vulnerability:
        'Authorization based on client-controlled state. The role is stored in an unsigned cookie and the server trusts whatever value comes back.',
      impact: 'Anyone can grant themselves any role by editing a cookie and read data such as company payroll.',
      fix: 'Derive the role from the server-side session (or a signed, verified token). Never trust role, price or permission data sent by the client.',
      vulnerableCode: `app.get('/api/reports/payroll', requireAuth, (req, res) => {
  const { role } = JSON.parse(atob(req.cookies.acl_role));
  if (role !== 'manager') return res.status(403).end();
  res.json(payroll);
});`,
      secureCode: `app.get('/api/reports/payroll', requireAuth, (req, res) => {
  // role comes from the server-side session, not the browser
  if (!['manager', 'admin'].includes(req.user.role))
    return res.status(403).end();
  res.json(payroll);
});`
    }
  },
  {
    id: 'header-trust',
    flagTag: 'spoofed_origin',
    title: 'Inside Job',
    category: 'Access Control Bypass',
    difficulty: 'Medium',
    points: 200,
    hintCost: 30,
    summary: 'The audit log is "only reachable from the internal network".',
    objective: 'Read the internal audit log at GET /api/internal/audit-log.',
    hints: [
      'Request the endpoint and read the 403 response carefully — which IP does the server think you have?',
      'Reverse proxies tell the application the original client IP using a well-known header.',
      'Add the header X-Forwarded-For: 10.0.0.5 to your request in the HTTP Console.'
    ],
    writeup: {
      vulnerability:
        'IP-based access control that trusts the client-supplied X-Forwarded-For header. The app is not behind a proxy that overwrites it, so attackers can claim any source address.',
      impact: 'Network-level restrictions are bypassed with a single header, exposing internal tooling.',
      fix: 'Only honour forwarding headers from known proxies (e.g. Express "trust proxy" set to specific addresses). Better still, require real authentication and roles rather than network location.',
      vulnerableCode: `const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
if (!ip.startsWith('10.')) return res.status(403).end();`,
      secureCode: `app.set('trust proxy', ['10.0.0.1']);   // only our load balancer
app.get('/api/internal/audit-log', requireAuth, requireRole('admin'),
  (req, res) => { /* req.ip is now trustworthy */ });`
    }
  },
  {
    id: 'horizontal-update',
    flagTag: 'horizontal_escalation',
    title: 'Account Takeover Prep',
    category: 'Horizontal Privilege Escalation',
    difficulty: 'Medium',
    points: 200,
    hintCost: 30,
    summary: 'Changing your email sends more information to the server than it needs.',
    objective: 'Change the email address of a different user (the CTO would be a juicy target).',
    hints: [
      'Use Target Portal → Settings → Change email and inspect the request body.',
      'The body contains a userId field. Who decides whose email gets changed?',
      'Send POST /api/account/email with {"userId": 1, "email": "attacker@evil.example"}.'
    ],
    writeup: {
      vulnerability:
        'The server uses an identifier supplied in the request body instead of the authenticated session to pick which account to modify.',
      impact: 'Attackers can rewrite another user\'s email, then trigger a password reset to fully take over the account.',
      fix: 'Take the subject of a self-service action from the session (req.user.id). If admins need to edit other users, give them a separate, role-protected endpoint.',
      vulnerableCode: `app.post('/api/account/email', requireAuth, (req, res) => {
  const user = findUser(req.body.userId);   // attacker-controlled
  user.email = req.body.email;
  res.json({ ok: true });
});`,
      secureCode: `app.post('/api/account/email', requireAuth, (req, res) => {
  req.user.email = validateEmail(req.body.email);  // always "me"
  res.json({ ok: true });
});`
    }
  },
  {
    id: 'verb-tamper',
    flagTag: 'verb_tampering',
    title: 'Method Acting',
    category: 'HTTP Verb Tampering',
    difficulty: 'Hard',
    points: 300,
    hintCost: 45,
    summary: 'The admin user-management API is protected... for some HTTP methods.',
    objective: 'Delete another user\'s account through the admin user API without being an administrator.',
    hints: [
      'The admin configuration (see "Hidden in Plain Sight") lists every admin route and the methods it supports.',
      'GET /api/admin/users is blocked. Is every method guarded the same way?',
      'Send DELETE /api/admin/users/5 as John. (Use Lab → Reset world afterwards to restore the user.)'
    ],
    writeup: {
      vulnerability:
        'The authorization middleware only runs for an explicit list of HTTP methods (GET, POST, PUT, PATCH). DELETE — and HEAD — fall through to the handlers unchecked.',
      impact: 'Low-privilege users can perform destructive admin actions such as deleting accounts.',
      fix: 'Apply authorization regardless of method (deny by default). Never build security checks around an allow-list of verbs.',
      vulnerableCode: `app.use('/api/admin/users', (req, res, next) => {
  if (!['GET', 'POST', 'PUT', 'PATCH'].includes(req.method))
    return next();                     // DELETE slips through
  requireRole('admin')(req, res, next);
});`,
      secureCode: `app.use('/api/admin/users', requireAuth, requireRole('admin'));
app.delete('/api/admin/users/:id', (req, res) => { /* ... */ });`
    }
  }
];

function createWorld(flags) {
  const users = [
    {
      id: 1, username: 'mreyes', role: 'admin', name: 'Morgan Reyes', title: 'Chief Technology Officer',
      department: 'Executive', email: 'morgan.reyes@northwind.example', phone: '+1 (555) 010-1001',
      location: 'HQ · Floor 12', salary: 248000, startDate: '2016-03-01',
      bio: 'Leads engineering and security across Northwind.',
      notes: 'Board prep for Project Atlas. Rotate API keys before the external audit.'
    },
    {
      id: 2, username: 'john', role: 'employee', name: 'John Israel Molejon', title: 'Software Engineer',
      department: 'Engineering', email: 'john.molejon@northwind.example', phone: '+1 (555) 010-2002',
      location: 'HQ · Floor 7', salary: 112000, startDate: '2022-08-15',
      bio: 'Backend engineer on the Payments squad.',
      notes: 'Completed security onboarding. Eligible for promotion review in Q2.'
    },
    {
      id: 3, username: 'dwhitfield', role: 'employee', name: 'Dana Whitfield', title: 'HR Business Partner',
      department: 'People Operations', email: 'dana.whitfield@northwind.example', phone: '+1 (555) 010-3003',
      location: 'HQ · Floor 4', salary: 98000, startDate: '2019-01-07',
      bio: 'Supports Engineering and Finance teams.',
      notes: `Investigation file HR-2291 is restricted. Case access code: ${flags['idor-profile']}`
    },
    {
      id: 4, username: 'btran', role: 'manager', name: 'Bob Tran', title: 'Regional Sales Manager',
      department: 'Sales', email: 'bob.tran@northwind.example', phone: '+1 (555) 010-4004',
      location: 'Remote · Austin', salary: 134000, startDate: '2018-05-21',
      bio: 'Runs the South-Central sales region.',
      notes: 'Quota exceeded in Q3. Discuss team expansion.'
    },
    {
      id: 5, username: 'pshah', role: 'contractor', name: 'Priya Shah', title: 'UX Contractor',
      department: 'Design', email: 'priya.shah@contractor.example', phone: '+1 (555) 010-5005',
      location: 'Remote · Toronto', salary: 87000, startDate: '2024-02-12',
      bio: 'Redesigning the customer onboarding flow.',
      notes: 'Contract renewal pending procurement approval.'
    },
    {
      id: 6, username: 'jkim', role: 'employee', name: 'Jordan Kim', title: 'Financial Analyst',
      department: 'Finance', email: 'jordan.kim@northwind.example', phone: '+1 (555) 010-6006',
      location: 'HQ · Floor 9', salary: 101000, startDate: '2021-11-01',
      bio: 'Forecasting and budget planning.',
      notes: 'Owns the FY budget model.'
    }
  ];

  const documents = [
    { id: 1, ownerId: 4, title: 'Q3 Sales Pipeline', classification: 'Internal', updated: '2026-10-02', content: 'Pipeline value: $4.2M across 38 opportunities. Top deal: Contoso renewal.' },
    { id: 2, ownerId: 6, title: 'FY27 Budget Draft', classification: 'Internal', updated: '2026-11-14', content: 'Engineering headcount +6, Marketing flat, Facilities -4%.' },
    { id: 3, ownerId: 3, title: 'Benefits Enrollment Guide', classification: 'Public', updated: '2026-09-30', content: 'Open enrollment runs November 1–30. Dental provider changes in January.' },
    { id: 4, ownerId: 5, title: 'Onboarding Flow Wireframes', classification: 'Internal', updated: '2026-11-20', content: 'Five-step flow, progressive profiling, skip-able tour.' },
    { id: 5, ownerId: 3, title: 'Performance Review Calibration', classification: 'Restricted', updated: '2026-11-03', content: 'Calibration sessions scheduled for week 49. Ratings are final after sign-off.' },
    { id: 6, ownerId: 1, title: 'Incident Postmortem INC-0412', classification: 'Internal', updated: '2026-08-18', content: 'Root cause: expired TLS certificate on the payments gateway.' },
    { id: 7, ownerId: 1, title: 'Board Memo — Project Atlas', classification: 'Confidential', updated: '2026-12-01', content: `Acquisition target shortlist approved by the board. Do not distribute. Reference: ${flags['idor-docs']}` },
    { id: 8, ownerId: 6, title: 'Vendor Payment Schedule', classification: 'Internal', updated: '2026-11-28', content: 'Net-30 for all tier-2 vendors from January.' },
    { id: 9, ownerId: 4, title: 'Commission Plan 2027', classification: 'Restricted', updated: '2026-11-11', content: 'Accelerators at 110% and 130% of quota.' },
    { id: 10, ownerId: 3, title: 'Exit Interview Notes', classification: 'Restricted', updated: '2026-10-22', content: 'Common themes: career growth, remote flexibility.' },
    { id: 11, ownerId: 5, title: 'Design System Tokens', classification: 'Public', updated: '2026-11-25', content: 'Primary #3B5BDB, radius 8px, spacing scale 4/8/12/16/24.' },
    { id: 12, ownerId: 2, title: 'Sprint 48 Retro Notes', classification: 'Internal', updated: '2026-12-04', content: 'Went well: faster deploys. Improve: flaky integration tests.' },
    { id: 13, ownerId: 2, title: 'My Onboarding Checklist', classification: 'Internal', updated: '2026-09-01', content: 'Laptop ✓  VPN ✓  Security training ✓  Payments codebase walkthrough ✓' },
    { id: 14, ownerId: 1, title: 'Security Roadmap 2027', classification: 'Internal', updated: '2026-11-30', content: 'Introduce centralized authorization service; remove legacy role cookies.' }
  ];

  return { users, documents };
}

module.exports = { CHALLENGES, createWorld };
