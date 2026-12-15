#!/usr/bin/env node
// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - VERIFIED BACKUP RESTORATION UTILITY
// Refuses to overwrite an existing database unless --force-target is explicitly
// passed, verifies SHA-256 checksums, decrypts if needed, and checks integrity.
// ==============================================================================

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force-target') {
      args.forceTarget = true;
    } else if (arg.startsWith('--') && argv[i + 1]) {
      args[arg.slice(2)] = argv[++i];
    }
  }
  return args;
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function decryptFileAes256Gcm(encPath, destPath, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('DIGIFOX_BACKUP_KEY must be a 64-character hex string (32 bytes).');
  }
  const buf = fs.readFileSync(encPath);
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ciphertext = buf.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  fs.writeFileSync(destPath, plaintext);
}

function restore() {
  const args = parseArgs(process.argv);
  const backupDir = path.resolve(args.backup || '');
  const targetDb = path.resolve(args['target-db'] || '');
  const targetUploads = args['target-uploads'] ? path.resolve(args['target-uploads']) : '';
  const keyHex = String(process.env.DIGIFOX_BACKUP_KEY || '').trim();

  if (!args.backup || !args['target-db']) {
    console.error('Usage: node scripts/restore.js --backup <backup-dir> --target-db <sqlite-path> [--target-uploads <uploads-dir>] [--force-target]');
    process.exit(1);
  }

  const manifestPath = path.join(backupDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest.json not found in ${backupDir}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  if (fs.existsSync(targetDb) && !args.forceTarget) {
    throw new Error(`Refusing to overwrite existing database at ${targetDb} without --force-target.`);
  }

  fs.mkdirSync(path.dirname(targetDb), { recursive: true });
  const artifactPath = path.join(backupDir, manifest.dbArtifact || 'digifox.sqlite');
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Database backup artifact missing: ${artifactPath}`);
  }

  if (manifest.encrypted) {
    if (!keyHex) {
      throw new Error('Backup is encrypted; set DIGIFOX_BACKUP_KEY to restore.');
    }
    decryptFileAes256Gcm(artifactPath, targetDb, keyHex);
  } else {
    fs.copyFileSync(artifactPath, targetDb);
  }

  const restoredSha = sha256File(targetDb);
  if (manifest.dbPlaintextSha256 && restoredSha !== manifest.dbPlaintextSha256) {
    fs.unlinkSync(targetDb);
    throw new Error(`Checksum mismatch after restore! Expected ${manifest.dbPlaintextSha256}, got ${restoredSha}`);
  }

  const db = new DatabaseSync(targetDb, { readOnly: true });
  let integrity = '';
  let usersCount = 0;
  let collectionsCount = 0;
  try {
    integrity = db.prepare('PRAGMA integrity_check;').get()?.integrity_check || '';
    collectionsCount = db.prepare('SELECT COUNT(*) AS c FROM portal_collections;').get()?.c || 0;
    const usersRow = db.prepare("SELECT json FROM portal_collections WHERE key = 'users';").get();
    if (usersRow?.json) {
      usersCount = JSON.parse(usersRow.json).length;
    }
  } finally {
    db.close();
  }

  if (integrity !== 'ok') {
    throw new Error(`Restored database failed PRAGMA integrity_check: ${integrity}`);
  }

  let restoredFiles = 0;
  if (targetUploads && Array.isArray(manifest.uploadedFiles)) {
    fs.mkdirSync(targetUploads, { recursive: true });
    for (const fileMeta of manifest.uploadedFiles) {
      const srcFile = path.join(backupDir, 'uploads', fileMeta.path);
      const destFile = path.join(targetUploads, fileMeta.path);
      if (!fs.existsSync(srcFile)) {
        throw new Error(`Missing backed-up upload file: ${fileMeta.path}`);
      }
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.copyFileSync(srcFile, destFile);
      const actualSha = sha256File(destFile);
      if (actualSha !== fileMeta.sha256) {
        throw new Error(`Upload file checksum mismatch for ${fileMeta.path}`);
      }
      restoredFiles += 1;
    }
  }

  console.log(JSON.stringify({
    ok: true,
    targetDb,
    integrity,
    collectionsCount,
    usersCount,
    restoredFiles
  }, null, 2));
}

try {
  restore();
} catch (err) {
  console.error('[RESTORE ERROR]', err.message);
  process.exit(1);
}
