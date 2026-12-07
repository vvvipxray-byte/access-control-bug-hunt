# 🛡️ Access Control Bug Hunt

A hands-on, **intentionally vulnerable** training lab for finding, exploiting and fixing **Broken Access Control**, ranked #1 in the [OWASP Top 10 (A01:2021)](https://owasp.org/Top10/A01_2021-Broken_Access_Control/).

You sign in to *Northwind Portal*, a fictional employee intranet, as a regular employee. Your job is to find the places where the server forgets to check who you are or what you're allowed to do. Each bug hides a flag. When you capture one, a write-up unlocks with the vulnerable code and the fixed code side by side. You can then switch the lab to **Patched mode** and check that your exploit is now blocked.

![Overview dashboard](docs/overview.png)

## Features

- **8 realistic challenges:** IDOR, forced browsing, mass assignment, client-side role checks, spoofed `X-Forwarded-For`, horizontal privilege escalation and HTTP verb tampering.
- **Target portal:** a complete mock intranet (profile, documents, directory, settings, manager and admin areas). Under each page, a strip shows the exact API request the page made.
- **Built-in HTTP console:** set any method, path, header or JSON body. It also has a cookie jar, a Base64/URL decoder, request history and JSON syntax highlighting.
- **Automatic flag detection:** when a response contains a flag, the lab highlights it and lets you submit it with one click.
- **Scoring and hints:** each challenge has three hints, revealed one at a time. Each hint lowers that challenge's reward.
- **Vulnerable and Patched modes:** one switch makes the server run the secure version of every endpoint.
- **Activity log:** the server's own record of every request it received from you.
- **Isolated labs:** each browser session gets its own data, its own flags and its own progress, so players can't affect each other.
- **No build step and one dependency (Express).** The interface is responsive and works on mobile.

| Target portal | HTTP console |
| --- | --- |
| ![Portal](docs/portal.png) | ![Console](docs/console.png) |

## Quick start

Requires **Node.js 18+**.

```bash
git clone https://github.com/vvvipxray-byte/access-control-bug-hunt.git
cd access-control-bug-hunt
npm install
npm start
```

Open **http://127.0.0.1:3000** and sign in with:

| Username | Password |
| -------- | -------- |
| `alice`  | `alice123` |

Optional environment variables:

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `PORT` | `3000` | Port to listen on |
| `HOST` | `127.0.0.1` | Interface to bind. Use `0.0.0.0` only on a trusted network, such as a classroom LAN. |

## Challenges

| # | Challenge | Category | Difficulty | Points |
|---|-----------|----------|------------|--------|
| 1 | Peeking at Colleagues | IDOR | Easy | 100 |
| 2 | Confidential Archive | IDOR | Easy | 100 |
| 3 | Hidden in Plain Sight | Missing Function-Level Access Control | Easy | 100 |
| 4 | Promote Yourself | Privilege Escalation (Mass Assignment) | Medium | 200 |
| 5 | Trust Issues | Client-Side Authorization | Medium | 200 |
| 6 | Inside Job | Access Control Bypass (Header Trust) | Medium | 200 |
| 7 | Account Takeover Prep | Horizontal Privilege Escalation | Medium | 200 |
| 8 | Method Acting | HTTP Verb Tampering | Hard | 300 |

Flags look like `FLAG{name_1a2b3c4d5e6f}`. They are generated for each lab session, so you can't copy them from the source code.

## Rules of engagement

- **In scope:** everything under `/api/*` and the files the lab serves, such as `/robots.txt` and `/app.js`.
- **Out of scope:** the lab control API (`/api/lab/*`), denial of service, brute forcing, and any system other than your own lab instance.

You can use the built-in tools, or your own: browser DevTools, `curl`, or an intercepting proxy such as Burp Suite or OWASP ZAP.

## Project structure

```
├── server.js            # Express server: lab sessions, scoring and the vulnerable target API
├── src/lab-data.js      # Challenge catalogue, write-ups and seed data
├── public/
│   ├── index.html       # App shell
│   ├── styles.css       # UI styles
│   ├── app.js           # Single-page client (portal, console, challenges, ...)
│   └── robots.txt
└── test/e2e.test.js     # Exploits every bug, then checks Patched mode blocks it
```

## Tests

```bash
npm test
```

The end-to-end suite exploits all eight vulnerabilities and submits each flag. It then turns on Patched mode, confirms that every exploit is blocked, and checks that normal use of the portal still works.

## ⚠️ Disclaimer

This application is **deliberately insecure**. Run it only on your own computer or on an isolated training network, and never expose it to the internet. It is meant for education and authorized practice only. Northwind and every person in the lab data are fictional.

## License

[MIT](LICENSE)
