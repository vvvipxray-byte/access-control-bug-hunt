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

| Username (any of these) | Password |
| -------- | -------- |
| `john` or `John Israel Molejon` | `john123` |

Capitalization and extra spaces in the name don't matter.

## Play from the terminal

The lab includes a terminal client, `hunt`. With it you can do everything from the command line: sign in, send requests, edit cookies, read hints and submit flags. Responses are printed as colored JSON, and any flag in a response is highlighted automatically.

Keep the server running (`npm start`) and open a **second terminal** in the project folder:

```bash
node hunt            # interactive shell (type "help")
node hunt status     # or run a single command
```

```
╭─ ◆ ACL BUG HUNT ─────────────────────────────────────────╮
│ Access Control Bug Hunt  ·  terminal client              │
│ Lab      http://127.0.0.1:3000                           │
│ Player   John Israel Molejon                             │
│ Progress ████████░░░░░░░░░░░░ 3/8                        │
╰──────────────────────────────────────────────────────────╯
john@northwind vulnerable 300/1400 ❯ get /api/documents/12

  200 OK  ·  GET /api/documents/12  · 7 ms · 214 B
  {
    "id": 12,
    "title": "Sprint 48 Retro Notes",
    ...
```

| Command | What it does |
| --- | --- |
| `login` | Sign in as john |
| `status` | Score, progress bar and mode |
| `challenges` / `challenge <n>` | List the challenges / show one challenge's objective, hints and write-up |
| `hint <n>` | Reveal the next hint |
| `get` `post` `put` `patch` `delete` `head` `<path>` | Send a request |
| `submit [FLAG{...}]` | Submit a flag (with no argument, it submits the flags it just found) |
| `cookies` / `cookie <name> <value>` | List or edit cookies (Base64 values are decoded automatically) |
| `decode` / `encode` | Base64 helpers |
| `mode vulnerable\|patched` | Switch the server between the vulnerable and fixed code |
| `activity` | Show your recent requests to the lab |
| `reset [all]` | Restore portal data, or (with `all`) clear all progress |
| `open` | Open the web UI in your browser |

Request syntax (based on [HTTPie](https://httpie.io/)'s), which works in PowerShell, cmd and bash without JSON quoting problems:

```bash
patch /api/me title="Senior Engineer"          # key=value  → JSON string
post  /api/account/email userId:=2 email=a@b.c # key:=value → raw JSON (number, true, ...)
get   /api/some/path X-Custom-Header:value     # Header:value
get   /api/me -v                               # also show request & response headers
```

In one-shot mode, cookies are saved to `.hunt-session.json`, so separate commands share the same session. Use `--url http://host:port` (or the `HUNT_URL` environment variable) to connect to a lab on a different address.

The server terminal also prints a live log of every request it receives, with color-coded methods and status codes, and marks the responses that contained a flag. Start the server with `npm start -- --quiet` to hide this log.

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
├── hunt.js              # Terminal client (interactive shell + one-shot commands)
├── src/lab-data.js      # Challenge catalogue, write-ups and seed data
├── src/term.js          # Terminal colors, boxes and tables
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
