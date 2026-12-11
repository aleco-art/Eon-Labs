# Security notes (public mode)

Status: implemented and unit/browser-tested by the developers. **Not independently reviewed or penetration-tested.**

## Modes
* `local` (default): no login; `serve` refuses non-loopback hosts. For one researcher on one machine.
* `public`: set `COMM_BENCH_MODE=public`. Startup fails unless `COMM_BENCH_SECRET_KEY` (32+ chars) and `COMM_BENCH_ALLOWED_HOSTS` (explicit, no `*`) are set.

## What is in place
| Threat | Control |
|---|---|
| Password theft from the DB | scrypt hashes, 12-char minimum, no username in password |
| Guessing passwords | per-IP and per-username limits (5 per 15 min default); constant-time-ish login (always one hash check) |
| Session theft | signed cookie, HttpOnly, SameSite=Lax, Secure, 8 h expiry; `Cache-Control: no-store` |
| CSRF | every POST/PUT/DELETE needs same origin (`Sec-Fetch-Site` / `Origin`); missing Origin refused in public mode |
| Host-header attacks | TrustedHost with the allowed list |
| XSS / clickjacking | Jinja autoescape, CSP `default-src 'none'`, no inline scripts, X-Frame-Options DENY, nosniff, no-referrer-when-possible |
| Role misuse | admin / researcher / reviewer; reviewers see only blinded pages; participants have no account |
| Uninvited sign-ups / flooding | invite code in the join link, `max_participants`, join rate limit, 2 MB body cap |
| Accountability | audit log (`/audit`, admin) for exports, imports, experiment actions, withdrawals |
| Info leaks | generic 500 page, API docs disabled, DB dir 0700 / file 0600 |

## Deployment checklist
1. Run behind HTTPS (Caddy example below). The app has no TLS of its own.
2. Set the env vars from `.env.example`; keep `.env` out of git. `COMM_BENCH_TRUSTED_PROXY=1` only behind your own proxy.
3. Create accounts: `python -m app.cli create-user NAME --role admin|researcher|reviewer`. Disable leavers with `disable-user`.
4. Back up the SQLite file (encrypted, access-controlled); decide retention before collecting data.
5. Confirm ethics approval, lawful basis/DPIA and a final consent text (`consent_form_template.md` is a placeholder).
6. Test the invite link yourself on a phone before recruiting.

```
study.example.org {
    reverse_proxy 127.0.0.1:8000
}
```

## Known limits
No 2FA; no email-based password reset (use `set-password`); rate limiter is in memory per process (resets on restart, not shared across workers); SQLite suits a small pilot, not large traffic; free-text answers may contain personal data; no malware/DoS protection beyond the caps above.
