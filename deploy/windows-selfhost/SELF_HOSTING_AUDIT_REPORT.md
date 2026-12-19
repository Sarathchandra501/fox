# DIGIFOX NEO TECHNOLOGIES — Self-Hosting Readiness Audit & Deployment Preparation

**Audit Date:** 2026-12-19  
**Audit Mode:** Read-only audit + proposed deployment artifacts (no existing source files modified, no live DNS/routes changed)  
**Target Machine (User-Reported):** Lenovo IdeaPad 320-15IKB Touch (Intel Core i5-7200U 2C/4T, 12 GB RAM, WD Green 240 GB SATA SSD, Intel HD 620, Windows 10 Home 22H2 Build 19045.7943)  
**Audit Machine (Verified):** Development Windows machine running Node.js `v24.14.1` / npm `11.11.0` *(not assumed to be the target Lenovo laptop)*  

> **FINAL VERDICT: `READY AFTER REMEDIATION`**  
> The existing Node.js + built-in `node:sqlite` + React/Vite architecture is genuinely well-suited for low-resource Windows self-hosting with **₹0 hosting rental** and **zero native SQLite compilation**. However, **4 High-severity blockers** (cross-origin `digifox_csrf` cookie domain trap, unauthenticated 25 MB / 250 MB upload buffering/disk writes, unconditional `X-Forwarded-For` / `0.0.0.0` binding, and the video upload `&&` validation bug) **must be remediated and verified on the target Lenovo laptop** before exposing `https://api.digifoxneotech.online` publicly.

---

## 1. Executive Summary

- **Frontend:** Remains on **Cloudflare Workers Static Assets** (`wrangler.jsonc`, `https://www.digifoxneotech.online`), preserving all UI/UX, Three.js animations, routes, SEO pre-rendering, `sitemap.xml`, `robots.txt`, and `404-page` behavior.
- **Backend & Database:** Runs natively on Windows via **Node.js 24+** (`backend/dev-server.js`) using Node's built-in `node:sqlite` (`DatabaseSync`). No MySQL, PostgreSQL, Docker, Redis, Java, or Spring Boot is required.
- **Connectivity:** Persistent outbound **Cloudflare Tunnel (`cloudflared`)** mapping `https://api.digifoxneotech.online` → `http://127.0.0.1:8080`. Zero router port-forwarding, zero static IP required.
- **Backups:** Existing `scripts/backup.js` already supports atomic `VACUUM INTO` snapshots, `PRAGMA integrity_check`, SHA-256 manifests, AES-256-GCM encryption (`DIGIFOX_BACKUP_KEY`), and daily(7)/weekly(4)/monthly(3) retention. Only off-site sync + Windows scheduling need wiring.
- **Dependencies:** `npm audit --omit=dev` returned **0 vulnerabilities** for both `fox-clean` (root backend) and `fox-clean/frontend` on 2026-12-19.

### Evidence Classification Summary

| Category | Status |
| :--- | :--- |
| **Verified Code Findings** | Completed across `backend/`, `database/`, `frontend/`, `scripts/`, `deploy/`, `package.json`, `wrangler.jsonc`. |
| **Reported Hardware Measurements** | Lenovo IdeaPad 320-15IKB, i5-7200U (2C/4T), 12 GB RAM, WD Green 240 GB SSD (99% SMART), 48% battery (173 cycles, Conservation Mode ON), Airtel 38.25↓ / 40.01↑ Mbps, 23 ms latency, 0% packet loss (300 pkts), 42–52°C idle. *Preliminary only — not sustained load benchmarks.* |
| **Executed Tests (Dev Machine)** | `npm audit --omit=dev` (0 vulns root & frontend), Node/npm version check (`v24.14.1` / `11.11.0`), DB/WAL size inspection (`327,680` bytes DB / `4,136,512` bytes WAL), prior suite status (`139/139` backend + `21/21` frontend). |
| **Tests Requiring Target Laptop** | Progressive k6 load tests (10→500 VUs), 14-hour sustained soak test (9 AM–11 PM IST), WinSW service restart & reboot recovery, real Airtel ↔ Mobile hotspot failover, power-cut/unexpected shutdown DB integrity check. |
| **Windows ESU Licensing Note** | Consumer ESU enrollment (reported active to Oct 2027) covers **personal consumer devices**, not commercial/business server workloads. Verify Microsoft's licensing terms or plan a future OS migration (e.g., Linux Server or Windows 11 / VPS) if commercial SLA applies. |

---

## 2. Verified Architecture & Dependency Inventory

- **Runtime Entry Point:** `fox-clean/backend/dev-server.js` (6,542 lines; `node --no-warnings=ExperimentalWarning dev-server.js`).
- **Required Node.js:** **Node 24+ LTS** (required for built-in `node:sqlite` `DatabaseSync` with zero native `node-gyp` build tools on Windows).
- **Backend Production Dependencies (`fox-clean/package.json`):** `nodemailer ^10.6.6`, `pdfkit ^0.21.0`, `sharp ^0.35.6`. Lockfile present (`package-lock.json`).
- **Frontend Production Dependencies (`fox-clean/frontend/package.json`):** `react`, `react-dom`, `react-router-dom`, `axios`, `framer-motion`, `lucide-react`, `three`. Build tool: `vite ^8.4.2` + `tailwindcss`. Lockfile present (`frontend/package-lock.json`).
- **Cloudflare Workers Config (`fox-clean/frontend/wrangler.jsonc`):** Static assets only (`./dist`), `html_handling: "auto-trailing-slash"`, `not_found_handling: "404-page"`. No Worker `main` entrypoint.
- **Database State (Verified on Dev Repo):**
  - `backend/data/digifox.sqlite`: `327,680` bytes (~320 KB)
  - `backend/data/digifox.sqlite-shm`: `32,768` bytes (32 KB)
  - `backend/data/digifox.sqlite-wal`: `4,136,512` bytes (~4.0 MB — **>12× main DB size**, indicating missing periodic `wal_checkpoint`).
- **Legacy Java / Spring Boot / MySQL / H2 Audit:**
  - **No** active `.java`, `pom.xml`, or `*.gradle*` files remain (archived at `archive/retired-java-spring-mysql-h2-2026-12-15.tar.gz`).
  - Stale leftover tooling: `backend/.mvn/wrapper/maven-wrapper.properties` (unused), `database/seed.sql` (MySQL-style syntax, not loaded by `dev-server.js`), and `dev-server.js:6525` (`node/java` error message).
  - Remaining mentions in `db.js`, `dev-server.js`, `seed.sql`, `frontend/`, and `prerender.js` are **benign curriculum/course copy** (e.g., *"Enterprise Full Stack Java & Cloud Development"*). Do **not** delete those.
- **Missing File Note:** `database/schema.sql` does **not** exist in the repository; schema creation is self-initialized at runtime in `dev-server.js:81-148`.

---

## 3. Structured Findings (Severity Classified)

| ID | Severity | File / Component | Summary |
| :--- | :--- | :--- | :--- |
| **F-01** | **High** | `frontend/src/services/api.js:22-48`, `backend/dev-server.js:616-655` | Cross-origin `digifox_csrf` cookie cannot be read by `www.` JS if set host-only on `api.` |
| **F-02** | **High** | `backend/dev-server.js:1868-1958` | 25 MB note uploads buffered in RAM and 250 MB videos streamed to disk **before** auth/RBAC checks |
| **F-03** | **High** | `backend/dev-server.js:426,572-580,618,1659,6533` | Binds to all interfaces (`::`/`0.0.0.0`) & trusts `X-Forwarded-For` / `x-forwarded-proto` unconditionally; ignores `CF-Connecting-IP` |
| **F-04** | **High** | `backend/dev-server.js:5181` | Video upload validation uses `&&` instead of `\|\|` — allows arbitrary extension with spoofed `video/*` MIME |
| **F-05** | **Medium** | `frontend/src/services/api.js:3-11`, `frontend/.env.example:3` | Frontend reads **`VITE_API_URL`** (not `VITE_API_BASE_URL`); must be set to `https://api.digifoxneotech.online/api/v1` at Cloudflare build time |
| **F-06** | **Medium** | `backend/dev-server.js:79-80` | Missing `PRAGMA synchronous = NORMAL;`, `PRAGMA foreign_keys = ON;`, and periodic `wal_checkpoint(TRUNCATE)` |
| **F-07** | **Medium** | `backend/dev-server.js:202-211` | `auth_security_events` table is never pruned (unbounded growth on 240 GB SSD) |
| **F-08** | **Medium** | `backend/dev-server.js:344,446-462,4484` | `sharp` `effort: 6`, `MAX_CONCURRENT_AUTH_SCRYPT = 16` (unbounded waiter array), and `fs.writeFileSync` up to 25 MB on i5-7200U 2C/4T |
| **F-09** | **Medium** | `backend/dev-server.js:1666` | Authenticated JSON API responses outside `/api/v1/auth/*` lack default `Cache-Control: no-store` |
| **F-10** | **Medium** | `backend/.env.example:19-20`, `backend/mailer.js:90,229,935` | Linux paths in `.env.example`, `ALLOWED_ORIGINS` missing `www.`, inconsistent default `SMTP_PORT` (`465` vs `587`), `DIGIFOX_PORTAL_URL` defaults to `localhost:5173` |
| **F-11** | **Low** | `backend/dev-server.js:1673-1681` | `persistAllCollections()` calls `JSON.stringify` on all 17 collections after every non-auth mutation |
| **F-12** | **Low** | `backend/.mvn/wrapper/maven-wrapper.properties`, `backend/dev-server.js:6525`, `database/seed.sql` | Stale Maven wrapper config, stale `node/java` message, MySQL-syntax `seed.sql` |
| **F-13** | **Low** | `frontend/src/components/common/BreadcrumbNav.js:16` | `SITE_ORIGIN` omits `www.` (`https://digifoxneotech.online` instead of `https://www.digifoxneotech.online`) |
| **F-14** | **Informational** | `backend/dev-server.js:81-148`, `database/` | `database/schema.sql` absent; runtime DDL is authoritative |

### Detailed Records (Key Findings)

- **F-01 — Cross-Origin CSRF Cookie Trap (`High`)**
  - **Evidence:** `frontend/src/services/api.js:22-48` reads `document.cookie` for `digifox_csrf` and sends `X-CSRF-Token`. `backend/dev-server.js:616-655` sets `digifox_csrf` without a `Domain` attribute.
  - **Root cause:** Separate origins (`www.digifoxneotech.online` vs `api.digifoxneotech.online`) cannot read each other's host-only cookies via JS.
  - **Impact:** All `POST`/`PUT`/`PATCH`/`DELETE` requests from `www.digifoxneotech.online` to `api.digifoxneotech.online` fail CSRF validation (`403`).
  - **Remediation:** Add configurable `DIGIFOX_COOKIE_DOMAIN=.digifoxneotech.online` for `digifox_csrf` (keep `digifox_session` `HttpOnly; Secure; SameSite=Lax`), **or** return CSRF token in JSON login/`/auth/me` response & read from memory.
  - **Risk:** Low. **Verification:** Browser login + mutation test between `www.` and `api.`. **Rollback:** Unset `DIGIFOX_COOKIE_DOMAIN`.

- **F-02 — Unauthenticated Upload Buffering & Disk Writes (`High`)**
  - **Evidence:** `backend/dev-server.js:1868-1958` buffers up to `25 MB` in RAM (`chunks`) and streams up to `250 MB` videos to disk (taking one of `MAX_CONCURRENT_VIDEO_UPLOADS = 3` slots) before `requireAuth()` runs.
  - **Impact:** Anonymous clients can exhaust RAM, SSD space, or all 3 upload slots on the 2-core laptop.
  - **Remediation:** Authenticate & authorize via `getCurrentUser(req)` + role check **before** buffering/streaming request bodies.
  - **Risk:** Low. **Verification:** Unauthenticated 30 MB POST returns `401` immediately without disk write. **Rollback:** `git revert`.

- **F-03 — Interface Binding & Unconditional Proxy Header Trust (`High`)**
  - **Evidence:** `server.listen(PORT, ...)` (`dev-server.js:6533`) binds all interfaces. `extractClientIp()` (`572-580`) and rate limiter (`426`) trust `X-Forwarded-For` unconditionally; `CF-Connecting-IP` is unused.
  - **Impact:** Anyone on local LAN can reach port `8080` directly and spoof `X-Forwarded-For` to bypass rate limits or spoof `x-forwarded-proto: https`.
  - **Remediation:** Support `HOST=127.0.0.1` (`server.listen(PORT, HOST, ...)`). Only trust `CF-Connecting-IP` / `X-Forwarded-*` when `req.socket.remoteAddress` is loopback (`127.0.0.1` / `::1` / `::ffff:127.0.0.1`).
  - **Risk:** Low. **Verification:** Confirm `netstat -an` shows `127.0.0.1:8080` only. **Rollback:** Unset `HOST`.

- **F-04 — Video Upload Extension Bypass (`High`)**
  - **Evidence:** `dev-server.js:5181`: `if (!ALLOWED_VIDEO_EXTENSIONS.has(ext) && !mimeType.startsWith('video/'))`.
  - **Impact:** Spoofing `Content-Type: video/mp4` allows uploading disallowed extensions.
  - **Remediation:** Change `&&` to `||` so **both** extension and MIME type must be allowlisted.
  - **Risk:** Very low. **Verification:** Upload `.exe` with `Content-Type: video/mp4` → expect `400`. **Rollback:** `git revert`.

- **F-06 / F-07 — SQLite PRAGMAs, WAL Growth & Pruning (`Medium`)**
  - **Evidence:** Only `journal_mode = WAL` and `busy_timeout = 5000` are set (`dev-server.js:79-80`). Current repo `digifox.sqlite-wal` is `4.1 MB` vs `327 KB` DB. `auth_security_events` is never pruned.
  - **Remediation:** Add `PRAGMA synchronous = NORMAL;`, `PRAGMA foreign_keys = ON;`, run `PRAGMA wal_checkpoint(TRUNCATE);` on shutdown and every 6 hours, and prune `auth_security_events` older than 90 days in `pruneExpiredAuthState()`.
  - **Risk:** Low (WAL + `NORMAL` preserves crash consistency; only power loss mid-commit may roll back the last uncommitted transaction). **Verification:** `PRAGMA integrity_check;` returns `ok` and WAL stays < 1 MB after checkpoint.

- **F-08 — CPU / Event-Loop Tuning for i5-7200U (`Medium`)**
  - **Evidence:** `sharp` `.webp({ quality: 90, effort: 6 })` (`dev-server.js:344`), `MAX_CONCURRENT_AUTH_SCRYPT = 16` (`dev-server.js:446`, ~16 MB RAM each = ~256 MB spike + heavy 2C/4T saturation), unbounded `authScryptWaiters` array (`448`), synchronous `fs.writeFileSync` (`4484` etc.).
  - **Remediation:** Make `sharp` effort configurable (default `3`), lower `MAX_CONCURRENT_AUTH_SCRYPT` to `4` with a bounded waiter cap (e.g., `32`, returning `429 Retry-After: 2`), and switch upload writes to `fs.promises.writeFile`.

---

## 4. Security & Windows Hardening Checklist

- **Cloudflare Tunnel ≠ Authentication:** Application-level JWT/cookie auth, RBAC, CSRF, rate limiting, and input validation remain mandatory.
- **Windows Defender & Firewall:** Keep Defender real-time protection ON, exclude **no** upload folders from scanning (or quarantine only via uploadUtils), and keep Windows Firewall blocking inbound TCP `8080`.
- **NTFS ACLs (Least Privilege):** Grant the service account `Modify` only on `C:\digifox-data\{data,uploads,logs,backups}` and `Read` on `C:\digifox-app\`. Deny `Users` read access to `.env` and `backups\`.
- **Windows Updates:** Set Active Hours to `08:00–23:00` (outside the 9 AM–11 PM IST window) so automatic reboots occur overnight.
- **Secret Handling:** Never commit `.env`, `DIGIFOX_BACKUP_KEY`, JWT secrets, SMTP passwords, or `digifox.sqlite` to GitHub.

---

## 5. Persistent Directory Layout (Windows)

Separate code from persistent data so `git pull` can never overwrite DB or uploads:

```text
C:\digifox-app\                 <-- Git repository (code only, replaceable)
  fox-clean\
C:\digifox-data\                <-- Persistent data (NEVER in Git)
  config\.env                   <-- Production environment variables
  data\digifox.sqlite           <-- Live SQLite database (+ -wal, -shm)
  uploads\videos\               <-- Uploaded MP4 course videos
  uploads\notes\                <-- Uploaded PDFs / syllabi / docs
  logs\                         <-- WinSW & health-monitor logs (rotated)
  backups\                      <-- Local encrypted backups (daily/weekly/monthly)
  cloudflared\config.yml        <-- Tunnel config (token/credentials JSON outside Git)
```

---

## 6. Cloudflare Tunnel Integration Guide

> **Do NOT modify live DNS or routes until approved.**

1. **Create Tunnel (Cloudflare Zero Trust Dashboard → Networks → Tunnels):**
   - Create a persistent tunnel named `digifox-laptop-api`.
   - Copy the install token command (keep the token **strictly secret**).
2. **Route Public Hostname:**
   - Subdomain: `api`, Domain: `digifoxneotech.online`
   - Service: `HTTP` → `127.0.0.1:8080`
   - Cloudflare automatically creates the proxied CNAME for `api.digifoxneotech.online` without touching `www.`, apex, or MX/email DNS records.
3. **Cloudflare Edge Rules:**
   - **Cache Rule:** For `api.digifoxneotech.online/*`, set Cache Eligibility = **Bypass cache**.
   - **Upload limit note:** Cloudflare Free plan caps HTTP request body size at **100 MB** per request. Your backend allows up to `250 MB` videos (`MAX_VIDEO_UPLOAD_BYTES`) — either host large MP4s (>100 MB) as unlisted YouTube embeds or add chunked uploads if needed.
   - **WAF / Rate Limit:** Optional rule on `/api/v1/auth/*` for defense-in-depth.
4. **Frontend Build Variable (Cloudflare Workers → Settings → Variables & Secrets):**
   - Add **`VITE_API_URL=https://api.digifoxneotech.online/api/v1`** (build-time variable) and trigger a frontend rebuild once the backend tunnel is verified.
5. **Frontend Edge CSP (if enabled):** Ensure `connect-src` and `media-src` include `https://api.digifoxneotech.online`.

---

## 7. Deployment, Automation & Update Workflow

Provided templates in `fox-clean/deploy/windows-selfhost/`:
- `.env.production.windows.example` — Production env template (no real secrets).
- `winsw-digifox-api.xml` — Lightweight WinSW service wrapper (auto-start, crash restart, log rotation).
- `cloudflared-config.example.yml` — Persistent tunnel config targeting `127.0.0.1:8080`.
- `scripts/start-digifox.ps1` / `scripts/stop-digifox.ps1` — Graceful startup/shutdown wrappers (suitable for **9 AM / 11 PM IST** Task Scheduler jobs).
- `scripts/backup-digifox.ps1` — Runs `scripts/backup.js` + checks SSD headroom + copies encrypted snapshot to an off-site sync folder (OneDrive / Google Drive / external USB).
- `scripts/health-monitor.ps1` — Checks `/api/v1/health`, `/api/v1/ready`, free SSD space (<20% alert), RAM/CPU, `cloudflared` status, internet reachability, and rotates logs.
- `scripts/load-test-k6.js` — Progressive k6 test (`10 → 25 → 50 → 100 → 200 → 500 VUs`) for the **target Lenovo laptop**.

### Controlled GitHub Update Workflow (Manual / Approved Only)
1. Run `.\scripts\backup-digifox.ps1` (verified pre-deploy backup).
2. `git -C C:\digifox-app\fox-clean pull origin main`
3. `npm --prefix C:\digifox-app\fox-clean ci --omit=dev` (validates lockfile).
4. Run `npm --prefix C:\digifox-app\fox-clean run test:backend` (isolated temp DB).
5. Run `Restart-Service digifox-api` (WinSW graceful stop → start).
6. Run `.\scripts\health-monitor.ps1` — verify `200` on `/api/v1/health` and `/api/v1/ready`.
7. **Rollback:** `git checkout <prev-commit>`, `npm ci --omit=dev`, `Restart-Service digifox-api`. Restore DB via `node scripts/restore.js --backup <dir> --target-db <path> --force-target` only if schema/data changed.

---

## 8. Power, Network Resilience & Failure Recovery

- **Degraded Battery (48%, Conservation Mode ON):** Acts as a short-duration built-in UPS (likely ~45–90 min idle, verify on target laptop). It protects against brief cuts and enables graceful shutdown via a low-battery Windows Task / power plan alert.
- **Broadband ↔ Mobile Hotspot Failover:** Windows does not seamlessly preserve TCP connections across network switches, but `cloudflared` automatically reconnects once internet returns. Configure your mobile hotspot SSID in Windows with *Connect automatically* (lower priority than Airtel Wi-Fi/Ethernet).
- **Frontend Behavior During Outage:** Already verified — `api.js`, `AuthContext.js`, `OfflineBanner.js`, and `ErrorPageView.js` fail gracefully with zero stack traces, zero spurious logouts, and zero infinite spinners.
- **Disk / SSD Failure:** Local backups on the same WD Green 240 GB SSD are **insufficient**. Sync encrypted backups (`DIGIFOX_BACKUP_KEY` set) daily to a free off-site target (Google Drive / OneDrive / encrypted external USB).

---

## 9. Cost & Capacity Estimates (6-Month Pilot, 14 hrs/day)

| Item | Basis | Monthly Estimate | 6-Month Estimate |
| :--- | :--- | :--- | :--- |
| Hosting Rental | Existing laptop + Cloudflare Free | **₹0** | **₹0** |
| Domain | Already purchased (`digifoxneotech.online`) | Already paid | Already paid |
| Electricity (14 hrs/day, ~10–18W avg, screen off) | Estimate at ₹7–₹9/kWh | **~₹30–₹70** | **~₹180–₹420** |
| Broadband | Existing Airtel connection | ₹0 incremental | ₹0 incremental |
| Off-site Backup | Free tier OneDrive / Google Drive | **₹0** | **₹0** |

*Estimates only; actual wattage depends on ambient temp, background Windows processes, and disk/CPU load.*

### Initial Resource & Scaling Triggers (Migrate to VPS when ANY trigger hits)
- Sustained CPU > 70% or P95 API latency > 500 ms during normal classes.
- Free SSD space drops below **20%** (~48 GB free on 240 GB SSD).
- Paying clients require **24/7 SLA** or uptime beyond 9 AM–11 PM IST.
- Airtel outages disrupt active exams or classes more than once per month.

---

## 10. Prioritized Remediation Roadmap & Readiness Checklist

1. **Before Go-Live (Required — P0):**
   - [ ] Fix **F-01** (`DIGIFOX_COOKIE_DOMAIN` / CSRF token header handover between `www.` and `api.`).
   - [ ] Fix **F-02** (authenticate before buffering 25 MB / streaming 250 MB uploads).
   - [ ] Fix **F-03** (bind `HOST=127.0.0.1` + trust `CF-Connecting-IP` / `X-Forwarded-*` only from loopback).
   - [ ] Fix **F-04** (video upload `&&` → `||` validation).
   - [ ] Set `VITE_API_URL=https://api.digifoxneotech.online/api/v1` in Cloudflare Workers frontend build settings.
2. **Reliability & Resource Tuning (P1):**
   - [ ] Apply **F-06 / F-07** (SQLite `synchronous=NORMAL`, `foreign_keys=ON`, periodic `wal_checkpoint`, prune `auth_security_events`).
   - [ ] Apply **F-08 / F-09** (`sharp` effort `3`, `MAX_CONCURRENT_AUTH_SCRYPT=4`, async upload writes, default `Cache-Control: no-store` on authenticated JSON).
   - [ ] Fix **F-10** (`SMTP_PORT` default consistency, `DIGIFOX_PORTAL_URL=https://www.digifoxneotech.online/login`).
3. **Target Laptop Verification (P1):**
   - [ ] Install Node 24 LTS, `cloudflared`, and WinSW; run clean `npm ci --omit=dev`.
   - [ ] Configure NTFS ACLs, Defender, Firewall, Active Hours, Conservation Mode, sleep = Never on AC.
   - [ ] Execute `scripts/load-test-k6.js` (10 → 25 → 50 → 100 VUs max initially) on an isolated test DB.
   - [ ] Execute 14-hour soak test, process-kill auto-restart test, reboot test, and backup **restore** test.
   - [ ] Verify end-to-end login, OTP email, file upload/download, and graceful offline handling on live `www.` ↔ `api.`.
