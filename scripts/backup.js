#!/usr/bin/env node
// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - ATOMIC SQLITE & UPLOADS BACKUP WITH VERIFICATION
// Uses SQLite VACUUM INTO for consistent online snapshots, SHA-256 manifests,
// optional AES-256-GCM encryption, and daily/weekly/monthly retention pruning.
// ==============================================================================

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = process.env.DIGIFOX_DB_PATH || path.join(ROOT_DIR, 'backend', 'data', 'digifox.sqlite');
const UPLOADS_DIR = process.env.DIGIFOX_UPLOADS_DIR || path.join(ROOT_DIR, 'backend', 'uploads');
const BACKUP_ROOT = process.env.DIGIFOX_BACKUP_DIR || path.join(ROOT_DIR, 'backups');
const BACKUP_KEY_HEX = String(process.env.DIGIFOX_BACKUP_KEY || '').trim();

const RETENTION = {
  daily: 7,
  weekly: 4,
  monthly: 3
};

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function encryptFileAes256Gcm(srcPath, destPath, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('DIGIFOX_BACKUP_KEY must be a 64-character hex string (32 bytes).');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = fs.readFileSync(srcPath);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  fs.writeFileSync(destPath, Buffer.concat([iv, tag, encrypted]));
}

function copyDirRecursive(src, dest, filesMeta = [], relBase = '') {
  if (!fs.existsSync(src)) return filesMeta;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.startsWith('.tmp-')) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, filesMeta, relPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      filesMeta.push({
        path: relPath,
        size: fs.statSync(destPath).size,
        sha256: sha256File(destPath)
      });
    }
  }
  return filesMeta;
}

function classifyTier(date = new Date()) {
  if (date.getUTCDate() === 1) return 'monthly';
  if (date.getUTCDay() === 0) return 'weekly';
  return 'daily';
}

function pruneTier(tierDir, keepCount) {
  if (!fs.existsSync(tierDir)) return;
  const entries = fs.readdirSync(tierDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .reverse();
  for (const oldName of entries.slice(keepCount)) {
    fs.rmSync(path.join(tierDir, oldName), { recursive: true, force: true });
  }
}

async function notifyFailure(err) {
  try {
    const { SMTP_CONFIG, sendMailSafe } = require(path.join(ROOT_DIR, 'backend', 'mailer'));
    if (SMTP_CONFIG?.configured) {
      await sendMailSafe({
        to: SMTP_CONFIG.notifyTo,
        subject: '[ALERT] DIGIFOX Backup Verification Failed',
        text: `Automated backup failed at ${new Date().toISOString()}:\n${err.message}`
      });
    }
  } catch {
    // Do not mask primary backup error
  }
}

async function runBackup() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`SQLite database not found at ${DB_PATH}`);
  }
  const now = new Date();
  const tier = process.env.BACKUP_TIER || classifyTier(now);
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const targetDir = path.join(BACKUP_ROOT, tier, `backup-${stamp}`);
  fs.mkdirSync(targetDir, { recursive: true });

  const snapshotPath = path.join(targetDir, 'digifox.sqlite');
  const escapedSnapshot = snapshotPath.replace(/'/g, "''");

  const srcDb = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    srcDb.exec(`VACUUM INTO '${escapedSnapshot}';`);
  } finally {
    srcDb.close();
  }

  // Verify SQLite integrity immediately on the backup snapshot
  const verifyDb = new DatabaseSync(snapshotPath, { readOnly: true });
  let integrityOk = false;
  let collectionCount = 0;
  try {
    const row = verifyDb.prepare('PRAGMA integrity_check;').get();
    integrityOk = row && row.integrity_check === 'ok';
    const cnt = verifyDb.prepare('SELECT COUNT(*) AS c FROM portal_collections;').get();
    collectionCount = cnt?.c || 0;
  } finally {
    verifyDb.close();
  }
  if (!integrityOk) {
    throw new Error('PRAGMA integrity_check failed on backup snapshot.');
  }

  const dbSha256 = sha256File(snapshotPath);
  const dbSize = fs.statSync(snapshotPath).size;
  let dbArtifactName = 'digifox.sqlite';
  let encrypted = false;
  if (BACKUP_KEY_HEX) {
    const encPath = path.join(targetDir, 'digifox.sqlite.enc');
    encryptFileAes256Gcm(snapshotPath, encPath, BACKUP_KEY_HEX);
    fs.unlinkSync(snapshotPath);
    dbArtifactName = 'digifox.sqlite.enc';
    encrypted = true;
  }

  const uploadsBackupDir = path.join(targetDir, 'uploads');
  const uploadedFiles = copyDirRecursive(UPLOADS_DIR, uploadsBackupDir);

  const manifest = {
    createdAt: now.toISOString(),
    tier,
    encrypted,
    dbArtifact: dbArtifactName,
    dbPlaintextSha256: dbSha256,
    dbPlaintextSize: dbSize,
    collectionCount,
    uploadedFileCount: uploadedFiles.length,
    uploadedFiles
  };
  fs.writeFileSync(path.join(targetDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

  pruneTier(path.join(BACKUP_ROOT, tier), RETENTION[tier] || RETENTION.daily);

  console.log(JSON.stringify({
    ok: true,
    targetDir,
    tier,
    encrypted,
    collectionCount,
    uploadedFileCount: uploadedFiles.length,
    dbPlaintextSha256: dbSha256
  }, null, 2));
}

runBackup().catch(async (err) => {
  console.error('[BACKUP ERROR]', err.message);
  await notifyFailure(err);
  process.exit(1);
});
