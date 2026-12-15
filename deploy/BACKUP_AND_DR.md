# DIGIFOX NEO TECHNOLOGIES — Backup, Restoration & Disaster Recovery Plan

## Recovery Objectives
- **Recovery Point Objective (RPO):** 24 hours (daily automated backups at 02:00 UTC via `scripts/backup.js`; run pre-deploy snapshots before every release).
- **Recovery Time Objective (RTO):** 30 minutes on a clean Ubuntu 24.04 VPS with Node.js 24 LTS + Nginx.

## Automated Backup Procedure (`scripts/backup.js`)
- Performs an online consistent SQLite snapshot using `VACUUM INTO` (no write locks).
- Verifies snapshot integrity immediately via `PRAGMA integrity_check`.
- Encrypts the SQLite snapshot with AES-256-GCM when `DIGIFOX_BACKUP_KEY` (64 hex chars) is configured.
- Copies `backend/uploads/` (excluding `.tmp-*`) and records SHA-256 checksums in `manifest.json`.
- Enforces retention: **7 daily**, **4 weekly**, **3 monthly** backups.
- Sync `DIGIFOX_BACKUP_DIR` offsite (e.g., encrypted `rclone sync` to Cloudflare R2 / S3 / Backblaze B2).

## Disaster Recovery & Restoration (`scripts/restore.js`)
1. Stop `digifox-api` (`sudo systemctl stop digifox-api`) if restoring over production.
2. Run isolated verification first into `/tmp/digifox-restore-verify`:
   ```bash
   DIGIFOX_BACKUP_KEY="<key>" node scripts/restore.js \
     --backup /var/backups/digifox/daily/backup-<stamp> \
     --target-db /tmp/digifox-restore-verify/digifox.sqlite \
     --target-uploads /tmp/digifox-restore-verify/uploads
   ```
3. Once verified (`"ok": true`, `"integrity": "ok"`), restore to `/var/lib/digifox/data/digifox.sqlite` with `--force-target` only after backing up any existing file.
4. Start `digifox-api` and verify `GET /api/v1/ready` returns `200 {"status":"READY"}`.
