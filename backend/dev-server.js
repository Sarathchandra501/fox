// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - PERSISTENT REST API SERVER (PORT 8080)
// RBAC-enforced backend powered by SQLite (node:sqlite) with audit logging,
// rate limiting, strict CORS allowlisting, and full role CRUD parity.
// ==============================================================================

if (!process.env.UV_THREADPOOL_SIZE) {
  process.env.UV_THREADPOOL_SIZE = '8';
}
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
let sharp = null;
try {
  sharp = require('sharp');
} catch (e) {
  sharp = null;
}
const { DatabaseSync } = require('node:sqlite');
const logger = require('./logger');
const {
  ALLOWED_VIDEO_EXTENSIONS,
  BLOCKED_NOTE_EXTENSIONS,
  ALLOWED_NOTE_EXTENSIONS,
  inspectUploadedFileSafety,
  parseMultipartVideoFileToDisk,
  parseMultipartFormData
} = require('./uploadUtils');
const {
  getMinFreeDiskBytes,
  checkDiskSpace,
  cleanupStaleTempFiles,
  inspectStorageHealth
} = require('./storageGuard');
const { hashPassword, hashPasswordAsync, verifyPasswordAsync } = require('./db');
const { generateCertificatePdfBuffer } = require('./certificatePdf');
const { parseStudentSpreadsheet, buildSampleStudentsXlsxBuffer } = require('./excelParser');
const { extractResumeText, parseResumeFields } = require('./resumeParser');
const {
  SMTP_CONFIG,
  verifySmtpConnection,
  closeMailer,
  sendMailSafe,
  sendEnquiryNotification,
  sendEnquiryFollowUpEmail,
  sendStudentRegistrationEmail,
  sendAdminStudentRegisteredEmail,
  sendCareerApplicationNotification,
  sendAccountVerificationOtpEmail,
  sendProvisionedCredentialsEmail,
  sendLoginChallengeOtpEmail,
  sendAccountActivatedEmail,
  sendPasswordResetOtpEmail,
  sendPasswordResetSuccessEmail,
  queueMailAsync,
  sendEnrollmentNotification,
  sendGrievanceNotification,
  sendGrievanceResolutionEmail,
  sendCertificateIssuedEmail
} = require('./mailer');

const PORT = parseInt(process.env.PORT, 10) || 8080;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const HOST = String(process.env.HOST || (IS_PRODUCTION ? '127.0.0.1' : '')).trim();
const COOKIE_DOMAIN = String(process.env.DIGIFOX_COOKIE_DOMAIN || '').trim();
const SHARP_WEBP_EFFORT = Math.min(6, Math.max(0, parseInt(process.env.SHARP_WEBP_EFFORT || '3', 10) || 3));
const MAX_AUTH_SCRYPT_QUEUE = Math.max(8, parseInt(process.env.MAX_AUTH_SCRYPT_QUEUE || '32', 10) || 32);
if (IS_PRODUCTION) {
  const prodSecret = String(process.env.JWT_SECRET || '').trim();
  if (!prodSecret || prodSecret.length < 32 || prodSecret === 'replace_with_32_byte_hex_secret') {
    console.error('[SECURITY FATAL] A strong JWT_SECRET (>= 32 chars) is required when NODE_ENV=production.');
    process.exit(1);
  }
  const prodOrigins = String(process.env.ALLOWED_ORIGINS || '').trim();
  if (!prodOrigins || /localhost|127\.0\.0\.1/i.test(prodOrigins)) {
    console.error('[SECURITY FATAL] ALLOWED_ORIGINS must be configured with non-localhost production origins when NODE_ENV=production.');
    process.exit(1);
  }
}
const DEV_JWT_SECRET = process.env.JWT_SECRET || 'digifox-dev-hmac-secret-2026';
const SQLITE_DB_PATH = process.env.DIGIFOX_DB_PATH || path.join(__dirname, 'data', 'digifox.sqlite');
fs.mkdirSync(path.dirname(SQLITE_DB_PATH), { recursive: true });
const stateDb = new DatabaseSync(SQLITE_DB_PATH);
stateDb.exec('PRAGMA journal_mode = WAL;');
stateDb.exec('PRAGMA busy_timeout = 5000;');
stateDb.exec('PRAGMA synchronous = NORMAL;');
stateDb.exec('PRAGMA foreign_keys = ON;');
stateDb.exec(`
  CREATE TABLE IF NOT EXISTS portal_collections (
    key TEXT PRIMARY KEY,
    json TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS auth_sessions (
    session_id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    device_fingerprint TEXT,
    ip_address TEXT,
    user_agent TEXT,
    is_revoked INTEGER NOT NULL DEFAULT 0,
    revoked_reason TEXT,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id, is_revoked);
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON auth_sessions(expires_at);

  CREATE TABLE IF NOT EXISTS trusted_devices (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    device_fingerprint TEXT NOT NULL,
    user_agent TEXT,
    ip_address TEXT,
    is_revoked INTEGER NOT NULL DEFAULT 0,
    revoked_reason TEXT,
    created_at INTEGER NOT NULL,
    last_used_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_trusted_devices_user ON trusted_devices(user_id, is_revoked);
  CREATE INDEX IF NOT EXISTS idx_trusted_devices_expires ON trusted_devices(expires_at);

  CREATE TABLE IF NOT EXISTS auth_otp_records (
    otp_key TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL,
    salt TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    resend_available_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auth_otp_email_purpose ON auth_otp_records(email, purpose);
  CREATE INDEX IF NOT EXISTS idx_auth_otp_expires ON auth_otp_records(expires_at);

  CREATE TABLE IF NOT EXISTS auth_security_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    email TEXT,
    event_type TEXT NOT NULL,
    ip_address TEXT,
    device_fingerprint TEXT,
    details TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sec_user ON auth_security_events(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_auth_sec_email ON auth_security_events(email, created_at);
  CREATE INDEX IF NOT EXISTS idx_auth_sec_ip ON auth_security_events(ip_address, created_at);
  CREATE INDEX IF NOT EXISTS idx_auth_sec_email_type_time ON auth_security_events(email, event_type, created_at);
  CREATE INDEX IF NOT EXISTS idx_auth_sec_ip_type_time ON auth_security_events(ip_address, event_type, created_at);
`);

const authStmts = {
  getSession: stateDb.prepare('SELECT * FROM auth_sessions WHERE session_id = ?'),
  insertSession: stateDb.prepare(
    'INSERT INTO auth_sessions (session_id, user_id, role, device_fingerprint, ip_address, user_agent, is_revoked, revoked_reason, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?)'
  ),
  touchSession: stateDb.prepare('UPDATE auth_sessions SET last_seen_at = ? WHERE session_id = ?'),
  revokeSession: stateDb.prepare('UPDATE auth_sessions SET is_revoked = 1, revoked_reason = ? WHERE session_id = ?'),
  revokeUserSessions: stateDb.prepare('UPDATE auth_sessions SET is_revoked = 1, revoked_reason = ? WHERE user_id = ? AND is_revoked = 0'),
  listUserSessions: stateDb.prepare(
    'SELECT session_id, user_id, role, device_fingerprint, ip_address, user_agent, is_revoked, revoked_reason, created_at, last_seen_at, expires_at FROM auth_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 25'
  ),

  getTrustedDevice: stateDb.prepare('SELECT * FROM trusted_devices WHERE token_hash = ?'),
  insertTrustedDevice: stateDb.prepare(
    'INSERT OR REPLACE INTO trusted_devices (token_hash, user_id, device_fingerprint, user_agent, ip_address, is_revoked, revoked_reason, created_at, last_used_at, expires_at) VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?, ?)'
  ),
  touchTrustedDevice: stateDb.prepare('UPDATE trusted_devices SET last_used_at = ?, ip_address = ? WHERE token_hash = ?'),
  revokeTrustedDevice: stateDb.prepare('UPDATE trusted_devices SET is_revoked = 1, revoked_reason = ? WHERE token_hash = ?'),
  revokeTrustedDevicePrefix: stateDb.prepare('UPDATE trusted_devices SET is_revoked = 1, revoked_reason = ? WHERE user_id = ? AND token_hash LIKE ?'),
  revokeUserTrustedDevices: stateDb.prepare('UPDATE trusted_devices SET is_revoked = 1, revoked_reason = ? WHERE user_id = ? AND is_revoked = 0'),
  countUserTrustedDevices: stateDb.prepare('SELECT COUNT(*) AS cnt FROM trusted_devices WHERE user_id = ? AND is_revoked = 0 AND expires_at > ?'),
  listUserTrustedDevices: stateDb.prepare(
    'SELECT substr(token_hash, 1, 12) AS device_id, user_id, device_fingerprint, user_agent, ip_address, is_revoked, revoked_reason, created_at, last_used_at, expires_at FROM trusted_devices WHERE user_id = ? ORDER BY last_used_at DESC LIMIT 20'
  ),

  getOtp: stateDb.prepare('SELECT * FROM auth_otp_records WHERE otp_key = ?'),
  upsertOtp: stateDb.prepare(
    'INSERT INTO auth_otp_records (otp_key, email, purpose, salt, code_hash, attempts, created_at, expires_at, resend_available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(otp_key) DO UPDATE SET salt = excluded.salt, code_hash = excluded.code_hash, attempts = excluded.attempts, created_at = excluded.created_at, expires_at = excluded.expires_at, resend_available_at = excluded.resend_available_at'
  ),
  incrementOtpAttempts: stateDb.prepare('UPDATE auth_otp_records SET attempts = attempts + 1 WHERE otp_key = ?'),
  deleteOtp: stateDb.prepare('DELETE FROM auth_otp_records WHERE otp_key = ?'),

  insertSecurityEvent: stateDb.prepare(
    'INSERT INTO auth_security_events (user_id, email, event_type, ip_address, device_fingerprint, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ),
  countRecentFailedByEmail: stateDb.prepare(
    "SELECT COUNT(*) AS cnt FROM auth_security_events WHERE email = ? AND event_type = 'LOGIN_FAILED' AND created_at > ?"
  ),
  getLastOtpVerifiedAt: stateDb.prepare(
    "SELECT MAX(created_at) AS ts FROM auth_security_events WHERE email = ? AND event_type IN ('OTP_VERIFIED_SESSION_ISSUED', 'PASSWORD_RESET_COMPLETED')"
  ),
  countRecentFailedByIp: stateDb.prepare(
    "SELECT COUNT(*) AS cnt FROM auth_security_events WHERE ip_address = ? AND event_type = 'LOGIN_FAILED' AND created_at > ?"
  ),
  countRecentDistinctIps: stateDb.prepare(
    "SELECT COUNT(DISTINCT ip_address) AS cnt FROM auth_security_events WHERE user_id = ? AND event_type = 'LOGIN_SUCCESS' AND created_at > ?"
  ),
  pruneExpiredSessions: stateDb.prepare('DELETE FROM auth_sessions WHERE expires_at < ?'),
  pruneExpiredDevices: stateDb.prepare('DELETE FROM trusted_devices WHERE expires_at < ?'),
  pruneExpiredOtps: stateDb.prepare('DELETE FROM auth_otp_records WHERE expires_at < ?'),
  pruneOldSecurityEvents: stateDb.prepare('DELETE FROM auth_security_events WHERE created_at < ?')
};

function checkpointSqliteWal(mode = 'TRUNCATE') {
  try {
    stateDb.exec(`PRAGMA wal_checkpoint(${mode});`);
  } catch (e) { }
}

function pruneExpiredAuthState() {
  try {
    const now = Date.now();
    authStmts.pruneExpiredSessions.run(now - 7 * 24 * 60 * 60 * 1000);
    authStmts.pruneExpiredDevices.run(now);
    authStmts.pruneExpiredOtps.run(now);
    authStmts.pruneOldSecurityEvents.run(now - 90 * 24 * 60 * 60 * 1000);
  } catch (e) { }
}
pruneExpiredAuthState();
setInterval(pruneExpiredAuthState, 30 * 60 * 1000).unref();
setInterval(() => checkpointSqliteWal('PASSIVE'), 6 * 60 * 60 * 1000).unref();

const lastSavedCollectionJson = new Map();
const upsertCollectionStmt = stateDb.prepare(
  "INSERT INTO portal_collections (key, json, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = datetime('now')"
);
const selectCollectionStmt = stateDb.prepare('SELECT json FROM portal_collections WHERE key = ?');

function loadSqliteCollection(key, fallback) {
  try {
    const row = selectCollectionStmt.get(key);
    if (row && row.json) {
      lastSavedCollectionJson.set(key, row.json);
      return JSON.parse(row.json);
    }
  } catch (e) { }
  return fallback;
}

function saveSqliteCollection(key, value) {
  try {
    const serialized = JSON.stringify(value);
    if (lastSavedCollectionJson.get(key) === serialized) return;
    upsertCollectionStmt.run(key, serialized);
    lastSavedCollectionJson.set(key, serialized);
  } catch (e) { }
}
const debouncedCollectionTimers = new Map();
function scheduleSqliteCollectionSave(key, getValue, delayMs = 250) {
  if (debouncedCollectionTimers.has(key)) return;
  const timer = setTimeout(() => {
    debouncedCollectionTimers.delete(key);
    saveSqliteCollection(key, getValue());
  }, delayMs);
  if (typeof timer.unref === 'function') timer.unref();
  debouncedCollectionTimers.set(key, timer);
}
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_VIDEO_UPLOAD_BYTES = 250 * 1024 * 1024;
const MAX_NOTE_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_CONCURRENT_VIDEO_UPLOADS = 3;
let activeVideoUploads = 0;
const VIDEO_UPLOAD_DIR = process.env.DIGIFOX_UPLOAD_DIR || path.join(__dirname, 'uploads', 'videos');
const NOTE_UPLOAD_DIR = process.env.DIGIFOX_NOTE_UPLOAD_DIR || path.join(__dirname, 'uploads', 'notes');
const CAREER_RESUME_UPLOAD_DIR = process.env.DIGIFOX_CAREER_RESUME_DIR || path.join(__dirname, 'uploads', 'career-resumes');
const MAX_CAREER_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_CAREER_RESUME_EXTS = new Set(['.pdf', '.doc', '.docx', '.txt']);

cleanupStaleTempFiles([VIDEO_UPLOAD_DIR, NOTE_UPLOAD_DIR]);
const tempCleanupInterval = setInterval(() => {
  cleanupStaleTempFiles([VIDEO_UPLOAD_DIR, NOTE_UPLOAD_DIR]);
}, 6 * 60 * 60 * 1000);
if (typeof tempCleanupInterval.unref === 'function') tempCleanupInterval.unref();

const STANDARD_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const TEN_DIGIT_PHONE_REGEX = /^\d{10}$/;

function isValidStandardEmail(email) {
  return STANDARD_EMAIL_REGEX.test(String(email || '').trim());
}

function isValidTenDigitPhone(phone) {
  return TEN_DIGIT_PHONE_REGEX.test(String(phone || '').trim());
}
const NOTE_MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.docm': 'application/vnd.ms-word.document.macroEnabled.12',
  '.dotx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.template',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.rtf': 'application/rtf',
  '.pages': 'application/vnd.apple.pages',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.pptm': 'application/vnd.ms-powerpoint.presentation.macroEnabled.12',
  '.pps': 'application/vnd.ms-powerpoint',
  '.ppsx': 'application/vnd.openxmlformats-officedocument.presentationml.slideshow',
  '.potx': 'application/vnd.openxmlformats-officedocument.presentationml.template',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.key': 'application/vnd.apple.keynote',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xlsm': 'application/vnd.ms-excel.sheet.macroEnabled.12',
  '.xlsb': 'application/vnd.ms-excel.sheet.binary.macroEnabled.12',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.numbers': 'application/vnd.apple.numbers',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.tsv': 'text/tab-separated-values; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8',
  '.py': 'text/x-python; charset=utf-8',
  '.java': 'text/x-java-source; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ts': 'text/typescript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.epub': 'application/epub+zip',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.tgz': 'application/gzip',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp'
};
const RASTER_LOSSLESS_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);

async function optimizeUploadedImage(buffer, originalFileName, originalMime) {
  const base = path.basename(String(originalFileName || 'image'));
  const ext = path.extname(base).toLowerCase();
  if (!sharp || !RASTER_LOSSLESS_EXTENSIONS.has(ext) || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return {
      buffer,
      ext,
      originalFileName: base,
      mimeType: NOTE_MIME_BY_EXT[ext] || originalMime || 'application/octet-stream',
      optimized: false
    };
  }
  try {
    const webpBuf = await sharp(buffer)
      .withMetadata()
      .webp({ quality: 90, effort: SHARP_WEBP_EFFORT })
      .toBuffer();
    if (webpBuf.length > 0 && webpBuf.length < buffer.length) {
      const stem = path.basename(base, ext);
      return {
        buffer: webpBuf,
        ext: '.webp',
        originalFileName: `${stem}.webp`,
        mimeType: 'image/webp',
        optimized: true
      };
    }
  } catch (e) {
    // Fall back to untouched original buffer if image cannot be decoded
  }
  return {
    buffer,
    ext,
    originalFileName: base,
    mimeType: NOTE_MIME_BY_EXT[ext] || originalMime || 'application/octet-stream',
    optimized: false
  };
}

function normalizeNoteCategory(rawCategory) {
  const clean = String(rawCategory || 'Lecture Notes').trim();
  const lower = clean.toLowerCase();
  if (!clean) return 'Lecture Notes';
  if (lower === 'slide deck' || lower === 'sliding deck') return 'PPT';
  if (lower === 'syllabus' || lower === 'course syllabus') return 'Syllabus';
  return clean;
}
const VIDEO_MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska'
};
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;

const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://digifoxneo.com'
];

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const EFFECTIVE_ORIGINS = ALLOWED_ORIGINS.length > 0 ? ALLOWED_ORIGINS : DEFAULT_ORIGINS;

// Sliding-window in-memory rate limiter with bounded size & automatic TTL eviction
const MAX_RATE_BUCKET_ENTRIES = 10000;
const rateBuckets = new Map();

function pruneExpiredRateBuckets(now = Date.now()) {
  for (const [k, entry] of rateBuckets.entries()) {
    if (!entry || now >= entry.expiresAt) {
      rateBuckets.delete(k);
    }
  }
  while (rateBuckets.size > MAX_RATE_BUCKET_ENTRIES) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateBuckets.delete(oldestKey);
  }
}

setInterval(() => pruneExpiredRateBuckets(), 5 * 60 * 1000).unref();

function isRateLimited(req, keyPrefix, maxHits = 30, windowMs = 60000) {
  const ip = extractClientIp(req) || 'unknown';
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const existing = rateBuckets.get(key);
  const timestamps = (existing ? existing.timestamps : []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxHits) {
    rateBuckets.delete(key);
    rateBuckets.set(key, { timestamps, expiresAt: now + windowMs });
    return true;
  }
  timestamps.push(now);
  rateBuckets.delete(key);
  rateBuckets.set(key, { timestamps, expiresAt: now + windowMs });
  if (rateBuckets.size > MAX_RATE_BUCKET_ENTRIES) {
    pruneExpiredRateBuckets(now);
  }
  return false;
}

// Bounded concurrency limiter for async scrypt password verification/hashing
const MAX_CONCURRENT_AUTH_SCRYPT = Math.max(1, parseInt(process.env.MAX_CONCURRENT_AUTH_SCRYPT || '4', 10) || 4);
let activeAuthScryptCount = 0;
const authScryptWaiters = [];

async function runBoundedAuthScrypt(task) {
  if (activeAuthScryptCount >= MAX_CONCURRENT_AUTH_SCRYPT) {
    if (authScryptWaiters.length >= MAX_AUTH_SCRYPT_QUEUE) {
      const busyErr = new Error('Authentication service is temporarily busy. Please try again shortly.');
      busyErr.statusCode = 429;
      throw busyErr;
    }
    await new Promise((resolve) => authScryptWaiters.push(resolve));
  }
  activeAuthScryptCount += 1;
  try {
    return await task();
  } finally {
    activeAuthScryptCount -= 1;
    const next = authScryptWaiters.shift();
    if (next) next();
  }
}

const ROLE_METADATA = {
  ROLE_ADMIN: {
    title: 'Corporate Executive & Technical Admin',
    department: 'Corporate Operations, Mentorship & Governance',
    responsibilities: [
      'Manage full lifecycle of internship courses, modules, and course-to-course pathway interconnections',
      'Verify and approve/flag student daily technical logs and Git commit proofs',
      'Issue and govern SHA-256 cryptographic internship completion certificates',
      'Manage institutional College MOUs and resolve Statutory Grievance Ombudsman tickets',
      'Provision, audit, and suspend/activate ROLE_EVALUATOR, ROLE_ADMIN, and ROLE_STUDENT accounts'
    ],
    permissions: [
      'COURSES_FULL_CRUD',
      'INTERCONNECTIONS_MANAGE',
      'LOGS_APPROVE_REJECT',
      'CERTIFICATES_ISSUE_REVOKE',
      'MOUS_FULL_CRUD',
      'GRIEVANCES_RESOLVE',
      'ENQUIRIES_CRM_MANAGE',
      'USERS_ROLE_PROVISIONING'
    ]
  },
  ROLE_TEACHER: {
    title: 'Technical Faculty & Instructor',
    department: 'Technical Instruction & Mentorship Faculty',
    responsibilities: [
      'Deliver assigned curriculum tracks and guide enrolled student cohorts',
      'Review and verify student daily Git logs, technical tasks, and work hours',
      'Track module progression and provide constructive academic remarks',
      'Monitor student attendance compliance toward capstone readiness'
    ],
    permissions: [
      'TEACHER_DASHBOARD_READ',
      'ASSIGNED_COURSES_MANAGE',
      'STUDENT_ROSTER_READ',
      'LOGS_APPROVE_REJECT',
      'EVALUATION_REMARKS_CRUD',
      'PROFILE_SELF_UPDATE'
    ]
  },
  ROLE_EVALUATOR: {
    title: 'Academic Evaluator & Institutional Auditor',
    department: 'University Liaison & Academic Evaluation Cell',
    responsibilities: [
      'Audit student enrollment progress across affiliated engineering institutions',
      'Verify student daily Git logs, approved technical hours, and 75%+ attendance compliance',
      'Inspect interconnected course progressions and module completion ratios',
      'Create, update, and manage official academic evaluation remarks & credit recommendations',
      'Export inspection-ready institutional audit reports and verify SHA-256 certificates'
    ],
    permissions: [
      'EVALUATOR_DASHBOARD_READ',
      'STUDENT_PROGRESS_AUDIT',
      'COLLEGE_ATTENDANCE_TRACK',
      'COURSES_PATHWAYS_INSPECT',
      'EVALUATION_REMARKS_CRUD',
      'MOUS_INSPECT',
      'AUDIT_REPORT_EXPORT'
    ]
  },
  ROLE_STUDENT: {
    title: 'Technical Engineering Intern',
    department: 'Applied Engineering & Cloud Software Labs',
    responsibilities: [
      'Enroll in curriculum-mapped internship tracks and follow interconnected learning pathways',
      'Complete structured course modules and maintain minimum 75% verified attendance',
      'Submit authentic daily technical logs with Git commit or Pull Request URLs',
      'Revise flagged logs upon mentor feedback and submit grievances when support is needed',
      'Achieve capstone evaluation readiness for SHA-256 verifiable certification'
    ],
    permissions: [
      'COURSES_BROWSE_ENROLL',
      'MODULE_PROGRESS_UPDATE',
      'DAILY_LOGS_SELF_CRUD',
      'PERSONAL_ATTENDANCE_READ',
      'GRIEVANCE_SUBMIT_TRACK',
      'PROFILE_SELF_UPDATE'
    ]
  }
};

function generateStrongRandomPassword(length = 14) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!%*?';
  const all = upper + lower + digits + symbols;
  const pick = (pool) => pool[crypto.randomInt(0, pool.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < Math.max(12, length)) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

const TRUSTED_DEVICE_COOKIE = 'digifox_td';
const AUTH_SESSION_COOKIE = 'digifox_session';
const CSRF_COOKIE = 'digifox_csrf';
const TRUSTED_DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CHALLENGE_TOKEN_TTL_MS = 10 * 60 * 1000;

function isTrustedProxyRemote(req) {
  const remote = String(req?.socket?.remoteAddress || '').trim();
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

function isHttpsRequest(req) {
  return IS_PRODUCTION || (isTrustedProxyRemote(req) && req?.headers?.['x-forwarded-proto'] === 'https');
}

function extractClientIp(req) {
  const remote = String(req?.socket?.remoteAddress || '127.0.0.1').trim();
  const raw = isTrustedProxyRemote(req)
    ? (req?.headers?.['cf-connecting-ip'] || req?.headers?.['x-forwarded-for'] || remote)
        .toString()
        .split(',')[0]
        .trim()
    : remote;
  if (raw === '::1' || raw === '::ffff:127.0.0.1') return '127.0.0.1';
  if (raw.startsWith('::ffff:')) return raw.slice(7);
  return raw;
}

function extractUserAgent(req) {
  return String(req?.headers?.['user-agent'] || 'unknown-client').slice(0, 220);
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

function computeDeviceFingerprint(req) {
  const ua = extractUserAgent(req).toLowerCase();
  const explicitDevice = String(req?.headers?.['x-device-id'] || '').trim();
  return sha256Hex(`${ua}|${explicitDevice}`);
}

function parseCookies(req) {
  const header = req?.headers?.cookie;
  const out = {};
  if (!header || typeof header !== 'string') return out;
  header.split(';').forEach((part) => {
    const eq = part.indexOf('=');
    if (eq === -1) return;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  });
  return out;
}

function buildTrustedDeviceCookieHeader(rawToken, req, userId = null) {
  const maxAge = Math.floor(TRUSTED_DEVICE_TTL_MS / 1000);
  const isSecure = isHttpsRequest(req);
  const attrs = `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure ? '; Secure' : ''}`;
  const primary = `${TRUSTED_DEVICE_COOKIE}=${encodeURIComponent(rawToken)}; ${attrs}`;
  if (userId) {
    return [primary, `${TRUSTED_DEVICE_COOKIE}_${userId}=${encodeURIComponent(rawToken)}; ${attrs}`];
  }
  return primary;
}

function buildClearTrustedDeviceCookieHeader(req, userId = null) {
  const isSecure = isHttpsRequest(req);
  const attrs = `Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure ? '; Secure' : ''}`;
  const primary = `${TRUSTED_DEVICE_COOKIE}=; ${attrs}`;
  if (userId) {
    return [primary, `${TRUSTED_DEVICE_COOKIE}_${userId}=; ${attrs}`];
  }
  return primary;
}

function buildSessionAuthCookies(jwtToken, req) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const isSecure = isHttpsRequest(req);
  const secureAttr = isSecure ? '; Secure' : '';
  const csrfDomainAttr = COOKIE_DOMAIN ? `; Domain=${COOKIE_DOMAIN}` : '';
  const csrfToken = crypto.randomBytes(24).toString('base64url');
  return [
    `${AUTH_SESSION_COOKIE}=${encodeURIComponent(jwtToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureAttr}`,
    `${CSRF_COOKIE}=${encodeURIComponent(csrfToken)}; Path=/; SameSite=Lax; Max-Age=${maxAge}${csrfDomainAttr}${secureAttr}`
  ];
}

function buildClearSessionAuthCookies(req) {
  const isSecure = isHttpsRequest(req);
  const secureAttr = isSecure ? '; Secure' : '';
  const csrfDomainAttr = COOKIE_DOMAIN ? `; Domain=${COOKIE_DOMAIN}` : '';
  return [
    `${AUTH_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureAttr}`,
    `${CSRF_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${csrfDomainAttr}${secureAttr}`
  ];
}

function verifyCsrfForCookieAuth(req) {
  const reqCookies = parseCookies(req);
  const cookieCsrf = String(reqCookies[CSRF_COOKIE] || '');
  const headerCsrf = String(req.headers['x-csrf-token'] || '');
  if (!cookieCsrf || !headerCsrf) return false;
  const a = Buffer.from(cookieCsrf, 'utf8');
  const b = Buffer.from(headerCsrf, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function validateStrongPassword(password) {
  if (!password || typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return 'Password must include both uppercase and lowercase letters.';
  }
  if (!/[0-9]/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one number or special character.';
  }
  return null;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _ignored, ...safe } = user;
  const meta = ROLE_METADATA[safe.role] || {};
  return {
    ...safe,
    mustChangePassword: Boolean(safe.mustChangePassword),
    firstLoginOtpPending: Boolean(safe.firstLoginOtpPending),
    roleTitle: meta.title || safe.role,
    department: meta.department || 'Portal Member',
    responsibilities: meta.responsibilities || [],
    permissions: meta.permissions || []
  };
}

function createAuthSession(user, req) {
  const now = Date.now();
  const sessionId = crypto.randomUUID();
  authStmts.insertSession.run(
    sessionId,
    user.id,
    user.role,
    computeDeviceFingerprint(req),
    extractClientIp(req),
    extractUserAgent(req),
    now,
    now,
    now + SESSION_TTL_MS
  );
  return sessionId;
}

function revokeAuthSession(sessionId, reason = 'LOGOUT') {
  if (!sessionId) return;
  try {
    authStmts.revokeSession.run(reason, sessionId);
  } catch (e) { }
}

function revokeUserSessions(userId, reason = 'ADMIN_OR_SECURITY_REVOKED') {
  if (!userId) return;
  try {
    authStmts.revokeUserSessions.run(reason, userId);
  } catch (e) { }
}

function issueTrustedDevice(user, req) {
  const now = Date.now();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = sha256Hex(rawToken);
  authStmts.insertTrustedDevice.run(
    tokenHash,
    user.id,
    computeDeviceFingerprint(req),
    extractUserAgent(req),
    extractClientIp(req),
    now,
    now,
    now + TRUSTED_DEVICE_TTL_MS
  );
  return { rawToken, tokenHash };
}

function revokeUserTrustedDevices(userId, reason = 'SECURITY_REVOKED') {
  if (!userId) return;
  try {
    authStmts.revokeUserTrustedDevices.run(reason, userId);
  } catch (e) { }
}

function inspectTrustedDevice(user, req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[`${TRUSTED_DEVICE_COOKIE}_${user.id}`] || cookies[TRUSTED_DEVICE_COOKIE];
  if (!rawToken) return { status: 'MISSING', record: null };

  const tokenHash = sha256Hex(rawToken);
  const record = authStmts.getTrustedDevice.get(tokenHash);
  if (!record) return { status: 'MISSING', record: null };
  // If another account previously signed in on the same shared browser, do not flag as suspicious mismatch
  if (record.user_id !== user.id) return { status: 'MISSING', record: null };
  if (record.is_revoked) return { status: 'REVOKED', record };
  if (Date.now() > record.expires_at) return { status: 'EXPIRED', record };

  const currentFp = computeDeviceFingerprint(req);
  if (record.device_fingerprint && record.device_fingerprint !== currentFp) {
    return { status: 'MISMATCH', record };
  }

  return { status: 'VALID', record };
}

function recordSecurityEvent(eventType, userOrEmail, req, details = '') {
  try {
    const isObj = userOrEmail && typeof userOrEmail === 'object';
    const userId = isObj ? userOrEmail.id || null : null;
    const email = (isObj ? userOrEmail.email : userOrEmail || '').toLowerCase() || null;
    authStmts.insertSecurityEvent.run(
      userId,
      email,
      eventType,
      extractClientIp(req),
      computeDeviceFingerprint(req),
      details,
      Date.now()
    );
  } catch (e) { }
}

function detectSuspiciousLoginActivity(user, req, deviceCheck) {
  const now = Date.now();
  const window15m = now - 15 * 60 * 1000;
  const window1h = now - 60 * 60 * 1000;
  const emailLower = user.email.toLowerCase();
  const ip = extractClientIp(req);
  const lastVerifiedTs = authStmts.getLastOtpVerifiedAt.get(emailLower)?.ts || 0;
  const effectiveFailWindow = Math.max(window15m, lastVerifiedTs);

  const recentEmailFails = authStmts.countRecentFailedByEmail.get(emailLower, effectiveFailWindow)?.cnt || 0;
  const recentIpFails = authStmts.countRecentFailedByIp.get(ip, effectiveFailWindow)?.cnt || 0;
  const distinctIps = authStmts.countRecentDistinctIps.get(user.id, window1h)?.cnt || 0;

  if (recentEmailFails >= 8 || recentIpFails >= 12) {
    return { blocked: true, suspicious: true, reason: 'BRUTE_FORCE_LOCKOUT' };
  }
  if (recentEmailFails >= 3) {
    return { blocked: false, suspicious: true, reason: 'SUSPICIOUS_ACTIVITY' };
  }
  if (deviceCheck.status === 'REVOKED') {
    return { blocked: false, suspicious: true, reason: 'REVOKED_DEVICE' };
  }
  if (deviceCheck.status === 'MISMATCH') {
    return { blocked: false, suspicious: true, reason: 'SUSPICIOUS_ACTIVITY' };
  }
  if (distinctIps >= 3 && deviceCheck.status !== 'VALID') {
    return { blocked: false, suspicious: true, reason: 'SUSPICIOUS_ACTIVITY' };
  }
  return { blocked: false, suspicious: false, reason: null };
}

function evaluateLoginOtpRequirement(user, req) {
  // Mandatory first-login OTP for Teacher / Evaluator accounts created with generated credentials
  if (user.firstLoginOtpPending && ['ROLE_TEACHER', 'ROLE_EVALUATOR'].includes(user.role)) {
    return { required: true, purpose: 'FIRST_LOGIN_VERIFY', reason: 'FIRST_LOGIN_VERIFY', deviceCheck: { status: 'MISSING' } };
  }
  if (user.status === 'PENDING_VERIFICATION') {
    return { required: true, purpose: 'ACCOUNT_VERIFY', reason: 'ACCOUNT_VERIFY', deviceCheck: { status: 'MISSING' } };
  }

  const deviceCheck = inspectTrustedDevice(user, req);
  const anomaly = detectSuspiciousLoginActivity(user, req, deviceCheck);
  if (anomaly.blocked) {
    return { blocked: true, required: true, purpose: 'LOGIN_OTP', reason: anomaly.reason, deviceCheck };
  }
  if (anomaly.suspicious) {
    return { required: true, purpose: 'LOGIN_OTP', reason: anomaly.reason, deviceCheck };
  }
  if (deviceCheck.status === 'VALID') {
    try {
      authStmts.touchTrustedDevice.run(Date.now(), extractClientIp(req), deviceCheck.record.token_hash);
    } catch (e) { }
    return { required: false, reason: 'TRUSTED_DEVICE', deviceCheck };
  }

  const strictDeviceOtp =
    SMTP_CONFIG.configured ||
    IS_PRODUCTION ||
    process.env.DIGIFOX_ENFORCE_DEVICE_OTP === 'true';

  if (strictDeviceOtp) {
    return { required: true, purpose: 'LOGIN_OTP', reason: 'NEW_DEVICE', deviceCheck };
  }

  return { required: false, reason: 'LOCAL_UNCONFIGURED_SMTP', deviceCheck };
}

function signLoginChallengeToken(user, purpose, reason) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'CHALLENGE' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    email: user.email.toLowerCase(),
    purpose,
    reason,
    nonce: crypto.randomBytes(8).toString('hex'),
    exp: Date.now() + CHALLENGE_TOKEN_TTL_MS
  })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', DEV_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function verifyLoginChallengeToken(token, email, purpose) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const [header, payload, sig] = parts;
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'CHALLENGE') return false;
    const expectedSig = crypto
      .createHmac('sha256', DEV_JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || Date.now() > decoded.exp) return false;
    if (decoded.email !== String(email || '').trim().toLowerCase()) return false;
    if (purpose && decoded.purpose !== purpose) return false;
    return decoded;
  } catch (e) {
    return false;
  }
}

function signJwtToken(user, sessionId = null) {
  const safePayload = sanitizeUser(user);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    id: safePayload.id,
    email: safePayload.email,
    name: safePayload.name,
    role: safePayload.role,
    ...(sessionId ? { sid: sessionId } : {}),
    jti: crypto.randomBytes(8).toString('hex'),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400
  })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', DEV_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function getCurrentUser(req, tokenOverride = null, options = {}) {
  const auth = req.headers.authorization || '';
  const bearerToken = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const cookieToken = (!tokenOverride && !bearerToken) ? (parseCookies(req)[AUTH_SESSION_COOKIE] || '') : '';
  const rawToken = tokenOverride || bearerToken || cookieToken;
  if (req) {
    req.authMethod = (tokenOverride || bearerToken) ? 'bearer' : (cookieToken ? 'cookie' : null);
  }
  if (!rawToken) return null;
  const parts = rawToken.split('.');
  if (parts.length !== 3) return null;
  try {
    const [header, payload, sig] = parts;
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (parsedHeader.alg !== 'HS256' || (parsedHeader.typ && parsedHeader.typ !== 'JWT')) return null;
    const expectedSig = crypto
      .createHmac('sha256', DEV_JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    if (decoded.sid) {
      const sess = authStmts.getSession.get(decoded.sid);
      if (!sess || sess.is_revoked || sess.user_id !== decoded.id || Date.now() > sess.expires_at) {
        return null;
      }
      if (Date.now() - sess.last_seen_at > 60000) {
        authStmts.touchSession.run(Date.now(), decoded.sid);
      }
      req.authSessionId = decoded.sid;
    }
    const liveUser = findUserById(decoded.id);
    if (!liveUser || liveUser.email.toLowerCase() !== (decoded.email || '').toLowerCase()) return null;
    const isPendingActivation = liveUser.status === 'PENDING_ACTIVATION' && liveUser.mustChangePassword;
    if (liveUser.status && liveUser.status !== 'ACTIVE' && !isPendingActivation) return null;
    return liveUser;
  } catch (e) {
    return null;
  }
}

function requireAuth(req, res, allowedRoles = [], options = {}) {
  const currentUser = getCurrentUser(req, null, options);
  if (!currentUser) {
    sendJson(req, res, 401, false, 'Authentication required or session expired. Please sign in again.');
    return null;
  }
  if (
    req.authMethod === 'cookie' &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    !verifyCsrfForCookieAuth(req)
  ) {
    sendJson(req, res, 403, false, 'CSRF validation failed. Please refresh and try again.');
    return null;
  }
  const allowedActivationStatus =
    options.allowPendingPasswordChange &&
    currentUser.status === 'PENDING_ACTIVATION' &&
    currentUser.mustChangePassword;
  if (currentUser.status !== 'ACTIVE' && !allowedActivationStatus) {
    sendJson(
      req,
      res,
      403,
      false,
      currentUser.status === 'PENDING_ACTIVATION'
        ? 'Account activation pending. Change your temporary password before accessing your dashboard.'
        : `Account is ${currentUser.status}. Please contact corporate administrator.`,
      currentUser.status === 'PENDING_ACTIVATION' ? { passwordChangeRequired: true } : null
    );
    return null;
  }
  if (!options.allowPendingPasswordChange && currentUser.mustChangePassword) {
    sendJson(
      req,
      res,
      403,
      false,
      'Mandatory first-login password update and activation required before accessing your dashboard.',
      { passwordChangeRequired: true }
    );
    return null;
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    sendJson(
      req,
      res,
      403,
      false,
      `Authorization denied: Role ${currentUser.role} lacks permission for this endpoint (Required: ${allowedRoles.join(' or ')}).`
    );
    return null;
  }
  return currentUser;
}

const ADMIN_BOOTSTRAP_EMAIL = (process.env.DIGIFOX_ADMIN_EMAIL || 'digifoxneotech@gmail.com').trim().toLowerCase();
const CONFIGURED_ADMIN_PASS = (process.env.DIGIFOX_ADMIN_PASSWORD || '').trim();
const existingUsersSnapshot = loadSqliteCollection('users', null);
const hasExistingAdmin = Array.isArray(existingUsersSnapshot) && existingUsersSnapshot.some((u) => u && u.role === 'ROLE_ADMIN');
if (IS_PRODUCTION && !hasExistingAdmin && !CONFIGURED_ADMIN_PASS) {
  console.error('[SECURITY FATAL] DIGIFOX_ADMIN_PASSWORD environment variable is required to bootstrap initial admin in production.');
  process.exit(1);
}
const ADMIN_BOOTSTRAP_PASS = CONFIGURED_ADMIN_PASS || crypto.randomBytes(12).toString('base64url');
if (!CONFIGURED_ADMIN_PASS && !hasExistingAdmin) {
  console.warn(`[DEV BOOTSTRAP] Generated ephemeral dev admin password for ${ADMIN_BOOTSTRAP_EMAIL} (set DIGIFOX_ADMIN_PASSWORD to override).`);
}
const REMOVED_DUMMY_EMAILS = ['admin@digifoxneo.com', 'evaluator@digifoxneo.com'];

const SEED_USERS = [
  {
    id: 1,
    name: 'DIGIFOX Executive Admin',
    email: ADMIN_BOOTSTRAP_EMAIL,
    passwordHash: hashPassword(ADMIN_BOOTSTRAP_PASS),
    role: 'ROLE_ADMIN',
    status: 'ACTIVE',
    emailVerified: true,
    phone: '+91 7780376984',
    organizationOrCollege: 'DIGIFOX NEO TECHNOLOGIES',
    enrollmentNumber: 'EMP-DFX-001'
  }
];

function loadUsers() {
  const fromDb = loadSqliteCollection('users', null);
  if (Array.isArray(fromDb) && fromDb.length > 0) {
    return fromDb;
  }
  if (!process.env.DIGIFOX_DB_PATH) {
    try {
      if (fs.existsSync(REGISTERED_USERS_FILE)) {
        const saved = JSON.parse(fs.readFileSync(REGISTERED_USERS_FILE, 'utf8'));
        if (Array.isArray(saved)) {
          const merged = [...SEED_USERS];
          saved.forEach(u => {
            if (!u || !u.email) return;
            const lower = u.email.toLowerCase();
            if (REMOVED_DUMMY_EMAILS.includes(lower)) return;
            const idx = merged.findIndex(m => m.email.toLowerCase() === lower);
            if (idx >= 0) {
              merged[idx] = {
                ...merged[idx],
                name: u.name || merged[idx].name,
                phone: u.phone !== undefined ? u.phone : merged[idx].phone,
                organizationOrCollege: u.organizationOrCollege !== undefined ? u.organizationOrCollege : merged[idx].organizationOrCollege,
                enrollmentNumber: u.enrollmentNumber !== undefined ? u.enrollmentNumber : merged[idx].enrollmentNumber,
                ...(u.passwordUpdatedByUser ? { passwordHash: u.passwordHash, passwordUpdatedByUser: true } : {}),
                role: 'ROLE_ADMIN',
                status: 'ACTIVE',
                emailVerified: true
              };
            } else {
              merged.push(u);
            }
          });
          saveSqliteCollection('users', merged);
          return merged;
        }
      }
    } catch (e) { }
  }
  saveSqliteCollection('users', SEED_USERS);
  return [...SEED_USERS];
}

const usersById = new Map();
const usersByEmail = new Map();

function rebuildUserIndexes(allUsers) {
  usersById.clear();
  usersByEmail.clear();
  if (!Array.isArray(allUsers)) return;
  for (let i = 0; i < allUsers.length; i++) {
    const u = allUsers[i];
    if (!u) continue;
    if (u.id !== undefined) usersById.set(u.id, u);
    if (u.email) usersByEmail.set(u.email.toLowerCase(), u);
  }
}

function findUserById(id) {
  return usersById.get(id) || null;
}

function findUserByEmail(email) {
  if (!email) return null;
  return usersByEmail.get(String(email).trim().toLowerCase()) || null;
}

function persistCustomUsers(allUsers) {
  rebuildUserIndexes(allUsers);
  saveSqliteCollection('users', allUsers);
  if (!process.env.DIGIFOX_DB_PATH) {
    try {
      fs.writeFileSync(REGISTERED_USERS_FILE, JSON.stringify(allUsers, null, 2));
    } catch (e) { }
  }
}

function loadOtpRecords() {
  const fromDb = loadSqliteCollection('otpRecords', null);
  if (fromDb && typeof fromDb === 'object') {
    return fromDb;
  }
  if (!process.env.DIGIFOX_DB_PATH) {
    try {
      if (fs.existsSync(OTP_STORE_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(OTP_STORE_FILE, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          saveSqliteCollection('otpRecords', parsed);
          return parsed;
        }
      }
    } catch (e) { }
  }
  return {};
}

let otpRecords = loadOtpRecords();

// Migrate any legacy otpRecords entries once into indexed auth_otp_records table
try {
  Object.entries(otpRecords).forEach(([key, rec]) => {
    if (rec && rec.email && rec.purpose && rec.codeHash) {
      authStmts.upsertOtp.run(
        key,
        rec.email,
        rec.purpose,
        rec.salt || '',
        rec.codeHash,
        rec.attempts || 0,
        rec.createdAt || Date.now(),
        rec.expiresAt || Date.now(),
        rec.resendAvailableAt || Date.now()
      );
    }
  });
} catch (e) { }

function persistOtpRecords() {
  // Indexed auth_otp_records table is now primary store; no full JSON blob write needed per OTP call
}

function hashOtpCode(salt, code) {
  return crypto.createHash('sha256').update(`${salt}:${String(code).trim()}`).digest('hex');
}

function createOtpRecord(email, purpose, enforceCooldown = false) {
  const normalizedEmail = email.trim().toLowerCase();
  const key = `${purpose}:${normalizedEmail}`;
  const now = Date.now();
  const existing = authStmts.getOtp.get(key);

  if (enforceCooldown && existing && existing.resend_available_at && now < existing.resend_available_at) {
    const waitSeconds = Math.ceil((existing.resend_available_at - now) / 1000);
    return { cooldown: true, waitSeconds };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(12).toString('hex');
  const codeHash = hashOtpCode(salt, otp);
  const expiresAt = now + OTP_EXPIRY_MS;
  const resendAvailableAt = now + OTP_RESEND_COOLDOWN_MS;
  authStmts.upsertOtp.run(key, normalizedEmail, purpose, salt, codeHash, 0, now, expiresAt, resendAvailableAt);
  return {
    cooldown: false,
    otp,
    expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000)
  };
}

function verifyOtpRecord(email, purpose, code) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const cleanCode = String(code || '').replace(/\s+/g, '').trim();
  const key = `${purpose}:${normalizedEmail}`;
  const record = authStmts.getOtp.get(key);

  if (!record) {
    return { ok: false, status: 400, message: 'No active OTP found for this email. Please request a new verification code.' };
  }
  if (Date.now() > record.expires_at) {
    authStmts.deleteOtp.run(key);
    return { ok: false, status: 400, message: 'This OTP has expired (10-minute limit). Please request a new verification code.' };
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, message: 'Please enter a valid 6-digit numeric OTP.' };
  }

  const candidateHash = hashOtpCode(record.salt, cleanCode);
  const valid = crypto.timingSafeEqual(Buffer.from(candidateHash, 'hex'), Buffer.from(record.code_hash, 'hex'));

  if (!valid) {
    const nextAttempts = (record.attempts || 0) + 1;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      authStmts.deleteOtp.run(key);
      return { ok: false, status: 429, message: 'Maximum OTP attempts exceeded. Please request a fresh verification code.' };
    }
    authStmts.incrementOtpAttempts.run(key);
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return { ok: false, status: 400, message: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.` };
  }

  authStmts.deleteOtp.run(key);
  return { ok: true };
}

function signPasswordResetToken(email) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'RESET' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    email: email.trim().toLowerCase(),
    purpose: 'PASSWORD_RESET',
    nonce: crypto.randomBytes(8).toString('hex'),
    exp: Date.now() + RESET_TOKEN_EXPIRY_MS
  })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', DEV_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function verifyPasswordResetToken(email, token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const [header, payload, sig] = parts;
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'RESET') return false;
    const expectedSig = crypto
      .createHmac('sha256', DEV_JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.purpose !== 'PASSWORD_RESET') return false;
    if (!decoded.exp || Date.now() > decoded.exp) return false;
    return decoded.email === (email || '').trim().toLowerCase();
  } catch (e) {
    return false;
  }
}

let users = loadUsers();
rebuildUserIndexes(users);

// Structured Technical Courses & Interconnections
const DEFAULT_INTERNSHIPS_SEED = [
  {
    id: 1,
    title: 'Enterprise Full Stack Java & Cloud Development',
    technology: 'Java / Spring Boot / React',
    duration: '16 Weeks',
    level: 'Intermediate -> Capstone',
    description: 'Comprehensive industry immersion covering microservices architecture, Spring Security, JWT, JPA/Hibernate, React.js frontend, Docker, and CI/CD pipelines.',
    prerequisites: 'Core Java, OOPs, Basic Web Concepts',
    syllabusSummary: 'Module 1: Advanced Java & Collections; Module 2: Spring Boot Microservices; Module 3: React.js SPA; Module 4: Cloud DevOps',
    maxSeats: 60,
    curriculumCode: 'DFX-CSE-INT-2026-01',
    isActive: true,
    linkedServiceId: 'web-software-dev',
    linkedServiceTitle: 'Website & Software Development',
    prerequisiteCourseIds: [3],
    nextCourseIds: [4],
    modules: [
      { id: 'm1-1', title: 'Core Java Concurrency, Streams & Clean Architecture', hours: 100 },
      { id: 'm1-2', title: 'Spring Boot 3 REST APIs, JPA & JWT Security', hours: 140 },
      { id: 'm1-3', title: 'React UI Integration & State Workflows', hours: 120 },
      { id: 'm1-4', title: 'Docker Packaging & Production Capstone Deployment', hours: 120 }
    ]
  },
  {
    id: 2,
    title: 'Python Development & Applied AI/ML',
    technology: 'Python / Django / TensorFlow',
    duration: '12 Weeks',
    level: 'Intermediate',
    description: 'Industry-led practical training in Python backend programming, data pipelines, RESTful APIs, and practical AI/Machine Learning models.',
    prerequisites: 'Python Fundamentals, Basic Statistics',
    syllabusSummary: 'Module 1: Advanced Python; Module 2: Django REST Framework; Module 3: Data Analytics; Module 4: Applied Machine Learning',
    maxSeats: 50,
    curriculumCode: 'DFX-CSE-INT-2026-02',
    isActive: true,
    linkedServiceId: 'automation-integration',
    linkedServiceTitle: 'Automation & Enterprise Integration',
    prerequisiteCourseIds: [],
    nextCourseIds: [4],
    modules: [
      { id: 'm2-1', title: 'Pythonic Architecture, AsyncIO & Data Structures', hours: 80 },
      { id: 'm2-2', title: 'Django REST Framework & SQL Optimization', hours: 100 },
      { id: 'm2-3', title: 'Feature Engineering with Pandas & Scikit-Learn', hours: 90 },
      { id: 'm2-4', title: 'TensorFlow Model Serving & API Integration', hours: 90 }
    ]
  },
  {
    id: 3,
    title: 'MERN Stack & Modern Web Engineering',
    technology: 'React.js / Node.js / Tailwind CSS',
    duration: '12 Weeks',
    level: 'Foundation -> Applied',
    description: 'Hands-on enterprise frontend engineering with modern React 18+, Tailwind CSS styling, state machines, REST integrations, and high-performance WCAG accessibility.',
    prerequisites: 'HTML5, CSS3, JavaScript ES6+',
    syllabusSummary: 'Module 1: Modern JavaScript; Module 2: React Functional Components; Module 3: Context API; Module 4: Tailwind UI Systems',
    maxSeats: 50,
    curriculumCode: 'DFX-CSE-INT-2026-03',
    isActive: true,
    linkedServiceId: 'branding-identity',
    linkedServiceTitle: 'Branding & Graphic Design',
    prerequisiteCourseIds: [],
    nextCourseIds: [1],
    modules: [
      { id: 'm3-1', title: 'ES6+, Async Patterns & Browser Rendering', hours: 80 },
      { id: 'm3-2', title: 'React 18 Hooks, Router & Component Architecture', hours: 100 },
      { id: 'm3-3', title: 'Auth Context, Protected Routes & REST Consuming', hours: 90 },
      { id: 'm3-4', title: 'Tailwind Design Tokens, Motion & WCAG Accessibility', hours: 90 }
    ]
  },
  {
    id: 4,
    title: 'Enterprise Automation & Cloud DevOps',
    technology: 'Docker / Kubernetes / Jenkins / AWS',
    duration: '16 Weeks',
    level: 'Advanced Specialization',
    description: 'Real-world infrastructure automation, cloud orchestration, containerization, and production release strategies.',
    prerequisites: 'Linux CLI, Networking fundamentals',
    syllabusSummary: 'Module 1: Linux & Shell Scripting; Module 2: Docker Containers; Module 3: CI/CD Pipelines; Module 4: Kubernetes Cluster Operations',
    maxSeats: 40,
    curriculumCode: 'DFX-CSE-INT-2026-04',
    isActive: true,
    linkedServiceId: 'automation-integration',
    linkedServiceTitle: 'Automation & Enterprise Integration',
    prerequisiteCourseIds: [1, 2],
    nextCourseIds: [],
    modules: [
      { id: 'm4-1', title: 'Linux Administration, Networking & Shell Automation', hours: 100 },
      { id: 'm4-2', title: 'Multi-Stage Docker Builds & Container Security', hours: 120 },
      { id: 'm4-3', title: 'Jenkins & GitHub Actions CI/CD Orchestration', hours: 130 },
      { id: 'm4-4', title: 'Kubernetes Cluster Ops & Cloud Observability', hours: 130 }
    ]
  },
  {
    id: 5,
    title: 'Forward Deployed Engineering (FDE) & Applied AI Solutions',
    technology: 'Python / FastAPI / React / LangGraph / AWS',
    duration: '16 Weeks',
    level: 'Advanced Applied Engineering',
    description: 'Comprehensive engineering program combining full-stack development, Generative & Agentic AI, enterprise system integrations (Salesforce, ServiceNow, SAP), and cloud-native observability.',
    prerequisites: 'Basic programming knowledge, familiarity with Python/JS, and web/database fundamentals',
    syllabusSummary: 'Module 1: FDE & Solution Engineering; Module 2-3: Full Stack & Enterprise APIs; Module 4-5: Applied RAG & Agentic AI (LangGraph); Module 6-8: Cloud, Observability & Client Delivery',
    maxSeats: 45,
    curriculumCode: 'DFX-CSE-INT-2026-05',
    isActive: true,
    linkedServiceId: 'automation-integration',
    linkedServiceTitle: 'Automation & Enterprise Integration',
    prerequisiteCourseIds: [2, 3],
    nextCourseIds: [],
    modules: [
      { id: 'm5-1', title: 'FDE Solution Engineering & Full Stack (FastAPI / Next.js)', hours: 110 },
      { id: 'm5-2', title: 'Enterprise APIs & Integrations (Salesforce, ServiceNow, SAP)', hours: 100 },
      { id: 'm5-3', title: 'Applied RAG, Vector DBs & Agentic AI (LangChain / LangGraph)', hours: 140 },
      { id: 'm5-4', title: 'Cloud, Observability (OpenTelemetry / Langfuse) & Client Delivery', hours: 130 }
    ]
  }
];

let internships = (loadSqliteCollection('internships', null) || [...DEFAULT_INTERNSHIPS_SEED]).map((c) =>
  c && c.id === 3 && c.title === 'Modern Web Engineering & React Ecosystem'
    ? { ...c, title: 'MERN Stack & Modern Web Engineering' }
    : c
);

let enrollments = loadSqliteCollection('enrollments', []);
let dailyLogs = loadSqliteCollection('dailyLogs', []);
let certificates = loadSqliteCollection('certificates', []);
let grievances = loadSqliteCollection('grievances', []);
let collegeMous = loadSqliteCollection('collegeMous', []);
let evaluatorRemarks = loadSqliteCollection('evaluatorRemarks', []);
let serviceEnquiries = loadSqliteCollection('serviceEnquiries', []);
let attendanceRecords = loadSqliteCollection('attendanceRecords', []);
let attendanceAlerts = loadSqliteCollection('attendanceAlerts', []);
let deletedUsersArchive = loadSqliteCollection('deletedUsersArchive', []);
let exams = loadSqliteCollection('exams', []);
let courseNotes = loadSqliteCollection('courseNotes', []).map((n) => ({
  ...n,
  category: normalizeNoteCategory(n.category)
}));
let careerOpenings = loadSqliteCollection('careerOpenings', []);
let careerApplications = loadSqliteCollection('careerApplications', []);

function syncExpiredCareers() {
  const nowMs = Date.now();
  let changed = false;
  for (const job of careerOpenings) {
    if (job.status === 'PUBLISHED' && job.deadline) {
      const deadlineMs = Date.parse(job.deadline.length === 10 ? `${job.deadline}T23:59:59.999+05:30` : job.deadline);
      if (Number.isFinite(deadlineMs) && nowMs > deadlineMs) {
        job.status = 'CLOSED';
        job.autoClosedByDeadline = true;
        job.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
  }
  if (changed) {
    try { persistAllCollections(); } catch {}
  }
  return changed;
}

function buildCareerSummary(job) {
  const apps = careerApplications.filter((a) => a.openingId === job.id);
  const statusCounts = { APPLIED: 0, SHORTLISTED: 0, SELECTED: 0, REJECTED: 0 };
  for (const a of apps) {
    if (statusCounts[a.status] !== undefined) statusCounts[a.status] += 1;
  }
  return { ...job, applicationCount: apps.length, statusCounts };
}

function validateCareerOpeningPayload(body, existing = null) {
  const type = String(body.type || existing?.type || 'INTERNSHIP').trim().toUpperCase();
  if (!['JOB', 'INTERNSHIP'].includes(type)) return { error: 'Opening type must be JOB or INTERNSHIP.' };

  const title = String(body.title !== undefined ? body.title : (existing?.title || '')).trim();
  if (title.length < 3 || title.length > 140) return { error: 'Title must be between 3 and 140 characters.' };

  const department = String(body.department !== undefined ? body.department : (existing?.department || 'Engineering')).trim().slice(0, 80);
  const location = String(body.location !== undefined ? body.location : (existing?.location || 'Visakhapatnam / Remote')).trim().slice(0, 120);
  const description = String(body.description !== undefined ? body.description : (existing?.description || '')).trim().slice(0, 4000);
  const eligibility = String(body.eligibility !== undefined ? body.eligibility : (existing?.eligibility || '')).trim().slice(0, 1000);
  if (!eligibility) return { error: 'Eligibility criteria is required.' };

  const duration = String(body.duration !== undefined ? body.duration : (existing?.duration || (type === 'JOB' ? 'Full-Time' : '12 Weeks'))).trim().slice(0, 80);
  const stipend = String(body.stipend !== undefined ? body.stipend : (existing?.stipend || 'Unpaid / Negotiable')).trim().slice(0, 80);

  const requestedWorkMode = String(body.workMode || existing?.workMode || (type === 'INTERNSHIP' ? 'REMOTE' : 'HYBRID')).trim().toUpperCase();
  const workMode = type === 'INTERNSHIP' ? 'REMOTE' : requestedWorkMode;
  if (!['ON_SITE', 'REMOTE', 'HYBRID'].includes(workMode)) return { error: 'Work mode must be ON_SITE, REMOTE, or HYBRID.' };

  const rawPositions = body.positions !== undefined ? body.positions : (existing?.positions ?? 1);
  const positions = parseInt(rawPositions, 10);
  if (!Number.isFinite(positions) || positions < 1 || positions > 500) {
    return { error: 'Available positions must be between 1 and 500.' };
  }

  const deadline = String(body.deadline !== undefined ? body.deadline : (existing?.deadline || '')).trim();
  if (!deadline || !Number.isFinite(Date.parse(deadline.length === 10 ? `${deadline}T23:59:59.999+05:30` : deadline))) {
    return { error: 'A valid application deadline date is required.' };
  }

  const rawStatus = String(body.status || existing?.status || 'DRAFT').trim().toUpperCase();
  const status = ['DRAFT', 'PUBLISHED', 'CLOSED'].includes(rawStatus) ? rawStatus : 'DRAFT';

  return {
    data: { type, title, department, location, description, eligibility, duration, stipend, workMode, positions, deadline, status }
  };
}
let auditLogs = loadSqliteCollection('auditLogs', [
  {
    id: 1,
    action: 'SYSTEM_INITIALIZATION',
    performedBy: ADMIN_BOOTSTRAP_EMAIL,
    userRole: 'ROLE_ADMIN',
    ipAddress: '127.0.0.1',
    details: 'DIGIFOX Portal backend started with SQLite persistence.',
    timestamp: new Date().toISOString()
  }
]);

function loadCourseVideos() {
  const fromDb = loadSqliteCollection('courseVideos', null);
  if (Array.isArray(fromDb)) return fromDb;
  if (!process.env.DIGIFOX_DB_PATH) {
    try {
      if (fs.existsSync(COURSE_VIDEOS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(COURSE_VIDEOS_FILE, 'utf8'));
        if (Array.isArray(parsed)) {
          saveSqliteCollection('courseVideos', parsed);
          return parsed;
        }
      }
    } catch (e) { }
  }
  return [];
}

let courseVideos = loadCourseVideos();

function persistCourseVideos() {
  saveSqliteCollection('courseVideos', courseVideos);
  if (!process.env.DIGIFOX_DB_PATH) {
    try {
      fs.writeFileSync(COURSE_VIDEOS_FILE, JSON.stringify(courseVideos, null, 2));
    } catch (e) { }
  }
}

function removeUploadedVideoFile(video) {
  if (!video || video.sourceType !== 'UPLOAD' || !video.fileName) return;
  try {
    const filePath = path.join(VIDEO_UPLOAD_DIR, path.basename(video.fileName));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (e) { }
}

function serializeCourseVideo(video) {
  if (!video) return null;
  const course = internships.find((c) => c.id === video.courseId);
  const mod = (course?.modules || []).find((m) => m.id === video.moduleId);
  return {
    ...video,
    courseTitle: course?.title || `Course #${video.courseId}`,
    moduleTitle: mod?.title || null,
    streamUrl: video.sourceType === 'UPLOAD'
      ? `/api/v1/courses/${video.courseId}/videos/${video.id}/stream`
      : video.videoUrl
  };
}

function persistAllCollections() {
  const entries = [
    ['users', users],
    ['otpRecords', otpRecords],
    ['internships', internships],
    ['enrollments', enrollments],
    ['dailyLogs', dailyLogs],
    ['certificates', certificates],
    ['grievances', grievances],
    ['collegeMous', collegeMous],
    ['evaluatorRemarks', evaluatorRemarks],
    ['serviceEnquiries', serviceEnquiries],
    ['auditLogs', auditLogs],
    ['courseVideos', courseVideos],
    ['attendanceRecords', attendanceRecords],
    ['attendanceAlerts', attendanceAlerts],
    ['deletedUsersArchive', deletedUsersArchive],
    ['exams', exams],
    ['courseNotes', courseNotes],
    ['careerOpenings', careerOpenings],
    ['careerApplications', careerApplications]
  ];
  const dirty = [];
  for (const [key, val] of entries) {
    try {
      const serialized = JSON.stringify(val);
      if (lastSavedCollectionJson.get(key) !== serialized) {
        dirty.push([key, serialized]);
      }
    } catch (e) { }
  }
  if (dirty.length === 0) return;
  try {
    stateDb.exec('BEGIN IMMEDIATE;');
    for (const [key, serialized] of dirty) {
      upsertCollectionStmt.run(key, serialized);
      lastSavedCollectionJson.set(key, serialized);
    }
    stateDb.exec('COMMIT;');
  } catch (e) {
    try { stateDb.exec('ROLLBACK;'); } catch (rbErr) { }
  }
}

function canManageCourse(user, courseId) {
  if (!user) return false;
  if (user.role === 'ROLE_ADMIN') return true;
  if (user.role === 'ROLE_TEACHER') {
    const assigned = Array.isArray(user.assignedCourseIds) ? user.assignedCourseIds : [];
    return assigned.includes(courseId);
  }
  return false;
}

function recalculateEnrollmentAttendance(userId, courseId) {
  const enr = enrollments.find(e => e.user?.id === userId && e.internship?.id === courseId);
  if (!enr) return;
  const marked = attendanceRecords.filter(a => a.targetUserId === userId && a.courseId === courseId);
  if (marked.length > 0) {
    const presentCount = marked.filter(a => ['PRESENT', 'LATE', 'EXCUSED'].includes(a.status)).length;
    enr.attendancePercentage = parseFloat(((presentCount / marked.length) * 100).toFixed(2));
    return;
  }
  const enrLogs = dailyLogs.filter(l => l.enrollmentId === enr.id);
  const approvedCount = enrLogs.filter(l => l.approvalStatus === 'APPROVED').length;
  enr.attendancePercentage = enrLogs.length > 0 ? parseFloat(((approvedCount / enrLogs.length) * 100).toFixed(2)) : 100.0;
}

function recordAudit(action, actor, details, req = null) {
  const maxId = auditLogs.reduce((max, a) => Math.max(max, a.id || 0), 0);
  auditLogs.unshift({
    id: maxId + 1,
    action,
    performedBy: actor?.email || 'SYSTEM',
    userRole: actor?.role || 'SYSTEM',
    ipAddress: req?.socket?.remoteAddress || '127.0.0.1',
    details,
    timestamp: new Date().toISOString()
  });
  if (auditLogs.length > 250) {
    auditLogs.length = 250;
  }
  scheduleSqliteCollectionSave('auditLogs', () => auditLogs);
}

function issueCertificateForEnrollment(enrollment, actorUser, req = null, options = {}) {
  if (!enrollment) return null;
  if (!options.forceNew) {
    const existing = certificates.find(c => c.enrollmentId === enrollment.id && !c.isRevoked);
    if (existing) {
      enrollment.status = 'COMPLETED';
      enrollment.certificateId = existing.certificateId;
      return existing;
    }
  }

  const certId = `DFX-2026-CERT-${1000 + certificates.length + 1}`;
  const issueDate = new Date().toISOString().split('T')[0];
  const projectTitle = String(
    options.projectTitle || enrollment.internship?.title || 'Enterprise Full Stack Architecture'
  ).trim();
  const approvedHours = dailyLogs
    .filter((l) => l.enrollmentId === enrollment.id && l.approvalStatus === 'APPROVED')
    .reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
  const rawHash = `${certId}:${enrollment.user?.email || 'student'}:${issueDate}:${projectTitle}`;
  const sha256 = crypto.createHash('sha256').update(rawHash).digest('hex');

  const newCert = {
    id: certificates.length + 1,
    enrollmentId: enrollment.id,
    certificateId: certId,
    uniqueHash: sha256,
    studentName: enrollment.user?.name || 'Student Intern',
    collegeOrOrganization: enrollment.user?.organizationOrCollege || 'Engineering Cohort',
    internshipTitle: enrollment.internship?.title || 'Enterprise Software Engineering',
    technologyDomain: enrollment.internship?.technology || 'Full Stack',
    duration: enrollment.internship?.duration || '16 Weeks',
    startDate: enrollment.startDate,
    completionDate: issueDate,
    totalHoursCompleted: approvedHours,
    gradeOrEvaluation: options.grade || 'Distinction (A+)',
    projectTitle,
    issueDate,
    isRevoked: false,
    authorizedSignatory: 'Leadership & Technical Mentors, DIGIFOX NEO TECHNOLOGIES',
    corporatePartnerReg: 'UDYAM-AP-10-0153227',
    corporatePartnerCin: 'UDYAM-AP-10-0153227'
  };

  certificates.push(newCert);
  enrollment.status = 'COMPLETED';
  enrollment.endDate = issueDate;
  enrollment.certificateId = certId;
  saveSqliteCollection('certificates', certificates);
  saveSqliteCollection('enrollments', enrollments);
  recordAudit('CERTIFICATE_ISSUED', actorUser || { name: 'System', role: 'ROLE_ADMIN' }, `Issued ${certId} for enrollment #${enrollment.id}`, req);
  void sendCertificateIssuedEmail(newCert, enrollment.user?.email);
  return newCert;
}

function enrichCourse(course) {
  const prereqTracks = (course.prerequisiteCourseIds || [])
    .map(id => internships.find(c => c.id === id))
    .filter(Boolean)
    .map(c => ({ id: c.id, title: c.title, curriculumCode: c.curriculumCode }));
  const nextTracks = (course.nextCourseIds || [])
    .map(id => internships.find(c => c.id === id))
    .filter(Boolean)
    .map(c => ({ id: c.id, title: c.title, curriculumCode: c.curriculumCode }));

  return {
    ...course,
    enrolledCount: enrollments.filter(e => e.internship?.id === course.id).length,
    videosCount: courseVideos.filter(v => v.courseId === course.id).length,
    interconnections: {
      prerequisites: prereqTracks,
      nextTracks,
      linkedService: course.linkedServiceId
        ? { id: course.linkedServiceId, title: course.linkedServiceTitle || course.linkedServiceId }
        : null
    }
  };
}

function getCorsHeaders(req) {
  const requestOrigin = req.headers.origin;
  const isAllowedOrigin = Boolean(
    requestOrigin &&
    (
      EFFECTIVE_ORIGINS.includes(requestOrigin) ||
      (!IS_PRODUCTION && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(requestOrigin))
    )
  );
  const headers = {
    'Content-Type': 'application/json',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  };
  if (isAllowedOrigin) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, Accept, Origin, X-Requested-With, X-Device-Id, X-CSRF-Token';
    headers['Access-Control-Allow-Credentials'] = 'true';
    headers['Access-Control-Max-Age'] = '3600';
  }
  if (isHttpsRequest(req)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  if (req?.requestId) {
    headers['X-Request-Id'] = req.requestId;
  }
  if (
    (req.url || '').startsWith('/api/v1/auth/') ||
    Boolean(req?.headers?.authorization) ||
    String(req?.headers?.cookie || '').includes(`${AUTH_SESSION_COOKIE}=`)
  ) {
    headers['Cache-Control'] = 'no-store';
  }
  return headers;
}

function sendJson(req, res, statusCode, success, message, data = null, options = {}) {
  const isAuthRoute = (req?.url || '').startsWith('/api/v1/auth/');
  if (
    !isAuthRoute &&
    req &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    statusCode >= 200 &&
    statusCode < 400
  ) {
    persistAllCollections();
  }
  const headers = getCorsHeaders(req);
  if (options.headers && typeof options.headers === 'object') {
    Object.assign(headers, options.headers);
  }
  if (Array.isArray(options.cookies) && options.cookies.length > 0) {
    headers['Set-Cookie'] = options.cookies;
  }
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify({
    success,
    message,
    data,
    timestamp: new Date().toISOString()
  }));
}

function sendCachedJson(req, res, message, data, maxAgeSec = 60) {
  const payload = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  };
  const bodyStr = JSON.stringify(payload);
  const stableHash = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 16);
  const etag = `"${stableHash}"`;
  const headers = {
    ...getCorsHeaders(req),
    'Cache-Control': `public, max-age=${maxAgeSec}, stale-while-revalidate=300`,
    'ETag': etag
  };
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }
  res.writeHead(200, headers);
  res.end(bodyStr);
}

function sendPaginatedJson(req, res, message, list, query = {}) {
  const arr = Array.isArray(list) ? list : [];
  const total = arr.length;
  const hasPaging = query.page !== undefined || query.limit !== undefined;
  const rawLimit = query.limit !== undefined ? parseInt(query.limit, 10) : (hasPaging ? 50 : 500);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : 50;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const rawPage = query.page !== undefined ? parseInt(query.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.min(rawPage, totalPages) : 1;
  const start = (page - 1) * limit;
  const items = arr.slice(start, start + limit);
  return sendJson(req, res, 200, true, message, items, {
    headers: {
      'X-Total-Count': String(total),
      'X-Page': String(page),
      'X-Limit': String(limit),
      'X-Total-Pages': String(totalPages)
    }
  });
}

const COMMERCIAL_SERVICES = [
  {
    id: 'web-software-dev',
    title: 'Website & Software Development',
    category: 'Software Engineering',
    tagline: 'Full-lifecycle enterprise software architecture, custom SaaS platforms, and secure APIs.',
    technologies: ['React', 'Spring Boot', 'Node.js', 'MySQL', 'Docker', 'AWS'],
    features: [
      'Custom enterprise web portals & responsive web applications',
      'RESTful microservices with Spring Boot & Node.js',
      'Database modeling, ORM tuning & high-concurrency caching',
      'Stateless JWT authentication & OWASP Top 10 security standards',
      'Cloud-native deployment, CI/CD pipelines & Docker containerization'
    ]
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing & Growth Campaigns',
    category: 'Digital Growth',
    tagline: 'ROI-driven performance marketing campaigns, conversion rate optimization, and multichannel reach.',
    technologies: ['Google Ads', 'Meta Business Suite', 'LinkedIn B2B', 'HubSpot CRM', 'GA4'],
    features: [
      'Data-driven B2B & B2C acquisition strategies',
      'Pay-Per-Click (PPC) bid management & continuous A/B testing',
      'Omnichannel attribution modeling and CAC reduction',
      'Marketing automation, email sequences & drip nurturing',
      'Weekly transparent executive reporting and KPI audits'
    ]
  },
  {
    id: 'seo-visibility',
    title: 'SEO & Online Visibility Engineering',
    category: 'Search Engineering',
    tagline: 'Technical search optimization, schema semantics, and top-tier organic search rankings.',
    technologies: ['Ahrefs', 'Semrush', 'Google Search Console', 'Schema.org', 'Core Web Vitals'],
    features: [
      'Deep technical crawl diagnostics and indexation troubleshooting',
      'Core Web Vitals optimization for sub-second rendering',
      'Entity-based SEO and structured data schema markup',
      'High-authority organic backlink acquisition strategies',
      'Keyword intent mapping and competitive gap analysis'
    ]
  },
  {
    id: 'social-media',
    title: 'Social Media Management & Reputation',
    category: 'Brand Presence',
    tagline: 'Strategic corporate brand voice, proactive engagement, and executive thought leadership.',
    technologies: ['Hootsuite', 'Buffer', 'Figma', 'Canva Enterprise', 'Sprout Social'],
    features: [
      'Comprehensive corporate social strategy across LinkedIn, X, and Meta',
      'Thought leadership content creation for executives',
      'Community engagement, real-time query moderation & sentiment tracking',
      'Crisis communication blueprints and brand protection',
      'High-engagement visual collateral and digital campaigns'
    ]
  },
  {
    id: 'branding-identity',
    title: 'Branding & Graphic Design',
    category: 'Graphic Design',
    tagline: 'Comprehensive visual systems, graphic design, logo craft, and brand guidelines.',
    technologies: ['Figma Design Systems', 'Adobe CC', 'Tailwind CSS', 'Design Tokens'],
    features: [
      'Design System architecture and reusable component libraries',
      'Accessible visual layouts and digital graphics with clear contrast standards',
      'Corporate typography, color theory, and vector logo design',
      'User journey wireframing, high-fidelity prototypes & usability testing',
      'Comprehensive corporate brand governance manuals'
    ]
  },
  {
    id: 'automation-integration',
    title: 'Automation & Enterprise Integration',
    category: 'Process Optimization',
    tagline: 'Workflow automation, ERP/CRM cross-platform integrations, and AI workflow accelerators.',
    technologies: ['Python', 'Apache Kafka', 'Docker', 'Zapier Enterprise'],
    features: [
      'Custom ETL data pipelines and legacy system bridging',
      'Robotic Process Automation (RPA) for repetitive administrative duties',
      'Webhook event dispatchers and real-time streaming architectures',
      'Internal developer tooling and automated QA testing harnesses',
      'Zero-data-loss synchronization between cloud databases and CRM'
    ]
  }
];

let isShuttingDown = false;

const server = http.createServer((req, res) => {
  req.requestId = crypto.randomUUID();
  if (isShuttingDown) {
    res.writeHead(503, { ...getCorsHeaders(req), Connection: 'close' });
    res.end(JSON.stringify({ success: false, message: 'Server is restarting. Please retry shortly.', data: null }));
    return;
  }
  if (req.method === 'OPTIONS') {
    const corsHeaders = getCorsHeaders(req);
    if (req.headers.origin && !corsHeaders['Access-Control-Allow-Origin']) {
      res.writeHead(403, corsHeaders);
      res.end();
      return;
    }
    res.writeHead(204, corsHeaders);
    res.end();
    return;
  }

  const whatwgUrl = new URL(req.url || '/', 'http://localhost');
  const parsedUrl = {
    pathname: whatwgUrl.pathname,
    query: Object.fromEntries(whatwgUrl.searchParams.entries())
  };
  const rawPathname = parsedUrl.pathname || '/';
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : rawPathname;
  if (
    pathname.startsWith('/api/') &&
    pathname !== '/api/v1/health' &&
    pathname !== '/api/v1/ready' &&
    isRateLimited(req, 'global-api', 300, 60000)
  ) {
    return sendJson(req, res, 429, false, 'Too many API requests. Please slow down and try again shortly.');
  }
  const reqContentType = String(req.headers['content-type'] || '').toLowerCase();
  const isMultipartRequest = reqContentType.includes('multipart/form-data');
  const isVideoUploadRoute =
    (req.method === 'POST' && pathname.startsWith('/api/v1/admin/internships/') && pathname.endsWith('/videos/upload')) ||
    (req.method === 'PUT' && isMultipartRequest && /^\/api\/v1\/admin\/internships\/\d+\/videos\/\d+$/.test(pathname));
  const isNoteUploadRoute =
    (req.method === 'POST' && (pathname === '/api/v1/teacher/notes/upload' || pathname === '/api/v1/evaluator/students/import' || (isMultipartRequest && pathname === '/api/v1/teacher/exams'))) ||
    (req.method === 'PUT' && isMultipartRequest && (/^\/api\/v1\/teacher\/notes\/\d+$/.test(pathname) || /^\/api\/v1\/teacher\/exams\/\d+$/.test(pathname)));
  const isCareerResumeUploadRoute =
    req.method === 'POST' && isMultipartRequest && pathname === '/api/v1/careers/resume-upload';
  const effectiveMaxBytes = isVideoUploadRoute
    ? MAX_VIDEO_UPLOAD_BYTES
    : isNoteUploadRoute
      ? MAX_NOTE_UPLOAD_BYTES
      : isCareerResumeUploadRoute
        ? MAX_CAREER_RESUME_BYTES + 1024 * 1024
        : MAX_BODY_BYTES;

  let bodyBytes = 0;
  const chunks = [];
  let aborted = false;
  let videoTempPath = null;
  let videoWriteStream = null;
  let videoUploadSlotAcquired = false;

  const cleanupVideoTemp = () => {
    if (videoWriteStream) {
      try { videoWriteStream.destroy(); } catch (e) {}
      videoWriteStream = null;
    }
    if (videoTempPath) {
      try { if (fs.existsSync(videoTempPath)) fs.unlinkSync(videoTempPath); } catch (e) {}
    }
    if (videoUploadSlotAcquired) {
      activeVideoUploads = Math.max(0, activeVideoUploads - 1);
      videoUploadSlotAcquired = false;
    }
  };

  if (isVideoUploadRoute || isNoteUploadRoute) {
    const uploadUser = getCurrentUser(req);
    if (!uploadUser) {
      req.resume();
      return sendJson(req, res, 401, false, 'Authentication required before uploading files.');
    }
    const allowedUploadRoles = isVideoUploadRoute
      ? ['ROLE_ADMIN', 'ROLE_TEACHER']
      : ['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR'];
    if (!allowedUploadRoles.includes(uploadUser.role)) {
      req.resume();
      return sendJson(req, res, 403, false, 'You do not have permission to upload files to this endpoint.');
    }
    const targetDir = isVideoUploadRoute ? VIDEO_UPLOAD_DIR : NOTE_UPLOAD_DIR;
    const diskCheck = checkDiskSpace(targetDir, getMinFreeDiskBytes());
    if (!diskCheck.ok) {
      logger.warn('upload_rejected_low_disk_space', {
        requestId: req.requestId,
        freeBytes: diskCheck.freeBytes,
        minFreeBytes: diskCheck.minFreeBytes
      });
      return sendJson(req, res, 507, false, 'Server storage capacity is critically low. Upload rejected to protect database integrity.');
    }
  }

  if (isVideoUploadRoute) {
    if (activeVideoUploads >= MAX_CONCURRENT_VIDEO_UPLOADS) {
      return sendJson(req, res, 503, false, 'Video upload queue is busy. Please try again in a few moments.');
    }
    activeVideoUploads += 1;
    videoUploadSlotAcquired = true;
    fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
    videoTempPath = path.join(VIDEO_UPLOAD_DIR, `.tmp-upload-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`);
    videoWriteStream = fs.createWriteStream(videoTempPath);
    req.on('aborted', () => {
      aborted = true;
      cleanupVideoTemp();
    });
  }

  req.on('data', (chunk) => {
    if (aborted) return;
    bodyBytes += chunk.length;
    if (bodyBytes > effectiveMaxBytes) {
      aborted = true;
      cleanupVideoTemp();
      sendJson(
        req,
        res,
        413,
        false,
        isVideoUploadRoute
          ? 'Video upload exceeds maximum 250 MB size limit.'
          : isNoteUploadRoute
            ? 'Document upload exceeds maximum 25 MB size limit.'
            : 'Request payload exceeds maximum 1 MB limit.'
      );
      req.destroy();
      return;
    }
    if (videoWriteStream) {
      if (!videoWriteStream.write(chunk)) {
        req.pause();
        videoWriteStream.once('drain', () => {
          if (!aborted) req.resume();
        });
      }
    } else {
      chunks.push(chunk);
    }
  });

  req.on('end', async () => {
    if (aborted) {
      cleanupVideoTemp();
      return;
    }
    if (videoWriteStream) {
      await new Promise((resolve) => videoWriteStream.end(resolve));
      videoWriteStream = null;
    }
    const rawBuffer = (!isVideoUploadRoute && chunks.length > 0) ? Buffer.concat(chunks) : Buffer.alloc(0);
    let parsedBody = {};
    if (rawBuffer.length > 0 && !isVideoUploadRoute && !isNoteUploadRoute && !isMultipartRequest) {
      const raw = rawBuffer.toString('utf8').trim();
      if (raw) {
        try {
          parsedBody = JSON.parse(raw);
        } catch (e) {
          return sendJson(req, res, 400, false, 'Invalid JSON request body.');
        }
      }
    }

    try {
      // =======================================================================
      // 0. ROOT GATEWAY & HEALTH READINESS PROBE
      // =======================================================================
      if ((pathname === '/' || pathname === '') && req.method === 'GET') {
        return sendJson(req, res, 200, true, 'DIGIFOX NEO TECHNOLOGIES API Gateway is online', {
          service: 'DIGIFOX NEO TECHNOLOGIES API Gateway',
          status: 'UP',
          healthEndpoint: '/api/v1/health'
        });
      }

      if (pathname === '/api/v1/health' && req.method === 'GET') {
        return sendJson(req, res, 200, true, 'API gateway healthy', {
          status: 'UP'
        });
      }

      if (pathname === '/api/v1/ready' && req.method === 'GET') {
        if (isShuttingDown) {
          return sendJson(req, res, 503, false, 'Service is shutting down', { status: 'NOT_READY' });
        }
        try {
          stateDb.prepare('SELECT 1 AS ok').get();
          return sendJson(req, res, 200, true, 'API gateway ready', { status: 'READY' });
        } catch (dbErr) {
          logger.error('readiness_check_failed', { requestId: req.requestId, err: dbErr });
          return sendJson(req, res, 503, false, 'Database readiness check failed', { status: 'NOT_READY' });
        }
      }

      // =======================================================================
      // 1. AUTHENTICATION, ROLE AUTHORIZATION & SELF PROFILE
      // =======================================================================
      if (pathname === '/api/v1/auth/login' && req.method === 'POST') {
        if (isRateLimited(req, 'login', 40, 60000)) {
          return sendJson(req, res, 429, false, 'Too many login attempts. Please wait a minute and try again.');
        }

        const email = (parsedBody.email || '').trim().toLowerCase();
        const password = parsedBody.password || '';
        const expectedRole = (parsedBody.expectedRole || '').trim().toUpperCase();
        const trustDeviceRequested = parsedBody.trustDevice !== false;

        if (!email || !password) {
          return sendJson(req, res, 400, false, 'Email and password are required.');
        }

        const user = findUserByEmail(email);
        if (!user || !(await runBoundedAuthScrypt(() => verifyPasswordAsync(password, user.passwordHash)))) {
          recordSecurityEvent('LOGIN_FAILED', user || email, req, 'Invalid credentials');
          recordAudit('LOGIN_FAILED', { email, role: 'PUBLIC' }, 'Invalid credentials', req);
          return sendJson(req, res, 401, false, 'Invalid email address or password.');
        }

        if (user.status === 'SUSPENDED') {
          recordSecurityEvent('LOGIN_BLOCKED_SUSPENDED', user, req, 'Suspended user login attempt');
          return sendJson(req, res, 403, false, `Account access restricted (Status: ${user.status}). Contact Corporate Admin.`);
        }

        if (expectedRole && user.role !== expectedRole) {
          const portalLabels = {
            ROLE_STUDENT: 'Student Intern Portal',
            ROLE_TEACHER: 'Academic Teacher Console',
            ROLE_EVALUATOR: 'Academic Evaluator Console',
            ROLE_ADMIN: 'Corporate Admin Console'
          };
          return sendJson(
            req,
            res,
            403,
            false,
            `Role authorization denied: Your account is registered under ${user.role} (${portalLabels[user.role] || user.role}) and cannot authenticate into ${portalLabels[expectedRole] || expectedRole}. Please select the matching portal role.`
          );
        }

        const otpPolicy = evaluateLoginOtpRequirement(user, req);
        if (otpPolicy.blocked) {
          recordSecurityEvent('BRUTE_FORCE_LOCKOUT', user, req, 'Exceeded failed login attempt threshold');
          recordAudit('BRUTE_FORCE_LOCKOUT', user, 'Login temporarily throttled due to excessive failed attempts', req);
          return sendJson(req, res, 429, false, 'Too many failed sign-in attempts detected. Please wait 15 minutes or recover your password.');
        }

        if (otpPolicy.required) {
          const otpTicket = createOtpRecord(user.email, otpPolicy.purpose, false);
          const challengeToken = signLoginChallengeToken(user, otpPolicy.purpose, otpPolicy.reason);
          const ip = extractClientIp(req);
          const ua = extractUserAgent(req);

          recordSecurityEvent('LOGIN_OTP_CHALLENGE', user, req, `Purpose=${otpPolicy.purpose}, Reason=${otpPolicy.reason}`);
          recordAudit('LOGIN_OTP_CHALLENGE', user, `Dispatched ${otpPolicy.purpose} OTP (${otpPolicy.reason})`, req);

          const mailPromise =
            otpPolicy.purpose === 'ACCOUNT_VERIFY'
              ? sendAccountVerificationOtpEmail({
                name: user.name,
                email: user.email,
                role: user.role,
                otp: otpTicket.otp,
                expiresInMinutes: 10,
                organizationOrCollege: user.organizationOrCollege
              })
              : sendLoginChallengeOtpEmail({
                name: user.name,
                email: user.email,
                role: user.role,
                otp: otpTicket.otp,
                expiresInMinutes: 10,
                reason: otpPolicy.reason,
                ipAddress: ip,
                deviceLabel: ua
              });

          const msgByReason = {
            FIRST_LOGIN_VERIFY: `First-login security check: Enter the 6-digit verification OTP sent to ${user.email} to proceed to mandatory password setup and activation.`,
            ACCOUNT_VERIFY: `Account email verification pending. Enter the 6-digit OTP sent to ${user.email}.`,
            REVOKED_DEVICE: `This device trust was revoked. Enter the 6-digit verification OTP sent to ${user.email} to re-verify.`,
            SUSPICIOUS_ACTIVITY: `Unusual sign-in activity detected. Enter the 6-digit security OTP sent to ${user.email}.`,
            NEW_DEVICE: `New device detected. Enter the 6-digit verification OTP sent to ${user.email} to trust this device.`
          };

          mailPromise.then((mailRes) => {
            return sendJson(
              req,
              res,
              403,
              false,
              mailRes.sent
                ? msgByReason[otpPolicy.reason] || msgByReason.NEW_DEVICE
                : `Verification OTP required (${otpPolicy.reason}), but the email service is temporarily unavailable. Please try again shortly.`,
              {
                requiresOtpVerification: true,
                otpPurpose: otpPolicy.purpose,
                reason: otpPolicy.reason,
                requiresPasswordChangeAfterOtp: Boolean(user.mustChangePassword),
                challengeToken,
                email: user.email,
                role: user.role,
                emailDispatched: Boolean(mailRes.sent),
                expiresInSeconds: otpTicket.expiresInSeconds,
                resendAfterSeconds: otpTicket.resendAfterSeconds
              }
            );
          });
          return;
        }

        if (user.status === 'PENDING_ACTIVATION' && user.mustChangePassword) {
          const sessionId = createAuthSession(user, req);
          const safe = sanitizeUser(user);
          recordSecurityEvent('LOGIN_PENDING_ACTIVATION', user, req, 'Authenticated for mandatory password change');
          return sendJson(req, res, 200, true, 'First-login password setup required before accessing dashboard.', {
            token: signJwtToken(user, sessionId),
            sessionId,
            type: 'Bearer',
            ...safe
          });
        }

        if (user.status !== 'ACTIVE') {
          return sendJson(req, res, 403, false, `Account access restricted (Status: ${user.status}). Contact Corporate Admin.`);
        }

        const sessionId = createAuthSession(user, req);
        const jwtToken = signJwtToken(user, sessionId);
        const cookies = [...buildSessionAuthCookies(jwtToken, req)];
        if (trustDeviceRequested && otpPolicy.deviceCheck?.status !== 'VALID') {
          const { rawToken } = issueTrustedDevice(user, req);
          const setCookies = buildTrustedDeviceCookieHeader(rawToken, req, user.id);
          cookies.push(...(Array.isArray(setCookies) ? setCookies : [setCookies]));
        }

        recordSecurityEvent('LOGIN_SUCCESS', user, req, `Reason=${otpPolicy.reason}`);
        recordAudit('LOGIN_SUCCESS', user, `Authenticated via JWT (${otpPolicy.reason})`, req);
        const safe = sanitizeUser(user);
        return sendJson(
          req,
          res,
          200,
          true,
          'Authentication and role authorization successful',
          {
            token: jwtToken,
            sessionId,
            type: 'Bearer',
            trustedDeviceActive: true,
            ...safe
          },
          { cookies }
        );
      }

      // =======================================================================
      // 2. PUBLIC CATALOG, VERIFICATION, MOUS & COMMERCIAL ENQUIRIES
      // =======================================================================
      if (pathname === '/api/v1/internships/catalog' && req.method === 'GET') {
        const courseMap = new Map(internships.map((c) => [c.id, c]));
        const activeCourses = internships
          .filter((c) => c.isActive !== false)
          .map((c) => {
            const prereqIds = Array.isArray(c.prerequisiteCourseIds) ? c.prerequisiteCourseIds : [];
            const nextIds = Array.isArray(c.nextCourseIds) ? c.nextCourseIds : [];
            const prereqTracks = prereqIds.map((pid) => courseMap.get(pid)).filter(Boolean).map((p) => ({
              id: p.id, curriculumCode: p.curriculumCode, title: p.title, technology: p.technology
            }));
            const nextTracks = nextIds.map((nid) => courseMap.get(nid)).filter(Boolean).map((n) => ({
              id: n.id, curriculumCode: n.curriculumCode, title: n.title, technology: n.technology
            }));
            return {
              ...c,
              interconnection: {
                prerequisiteTracks: prereqTracks,
                nextTracks,
                linkedService: c.linkedServiceId
                  ? { id: c.linkedServiceId, title: c.linkedServiceTitle || c.linkedServiceId }
                  : null
              }
            };
          });
        return sendCachedJson(req, res, 'Active programs & interconnections fetched', activeCourses, 60);
      }

      if (pathname.startsWith('/api/v1/certificates/verify/') && req.method === 'GET') {
        const query = decodeURIComponent(pathname.replace('/api/v1/certificates/verify/', '')).trim();
        const qLower = query.toLowerCase();
        const cert = query
          ? certificates.find(
            (c) =>
              (c.certificateId || '').toLowerCase() === qLower ||
              (c.uniqueHash || '').toLowerCase() === qLower
          )
          : null;
        if (cert) {
          return sendJson(req, res, 200, true, 'Certificate authenticity verified from DIGIFOX database', {
            certificateId: cert.certificateId,
            studentName: cert.studentName,
            internshipTitle: cert.internshipTitle,
            collegeName: cert.collegeName,
            duration: cert.duration,
            issuedAt: cert.issuedAt,
            uniqueHash: cert.uniqueHash,
            isRevoked: Boolean(cert.isRevoked),
            revokedAt: cert.revokedAt || null,
            revocationReason: cert.revocationReason || null,
            verified: !cert.isRevoked
          });
        }
        return sendJson(req, res, 404, false, `No verifiable certificate record found for: ${query}`);
      }

      if (pathname === '/api/v1/partnerships/mous' && req.method === 'GET') {
        return sendCachedJson(req, res, 'Institutional MOUs retrieved', collegeMous, 60);
      }

      if (pathname === '/api/v1/company/info' && req.method === 'GET') {
        return sendCachedJson(req, res, 'Company info', {
          companyName: 'DIGIFOX NEO TECHNOLOGIES',
          registrationId: 'UDYAM-AP-10-0153227',
          cin: 'UDYAM-AP-10-0153227',
          gstNumber: '29AAFCD1234F1Z8',
          officeAddress: 'Sreemitra Heights, Block 1, RRV Puram, 530029, India',
          officialEmail: 'digifoxneotech@gmail.com',
          phone: '7780376984, 8919254335',
          entityStatus: 'ACTIVE_ENTERPRISE',
          industryDomain: 'Information Technology & Software Services'
        }, 60);
      }

      if (pathname === '/api/v1/company/services' && req.method === 'GET') {
        return sendCachedJson(req, res, 'Services retrieved', COMMERCIAL_SERVICES, 60);
      }

      // =======================================================================
      // 3. STUDENT PORTAL & AUTH PROFILE
      // =======================================================================
      if (pathname === '/api/v1/auth/me' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Authenticated user profile', sanitizeUser(currentUser));
      }

      if (pathname === '/api/v1/auth/change-password' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;

        const currentPassword = parsedBody.currentPassword || '';
        const newPassword = parsedBody.newPassword || '';
        const confirmPassword = parsedBody.confirmPassword || '';

        if (!currentPassword || !(await runBoundedAuthScrypt(() => verifyPasswordAsync(currentPassword, currentUser.passwordHash)))) {
          return sendJson(req, res, 400, false, 'Current password is incorrect. Please check and try again.');
        }
        const pwdErr = validateStrongPassword(newPassword);
        if (pwdErr) {
          return sendJson(req, res, 400, false, pwdErr);
        }
        if (newPassword === currentPassword) {
          return sendJson(req, res, 400, false, 'Please choose a new password different from your temporary password.');
        }
        if (newPassword !== confirmPassword) {
          return sendJson(req, res, 400, false, 'New password and Confirm Password do not match.');
        }

        const wasActivationPending = Boolean(currentUser.mustChangePassword) || currentUser.status !== 'ACTIVE';
        currentUser.passwordHash = await runBoundedAuthScrypt(() => hashPasswordAsync(newPassword));
        currentUser.mustChangePassword = false;
        currentUser.firstLoginOtpPending = false;
        currentUser.status = 'ACTIVE';
        currentUser.emailVerified = true;
        currentUser.verifiedAt = currentUser.verifiedAt || new Date().toISOString();
        currentUser.activatedAt = currentUser.activatedAt || new Date().toISOString();
        currentUser.passwordUpdatedByUser = true;
        currentUser.passwordUpdatedAt = new Date().toISOString();
        persistCustomUsers(users);

        // Revoke prior temporary/old sessions and issue fresh active session + 30-day trusted device cookie
        revokeUserSessions(currentUser.id, 'PASSWORD_CHANGED');
        const sessionId = createAuthSession(currentUser, req);
        const jwtToken = signJwtToken(currentUser, sessionId);
        const { rawToken } = issueTrustedDevice(currentUser, req);
        const setCookies = buildTrustedDeviceCookieHeader(rawToken, req, currentUser.id);
        const cookies = [
          ...buildSessionAuthCookies(jwtToken, req),
          ...(Array.isArray(setCookies) ? setCookies : [setCookies])
        ];

        recordSecurityEvent(
          wasActivationPending ? 'ACCOUNT_ACTIVATED_PASSWORD_CHANGED' : 'PASSWORD_CHANGED',
          currentUser,
          req,
          'Permanent password set and prior sessions rotated'
        );
        recordAudit(
          wasActivationPending ? 'ACCOUNT_ACTIVATED_PASSWORD_CHANGED' : 'FIRST_LOGIN_PASSWORD_UPDATED',
          currentUser,
          'User changed temporary password to permanent password and activated portal access',
          req
        );
        void queueMailAsync({
          to: currentUser.email,
          subject: 'DIGIFOX NEO — Password Updated & Account Active',
          text: `Hello ${currentUser.name},\n\nYour password has been updated and your ${currentUser.role} portal access is now active.\n\nDIGIFOX NEO TECHNOLOGIES`,
          html: `<p>Hello <strong>${currentUser.name}</strong>,</p><p>Your permanent password has been saved and your DIGIFOX NEO portal access is now active.</p>`
        });
        void sendPasswordResetSuccessEmail({ name: currentUser.name, email: currentUser.email, role: currentUser.role });

        return sendJson(
          req,
          res,
          200,
          true,
          'Password updated and account activated! Portal dashboard unlocked.',
          {
            token: jwtToken,
            sessionId,
            type: 'Bearer',
            ...sanitizeUser(currentUser)
          },
          { cookies }
        );
      }

      if (pathname === '/api/v1/auth/me/export' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        const myEnrollments = enrollments.filter((e) => e.user?.id === currentUser.id);
        const myEnrollmentIds = new Set(myEnrollments.map((e) => e.id));
        const myLogs = dailyLogs.filter((l) => myEnrollmentIds.has(l.enrollmentId));
        const myAttendance = attendanceRecords.filter((a) => a.userId === currentUser.id);
        const myCertificates = certificates.filter((c) => c.userId === currentUser.id);
        const myGrievances = grievances.filter((g) => g.userId === currentUser.id);
        recordAudit('DPDP_DATA_EXPORT', currentUser, 'User exported personal & academic records', req);
        return sendJson(req, res, 200, true, 'Personal data export generated', {
          exportedAt: new Date().toISOString(),
          profile: sanitizeUser(currentUser),
          consentAcceptedAt: currentUser.consentAcceptedAt || null,
          privacyPolicyVersion: currentUser.privacyPolicyVersion || null,
          enrollments: myEnrollments,
          dailyLogs: myLogs,
          attendanceRecords: myAttendance,
          certificates: myCertificates,
          grievances: myGrievances
        });
      }

      if (pathname === '/api/v1/auth/me/erasure-request' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        const reason = String(parsedBody.reason || 'Requesting personal data review/erasure under DPDP Act, 2023.').trim();
        const maxTicketId = grievances.reduce((max, g) => Math.max(max, g.id || 0), 0);
        const ticketId = maxTicketId + 1;
        const ticketCode = `DFX-DPDP-${String(ticketId).padStart(4, '0')}`;
        const erasureTicket = {
          id: ticketId,
          ticketCode,
          userId: currentUser.id,
          studentName: currentUser.name,
          requesterEmail: currentUser.email,
          category: 'PRIVACY_ERASURE',
          subject: 'DPDP Personal Data Erasure / Correction Request',
          description: reason,
          priority: 'HIGH',
          status: 'SUBMITTED',
          adminResponse: null,
          createdAt: new Date().toISOString()
        };
        grievances.push(erasureTicket);
        saveSqliteCollection('grievances', grievances);
        recordAudit('DPDP_ERASURE_REQUESTED', currentUser, `${ticketCode}: ${reason.slice(0, 120)}`, req);
        return sendJson(req, res, 201, true, `Privacy request recorded (${ticketCode}) for Grievance Officer review.`, erasureTicket);
      }

      if (pathname === '/api/v1/auth/me' && req.method === 'PUT') {
        const currentUser = requireAuth(req, res);
        if (!currentUser) return;
        if (parsedBody.name && parsedBody.name.trim().length >= 2) {
          currentUser.name = parsedBody.name.trim();
        }
        if (parsedBody.phone !== undefined) {
          const cleanPhone = String(parsedBody.phone).trim();
          if (cleanPhone && !isValidTenDigitPhone(cleanPhone)) {
            return sendJson(req, res, 400, false, 'Phone number must be exactly 10 digits (0-9 only).');
          }
          currentUser.phone = cleanPhone;
        }
        if (parsedBody.organizationOrCollege !== undefined) {
          currentUser.organizationOrCollege = String(parsedBody.organizationOrCollege).trim();
        }
        if (parsedBody.enrollmentNumber !== undefined) {
          currentUser.enrollmentNumber = String(parsedBody.enrollmentNumber).trim().toUpperCase();
        }
        persistCustomUsers(users);
        // Keep snapshot synced in enrollments
        enrollments.forEach(enr => {
          if (enr.user?.id === currentUser.id) {
            enr.user = sanitizeUser(currentUser);
          }
        });
        return sendJson(req, res, 200, true, 'Profile updated successfully', sanitizeUser(currentUser));
      }

      if ((pathname === '/api/v1/auth/register/student' || pathname === '/api/v1/auth/register') && req.method === 'POST') {
        if (isRateLimited(req, 'register', 15, 60000)) {
          return sendJson(req, res, 429, false, 'Too many registration requests. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        const name = (parsedBody.name || '').trim();
        const passwordRaw = parsedBody.passwordHash || parsedBody.password || '';
        const requestedRole = (parsedBody.role || 'ROLE_STUDENT').trim().toUpperCase();

        if (requestedRole !== 'ROLE_STUDENT') {
          recordAudit('PRIVILEGE_ESCALATION_BLOCKED', { email: email || 'anonymous', role: 'PUBLIC' }, `Blocked self-registration as ${requestedRole}`, req);
          return sendJson(req, res, 403, false, 'Public self-registration is restricted to Student Intern accounts. Privileged roles must be provisioned by a Corporate Administrator.');
        }

        const rawPhone = (parsedBody.phone || '').trim();
        if (!name || !isValidStandardEmail(email) || !passwordRaw || passwordRaw.length < 8) {
          return sendJson(req, res, 400, false, 'Valid full name, standard email address, and minimum 8-character password are required.');
        }
        if (rawPhone && !isValidTenDigitPhone(rawPhone)) {
          return sendJson(req, res, 400, false, 'Phone number must be exactly 10 digits (0-9 only).');
        }
        if (parsedBody.consentAccepted === false || parsedBody.consentAccepted === 'false') {
          return sendJson(req, res, 400, false, 'Privacy and DPDP data-processing consent is required to create an account.');
        }

        let targetUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (targetUser && targetUser.status !== 'PENDING_VERIFICATION') {
          return sendJson(req, res, 400, false, 'An account with this email is already registered and verified.');
        }

        if (targetUser && targetUser.status === 'PENDING_VERIFICATION') {
          targetUser.name = name;
          targetUser.passwordHash = await runBoundedAuthScrypt(() => hashPasswordAsync(passwordRaw));
          targetUser.role = requestedRole;
          targetUser.phone = (parsedBody.phone || '').trim();
          targetUser.organizationOrCollege = (parsedBody.organizationOrCollege || '').trim();
          targetUser.enrollmentNumber = (parsedBody.enrollmentNumber || '').trim();
          targetUser.consentAcceptedAt = new Date().toISOString();
          targetUser.privacyPolicyVersion = String(parsedBody.privacyPolicyVersion || '2026-12');
        } else {
          const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
          targetUser = {
            id: maxId + 1,
            name,
            email,
            passwordHash: await runBoundedAuthScrypt(() => hashPasswordAsync(passwordRaw)),
            role: requestedRole,
            status: 'PENDING_VERIFICATION',
            emailVerified: false,
            consentAcceptedAt: new Date().toISOString(),
            privacyPolicyVersion: String(parsedBody.privacyPolicyVersion || '2026-12'),
            phone: (parsedBody.phone || '').trim(),
            organizationOrCollege: (parsedBody.organizationOrCollege || '').trim(),
            enrollmentNumber: (parsedBody.enrollmentNumber || '').trim(),
            designation: '',
            qualification: '',
            departmentName: '',
            experienceYears: 0,
            bio: (parsedBody.bio || '').trim(),
            assignedCourseIds: []
          };
          users.push(targetUser);
        }

        persistCustomUsers(users);
        queueMailAsync(() => sendAdminStudentRegisteredEmail(targetUser));
        const otpTicket = createOtpRecord(targetUser.email, 'ACCOUNT_VERIFY', false);
        sendAccountVerificationOtpEmail({
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
          otp: otpTicket.otp,
          expiresInMinutes: 10,
          organizationOrCollege: targetUser.organizationOrCollege
        }).then(mailRes => {
          if (!mailRes.sent) {
            return sendJson(
              req,
              res,
              502,
              false,
              'Account created, but the verification email could not be delivered right now. Please click Resend OTP shortly.',
              {
                email: targetUser.email,
                role: targetUser.role,
                requiresOtpVerification: true,
                emailDispatched: false
              }
            );
          }
          return sendJson(req, res, 201, true, `Verification OTP sent to ${targetUser.email}. Enter the 6-digit code to activate your account.`, {
            email: targetUser.email,
            name: targetUser.name,
            role: targetUser.role,
            requiresOtpVerification: true,
            emailDispatched: true,
            expiresInSeconds: otpTicket.expiresInSeconds,
            resendAfterSeconds: otpTicket.resendAfterSeconds
          });
        });
        return;
      }

      if ((pathname === '/api/v1/auth/verify-otp' || pathname === '/api/v1/auth/verify-login-otp') && req.method === 'POST') {
        if (isRateLimited(req, 'verify-otp', 20, 60000)) {
          return sendJson(req, res, 429, false, 'Too many OTP verification attempts. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        const otp = (parsedBody.otp || '').trim();
        const purpose = (parsedBody.purpose || (pathname.endsWith('/verify-login-otp') ? 'LOGIN_OTP' : 'ACCOUNT_VERIFY')).trim().toUpperCase();
        const challengeToken = parsedBody.challengeToken || '';
        const trustDeviceRequested = parsedBody.trustDevice !== false;

        if (!email || !otp) {
          return sendJson(req, res, 400, false, 'Email address and 6-digit OTP are required.');
        }
        if (!['ACCOUNT_VERIFY', 'FIRST_LOGIN_VERIFY', 'LOGIN_OTP'].includes(purpose)) {
          return sendJson(req, res, 400, false, 'Unsupported OTP verification purpose.');
        }

        const user = findUserByEmail(email);
        if (!user) {
          return sendJson(req, res, 404, false, 'No account found for this email address.');
        }
        if (user.status === 'SUSPENDED') {
          return sendJson(req, res, 403, false, 'Account is currently suspended. Contact Corporate Admin.');
        }

        if (purpose !== 'ACCOUNT_VERIFY') {
          const challenge = verifyLoginChallengeToken(challengeToken, user.email, purpose);
          if (!challenge) {
            return sendJson(req, res, 401, false, 'Verification session expired or invalid. Please sign in again.');
          }
        } else if (user.status === 'ACTIVE' && !challengeToken) {
          return sendJson(req, res, 200, true, 'Account email is already verified. You can sign in.', sanitizeUser(user));
        }

        const check = verifyOtpRecord(user.email, purpose, otp);
        if (!check.ok) {
          recordSecurityEvent('OTP_FAILED', user, req, `Purpose=${purpose}: ${check.message}`);
          return sendJson(req, res, check.status, false, check.message);
        }

        if (purpose === 'FIRST_LOGIN_VERIFY') {
          user.emailVerified = true;
          user.firstLoginOtpPending = false;
          user.verifiedAt = user.verifiedAt || new Date().toISOString();
          user.mustChangePassword = true;
          user.status = 'PENDING_ACTIVATION';
          persistCustomUsers(users);
        } else if (purpose === 'ACCOUNT_VERIFY') {
          user.status = 'ACTIVE';
          user.emailVerified = true;
          user.verifiedAt = new Date().toISOString();
          persistCustomUsers(users);
          void sendAccountActivatedEmail({
            name: user.name,
            email: user.email,
            role: user.role,
            organizationOrCollege: user.organizationOrCollege
          });
        }

        const sessionId = createAuthSession(user, req);
        const jwtToken = signJwtToken(user, sessionId);
        const cookies = [...buildSessionAuthCookies(jwtToken, req)];
        if (trustDeviceRequested) {
          const { rawToken } = issueTrustedDevice(user, req);
          const setCookies = buildTrustedDeviceCookieHeader(rawToken, req, user.id);
          cookies.push(...(Array.isArray(setCookies) ? setCookies : [setCookies]));
        }

        recordSecurityEvent('OTP_VERIFIED_SESSION_ISSUED', user, req, `Purpose=${purpose}, TrustedDevice=${trustDeviceRequested}`);
        recordAudit('OTP_VERIFIED', user, `Verified ${purpose} OTP`, req);

        return sendJson(
          req,
          res,
          200,
          true,
          purpose === 'FIRST_LOGIN_VERIFY'
            ? 'First-login OTP verified! Set your permanent password to activate your dashboard.'
            : 'Email OTP verified successfully!',
          {
            token: jwtToken,
            sessionId,
            type: 'Bearer',
            trustedDeviceActive: trustDeviceRequested,
            ...sanitizeUser(user)
          },
          { cookies }
        );
      }

      if (pathname === '/api/v1/auth/logout' && req.method === 'POST') {
        const currentUser = getCurrentUser(req, null, { allowPendingPasswordChange: true });
        const cookies = [...buildClearSessionAuthCookies(req)];
        if (req.authSessionId) {
          revokeAuthSession(req.authSessionId, 'USER_LOGOUT');
        }
        if (parsedBody.revokeDevice === true) {
          const reqCookies = parseCookies(req);
          const userCookieKey = currentUser ? `${TRUSTED_DEVICE_COOKIE}_${currentUser.id}` : null;
          const tok = (userCookieKey && reqCookies[userCookieKey]) || reqCookies[TRUSTED_DEVICE_COOKIE];
          if (tok) {
            try {
              authStmts.revokeTrustedDevice.run('USER_LOGOUT_REVOKE_DEVICE', sha256Hex(tok));
            } catch (e) { }
          }
          const clearHeaders = buildClearTrustedDeviceCookieHeader(req, currentUser?.id || null);
          cookies.push(...(Array.isArray(clearHeaders) ? clearHeaders : [clearHeaders]));
        }
        if (currentUser) {
          recordSecurityEvent('LOGOUT', currentUser, req, parsedBody.revokeDevice ? 'Logged out & revoked device' : 'Logged out');
          recordAudit('LOGOUT', currentUser, 'Session terminated via /auth/logout', req);
        }
        return sendJson(req, res, 200, true, 'Signed out securely.', null, cookies.length > 0 ? { cookies } : {});
      }

      if (pathname === '/api/v1/auth/sessions' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        const sessions = authStmts.listUserSessions.all(currentUser.id).map((s) => ({
          sessionId: s.session_id,
          current: s.session_id === req.authSessionId,
          ipAddress: s.ip_address,
          userAgent: s.user_agent,
          isRevoked: Boolean(s.is_revoked),
          revokedReason: s.revoked_reason,
          createdAt: new Date(s.created_at).toISOString(),
          lastSeenAt: new Date(s.last_seen_at).toISOString(),
          expiresAt: new Date(s.expires_at).toISOString()
        }));
        const devices = authStmts.listUserTrustedDevices.all(currentUser.id).map((d) => ({
          deviceId: d.device_id,
          ipAddress: d.ip_address,
          userAgent: d.user_agent,
          isRevoked: Boolean(d.is_revoked),
          revokedReason: d.revoked_reason,
          createdAt: new Date(d.created_at).toISOString(),
          lastUsedAt: new Date(d.last_used_at).toISOString(),
          expiresAt: new Date(d.expires_at).toISOString()
        }));
        return sendJson(req, res, 200, true, 'Active sessions and trusted devices retrieved', { sessions, devices });
      }

      if (pathname === '/api/v1/auth/sessions/revoke-all' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        revokeUserSessions(currentUser.id, 'USER_REVOKED_ALL');
        revokeUserTrustedDevices(currentUser.id, 'USER_REVOKED_ALL');
        recordSecurityEvent('SESSIONS_AND_DEVICES_REVOKED', currentUser, req, 'User revoked all sessions and trusted devices');
        recordAudit('SESSIONS_REVOKED', currentUser, 'Revoked all active sessions and trusted devices', req);
        const clearAll = buildClearTrustedDeviceCookieHeader(req, currentUser.id);
        return sendJson(
          req,
          res,
          200,
          true,
          'All active sessions and trusted devices revoked. Re-authentication with OTP will be required.',
          null,
          { cookies: [...buildClearSessionAuthCookies(req), ...(Array.isArray(clearAll) ? clearAll : [clearAll])] }
        );
      }

      if (pathname === '/api/v1/auth/devices/revoke' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, [], { allowPendingPasswordChange: true });
        if (!currentUser) return;
        const deviceId = String(parsedBody.deviceId || '').trim();
        const cookies = [];
        if (deviceId) {
          authStmts.revokeTrustedDevicePrefix.run('USER_REVOKED_DEVICE', currentUser.id, `${deviceId}%`);
        } else {
          const reqCookies = parseCookies(req);
          const tok = reqCookies[`${TRUSTED_DEVICE_COOKIE}_${currentUser.id}`] || reqCookies[TRUSTED_DEVICE_COOKIE];
          if (tok) {
            authStmts.revokeTrustedDevice.run('USER_REVOKED_DEVICE', sha256Hex(tok));
          }
          const clearHeaders = buildClearTrustedDeviceCookieHeader(req, currentUser.id);
          cookies.push(...(Array.isArray(clearHeaders) ? clearHeaders : [clearHeaders]));
        }
        recordSecurityEvent('TRUSTED_DEVICE_REVOKED', currentUser, req, deviceId ? `Device=${deviceId}` : 'Current device revoked');
        recordAudit('TRUSTED_DEVICE_REVOKED', currentUser, 'Revoked trusted device cookie', req);
        return sendJson(req, res, 200, true, 'Trusted device revoked. OTP will be required on next sign-in.', null, cookies.length > 0 ? { cookies } : {});
      }

      if (pathname === '/api/v1/auth/resend-otp' && req.method === 'POST') {
        if (isRateLimited(req, 'resend-otp', 10, 60000)) {
          return sendJson(req, res, 429, false, 'Too many OTP resend requests. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        const purpose = (parsedBody.purpose || 'ACCOUNT_VERIFY').trim().toUpperCase();
        if (!email || !['ACCOUNT_VERIFY', 'PASSWORD_RESET', 'FIRST_LOGIN_VERIFY', 'LOGIN_OTP'].includes(purpose)) {
          return sendJson(req, res, 400, false, 'Valid email and OTP purpose are required.');
        }
        const user = findUserByEmail(email);
        if (!user) {
          return sendJson(req, res, 404, false, 'No registered account found for this email address.');
        }
        if (purpose === 'ACCOUNT_VERIFY' && user.status === 'ACTIVE') {
          return sendJson(req, res, 400, false, 'This account is already verified and active.');
        }
        if (user.status === 'SUSPENDED') {
          return sendJson(req, res, 403, false, 'Account is currently suspended. Contact administrator.');
        }

        const otpTicket = createOtpRecord(user.email, purpose, true);
        if (otpTicket.cooldown) {
          return sendJson(req, res, 429, false, `Please wait ${otpTicket.waitSeconds}s before requesting another OTP.`);
        }

        const senderPromise =
          purpose === 'PASSWORD_RESET'
            ? sendPasswordResetOtpEmail({ name: user.name, email: user.email, role: user.role, otp: otpTicket.otp, expiresInMinutes: 10 })
            : purpose === 'FIRST_LOGIN_VERIFY' || purpose === 'LOGIN_OTP'
              ? sendLoginChallengeOtpEmail({
                name: user.name,
                email: user.email,
                role: user.role,
                otp: otpTicket.otp,
                expiresInMinutes: 10,
                reason: purpose === 'FIRST_LOGIN_VERIFY' ? 'FIRST_LOGIN_VERIFY' : 'NEW_DEVICE',
                ipAddress: extractClientIp(req),
                deviceLabel: extractUserAgent(req)
              })
              : sendAccountVerificationOtpEmail({ name: user.name, email: user.email, role: user.role, otp: otpTicket.otp, expiresInMinutes: 10, organizationOrCollege: user.organizationOrCollege });

        senderPromise.then(mailRes => {
          if (!mailRes.sent) {
            return sendJson(req, res, 502, false, 'Unable to deliver verification OTP right now. Email service is temporarily unavailable.', { emailDispatched: false });
          }
          return sendJson(req, res, 200, true, `A fresh 6-digit OTP has been sent to ${user.email}.`, {
            email: user.email,
            purpose,
            emailDispatched: true,
            expiresInSeconds: otpTicket.expiresInSeconds,
            resendAfterSeconds: otpTicket.resendAfterSeconds
          });
        });
        return;
      }

      if (pathname === '/api/v1/auth/forgot-password/initiate' && req.method === 'POST') {
        if (isRateLimited(req, 'forgot-init', 10, 60000)) {
          return sendJson(req, res, 429, false, 'Too many password reset requests. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        if (!email || !email.includes('@')) {
          return sendJson(req, res, 400, false, 'Please enter a valid registered email address.');
        }
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
          return sendJson(req, res, 404, false, `No registered account exists for ${email}. Check your email or register a new account.`);
        }
        if (user.status === 'SUSPENDED') {
          return sendJson(req, res, 403, false, 'This account is suspended. Please contact Corporate Admin for recovery.');
        }

        const otpTicket = createOtpRecord(user.email, 'PASSWORD_RESET', false);
        sendPasswordResetOtpEmail({
          name: user.name,
          email: user.email,
          role: user.role,
          otp: otpTicket.otp,
          expiresInMinutes: 10
        }).then(mailRes => {
          if (!mailRes.sent) {
            return sendJson(req, res, 502, false, 'Account verified, but the password reset email could not be delivered right now. Please try again shortly.', {
              exists: true,
              email: user.email,
              emailDispatched: false
            });
          }
          const safe = sanitizeUser(user);
          return sendJson(req, res, 200, true, `Account confirmed. A 6-digit password reset OTP has been sent to ${user.email}.`, {
            exists: true,
            email: user.email,
            name: user.name,
            role: user.role,
            roleTitle: safe.roleTitle,
            emailDispatched: true,
            expiresInSeconds: otpTicket.expiresInSeconds,
            resendAfterSeconds: otpTicket.resendAfterSeconds
          });
        });
        return;
      }

      if (pathname === '/api/v1/auth/forgot-password/verify-otp' && req.method === 'POST') {
        if (isRateLimited(req, 'forgot-verify', 15, 60000)) {
          return sendJson(req, res, 429, false, 'Too many OTP verification attempts. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        const otp = (parsedBody.otp || '').trim();
        if (!email || !otp) {
          return sendJson(req, res, 400, false, 'Email address and 6-digit OTP are required.');
        }
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
          return sendJson(req, res, 404, false, 'Account not found.');
        }
        const check = verifyOtpRecord(user.email, 'PASSWORD_RESET', otp);
        if (!check.ok) {
          return sendJson(req, res, check.status, false, check.message);
        }

        const resetToken = signPasswordResetToken(user.email);
        return sendJson(req, res, 200, true, 'OTP verified. You may now create your new password.', {
          verified: true,
          resetToken,
          email: user.email,
          role: user.role
        });
      }

      if (pathname === '/api/v1/auth/forgot-password/reset' && req.method === 'POST') {
        if (isRateLimited(req, 'forgot-reset', 10, 60000)) {
          return sendJson(req, res, 429, false, 'Too many password reset attempts. Please wait a minute and try again.');
        }
        const email = (parsedBody.email || '').trim();
        const resetToken = parsedBody.resetToken || '';
        const newPassword = parsedBody.newPassword || '';
        const confirmPassword = parsedBody.confirmPassword || '';

        if (!email || !resetToken) {
          return sendJson(req, res, 400, false, 'Email and verified reset session token are required.');
        }
        const pwdErr = validateStrongPassword(newPassword);
        if (pwdErr) {
          return sendJson(req, res, 400, false, pwdErr);
        }
        if (newPassword !== confirmPassword) {
          return sendJson(req, res, 400, false, 'Password and Confirm Password do not match.');
        }
        if (!verifyPasswordResetToken(email, resetToken)) {
          return sendJson(req, res, 401, false, 'Password reset session has expired or is invalid. Please request a new OTP.');
        }

        const user = findUserByEmail(email);
        if (!user) {
          return sendJson(req, res, 404, false, 'Account not found.');
        }

        user.passwordHash = await runBoundedAuthScrypt(() => hashPasswordAsync(newPassword));
        user.passwordUpdatedByUser = true;
        user.passwordUpdatedAt = new Date().toISOString();
        user.mustChangePassword = false;
        user.firstLoginOtpPending = false;
        if (user.status === 'PENDING_VERIFICATION' || user.status === 'PENDING_ACTIVATION') {
          user.status = 'ACTIVE';
          user.emailVerified = true;
          user.verifiedAt = user.verifiedAt || new Date().toISOString();
          user.activatedAt = user.activatedAt || new Date().toISOString();
        }
        persistCustomUsers(users);
        revokeUserSessions(user.id, 'PASSWORD_RESET');
        revokeUserTrustedDevices(user.id, 'PASSWORD_RESET');
        recordSecurityEvent('PASSWORD_RESET_COMPLETED', user, req, 'Revoked existing sessions and trusted devices after password reset');
        recordAudit('PASSWORD_RESET_COMPLETED', user, 'Completed OTP-verified password reset and revoked prior sessions', req);
        void sendPasswordResetSuccessEmail({ name: user.name, email: user.email, role: user.role });

        return sendJson(req, res, 200, true, 'Password reset successful! You can now sign in with your new password.', {
          email: user.email,
          role: user.role
        });
      }

      if (pathname === '/api/v1/company/enquire' && req.method === 'POST') {
        if (isRateLimited(req, 'company-enquire', 10, 60000)) {
          return sendJson(req, res, 429, false, 'Too many service enquiries submitted. Please wait a minute and try again.');
        }
        const name = String(parsedBody.name || '').trim();
        const email = String(parsedBody.email || '').trim();
        const serviceTitle = String(parsedBody.serviceTitle || 'Our Services').trim();
        const message = String(parsedBody.message || '').trim();
        const phone = String(parsedBody.phone || '').trim();
        const requestId = String(parsedBody.requestId || '').trim().slice(0, 80);
        const sourcePage = String(parsedBody.sourcePage || '/').trim().slice(0, 120);
        if (name.length < 2 || !isValidStandardEmail(email) || message.length < 5) {
          return sendJson(req, res, 400, false, 'Please provide valid name, standard email address, and requirements.');
        }
        if (name.length > 120 || serviceTitle.length > 160 || message.length > 4000) {
          return sendJson(req, res, 400, false, 'Enquiry fields exceed maximum allowed length (name <= 120, service <= 160, message <= 4000 characters).');
        }
        if (phone && !isValidTenDigitPhone(phone)) {
          return sendJson(req, res, 400, false, 'Phone number must be exactly 10 digits (0-9 only).');
        }
        if (requestId) {
          const byRequestId = serviceEnquiries.find((e) => e.requestId && e.requestId === requestId);
          if (byRequestId) {
            return sendJson(req, res, 200, true, 'Service enquiry already received', byRequestId);
          }
        }
        const nowMs = Date.now();
        const duplicateEnquiry = serviceEnquiries.find((e) =>
          String(e.email || '').toLowerCase() === email.toLowerCase() &&
          String(e.serviceTitle || '') === serviceTitle &&
          String(e.message || '') === message &&
          e.createdAt && (nowMs - Date.parse(e.createdAt)) < 60000
        );
        if (duplicateEnquiry) {
          return sendJson(req, res, 200, true, 'Service enquiry already received', duplicateEnquiry);
        }
        const maxEnqId = serviceEnquiries.reduce((max, e) => Math.max(max, Number(e.id) || 0), 0);
        const nextEnqId = maxEnqId + 1;
        const nowIso = new Date().toISOString();
        const enquiry = {
          id: nextEnqId,
          referenceId: `DFX-ENQ-${1000 + nextEnqId}`,
          requestId: requestId || '',
          sourcePage,
          name,
          email,
          phone,
          serviceTitle,
          message,
          pipelineStatus: 'NEW',
          emailStatus: 'PENDING',
          owner: '',
          nextAction: '',
          dueDate: '',
          adminNotes: '',
          history: [{ status: 'NEW', at: nowIso, note: 'Enquiry received' }],
          createdAt: nowIso,
          updatedAt: nowIso
        };
        serviceEnquiries.unshift(enquiry);
        saveSqliteCollection('serviceEnquiries', serviceEnquiries);
        recordAudit('ENQUIRY_RECEIVED', { email, role: 'PUBLIC_VISITOR' }, `${enquiry.referenceId}: ${serviceTitle} (${sourcePage})`, req);
        sendEnquiryNotification(enquiry)
          .then((results) => {
            const anyFailed = Array.isArray(results) && results.some((r) => r && r.sent === false);
            enquiry.emailStatus = anyFailed ? 'FAILED' : 'SENT';
            enquiry.updatedAt = new Date().toISOString();
            saveSqliteCollection('serviceEnquiries', serviceEnquiries);
          })
          .catch(() => {
            enquiry.emailStatus = 'FAILED';
            enquiry.updatedAt = new Date().toISOString();
            saveSqliteCollection('serviceEnquiries', serviceEnquiries);
          });
        return sendJson(req, res, 201, true, 'Service enquiry submitted successfully', enquiry);
      }

      // =========================================================================
      // 3. STUDENT PORTAL CRUD (ROLE_STUDENT)
      // =========================================================================
      if (pathname === '/api/v1/student/enroll' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const internshipId = parseInt(parsedBody.internshipId, 10);
        const course = internships.find(i => i.id === internshipId && i.isActive !== false);
        if (!course) {
          return sendJson(req, res, 404, false, 'Selected internship course track not found or inactive.');
        }
        const existing = enrollments.find(e => e.user?.id === currentUser.id && e.internship?.id === internshipId);
        if (existing) {
          return sendJson(req, res, 200, true, 'Already enrolled in this internship track', existing);
        }

        const regSrc = parsedBody.registrationDetails && typeof parsedBody.registrationDetails === 'object'
          ? parsedBody.registrationDetails
          : parsedBody;

        const fullName = String(regSrc.fullName || currentUser.name || '').trim();
        const phone = String(regSrc.phone || currentUser.phone || '').trim();
        const collegeAndDepartment = String(regSrc.collegeAndDepartment || currentUser.organizationOrCollege || '').trim();
        const enrollmentNumber = String(regSrc.enrollmentNumber || currentUser.enrollmentNumber || '').trim();
        const academicYear = String(regSrc.academicYear || '').trim();
        const priorSkillLevel = String(regSrc.priorSkillLevel || '').trim();
        const technicalBackground = String(regSrc.technicalBackground || '').trim();
        const preferredSchedule = String(regSrc.preferredSchedule || '').trim();
        const whyThisCourse = String(regSrc.whyThisCourse || '').trim();
        const confirmedAccuracy = Boolean(regSrc.confirmedAccuracy);

        if (
          fullName.length < 2 ||
          !isValidTenDigitPhone(phone) ||
          collegeAndDepartment.length < 3 ||
          enrollmentNumber.length < 3 ||
          !academicYear ||
          !priorSkillLevel ||
          technicalBackground.length < 3 ||
          !preferredSchedule ||
          whyThisCourse.length < 20 ||
          !confirmedAccuracy
        ) {
          return sendJson(
            req,
            res,
            400,
            false,
            'Please complete all mandatory course registration details (10-digit numeric Phone, College/Department, Roll No./USN, Academic Year, Skill Level, Background, Schedule, Why This Course [min 20 characters], and Declaration).'
          );
        }

        currentUser.name = fullName;
        currentUser.phone = phone;
        currentUser.organizationOrCollege = collegeAndDepartment;
        currentUser.enrollmentNumber = enrollmentNumber.toUpperCase();
        persistCustomUsers(users);

        const maxEnrId = enrollments.reduce((max, e) => Math.max(max, e.id || 0), 0);
        const newEnrollment = {
          id: maxEnrId + 1,
          user: sanitizeUser(currentUser),
          internship: enrichCourse(course),
          startDate: new Date().toISOString().split('T')[0],
          endDate: null,
          status: 'IN_PROGRESS',
          mentorName: 'Senior Technical Lead, DIGIFOX NEO TECHNOLOGIES',
          attendancePercentage: 100.0,
          completedModuleIds: [],
          certificateId: null,
          registrationDetails: {
            fullName,
            phone,
            collegeAndDepartment,
            enrollmentNumber: currentUser.enrollmentNumber,
            academicYear,
            priorSkillLevel,
            technicalBackground,
            preferredSchedule,
            whyThisCourse,
            confirmedAccuracy: true,
            registeredAt: new Date().toISOString()
          }
        };
        enrollments.push(newEnrollment);
        recordAudit('STUDENT_ENROLLED', currentUser, `Enrolled in ${course.title} (Enrollment #${newEnrollment.id})`, req);
        void sendEnrollmentNotification(newEnrollment, currentUser, course);
        return sendJson(req, res, 200, true, `Course registration completed & enrolled in ${course.title}`, newEnrollment);
      }

      if (pathname === '/api/v1/student/enrollments' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const list = currentUser.role === 'ROLE_STUDENT'
          ? enrollments.filter(e => e.user?.id === currentUser.id || e.user?.email === currentUser.email)
          : enrollments;

        const hydrated = list.map(e => {
          const liveCourse = internships.find(c => c.id === e.internship?.id);
          return {
            ...e,
            internship: liveCourse ? enrichCourse(liveCourse) : e.internship
          };
        });
        return sendJson(req, res, 200, true, 'Enrollments retrieved', hydrated);
      }

      if (pathname.startsWith('/api/v1/student/enrollments/') && pathname.endsWith('/modules') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const enrollmentId = parseInt(parts[parts.length - 2], 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId && e.user?.id === currentUser.id);
        if (!enrollment) {
          return sendJson(req, res, 404, false, 'Enrollment not found or unauthorized.');
        }
        const moduleId = parsedBody.moduleId;
        if (!moduleId) {
          return sendJson(req, res, 400, false, 'moduleId is required.');
        }
        const currentList = Array.isArray(enrollment.completedModuleIds) ? enrollment.completedModuleIds : [];
        if (currentList.includes(moduleId)) {
          enrollment.completedModuleIds = currentList.filter(id => id !== moduleId);
        } else {
          enrollment.completedModuleIds = [...currentList, moduleId];
        }
        const liveCourse = internships.find(c => c.id === enrollment.internship?.id);
        const totalMods = (liveCourse?.modules || enrollment.internship?.modules || []).length;
        if (totalMods > 0 && enrollment.completedModuleIds.length >= totalMods) {
          issueCertificateForEnrollment(enrollment, currentUser, req);
        } else {
          saveSqliteCollection('enrollments', enrollments);
        }
        return sendJson(req, res, 200, true, 'Course module completion updated', enrollment);
      }

      if (pathname.startsWith('/api/v1/student/enrollments/') && !pathname.endsWith('/modules') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const idx = enrollments.findIndex(e => e.id === enrollmentId && e.user?.id === currentUser.id);
        if (idx === -1) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (enrollments[idx].status === 'COMPLETED') {
          return sendJson(req, res, 400, false, 'Cannot withdraw from an already completed & certified course.');
        }
        enrollments.splice(idx, 1);
        dailyLogs = dailyLogs.filter(l => l.enrollmentId !== enrollmentId);
        return sendJson(req, res, 200, true, `Withdrawn from enrollment #${enrollmentId}`);
      }

      if (pathname.startsWith('/api/v1/student/overview/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId) || null;
        if (!enrollment) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (currentUser.role === 'ROLE_STUDENT' && enrollment.user?.id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot inspect another student’s overview.');
        }

        const enrollmentLogs = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
        const approvedLogs = enrollmentLogs.filter(l => l.approvalStatus === 'APPROVED');
        const pendingLogs = enrollmentLogs.filter(l => l.approvalStatus === 'PENDING');
        const rejectedLogs = enrollmentLogs.filter(l => l.approvalStatus === 'REJECTED' || l.approvalStatus === 'FLAGGED');
        const totalHours = approvedLogs.reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
        const totalModulesCount = (enrollment.internship?.modules || []).length;
        const completedModulesCount = (enrollment.completedModuleIds || []).length;
        const moduleCompletionPercentage = totalModulesCount > 0
          ? Math.round((completedModulesCount / totalModulesCount) * 100)
          : 0;
        const cert = certificates.find(c => c.enrollmentId === enrollmentId) || null;
        const remarks = evaluatorRemarks.filter(r => r.enrollmentId === enrollmentId);

        return sendJson(req, res, 200, true, 'Overview retrieved', {
          enrollment,
          totalHoursApproved: parseFloat(totalHours.toFixed(2)),
          targetHours: 480,
          totalLogsSubmitted: enrollmentLogs.length,
          approvedLogsCount: approvedLogs.length,
          pendingLogsCount: pendingLogs.length,
          rejectedLogsCount: rejectedLogs.length,
          completedModulesCount,
          totalModulesCount,
          moduleCompletionPercentage,
          attendancePercentage: enrollment.attendancePercentage ?? 0.0,
          status: enrollment.status || 'NOT_ENROLLED',
          certificate: cert,
          evaluatorRemarks: remarks
        });
      }

      if (pathname === '/api/v1/student/certificates' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const myEnrollmentIds = enrollments
          .filter(e => currentUser.role === 'ROLE_ADMIN' || e.user?.id === currentUser.id)
          .map(e => e.id);
        const myCerts = certificates.filter(c => myEnrollmentIds.includes(c.enrollmentId));
        return sendJson(req, res, 200, true, 'Student certificates retrieved', myCerts);
      }

      if (pathname === '/api/v1/student/remarks' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const myEnrollmentIds = enrollments
          .filter(e => currentUser.role === 'ROLE_ADMIN' || e.user?.id === currentUser.id)
          .map(e => e.id);
        const myRemarks = evaluatorRemarks.filter(r => myEnrollmentIds.includes(r.enrollmentId));
        return sendJson(req, res, 200, true, 'Student evaluation remarks retrieved', myRemarks);
      }

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId);
        if (!enrollment) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (currentUser.role === 'ROLE_STUDENT' && enrollment.user?.id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot access another student’s work logs.');
        }
        const filtered = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
        return sendPaginatedJson(req, res, 'Logs retrieved', filtered, parsedUrl.query);
      }

      if (pathname === '/api/v1/student/logs' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const enrollmentId = parseInt(parsedBody.enrollmentId, 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId && e.user?.id === currentUser.id);
        if (!enrollment) {
          return sendJson(req, res, 403, false, 'Access denied: Active enrollment ownership required to log work.');
        }
        const taskDescription = (parsedBody.taskDescription || '').trim();
        const hoursVal = parseFloat(parsedBody.hoursLogged);
        if (!parsedBody.logDate || taskDescription.length < 5) {
          return sendJson(req, res, 400, false, 'Log date and meaningful task description (min 5 chars) are required.');
        }
        if (Number.isNaN(hoursVal) || hoursVal < 0.5 || hoursVal > 16) {
          return sendJson(req, res, 400, false, 'Hours logged must be between 0.5 and 16.0 per day.');
        }

        const maxLogId = dailyLogs.reduce((max, l) => Math.max(max, l.id || 0), 0);
        const newLog = {
          id: maxLogId + 1,
          enrollmentId,
          logDate: parsedBody.logDate,
          taskDescription,
          learningOutcomes: (parsedBody.learningOutcomes || '').trim(),
          hoursLogged: hoursVal,
          approvalStatus: 'PENDING',
          mentorFeedback: 'Under review by Technical Lead',
          gitCommitOrPrLink: (parsedBody.gitCommitOrPrLink || '').trim()
        };
        dailyLogs.unshift(newLog);
        const enrLogsPost = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
        const approvedPost = enrLogsPost.filter(l => l.approvalStatus === 'APPROVED').length;
        enrollment.attendancePercentage = enrLogsPost.length > 0 ? parseFloat(((approvedPost / enrLogsPost.length) * 100).toFixed(2)) : 100.0;
        return sendJson(req, res, 200, true, 'Daily log submitted for mentor verification', newLog);
      }

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const logId = parseInt(pathname.split('/').pop(), 10);
        const existingLog = dailyLogs.find((l) => l.id === logId);
        if (!existingLog) {
          return sendJson(req, res, 404, false, 'Daily log not found.');
        }
        const enr = enrollments.find((e) => e.id === existingLog.enrollmentId);
        if (!enr || enr.user?.id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot edit another student’s log.');
        }
        if (existingLog.approvalStatus === 'APPROVED') {
          return sendJson(req, res, 400, false, 'Approved logs are locked for audit integrity and cannot be modified.');
        }

        if (parsedBody.logDate) existingLog.logDate = parsedBody.logDate;
        if (parsedBody.taskDescription) existingLog.taskDescription = parsedBody.taskDescription.trim();
        if (parsedBody.learningOutcomes !== undefined) existingLog.learningOutcomes = (parsedBody.learningOutcomes || '').trim();
        if (parsedBody.hoursLogged) existingLog.hoursLogged = parseFloat(parsedBody.hoursLogged) || existingLog.hoursLogged;
        if (parsedBody.gitCommitOrPrLink !== undefined) existingLog.gitCommitOrPrLink = (parsedBody.gitCommitOrPrLink || '').trim();
        existingLog.approvalStatus = 'PENDING';
        return sendJson(req, res, 200, true, `Daily log #${logId} updated and resubmitted`, existingLog);
      }

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const logId = parseInt(pathname.split('/').pop(), 10);
        const logIdx = dailyLogs.findIndex((l) => l.id === logId);
        if (logIdx === -1) {
          return sendJson(req, res, 404, false, 'Daily log not found.');
        }
        const existingLog = dailyLogs[logIdx];
        const enr = enrollments.find((e) => e.id === existingLog.enrollmentId);
        if (!enr || enr.user?.id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot delete another student’s log.');
        }
        if (existingLog.approvalStatus === 'APPROVED') {
          return sendJson(req, res, 400, false, 'Approved logs cannot be deleted from the audit ledger.');
        }
        dailyLogs.splice(logIdx, 1);
        saveSqliteCollection('dailyLogs', dailyLogs);
        return sendJson(req, res, 200, true, `Daily log #${logId} deleted`);
      }

      if (pathname === '/api/v1/student/exams' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const myCourseIds = new Set(
          enrollments.filter(e => e.user?.id === currentUser.id).map(e => e.internship?.id).filter(Boolean)
        );
        const list = currentUser.role === 'ROLE_ADMIN'
          ? exams
          : exams.filter(ex => myCourseIds.has(ex.courseId));
        return sendJson(req, res, 200, true, 'Scheduled exams retrieved', list);
      }

      if (pathname === '/api/v1/student/notes' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const myCourseIds = new Set(
          enrollments.filter(e => e.user?.id === currentUser.id).map(e => e.internship?.id).filter(Boolean)
        );
        const list = currentUser.role === 'ROLE_ADMIN'
          ? courseNotes
          : courseNotes.filter(n => myCourseIds.has(n.courseId));
        return sendJson(req, res, 200, true, 'Course notes and documents retrieved', list);
      }

      if (pathname === '/api/v1/student/attendance' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const myRecords = attendanceRecords
          .filter(a => a.targetUserId === currentUser.id)
          .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.id || 0) - (a.id || 0));

        const presentCount = myRecords.filter(r => r.status === 'PRESENT').length;
        const lateCount = myRecords.filter(r => r.status === 'LATE').length;
        const excusedCount = myRecords.filter(r => r.status === 'EXCUSED').length;
        const absentCount = myRecords.filter(r => r.status === 'ABSENT').length;
        const totalSessions = myRecords.length;

        const myEnrollments = enrollments.filter(e => e.user?.id === currentUser.id);
        const courseBreakdown = myEnrollments.map(e => {
          const courseRecords = myRecords.filter(r => r.courseId === e.internship?.id);
          const pct = Number(e.attendancePercentage ?? 100);
          return {
            enrollmentId: e.id,
            courseId: e.internship?.id,
            courseTitle: e.internship?.title || 'Course Track',
            attendancePercentage: pct,
            belowThreshold: pct < 75,
            sessionsMarked: courseRecords.length
          };
        });

        const overallPercentage = totalSessions > 0
          ? parseFloat((((presentCount + lateCount + excusedCount) / totalSessions) * 100).toFixed(2))
          : (myEnrollments[0]?.attendancePercentage ?? 100);

        const myAlerts = attendanceAlerts
          .filter(al => al.targetUserId === currentUser.id)
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

        return sendJson(req, res, 200, true, 'Student attendance ledger retrieved', {
          records: myRecords,
          alerts: myAlerts,
          courseBreakdown,
          summary: {
            totalSessions,
            presentCount,
            lateCount,
            excusedCount,
            absentCount,
            attendancePercentage: overallPercentage,
            belowThreshold: overallPercentage < 75 || courseBreakdown.some(c => c.belowThreshold)
          }
        });
      }

      if (/^\/api\/v1\/exams\/\d+\/syllabus\/download$/.test(pathname) && req.method === 'GET') {
        const currentUser = getCurrentUser(req);
        if (!currentUser) {
          return sendJson(req, res, 401, false, 'Authentication required to download exam syllabus.');
        }
        const examId = parseInt(pathname.match(/^\/api\/v1\/exams\/(\d+)\/syllabus\/download$/)[1], 10);
        const exam = exams.find(ex => ex.id === examId);
        if (!exam || !exam.syllabusFileName) {
          return sendJson(req, res, 404, false, 'Exam syllabus document not found.');
        }
        if (currentUser.role === 'ROLE_TEACHER' && !canManageCourse(currentUser, exam.courseId)) {
          return sendJson(req, res, 403, false, 'Access denied for this exam syllabus.');
        }
        if (currentUser.role === 'ROLE_STUDENT') {
          const isEnrolled = enrollments.some(e => e.user?.id === currentUser.id && e.internship?.id === exam.courseId);
          if (!isEnrolled) {
            return sendJson(req, res, 403, false, 'Enroll in this course to download its exam syllabus.');
          }
        }
        const filePath = path.join(NOTE_UPLOAD_DIR, path.basename(exam.syllabusFileName));
        if (!fs.existsSync(filePath)) {
          return sendJson(req, res, 404, false, 'Stored syllabus file is missing on server.');
        }
        const rawOriginal = (exam.syllabusOriginalFileName || exam.syllabusFileName).replace(/[\r\n"]/g, '');
        const asciiFallback = rawOriginal.replace(/[^\x20-\x7e]/g, '_');
        res.writeHead(200, {
          ...getCorsHeaders(req),
          'Content-Type': exam.syllabusMimeType || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(rawOriginal)}`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=31536000, immutable'
        });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      if (/^\/api\/v1\/notes\/\d+\/download$/.test(pathname) && req.method === 'GET') {
        const currentUser = getCurrentUser(req);
        if (!currentUser) {
          return sendJson(req, res, 401, false, 'Authentication required to download course documents.');
        }
        const noteId = parseInt(pathname.match(/^\/api\/v1\/notes\/(\d+)\/download$/)[1], 10);
        const note = courseNotes.find(n => n.id === noteId);
        if (!note || !note.fileName) {
          return sendJson(req, res, 404, false, 'Document file not found.');
        }
        if (currentUser.role === 'ROLE_TEACHER' && !canManageCourse(currentUser, note.courseId)) {
          return sendJson(req, res, 403, false, 'Access denied for this course document.');
        }
        if (currentUser.role === 'ROLE_STUDENT') {
          const isEnrolled = enrollments.some(e => e.user?.id === currentUser.id && e.internship?.id === note.courseId);
          if (!isEnrolled) {
            return sendJson(req, res, 403, false, 'Enroll in this course to download its shared documents.');
          }
        }
        const filePath = path.join(NOTE_UPLOAD_DIR, path.basename(note.fileName));
        if (!fs.existsSync(filePath)) {
          return sendJson(req, res, 404, false, 'Stored document file is missing on server.');
        }
        const rawOriginal = (note.originalFileName || note.fileName).replace(/[\r\n"]/g, '');
        const asciiFallback = rawOriginal.replace(/[^\x20-\x7e]/g, '_');
        res.writeHead(200, {
          ...getCorsHeaders(req),
          'Content-Type': note.mimeType || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(rawOriginal)}`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=31536000, immutable'
        });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      // =======================================================================
      // 4. EVALUATOR AUDIT CONSOLE, ATTENDANCE TRACKING & REMARKS CRUD
      // =======================================================================
      const getEvaluatorAssignedCollege = (userObj) => {
        if (!userObj || userObj.role !== 'ROLE_EVALUATOR') return '';
        const raw = String(userObj.assignedCollege || userObj.organizationOrCollege || '').trim();
        const upper = raw.toUpperCase();
        if (!raw || upper === 'ALL' || upper === 'ALL PARTNER COLLEGES' || upper === 'DIGIFOX NEO TECHNOLOGIES') {
          return '';
        }
        return raw;
      };

      const matchesEvaluatorCollege = (evaluatorCollege, studentCollege) => {
        if (!evaluatorCollege) return true;
        const a = evaluatorCollege.trim().toLowerCase();
        const b = String(studentCollege || '').trim().toLowerCase();
        if (!b) return false;
        if (a === b) return true;
        return (a.length >= 4 && b.includes(a)) || (b.length >= 4 && a.includes(b));
      };

      if (pathname === '/api/v1/evaluator/summary' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const assignedCollege = getEvaluatorAssignedCollege(currentUser);
        const studentUsers = users.filter(
          (u) => u.role === 'ROLE_STUDENT' && matchesEvaluatorCollege(assignedCollege, u.organizationOrCollege)
        );
        const scopedEnrollments = enrollments.filter((e) =>
          matchesEvaluatorCollege(assignedCollege, e.user?.organizationOrCollege)
        );
        const scopedEnrollmentIds = new Set(scopedEnrollments.map((e) => e.id));
        const scopedStudentIds = new Set(studentUsers.map((u) => u.id));
        const activeCount = scopedEnrollments.filter((e) => e.status === 'IN_PROGRESS').length;
        const completedCount = scopedEnrollments.filter((e) => e.status === 'COMPLETED').length;
        const total = activeCount + completedCount;
        const compRate = total > 0 ? ((completedCount / total) * 100).toFixed(2) : '0.00';

        const recentAudits = scopedEnrollments.map((enr) => {
          const enrLogs = dailyLogs.filter((l) => l.enrollmentId === enr.id);
          const approvedLogs = enrLogs.filter((l) => l.approvalStatus === 'APPROVED');
          const totalModules = (enr.internship?.modules || []).length;
          const completedModules = (enr.completedModuleIds || []).length;
          return {
            enrollmentId: enr.id,
            studentId: enr.user?.id,
            studentName: enr.user?.name || 'Registered Student',
            college: enr.user?.organizationOrCollege || 'Institution',
            enrollmentNumber: enr.user?.enrollmentNumber || '',
            internshipId: enr.internship?.id,
            internshipTitle: enr.internship?.title || 'Technical Track',
            curriculumCode: enr.internship?.curriculumCode || '',
            status: enr.status,
            modulesCompleted: completedModules,
            totalModules,
            logsApprovedCount: approvedLogs.length,
            totalHoursLogged: approvedLogs.reduce((sum, l) => sum + (l.hoursLogged || 0), 0),
            attendancePercentage: enr.attendancePercentage ?? 100,
            certificateId: enr.certificateId || null
          };
        });

        const avgAtt = scopedEnrollments.length > 0
          ? parseFloat(
            (
              scopedEnrollments.reduce((sum, e) => sum + Number(e.attendancePercentage ?? 100), 0) /
              scopedEnrollments.length
            ).toFixed(1)
          )
          : 100;

        return sendJson(req, res, 200, true, 'Evaluator audit summary retrieved', {
          assignedCollege: assignedCollege || 'All Partner Colleges',
          totalStudentsEnrolled: studentUsers.length,
          activeInternshipsCount: activeCount,
          completedInternshipsCount: completedCount,
          completionRatePercentage: Number(compRate),
          totalCertificatesIssued: certificates.filter((c) => scopedEnrollmentIds.has(c.enrollmentId)).length,
          activeCollegeMous: collegeMous.filter((m) => m.status === 'ACTIVE').length,
          openGrievancesCount: grievances.filter(
            (g) => g.status !== 'RESOLVED' && (!assignedCollege || scopedStudentIds.has(g.userId))
          ).length,
          averageAttendancePercentage: avgAtt,
          belowThresholdCount: scopedEnrollments.filter((e) => Number(e.attendancePercentage ?? 100) < 75).length,
          recentAudits
        });
      }

      if (pathname === '/api/v1/evaluator/attendance' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const assignedCollege = getEvaluatorAssignedCollege(currentUser);
        const qCourseId = parsedUrl.query?.courseId && parsedUrl.query.courseId !== 'ALL'
          ? parseInt(parsedUrl.query.courseId, 10)
          : null;
        const qDate = parsedUrl.query?.date ? String(parsedUrl.query.date).trim() : '';
        const qCompliance = String(parsedUrl.query?.compliance || 'ALL').trim().toUpperCase();
        const qSearch = String(parsedUrl.query?.search || '').trim().toLowerCase();
        const qCollege = currentUser.role === 'ROLE_ADMIN' && parsedUrl.query?.college && parsedUrl.query.college !== 'ALL'
          ? String(parsedUrl.query.college).trim()
          : assignedCollege;

        const scopedEnrollments = enrollments.filter((enr) => {
          if (!matchesEvaluatorCollege(qCollege, enr.user?.organizationOrCollege)) return false;
          if (qCourseId && enr.internship?.id !== qCourseId) return false;
          if (qSearch) {
            const hay = `${enr.user?.name || ''} ${enr.user?.email || ''} ${enr.user?.enrollmentNumber || ''} ${enr.user?.organizationOrCollege || ''} ${enr.internship?.title || ''}`.toLowerCase();
            if (!hay.includes(qSearch)) return false;
          }
          return true;
        });

        const scopedStudentIds = new Set(
          users
            .filter((u) => u.role === 'ROLE_STUDENT' && matchesEvaluatorCollege(qCollege, u.organizationOrCollege))
            .map((u) => u.id)
        );

        const scopedRecords = attendanceRecords.filter((rec) => {
          if (rec.targetRole !== 'ROLE_STUDENT') return false;
          if (qCollege) {
            const targetUser = users.find((u) => u.id === rec.targetUserId);
            if (!matchesEvaluatorCollege(qCollege, targetUser?.organizationOrCollege)) return false;
          }
          if (qCourseId && rec.courseId !== qCourseId) return false;
          if (qDate && rec.date !== qDate) return false;
          if (qSearch) {
            const hay = `${rec.targetName || ''} ${rec.targetEmail || ''} ${rec.courseTitle || ''} ${rec.remarks || ''}`.toLowerCase();
            if (!hay.includes(qSearch)) return false;
          }
          return true;
        });

        const studentsLedger = scopedEnrollments
          .map((enr) => {
            const stRecords = attendanceRecords.filter(
              (a) =>
                a.targetUserId === enr.user?.id &&
                (!a.courseId || a.courseId === enr.internship?.id) &&
                (!qDate || a.date === qDate)
            );
            const presentCount = stRecords.filter((r) => r.status === 'PRESENT').length;
            const lateCount = stRecords.filter((r) => r.status === 'LATE').length;
            const excusedCount = stRecords.filter((r) => r.status === 'EXCUSED').length;
            const absentCount = stRecords.filter((r) => r.status === 'ABSENT').length;
            const pct = Number(enr.attendancePercentage ?? 100);
            return {
              enrollmentId: enr.id,
              studentId: enr.user?.id,
              studentName: enr.user?.name || 'Student',
              studentEmail: enr.user?.email || '',
              enrollmentNumber: enr.user?.enrollmentNumber || '',
              college: enr.user?.organizationOrCollege || 'Institution',
              courseId: enr.internship?.id,
              courseTitle: enr.internship?.title || 'Course Track',
              presentCount,
              lateCount,
              excusedCount,
              absentCount,
              totalSessions: stRecords.length,
              attendancePercentage: pct,
              belowThreshold: pct < 75,
              lastMarkedDate: stRecords[0]?.date || null,
              lastStatus: stRecords[0]?.status || null
            };
          })
          .filter((row) => {
            if (qCompliance === 'LOW') return row.belowThreshold;
            if (qCompliance === 'COMPLIANT') return !row.belowThreshold;
            return true;
          });

        const scopedAlerts = attendanceAlerts.filter((al) => {
          const sid = al.targetUserId ?? al.studentId;
          if (qCollege && !scopedStudentIds.has(sid)) return false;
          if (qCourseId && al.courseId !== qCourseId) return false;
          return true;
        });

        const averagePct = studentsLedger.length > 0
          ? parseFloat(
            (
              studentsLedger.reduce((sum, s) => sum + s.attendancePercentage, 0) / studentsLedger.length
            ).toFixed(1)
          )
          : 100;

        return sendJson(req, res, 200, true, 'College student attendance tracking retrieved', {
          assignedCollege: qCollege || 'All Partner Colleges',
          summary: {
            totalStudents: studentsLedger.length,
            totalSessions: scopedRecords.length,
            presentCount: scopedRecords.filter((r) => r.status === 'PRESENT').length,
            lateCount: scopedRecords.filter((r) => r.status === 'LATE').length,
            excusedCount: scopedRecords.filter((r) => r.status === 'EXCUSED').length,
            absentCount: scopedRecords.filter((r) => r.status === 'ABSENT').length,
            averageAttendancePercentage: averagePct,
            compliantCount: studentsLedger.filter((s) => !s.belowThreshold).length,
            belowThresholdCount: studentsLedger.filter((s) => s.belowThreshold).length
          },
          students: studentsLedger,
          records: scopedRecords,
          alerts: scopedAlerts
        });
      }

      if (pathname === '/api/v1/evaluator/students/template' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const assignedCollege = getEvaluatorAssignedCollege(currentUser) || currentUser.organizationOrCollege || 'Partner Engineering College';
        const sampleCourseTitle = internships[0]?.title || 'Enterprise Full Stack Java & Cloud Development';
        const xlsxBuffer = buildSampleStudentsXlsxBuffer(assignedCollege, sampleCourseTitle);
        res.writeHead(200, {
          ...getCorsHeaders(req),
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="digifox-college-students-template.xlsx"',
          'Content-Length': xlsxBuffer.length,
          'Cache-Control': 'private, no-store'
        });
        res.end(xlsxBuffer);
        return;
      }

      if (pathname === '/api/v1/evaluator/students/import' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const contentType = req.headers['content-type'] || '';
        if (!contentType.includes('multipart/form-data')) {
          return sendJson(req, res, 400, false, 'Multipart form data with an Excel (.xlsx / .csv) file is required.');
        }

        const parsedForm = parseMultipartFormData(rawBuffer, contentType);
        const uploadedFile = parsedForm?.files?.file || parsedForm?.files?.sheet;
        if (!uploadedFile || !uploadedFile.buffer || uploadedFile.buffer.length === 0) {
          return sendJson(req, res, 400, false, 'Please select a non-empty Excel (.xlsx / .csv) file to import.');
        }

        const safety = inspectUploadedFileSafety(uploadedFile.buffer, uploadedFile.filename, { excelOnly: true });
        if (!safety.safe) {
          return sendJson(req, res, 400, false, safety.reason);
        }
        const ext = safety.ext;

        let rows;
        try {
          rows = parseStudentSpreadsheet(uploadedFile.buffer, uploadedFile.filename);
        } catch (parseErr) {
          console.warn('[SPREADSHEET PARSE]', parseErr.message);
          return sendJson(req, res, 400, false, 'Unable to read spreadsheet contents. Ensure the file is a valid .xlsx workbook.');
        }

        const evaluatorCollege = getEvaluatorAssignedCollege(currentUser);
        const fallbackCourseId = parsedForm?.fields?.defaultCourseId
          ? parseInt(parsedForm.fields.defaultCourseId, 10)
          : null;
        const sendWelcomeEmail = String(parsedForm?.fields?.sendWelcomeEmail || '').toLowerCase() === 'true';

        const findCourseFromRow = (courseCell) => {
          const raw = String(courseCell || '').trim();
          if (raw) {
            const num = parseInt(raw, 10);
            if (!Number.isNaN(num) && String(num) === raw) {
              const byId = internships.find((c) => c.id === num && c.isActive !== false);
              if (byId) return byId;
            }
            const lower = raw.toLowerCase();
            const byExact = internships.find(
              (c) =>
                c.isActive !== false &&
                ((c.curriculumCode || '').toLowerCase() === lower || (c.title || '').toLowerCase() === lower)
            );
            if (byExact) return byExact;
            const byPartial = internships.find(
              (c) => c.isActive !== false && (c.title || '').toLowerCase().includes(lower)
            );
            if (byPartial) return byPartial;
          }
          return fallbackCourseId ? internships.find((c) => c.id === fallbackCourseId && c.isActive !== false) || null : null;
        };

        let maxUserId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
        let maxEnrId = enrollments.reduce((max, e) => Math.max(max, e.id || 0), 0);
        let createdStudentsCount = 0;
        let existingMatchedCount = 0;
        let enrolledCount = 0;
        let skippedCount = 0;
        let emailsDispatched = 0;
        const importedStudents = [];
        const rowErrors = [];

        for (const row of rows) {
          const name = String(row.name || '').trim();
          const email = String(row.email || '').trim().toLowerCase();
          const rowPhone = String(row.phone || '').trim();
          if (name.length < 2 || !isValidStandardEmail(email)) {
            skippedCount += 1;
            rowErrors.push(`Row ${row.rowNumber}: Valid Full Name and standard Email are required.`);
            continue;
          }
          if (rowPhone && !isValidTenDigitPhone(rowPhone)) {
            skippedCount += 1;
            rowErrors.push(`Row ${row.rowNumber} (${email}): Phone number "${rowPhone}" must be exactly 10 digits (0-9 only).`);
            continue;
          }

          const rowCollege = String(row.college || '').trim();
          if (evaluatorCollege && rowCollege && !matchesEvaluatorCollege(evaluatorCollege, rowCollege)) {
            skippedCount += 1;
            rowErrors.push(`Row ${row.rowNumber} (${email}): Student college "${rowCollege}" is outside your assigned college (${evaluatorCollege}).`);
            continue;
          }
          const resolvedCollege = evaluatorCollege || rowCollege || 'Partner Engineering College';

          let studentUser = users.find((u) => u.email.toLowerCase() === email);
          let isNewUser = false;
          let tempPassword = '';

          if (studentUser) {
            if (studentUser.role !== 'ROLE_STUDENT') {
              skippedCount += 1;
              rowErrors.push(`Row ${row.rowNumber} (${email}): Email belongs to a ${studentUser.role} account.`);
              continue;
            }
            if (evaluatorCollege && !matchesEvaluatorCollege(evaluatorCollege, studentUser.organizationOrCollege)) {
              skippedCount += 1;
              rowErrors.push(`Row ${row.rowNumber} (${email}): Existing student belongs to ${studentUser.organizationOrCollege}, outside ${evaluatorCollege}.`);
              continue;
            }
            existingMatchedCount += 1;
          } else {
            maxUserId += 1;
            isNewUser = true;
            tempPassword = generateStrongRandomPassword(12);
            studentUser = {
              id: maxUserId,
              name,
              email,
              passwordHash: await runBoundedAuthScrypt(() => hashPasswordAsync(tempPassword)),
              role: 'ROLE_STUDENT',
              status: 'ACTIVE',
              emailVerified: true,
              mustChangePassword: true,
              verifiedAt: new Date().toISOString(),
              phone: String(row.phone || '').trim(),
              organizationOrCollege: resolvedCollege,
              enrollmentNumber: String(row.enrollmentNumber || `STU-${maxUserId}`).trim().toUpperCase(),
              departmentName: String(row.department || '').trim(),
              importedByEvaluatorId: currentUser.id,
              importedByEvaluatorEmail: currentUser.email
            };
            users.push(studentUser);
            createdStudentsCount += 1;

            if (sendWelcomeEmail) {
              emailsDispatched += 1;
              void sendProvisionedCredentialsEmail({
                name: studentUser.name,
                email: studentUser.email,
                password: tempPassword,
                role: 'ROLE_STUDENT',
                organizationOrCollege: resolvedCollege,
                requirePasswordChange: true
              });
            }
          }

          const targetCourse = findCourseFromRow(row.course);
          let enrollmentStatus = isNewUser ? 'CREATED' : 'EXISTING';
          if (targetCourse) {
            const alreadyEnrolled = enrollments.some(
              (e) => e.user?.id === studentUser.id && e.internship?.id === targetCourse.id
            );
            if (!alreadyEnrolled) {
              maxEnrId += 1;
              enrollments.unshift({
                id: maxEnrId,
                user: sanitizeUser(studentUser),
                internship: targetCourse,
                status: 'IN_PROGRESS',
                completedModuleIds: [],
                attendancePercentage: 100.0,
                enrolledAt: new Date().toISOString(),
                registrationDetails: {
                  fullName: studentUser.name,
                  phone: studentUser.phone || 'Not Provided',
                  collegeAndDepartment: `${resolvedCollege}${row.department ? ` — ${row.department}` : ''}`,
                  enrollmentNumber: studentUser.enrollmentNumber,
                  academicYear: row.academicYear || '3rd / Final Year',
                  priorSkillLevel: 'College Nominated',
                  technicalBackground: row.department || 'Engineering Cohort',
                  preferredSchedule: 'College Cohort Batch',
                  whyThisCourse: `Nominated and imported via College Evaluator Excel sheet (${uploadedFile.filename}).`,
                  confirmedAccuracy: true,
                  importedViaEvaluatorExcel: true
                }
              });
              enrolledCount += 1;
              enrollmentStatus = isNewUser ? 'CREATED_AND_ENROLLED' : 'ENROLLED';
            }
          }

          importedStudents.push({
            id: studentUser.id,
            name: studentUser.name,
            email: studentUser.email,
            enrollmentNumber: studentUser.enrollmentNumber,
            college: studentUser.organizationOrCollege,
            courseTitle: targetCourse?.title || null,
            importAction: enrollmentStatus
          });
        }

        persistCustomUsers(users);
        persistAllCollections();
        recordAudit(
          'EVALUATOR_STUDENTS_IMPORTED',
          currentUser,
          `Imported ${createdStudentsCount} new & ${enrolledCount} enrolled student(s) for ${evaluatorCollege || 'Partner College'} from ${uploadedFile.filename}`,
          req
        );

        return sendJson(
          req,
          res,
          200,
          true,
          `Excel import complete: ${createdStudentsCount} new student(s) added, ${enrolledCount} enrolled into tracks${skippedCount > 0 ? `, ${skippedCount} row(s) skipped` : ''}.`,
          {
            assignedCollege: evaluatorCollege || 'All Partner Colleges',
            fileName: uploadedFile.filename,
            totalRows: rows.length,
            createdStudentsCount,
            existingMatchedCount,
            enrolledCount,
            skippedCount,
            emailsDispatched,
            importedStudents,
            rowErrors
          }
        );
      }

      if (pathname.startsWith('/api/v1/evaluator/enrollments/') && pathname.endsWith('/details') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const enrollmentId = parseInt(parts[parts.length - 2], 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId);
        if (!enrollment) {
          return sendJson(req, res, 404, false, 'Enrollment audit record not found.');
        }
        const assignedCollege = getEvaluatorAssignedCollege(currentUser);
        if (assignedCollege && !matchesEvaluatorCollege(assignedCollege, enrollment.user?.organizationOrCollege)) {
          return sendJson(req, res, 403, false, `Access denied: Student belongs to a different institution outside ${assignedCollege}.`);
        }
        const logs = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
        const remarks = evaluatorRemarks.filter(r => r.enrollmentId === enrollmentId);
        const studentAttendance = attendanceRecords.filter(
          a => a.targetUserId === enrollment.user?.id && (!a.courseId || a.courseId === enrollment.internship?.id)
        );
        const studentAlerts = attendanceAlerts.filter(
          al => al.studentId === enrollment.user?.id && (!al.courseId || al.courseId === enrollment.internship?.id)
        );
        const liveCourse = internships.find(c => c.id === enrollment.internship?.id);
        return sendJson(req, res, 200, true, 'Detailed audit dossier retrieved', {
          enrollment: {
            ...enrollment,
            internship: liveCourse ? enrichCourse(liveCourse) : enrollment.internship
          },
          logs,
          remarks,
          attendanceRecords: studentAttendance,
          attendanceAlerts: studentAlerts
        });
      }

      if (pathname.startsWith('/api/v1/evaluator/remarks') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const assignedCollege = getEvaluatorAssignedCollege(currentUser);
        if (assignedCollege) {
          const allowedEnrollmentIds = new Set(
            enrollments
              .filter(e => matchesEvaluatorCollege(assignedCollege, e.user?.organizationOrCollege))
              .map(e => e.id)
          );
          return sendJson(
            req,
            res,
            200,
            true,
            'Evaluation remarks retrieved',
            evaluatorRemarks.filter(r => allowedEnrollmentIds.has(r.enrollmentId))
          );
        }
        return sendJson(req, res, 200, true, 'Evaluation remarks retrieved', evaluatorRemarks);
      }

      if (pathname === '/api/v1/evaluator/remarks' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(parsedBody.enrollmentId, 10);
        const enrollment = enrollments.find(e => e.id === enrollmentId);
        if (!enrollment) {
          return sendJson(req, res, 404, false, 'Target student enrollment not found.');
        }
        const assignedCollege = getEvaluatorAssignedCollege(currentUser);
        if (assignedCollege && !matchesEvaluatorCollege(assignedCollege, enrollment.user?.organizationOrCollege)) {
          return sendJson(req, res, 403, false, `Access denied: Cannot record evaluation remark outside ${assignedCollege}.`);
        }
        if (!parsedBody.remarkText || !parsedBody.remarkText.trim()) {
          return sendJson(req, res, 400, false, 'Evaluation remark text is required.');
        }
        const maxId = evaluatorRemarks.reduce((max, r) => Math.max(max, r.id || 0), 0);
        const newRemark = {
          id: maxId + 1,
          enrollmentId,
          studentName: enrollment.user?.name || 'Student',
          internshipTitle: enrollment.internship?.title || 'Course',
          evaluatorId: currentUser.id,
          evaluatorName: currentUser.name,
          recommendation: parsedBody.recommendation || 'SATISFACTORY_CREDIT_ELIGIBLE',
          remarkText: parsedBody.remarkText.trim(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        evaluatorRemarks.unshift(newRemark);
        return sendJson(req, res, 200, true, 'Official evaluation remark recorded', newRemark);
      }

      if (pathname.startsWith('/api/v1/evaluator/remarks/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const remarkId = parseInt(pathname.split('/').pop(), 10);
        const remark = evaluatorRemarks.find(r => r.id === remarkId);
        if (!remark) {
          return sendJson(req, res, 404, false, 'Evaluation remark not found.');
        }
        if (currentUser.role !== 'ROLE_ADMIN' && remark.evaluatorId !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot edit another evaluator’s remark.');
        }
        if (parsedBody.recommendation) remark.recommendation = parsedBody.recommendation;
        if (parsedBody.remarkText && parsedBody.remarkText.trim()) remark.remarkText = parsedBody.remarkText.trim();
        remark.updatedAt = new Date().toISOString();
        return sendJson(req, res, 200, true, `Evaluation remark #${remarkId} updated`, remark);
      }

      if (pathname.startsWith('/api/v1/evaluator/remarks/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const remarkId = parseInt(pathname.split('/').pop(), 10);
        const idx = evaluatorRemarks.findIndex(r => r.id === remarkId);
        if (idx === -1) {
          return sendJson(req, res, 404, false, 'Evaluation remark not found.');
        }
        if (currentUser.role !== 'ROLE_ADMIN' && evaluatorRemarks[idx].evaluatorId !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot delete another evaluator’s remark.');
        }
        evaluatorRemarks.splice(idx, 1);
        return sendJson(req, res, 200, true, `Evaluation remark #${remarkId} removed`);
      }

      // =========================================================================
      // 4B. TEACHER FACULTY WORKSPACE (/api/v1/teacher/**)
      // =========================================================================
      if (pathname === '/api/v1/teacher/dashboard' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const assignedIds = Array.isArray(currentUser.assignedCourseIds) ? currentUser.assignedCourseIds : [];
        const assignedCourses = (assignedIds.length > 0
          ? internships.filter(c => assignedIds.includes(c.id))
          : internships.filter(c => c.isActive !== false)
        ).map(enrichCourse);
        const courseIdSet = new Set(assignedCourses.map(c => c.id));
        const cohortEnrollments = enrollments.filter(e => courseIdSet.has(e.internship?.id));
        const cohortEnrollmentIds = new Set(cohortEnrollments.map(e => e.id));
        const cohortLogs = dailyLogs
          .filter(l => cohortEnrollmentIds.has(l.enrollmentId))
          .map(l => {
            const enr = enrollments.find(e => e.id === l.enrollmentId);
            return {
              ...l,
              studentName: enr?.user?.name || 'Student',
              studentEmail: enr?.user?.email || '',
              internshipTitle: enr?.internship?.title || 'Course Track'
            };
          });

        return sendJson(req, res, 200, true, 'Teacher workspace retrieved', {
          profile: sanitizeUser(currentUser),
          assignedCourses,
          enrollments: cohortEnrollments,
          logs: cohortLogs,
          remarks: evaluatorRemarks.filter(r => cohortEnrollmentIds.has(r.enrollmentId)),
          attendance: attendanceRecords.filter(a => a.targetRole === 'ROLE_STUDENT' && (!a.courseId || courseIdSet.has(a.courseId))),
          attendanceAlerts: attendanceAlerts.filter(al => !al.courseId || courseIdSet.has(al.courseId)),
          exams: exams.filter(ex => courseIdSet.has(ex.courseId)),
          notes: courseNotes.filter(n => courseIdSet.has(n.courseId))
        });
      }

      if (pathname.startsWith('/api/v1/teacher/students/') && pathname.endsWith('/profile') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const targetId = parseInt(parts[parts.length - 2], 10);
        const targetUser = users.find(u => u.id === targetId && u.role === 'ROLE_STUDENT');
        if (!targetUser) {
          return sendJson(req, res, 404, false, 'Student account not found.');
        }

        const studentEnrollments = enrollments
          .filter(e => e.user?.id === targetId && (currentUser.role === 'ROLE_ADMIN' || canManageCourse(currentUser, e.internship?.id)))
          .map(e => {
            const liveCourse = internships.find(c => c.id === e.internship?.id);
            const totalModules = (liveCourse?.modules || e.internship?.modules || []).length;
            const doneModules = (e.completedModuleIds || []).length;
            return {
              ...e,
              internship: liveCourse ? enrichCourse(liveCourse) : e.internship,
              modulesCompleted: doneModules,
              totalModules,
              progressPercent: totalModules > 0 ? Math.round((doneModules / totalModules) * 100) : 0
            };
          });

        if (currentUser.role === 'ROLE_TEACHER' && studentEnrollments.length === 0) {
          return sendJson(req, res, 403, false, 'Access denied: Student is not enrolled in any of your assigned courses.');
        }

        const enrIds = new Set(studentEnrollments.map(e => e.id));
        const studentLogs = dailyLogs.filter(l => enrIds.has(l.enrollmentId));
        const totalApprovedHours = studentLogs
          .filter(l => l.approvalStatus === 'APPROVED')
          .reduce((sum, l) => sum + (Number(l.hoursLogged) || 0), 0);

        const scopedAttendance = attendanceRecords.filter(a =>
          a.targetUserId === targetId &&
          (currentUser.role === 'ROLE_ADMIN' || (a.courseId && canManageCourse(currentUser, a.courseId)))
        );

        return sendJson(req, res, 200, true, 'Student profile retrieved', {
          profile: sanitizeUser(targetUser),
          enrollments: studentEnrollments,
          totalApprovedHours: parseFloat(totalApprovedHours.toFixed(2)),
          logs: studentLogs,
          attendance: scopedAttendance
        });
      }

      if (pathname === '/api/v1/teacher/attendance' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const assignedIds = Array.isArray(currentUser.assignedCourseIds) ? currentUser.assignedCourseIds : [];
        const list = attendanceRecords.filter(a =>
          a.targetRole === 'ROLE_STUDENT' &&
          (currentUser.role === 'ROLE_ADMIN' || (a.courseId && canManageCourse(currentUser, a.courseId)))
        );
        return sendJson(req, res, 200, true, 'Student attendance ledger retrieved', list);
      }

      if (pathname === '/api/v1/teacher/attendance' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const targetUserId = parseInt(parsedBody.targetUserId, 10);
        const courseId = parsedBody.courseId ? parseInt(parsedBody.courseId, 10) : null;
        const status = String(parsedBody.status || 'PRESENT').trim().toUpperCase();
        const date = String(parsedBody.date || new Date().toISOString().split('T')[0]).trim();
        const remarks = String(parsedBody.remarks || '').trim();

        if (!['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status)) {
          return sendJson(req, res, 400, false, 'Attendance status must be PRESENT, ABSENT, LATE, or EXCUSED.');
        }
        const student = users.find(u => u.id === targetUserId && u.role === 'ROLE_STUDENT');
        if (!student) {
          return sendJson(req, res, 404, false, 'Target student not found.');
        }
        if (currentUser.role === 'ROLE_TEACHER') {
          const hasCourseAccess = courseId
            ? canManageCourse(currentUser, courseId)
            : enrollments.some(e => e.user?.id === targetUserId && canManageCourse(currentUser, e.internship?.id));
          if (!hasCourseAccess) {
            return sendJson(req, res, 403, false, 'Access denied: You can only mark attendance for your assigned courses.');
          }
        }

        const course = courseId ? internships.find(c => c.id === courseId) : null;
        const existing = attendanceRecords.find(a => a.targetUserId === targetUserId && a.courseId === courseId && a.date === date);
        let record;
        if (existing) {
          existing.status = status;
          existing.remarks = remarks;
          existing.markedById = currentUser.id;
          existing.markedByName = currentUser.name;
          existing.markedByRole = currentUser.role;
          existing.updatedAt = new Date().toISOString();
          record = existing;
        } else {
          const maxAttId = attendanceRecords.reduce((max, a) => Math.max(max, a.id || 0), 0);
          record = {
            id: maxAttId + 1,
            targetUserId,
            targetRole: 'ROLE_STUDENT',
            targetName: student.name,
            targetEmail: student.email,
            courseId,
            courseTitle: course?.title || 'General Cohort',
            date,
            status,
            remarks,
            markedById: currentUser.id,
            markedByName: currentUser.name,
            markedByRole: currentUser.role,
            updatedAt: new Date().toISOString()
          };
          attendanceRecords.unshift(record);
        }

        if (courseId) recalculateEnrollmentAttendance(targetUserId, courseId);
        recordAudit('STUDENT_ATTENDANCE_MARKED', currentUser, `${student.email} -> ${status} (${date})`, req);
        return sendJson(req, res, 200, true, `Marked ${student.name} as ${status} for ${date}`, record);
      }

      if (pathname === '/api/v1/teacher/attendance/alert' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const assignedIds = Array.isArray(currentUser.assignedCourseIds) ? currentUser.assignedCourseIds : [];
        const customMessage = String(parsedBody.message || '').trim();
        const sendToAll = Boolean(parsedBody.sendToAllLowAttendance);

        let targets = [];
        if (sendToAll) {
          targets = enrollments.filter(e => {
            const pct = Number(e.attendancePercentage ?? 100);
            const inScope = currentUser.role === 'ROLE_ADMIN' || assignedIds.length === 0 || assignedIds.includes(e.internship?.id);
            return inScope && pct < 75;
          });
        } else {
          const targetUserId = parseInt(parsedBody.targetUserId, 10);
          const courseId = parsedBody.courseId ? parseInt(parsedBody.courseId, 10) : null;
          if (currentUser.role === 'ROLE_TEACHER' && courseId && !canManageCourse(currentUser, courseId)) {
            return sendJson(req, res, 403, false, 'Access denied: You can only send alerts for your assigned courses.');
          }
          const matched = enrollments.find(
            e => e.user?.id === targetUserId && (!courseId || e.internship?.id === courseId)
          );
          if (!matched) {
            return sendJson(req, res, 404, false, 'Target student enrollment not found.');
          }
          targets = [matched];
        }

        if (targets.length === 0) {
          return sendJson(req, res, 200, true, 'All students meet or exceed the 75% attendance threshold.', { sentCount: 0, alerts: [] });
        }

        const createdAlerts = [];
        let emailsDispatched = 0;

        for (const enr of targets) {
          const pct = Number(enr.attendancePercentage ?? 0);
          const courseTitle = enr.internship?.title || 'Assigned Course';
          const alertText = customMessage || `Low Attendance Warning: Your attendance in ${courseTitle} is currently ${pct}%, which is below the 75% minimum threshold. Please attend upcoming sessions and submit required work logs.`;
          const maxAlertId = attendanceAlerts.reduce((max, a) => Math.max(max, a.id || 0), 0);
          const alertRecord = {
            id: maxAlertId + 1,
            targetUserId: enr.user?.id,
            studentName: enr.user?.name || 'Student',
            studentEmail: enr.user?.email || '',
            courseId: enr.internship?.id || null,
            courseTitle,
            attendancePercentage: pct,
            message: alertText,
            sentById: currentUser.id,
            sentByName: currentUser.name,
            createdAt: new Date().toISOString()
          };
          attendanceAlerts.unshift(alertRecord);
          createdAlerts.push(alertRecord);

          if (enr.user?.email) {
            sendMailSafe({
              to: enr.user.email,
              subject: `[DIGIFOX Attendance Alert] Below 75% Attendance in ${courseTitle} (${pct}%)`,
              text: `Hello ${enr.user.name || 'Student'},\n\n${alertText}\n\nSent by Faculty: ${currentUser.name}\nDIGIFOX NEO TECHNOLOGIES`
            }).catch(() => { });
            emailsDispatched += 1;
          }
        }

        saveSqliteCollection('attendanceAlerts', attendanceAlerts);
        recordAudit('LOW_ATTENDANCE_ALERT_SENT', currentUser, `Sent ${createdAlerts.length} low-attendance alert(s)`, req);
        return sendJson(
          req,
          res,
          201,
          true,
          `Low attendance alert sent to ${createdAlerts.length} student(s) (emails dispatched: ${emailsDispatched}).`,
          { sentCount: createdAlerts.length, alerts: createdAlerts }
        );
      }

      if (pathname.startsWith('/api/v1/teacher/logs/') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const action = parts.pop();
        const logId = parseInt(parts.pop(), 10);
        const log = dailyLogs.find(l => l.id === logId);
        if (!log) {
          return sendJson(req, res, 404, false, 'Work log not found');
        }
        const enr = enrollments.find(e => e.id === log.enrollmentId);
        if (currentUser.role === 'ROLE_TEACHER' && (!enr || !canManageCourse(currentUser, enr.internship?.id))) {
          return sendJson(req, res, 403, false, 'Access denied: Teachers may only review daily logs for assigned courses.');
        }
        if (action === 'approve') {
          log.approvalStatus = 'APPROVED';
          log.mentorFeedback = parsedBody.feedback || `Verified & approved by Faculty (${currentUser.name})`;
        } else if (action === 'reject') {
          log.approvalStatus = 'REJECTED';
          log.mentorFeedback = parsedBody.feedback || `Revision requested by Faculty (${currentUser.name})`;
        } else {
          return sendJson(req, res, 400, false, 'Action must be approve or reject.');
        }
        if (enr) {
          const enrLogs = dailyLogs.filter(l => l.enrollmentId === enr.id);
          const approvedCount = enrLogs.filter(l => l.approvalStatus === 'APPROVED').length;
          enr.attendancePercentage = enrLogs.length > 0 ? parseFloat(((approvedCount / enrLogs.length) * 100).toFixed(2)) : 100.0;
        }
        recordAudit(action === 'approve' ? 'FACULTY_LOG_APPROVED' : 'FACULTY_LOG_REJECTED', currentUser, `Work log #${logId}`, req);
        return sendJson(req, res, 200, true, `Work log #${logId} ${log.approvalStatus.toLowerCase()}`, log);
      }

      if (pathname.startsWith('/api/v1/teacher/students/') && pathname.endsWith('/profile') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const targetId = parseInt(parts[parts.length - 2], 10);
        const targetUser = users.find(u => u.id === targetId && u.role === 'ROLE_STUDENT');
        if (!targetUser) {
          return sendJson(req, res, 404, false, 'Student account not found.');
        }

        if (currentUser.role === 'ROLE_TEACHER') {
          const assignedIds = Array.isArray(currentUser.assignedCourseIds) ? currentUser.assignedCourseIds : [];
          const hasStudent = enrollments.some(
            e => e.user?.id === targetId && (assignedIds.length === 0 || assignedIds.includes(e.internship?.id))
          );
          if (!hasStudent) {
            return sendJson(req, res, 403, false, 'Access denied: Student is not enrolled in your assigned courses.');
          }
        }

        if (parsedBody.name && String(parsedBody.name).trim().length >= 2) {
          targetUser.name = String(parsedBody.name).trim();
        }
        if (parsedBody.phone !== undefined) {
          const cleanPhone = String(parsedBody.phone || '').trim();
          if (cleanPhone && !isValidTenDigitPhone(cleanPhone)) {
            return sendJson(req, res, 400, false, 'Phone number must be exactly 10 digits (0-9 only).');
          }
          targetUser.phone = cleanPhone;
        }
        if (parsedBody.organizationOrCollege !== undefined) targetUser.organizationOrCollege = String(parsedBody.organizationOrCollege || '').trim();
        if (parsedBody.enrollmentNumber !== undefined) targetUser.enrollmentNumber = String(parsedBody.enrollmentNumber || '').trim();
        if (parsedBody.githubUrl !== undefined) targetUser.githubUrl = String(parsedBody.githubUrl || '').trim();
        if (parsedBody.linkedinUrl !== undefined) targetUser.linkedinUrl = String(parsedBody.linkedinUrl || '').trim();
        if (parsedBody.bio !== undefined) targetUser.bio = String(parsedBody.bio || '').trim();
        if (parsedBody.mentorNotes !== undefined) targetUser.mentorNotes = String(parsedBody.mentorNotes || '').trim();

        enrollments.forEach((e) => {
          if (e.user?.id === targetId) {
            e.user = {
              ...e.user,
              name: targetUser.name,
              phone: targetUser.phone,
              organizationOrCollege: targetUser.organizationOrCollege,
              enrollmentNumber: targetUser.enrollmentNumber
            };
          }
        });

        persistCustomUsers(users);
        saveSqliteCollection('enrollments', enrollments);
        recordAudit('TEACHER_STUDENT_PROFILE_UPDATED', currentUser, `Updated student profile #${targetId} (${targetUser.email})`, req);
        return sendJson(req, res, 200, true, `Student profile updated for ${targetUser.name}`, sanitizeUser(targetUser));
      }

      if (/^\/api\/v1\/teacher\/students\/\d+$/.test(pathname) && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const targetId = parseInt(pathname.split('/').pop(), 10);
        const idx = users.findIndex(u => u.id === targetId && u.role === 'ROLE_STUDENT');
        if (idx === -1) {
          return sendJson(req, res, 404, false, 'Student account not found.');
        }
        if (currentUser.role === 'ROLE_TEACHER') {
          const assignedIds = Array.isArray(currentUser.assignedCourseIds) ? currentUser.assignedCourseIds : [];
          const hasStudent = enrollments.some(
            e => e.user?.id === targetId && (assignedIds.length === 0 || assignedIds.includes(e.internship?.id))
          );
          if (!hasStudent) {
            return sendJson(req, res, 403, false, 'Access denied: Student is not enrolled in your assigned courses.');
          }
        }

        const [removed] = users.splice(idx, 1);
        revokeUserSessions(removed.id, 'USER_DELETED');
        revokeUserTrustedDevices(removed.id, 'USER_DELETED');
        deletedUsersArchive = deletedUsersArchive.filter(entry => entry.deletedUser?.id !== removed.id);
        deletedUsersArchive.unshift({
          deletedUser: removed,
          deletedById: currentUser.id,
          deletedByRole: currentUser.role,
          deletedAt: new Date().toISOString()
        });
        if (deletedUsersArchive.length > 100) deletedUsersArchive.length = 100;
        persistCustomUsers(users);
        saveSqliteCollection('deletedUsersArchive', deletedUsersArchive);
        recordAudit('STUDENT_DELETED_BY_TEACHER', currentUser, `Deleted student ${removed.email}`, req);
        return sendJson(req, res, 200, true, `Student ${removed.email} removed`, {
          id: removed.id,
          email: removed.email,
          name: removed.name,
          role: removed.role,
          canRestore: true
        });
      }

      if (/^\/api\/v1\/teacher\/students\/\d+\/restore$/.test(pathname) && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const targetId = parseInt(parts[parts.length - 2], 10);
        const archIdx = deletedUsersArchive.findIndex(
          entry => entry.deletedUser?.id === targetId && entry.deletedUser?.role === 'ROLE_STUDENT'
        );
        if (archIdx === -1) {
          return sendJson(req, res, 404, false, 'No archived deleted student found to restore.');
        }
        const [restoredEntry] = deletedUsersArchive.splice(archIdx, 1);
        if (!users.some(u => u.id === restoredEntry.deletedUser.id)) {
          users.push(restoredEntry.deletedUser);
        }
        persistCustomUsers(users);
        saveSqliteCollection('deletedUsersArchive', deletedUsersArchive);
        recordAudit('STUDENT_RESTORED', currentUser, `Restored student ${restoredEntry.deletedUser.email}`, req);
        return sendJson(req, res, 200, true, `Student ${restoredEntry.deletedUser.email} restored`, sanitizeUser(restoredEntry.deletedUser));
      }

      if (/^\/api\/v1\/teacher\/enrollments\/\d+\/progress$/.test(pathname) && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.match(/^\/api\/v1\/teacher\/enrollments\/(\d+)\/progress$/)[1], 10);
        const enr = enrollments.find(e => e.id === enrollmentId);
        if (!enr) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (!canManageCourse(currentUser, enr.internship?.id)) {
          return sendJson(req, res, 403, false, 'Access denied: Teachers may only update progress for assigned courses.');
        }

        const course = internships.find(c => c.id === enr.internship?.id);
        const validModuleIds = new Set((course?.modules || []).map(m => m.id));
        if (Array.isArray(parsedBody.completedModuleIds)) {
          enr.completedModuleIds = parsedBody.completedModuleIds.filter(id => validModuleIds.has(id));
        }
        if (parsedBody.status && ['ENROLLED', 'ACTIVE', 'COMPLETED'].includes(String(parsedBody.status).toUpperCase())) {
          enr.status = String(parsedBody.status).toUpperCase();
        }
        if (parsedBody.attendancePercentage !== undefined && !Number.isNaN(Number(parsedBody.attendancePercentage))) {
          const pct = Math.max(0, Math.min(100, Number(parsedBody.attendancePercentage)));
          enr.attendancePercentage = parseFloat(pct.toFixed(2));
        }
        if (parsedBody.mentorRemarks !== undefined) {
          enr.mentorRemarks = String(parsedBody.mentorRemarks || '').trim();
        }
        const totalMods = (course?.modules || []).length;
        if (totalMods > 0 && (enr.completedModuleIds || []).length >= totalMods && enr.status !== 'COMPLETED') {
          enr.status = 'COMPLETED';
        }
        if (enr.status === 'COMPLETED') {
          issueCertificateForEnrollment(enr, currentUser, req);
        }

        saveSqliteCollection('enrollments', enrollments);
        recordAudit('TEACHER_PROGRESS_UPDATED', currentUser, `Updated progress for enrollment #${enrollmentId}`, req);
        return sendJson(req, res, 200, true, `Updated student progress for ${enr.user?.name || 'Student'}`, enr);
      }

      // Teacher Exam Scheduling CRUD
      if (pathname === '/api/v1/teacher/exams' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const list = currentUser.role === 'ROLE_ADMIN'
          ? exams
          : exams.filter(ex => canManageCourse(currentUser, ex.courseId));
        return sendJson(req, res, 200, true, 'Exams retrieved', list);
      }

      if (pathname === '/api/v1/teacher/exams' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const contentType = String(req.headers['content-type'] || '');
        const isMultipart = contentType.includes('multipart/form-data');
        const parsedForm = isMultipart ? parseMultipartFormData(rawBuffer, contentType) : null;
        const fields = isMultipart ? (parsedForm?.fields || {}) : parsedBody;
        const uploadedSyllabus = isMultipart
          ? (parsedForm?.files?.syllabus || parsedForm?.files?.file || parsedForm?.files?.document)
          : null;

        const courseId = parseInt(fields.courseId, 10);
        const title = String(fields.title || '').trim();
        const examDate = String(fields.examDate || '').trim();
        if (!courseId || title.length < 2 || title.length > 160 || !examDate) {
          return sendJson(req, res, 400, false, 'Course, valid exam title (2-160 chars), and exam date are required.');
        }
        const parsedDuration = fields.durationMinutes !== undefined ? Number(fields.durationMinutes) : 60;
        const parsedMaxMarks = fields.maxMarks !== undefined ? Number(fields.maxMarks) : 100;
        if (!Number.isFinite(parsedDuration) || parsedDuration < 10 || parsedDuration > 480) {
          return sendJson(req, res, 400, false, 'Exam duration must be between 10 and 480 minutes.');
        }
        if (!Number.isFinite(parsedMaxMarks) || parsedMaxMarks < 1 || parsedMaxMarks > 1000) {
          return sendJson(req, res, 400, false, 'Exam max marks must be between 1 and 1000.');
        }
        const venueOrLink = String(fields.venueOrLink || 'Online Proctored Portal').trim();
        const instructions = String(fields.instructions || '').trim();
        if (venueOrLink.length > 300 || instructions.length > 4000) {
          return sendJson(req, res, 400, false, 'Exam venue/link or instructions exceed maximum allowed length.');
        }
        if (!canManageCourse(currentUser, courseId)) {
          return sendJson(req, res, 403, false, 'Access denied: Teachers may only schedule exams for assigned courses.');
        }
        const course = internships.find(c => c.id === courseId);
        if (!course) {
          return sendJson(req, res, 404, false, 'Course track not found.');
        }

        let syllabusMeta = {};
        if (uploadedSyllabus && uploadedSyllabus.buffer && uploadedSyllabus.buffer.length > 0) {
          const originalFileName = path.basename(uploadedSyllabus.filename || 'syllabus');
          const safety = inspectUploadedFileSafety(uploadedSyllabus.buffer, originalFileName);
          if (!safety.safe) {
            return sendJson(req, res, 400, false, safety.reason);
          }
          const processed = await optimizeUploadedImage(
            uploadedSyllabus.buffer,
            originalFileName,
            uploadedSyllabus.contentType
          );
          const ext = processed.ext;
          fs.mkdirSync(NOTE_UPLOAD_DIR, { recursive: true });
          const safeBase = path.basename(processed.originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'syllabus';
          const storedFileName = `exam-syllabus-${courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
          await fs.promises.writeFile(path.join(NOTE_UPLOAD_DIR, storedFileName), processed.buffer);
          syllabusMeta = {
            syllabusFileName: storedFileName,
            syllabusOriginalFileName: processed.originalFileName,
            syllabusMimeType: processed.mimeType,
            syllabusFileSizeBytes: processed.buffer.length
          };
        }

        const maxExamId = exams.reduce((max, ex) => Math.max(max, ex.id || 0), 0);
        const created = {
          id: maxExamId + 1,
          courseId,
          courseTitle: course.title,
          title,
          examType: String(fields.examType || 'Assessment').trim().slice(0, 60),
          examDate,
          startTime: String(fields.startTime || '10:00').trim().slice(0, 20),
          durationMinutes: Math.round(parsedDuration),
          maxMarks: Math.round(parsedMaxMarks),
          venueOrLink,
          instructions,
          ...syllabusMeta,
          status: 'SCHEDULED',
          scheduledBy: currentUser.name,
          createdAt: new Date().toISOString()
        };
        exams.unshift(created);
        saveSqliteCollection('exams', exams);
        recordAudit('EXAM_SCHEDULED', currentUser, `Scheduled "${created.title}" for ${course.title} on ${examDate}`, req);
        return sendJson(req, res, 201, true, `Exam "${created.title}" scheduled for ${examDate}`, created);
      }

      if (/^\/api\/v1\/teacher\/exams\/\d+$/.test(pathname) && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const examId = parseInt(pathname.match(/^\/api\/v1\/teacher\/exams\/(\d+)$/)[1], 10);
        const exam = exams.find(ex => ex.id === examId);
        if (!exam) return sendJson(req, res, 404, false, 'Exam not found.');
        if (!canManageCourse(currentUser, exam.courseId)) {
          return sendJson(req, res, 403, false, 'Access denied for this course exam.');
        }

        const contentType = String(req.headers['content-type'] || '');
        const isMultipart = contentType.includes('multipart/form-data');
        const parsedForm = isMultipart ? parseMultipartFormData(rawBuffer, contentType) : null;
        const fields = isMultipart ? (parsedForm?.fields || {}) : parsedBody;
        const uploadedSyllabus = isMultipart
          ? (parsedForm?.files?.syllabus || parsedForm?.files?.file || parsedForm?.files?.document)
          : null;

        if (fields.title !== undefined) {
          const nextTitle = String(fields.title || '').trim();
          if (nextTitle.length < 2 || nextTitle.length > 160) {
            return sendJson(req, res, 400, false, 'Exam title must be between 2 and 160 characters.');
          }
          exam.title = nextTitle;
        }
        if (fields.examType) exam.examType = String(fields.examType).trim().slice(0, 60);
        if (fields.examDate) exam.examDate = String(fields.examDate).trim();
        if (fields.startTime !== undefined) exam.startTime = String(fields.startTime || '').trim().slice(0, 20);
        if (fields.durationMinutes !== undefined) {
          const d = Number(fields.durationMinutes);
          if (!Number.isFinite(d) || d < 10 || d > 480) {
            return sendJson(req, res, 400, false, 'Exam duration must be between 10 and 480 minutes.');
          }
          exam.durationMinutes = Math.round(d);
        }
        if (fields.maxMarks !== undefined) {
          const m = Number(fields.maxMarks);
          if (!Number.isFinite(m) || m < 1 || m > 1000) {
            return sendJson(req, res, 400, false, 'Exam max marks must be between 1 and 1000.');
          }
          exam.maxMarks = Math.round(m);
        }
        if (fields.venueOrLink !== undefined) {
          const nextVenue = String(fields.venueOrLink || '').trim();
          if (nextVenue.length > 300) {
            return sendJson(req, res, 400, false, 'Exam venue/link exceeds maximum allowed length (300 chars).');
          }
          exam.venueOrLink = nextVenue;
        }
        if (fields.instructions !== undefined) {
          const nextInstructions = String(fields.instructions || '').trim();
          if (nextInstructions.length > 4000) {
            return sendJson(req, res, 400, false, 'Exam instructions exceed maximum allowed length (4000 chars).');
          }
          exam.instructions = nextInstructions;
        }
        if (fields.status && ['SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(String(fields.status).toUpperCase())) {
          exam.status = String(fields.status).toUpperCase();
        }

        if (uploadedSyllabus && uploadedSyllabus.buffer && uploadedSyllabus.buffer.length > 0) {
          const originalFileName = path.basename(uploadedSyllabus.filename || 'syllabus');
          const safety = inspectUploadedFileSafety(uploadedSyllabus.buffer, originalFileName);
          if (!safety.safe) {
            return sendJson(req, res, 400, false, safety.reason);
          }
          const processed = await optimizeUploadedImage(
            uploadedSyllabus.buffer,
            originalFileName,
            uploadedSyllabus.contentType
          );
          const ext = processed.ext;
          if (exam.syllabusFileName) {
            try {
              const oldPath = path.join(NOTE_UPLOAD_DIR, path.basename(exam.syllabusFileName));
              if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            } catch (e) {}
          }
          fs.mkdirSync(NOTE_UPLOAD_DIR, { recursive: true });
          const safeBase = path.basename(processed.originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'syllabus';
          const storedFileName = `exam-syllabus-${exam.courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
          await fs.promises.writeFile(path.join(NOTE_UPLOAD_DIR, storedFileName), processed.buffer);
          exam.syllabusFileName = storedFileName;
          exam.syllabusOriginalFileName = processed.originalFileName;
          exam.syllabusMimeType = processed.mimeType;
          exam.syllabusFileSizeBytes = processed.buffer.length;
        } else if (fields.removeSyllabus === 'true' || fields.removeSyllabus === true) {
          if (exam.syllabusFileName) {
            try {
              const oldPath = path.join(NOTE_UPLOAD_DIR, path.basename(exam.syllabusFileName));
              if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            } catch (e) {}
          }
          delete exam.syllabusFileName;
          delete exam.syllabusOriginalFileName;
          delete exam.syllabusMimeType;
          delete exam.syllabusFileSizeBytes;
        }

        exam.updatedAt = new Date().toISOString();
        saveSqliteCollection('exams', exams);
        recordAudit('EXAM_UPDATED', currentUser, `Updated exam #${examId} (${exam.title})`, req);
        return sendJson(req, res, 200, true, `Exam "${exam.title}" updated`, exam);
      }

      if (/^\/api\/v1\/teacher\/exams\/\d+$/.test(pathname) && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const examId = parseInt(pathname.match(/^\/api\/v1\/teacher\/exams\/(\d+)$/)[1], 10);
        const idx = exams.findIndex(ex => ex.id === examId);
        if (idx === -1) return sendJson(req, res, 404, false, 'Exam not found.');
        if (!canManageCourse(currentUser, exams[idx].courseId)) {
          return sendJson(req, res, 403, false, 'Access denied for this course exam.');
        }
        const [removed] = exams.splice(idx, 1);
        if (removed?.syllabusFileName) {
          try {
            const p = path.join(NOTE_UPLOAD_DIR, path.basename(removed.syllabusFileName));
            if (fs.existsSync(p)) fs.unlinkSync(p);
          } catch (e) {}
        }
        saveSqliteCollection('exams', exams);
        recordAudit('EXAM_DELETED', currentUser, `Removed exam "${removed.title}"`, req);
        return sendJson(req, res, 200, true, `Exam "${removed.title}" removed`);
      }

      // Teacher Document & Note Sharing CRUD
      if (pathname === '/api/v1/teacher/notes' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const list = currentUser.role === 'ROLE_ADMIN'
          ? courseNotes
          : courseNotes.filter(n => canManageCourse(currentUser, n.courseId));
        return sendJson(req, res, 200, true, 'Shared course notes retrieved', list);
      }

    if (pathname === '/api/v1/teacher/notes/upload' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const contentType = req.headers['content-type'] || '';
      if (!contentType.includes('multipart/form-data')) {
        return sendJson(req, res, 400, false, 'Multipart form data is required to upload a document.');
      }
      const parsedForm = parseMultipartFormData(rawBuffer, contentType);
      const uploadedFile = parsedForm?.files?.file || parsedForm?.files?.document;
      const courseId = parseInt(parsedForm?.fields?.courseId, 10);
      const title = String(parsedForm?.fields?.title || '').trim();

      if (!courseId || !uploadedFile || !uploadedFile.buffer || uploadedFile.buffer.length === 0) {
        return sendJson(req, res, 400, false, 'Course and document file are required.');
      }
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only share documents for assigned courses.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) return sendJson(req, res, 404, false, 'Course track not found.');

      const originalFileName = path.basename(uploadedFile.filename || 'document');
      const safety = inspectUploadedFileSafety(uploadedFile.buffer, originalFileName);
      if (!safety.safe) {
        return sendJson(req, res, 400, false, safety.reason);
      }
      const processed = await optimizeUploadedImage(
        uploadedFile.buffer,
        originalFileName,
        uploadedFile.contentType
      );
      const ext = processed.ext;

      fs.mkdirSync(NOTE_UPLOAD_DIR, { recursive: true });
      const safeBase = path.basename(processed.originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'note';
      const storedFileName = `note-${courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
      fs.writeFileSync(path.join(NOTE_UPLOAD_DIR, storedFileName), processed.buffer);

      const maxNoteId = courseNotes.reduce((max, n) => Math.max(max, n.id || 0), 0);
      const created = {
        id: maxNoteId + 1,
        courseId,
        courseTitle: course.title,
        title: title || path.basename(processed.originalFileName, ext).replace(/[-_]+/g, ' '),
        category: normalizeNoteCategory(parsedForm.fields.category),
        content: String(parsedForm.fields.content || '').trim(),
        resourceUrl: null,
        sourceType: 'UPLOAD',
        fileName: storedFileName,
        originalFileName: processed.originalFileName,
        mimeType: processed.mimeType,
        fileSizeBytes: processed.buffer.length,
        sharedBy: currentUser.name,
        createdAt: new Date().toISOString()
      };
      courseNotes.unshift(created);
      saveSqliteCollection('courseNotes', courseNotes);
      recordAudit('COURSE_NOTE_UPLOADED', currentUser, `Shared file "${created.title}" to ${course.title}`, req);
      return sendJson(req, res, 201, true, `Document "${created.title}" shared with ${course.title}`, created);
    }

      if (pathname === '/api/v1/teacher/notes' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const courseId = parseInt(parsedBody.courseId, 10);
      const title = String(parsedBody.title || '').trim();
      const content = String(parsedBody.content || '').trim();
      const resourceUrl = String(parsedBody.resourceUrl || '').trim();
      if (!courseId || title.length < 2 || (!content && !resourceUrl)) {
        return sendJson(req, res, 400, false, 'Course, note title, and either note content or resource URL are required.');
      }
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only share notes for assigned courses.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) return sendJson(req, res, 404, false, 'Course track not found.');

      const maxNoteId = courseNotes.reduce((max, n) => Math.max(max, n.id || 0), 0);
      const created = {
        id: maxNoteId + 1,
        courseId,
        courseTitle: course.title,
        title,
        category: normalizeNoteCategory(parsedBody.category),
        content,
        resourceUrl: resourceUrl || null,
        sourceType: resourceUrl ? 'LINK' : 'TEXT_NOTE',
        fileName: null,
        originalFileName: null,
        mimeType: null,
        fileSizeBytes: 0,
        sharedBy: currentUser.name,
        createdAt: new Date().toISOString()
      };
      courseNotes.unshift(created);
      saveSqliteCollection('courseNotes', courseNotes);
      recordAudit('COURSE_NOTE_SHARED', currentUser, `Shared note "${created.title}" to ${course.title}`, req);
      return sendJson(req, res, 201, true, `Note "${created.title}" shared with ${course.title}`, created);
    }

    if (/^\/api\/v1\/teacher\/notes\/\d+$/.test(pathname) && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const noteId = parseInt(pathname.match(/^\/api\/v1\/teacher\/notes\/(\d+)$/)[1], 10);
      const note = courseNotes.find(n => n.id === noteId);
      if (!note) return sendJson(req, res, 404, false, 'Shared note not found.');
      if (!canManageCourse(currentUser, note.courseId)) {
        return sendJson(req, res, 403, false, 'Access denied for this course note.');
      }

      const rawContentType = String(req.headers['content-type'] || '');
      const contentType = rawContentType.toLowerCase();
      if (contentType.includes('multipart/form-data')) {
        const parsedForm = parseMultipartFormData(rawBuffer, rawContentType);
        const fields = parsedForm?.fields || {};
        const uploadedFile = parsedForm?.files?.file || parsedForm?.files?.document;
        if (fields.courseId) {
          const nextCourseId = parseInt(fields.courseId, 10);
          const nextCourse = internships.find(c => c.id === nextCourseId);
          if (nextCourse && canManageCourse(currentUser, nextCourseId)) {
            note.courseId = nextCourseId;
            note.courseTitle = nextCourse.title;
          }
        }
        if (fields.title && String(fields.title).trim().length >= 2) note.title = String(fields.title).trim();
        if (fields.category) note.category = normalizeNoteCategory(fields.category);
        if (fields.content !== undefined) note.content = String(fields.content || '').trim();
        if (fields.resourceUrl !== undefined) note.resourceUrl = String(fields.resourceUrl || '').trim() || null;
        if (uploadedFile && uploadedFile.buffer && uploadedFile.buffer.length > 0) {
          const originalFileName = path.basename(uploadedFile.filename || 'document');
          const safety = inspectUploadedFileSafety(uploadedFile.buffer, originalFileName);
          if (!safety.safe) {
            return sendJson(req, res, 400, false, safety.reason);
          }
          const processed = await optimizeUploadedImage(
            uploadedFile.buffer,
            originalFileName,
            uploadedFile.contentType
          );
          const ext = processed.ext;
          if (note.fileName) {
            try {
              const oldPath = path.join(NOTE_UPLOAD_DIR, path.basename(note.fileName));
              if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            } catch (e) {}
          }
          fs.mkdirSync(NOTE_UPLOAD_DIR, { recursive: true });
          const safeBase = path.basename(processed.originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'note';
          const storedFileName = `note-${note.courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
          await fs.promises.writeFile(path.join(NOTE_UPLOAD_DIR, storedFileName), processed.buffer);
          note.sourceType = 'UPLOAD';
          note.fileName = storedFileName;
          note.originalFileName = processed.originalFileName;
          note.mimeType = processed.mimeType;
          note.fileSizeBytes = processed.buffer.length;
        }
      } else {
        if (parsedBody.courseId) {
          const nextCourseId = parseInt(parsedBody.courseId, 10);
          const nextCourse = internships.find(c => c.id === nextCourseId);
          if (nextCourse && canManageCourse(currentUser, nextCourseId)) {
            note.courseId = nextCourseId;
            note.courseTitle = nextCourse.title;
          }
        }
        if (parsedBody.title && String(parsedBody.title).trim().length >= 2) note.title = String(parsedBody.title).trim();
        if (parsedBody.category) note.category = normalizeNoteCategory(parsedBody.category);
        if (parsedBody.content !== undefined) note.content = String(parsedBody.content || '').trim();
        if (parsedBody.resourceUrl !== undefined) {
          note.resourceUrl = String(parsedBody.resourceUrl || '').trim() || null;
          if (note.resourceUrl && !note.fileName) note.sourceType = 'LINK';
        }
      }
      note.updatedAt = new Date().toISOString();
      saveSqliteCollection('courseNotes', courseNotes);
      recordAudit('COURSE_NOTE_UPDATED', currentUser, `Updated note #${noteId}`, req);
      return sendJson(req, res, 200, true, `Note "${note.title}" updated`, note);
    }

    if (/^\/api\/v1\/teacher\/notes\/\d+$/.test(pathname) && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const noteId = parseInt(pathname.match(/^\/api\/v1\/teacher\/notes\/(\d+)$/)[1], 10);
      const idx = courseNotes.findIndex(n => n.id === noteId);
      if (idx === -1) return sendJson(req, res, 404, false, 'Shared note not found.');
      if (!canManageCourse(currentUser, courseNotes[idx].courseId)) {
        return sendJson(req, res, 403, false, 'Access denied for this course note.');
      }
      const [removed] = courseNotes.splice(idx, 1);
      if (removed.fileName) {
        try {
          const p = path.join(NOTE_UPLOAD_DIR, path.basename(removed.fileName));
          if (fs.existsSync(p)) fs.unlinkSync(p);
        } catch (e) { }
      }
      saveSqliteCollection('courseNotes', courseNotes);
      recordAudit('COURSE_NOTE_DELETED', currentUser, `Removed note "${removed.title}"`, req);
      return sendJson(req, res, 200, true, `Note "${removed.title}" removed`);
    }

    // =========================================================================
    // 5. ADMIN CONSOLE FULL CRUD & APPLICATION OVERVIEW
    // =========================================================================
    if (pathname === '/api/v1/admin/overview' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const q = (parsedUrl.query.q || '').trim().toLowerCase();
      const filterCourseId = parsedUrl.query.courseId && parsedUrl.query.courseId !== 'ALL'
        ? parseInt(parsedUrl.query.courseId, 10)
        : null;
      const filterStatus = (parsedUrl.query.status || 'ALL').trim().toUpperCase();
      const filterCollege = (parsedUrl.query.collegeOrDept || '').trim().toLowerCase();

      const allTeachers = users.filter(u => u.role === 'ROLE_TEACHER');
      const allStudents = users.filter(u => u.role === 'ROLE_STUDENT');
      const allEvaluators = users.filter(u => u.role === 'ROLE_EVALUATOR');
      const allAdmins = users.filter(u => u.role === 'ROLE_ADMIN');

      const matchesCommonFilters = (u, enrolledCoursesIds = []) => {
        if (filterStatus !== 'ALL' && u.status !== filterStatus) return false;
        if (filterCourseId && !enrolledCoursesIds.includes(filterCourseId)) return false;
        if (filterCollege) {
          const org = (u.organizationOrCollege || '').toLowerCase();
          const dept = (u.departmentName || '').toLowerCase();
          if (!org.includes(filterCollege) && !dept.includes(filterCollege)) return false;
        }
        if (q) {
          const blob = `${u.name || ''} ${u.email || ''} ${u.enrollmentNumber || ''} ${u.organizationOrCollege || ''} ${u.designation || ''} ${u.departmentName || ''} ${u.qualification || ''}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      };

      const filteredTeachers = allTeachers
        .filter(t => matchesCommonFilters(t, Array.isArray(t.assignedCourseIds) ? t.assignedCourseIds : []))
        .map(t => {
          const safe = sanitizeUser(t);
          const assignedIds = Array.isArray(t.assignedCourseIds) ? t.assignedCourseIds : [];
          const assignedCourses = internships.filter(c => assignedIds.includes(c.id)).map(c => ({
            id: c.id,
            title: c.title,
            curriculumCode: c.curriculumCode
          }));
          const studentsCovered = enrollments.filter(e => assignedIds.includes(e.internship?.id)).length;
          return { ...safe, assignedCourses, studentsCovered };
        });

      const filteredStudents = allStudents
        .filter(s => {
          const studentCourseIds = enrollments.filter(e => e.user?.id === s.id).map(e => e.internship?.id).filter(Boolean);
          return matchesCommonFilters(s, studentCourseIds);
        })
        .map(s => {
          const safe = sanitizeUser(s);
          const studentEnrs = enrollments.filter(e => e.user?.id === s.id);
          const avgAttendance = studentEnrs.length > 0
            ? parseFloat((studentEnrs.reduce((sum, e) => sum + (e.attendancePercentage ?? 100), 0) / studentEnrs.length).toFixed(1))
            : 0;
          return {
            ...safe,
            enrollmentsCount: studentEnrs.length,
            enrolledCourses: studentEnrs.map(e => ({
              enrollmentId: e.id,
              courseId: e.internship?.id,
              title: e.internship?.title,
              status: e.status,
              attendancePercentage: e.attendancePercentage
            })),
            avgAttendance
          };
        });

      const courseBreakdown = internships.map(course => {
        const teachersAssigned = allTeachers.filter(t =>
          Array.isArray(t.assignedCourseIds) && t.assignedCourseIds.includes(course.id)
        );
        const courseEnrs = enrollments.filter(e => e.internship?.id === course.id);
        const enrIdSet = new Set(courseEnrs.map(e => e.id));
        const courseLogs = dailyLogs.filter(l => enrIdSet.has(l.enrollmentId));
        const courseCerts = certificates.filter(c => enrIdSet.has(c.enrollmentId) && !c.isRevoked);

        return {
          id: course.id,
          title: course.title,
          curriculumCode: course.curriculumCode,
          technology: course.technology,
          duration: course.duration,
          isActive: course.isActive !== false,
          maxSeats: course.maxSeats || 50,
          modulesCount: (course.modules || []).length,
          videosCount: courseVideos.filter(v => v.courseId === course.id).length,
          teachersCount: teachersAssigned.length,
          studentsCount: courseEnrs.length,
          pendingLogsCount: courseLogs.filter(l => l.approvalStatus === 'PENDING').length,
          approvedLogsCount: courseLogs.filter(l => l.approvalStatus === 'APPROVED').length,
          certificatesCount: courseCerts.length,
          assignedTeachers: teachersAssigned.map(t => ({
            id: t.id,
            name: t.name,
            email: t.email,
            designation: t.designation || 'Technical Faculty',
            status: t.status
          }))
        };
      });

      return sendJson(req, res, 200, true, 'Admin application overview compiled', {
        summary: {
          totalTeachers: allTeachers.length,
          activeTeachers: allTeachers.filter(t => t.status === 'ACTIVE').length,
          filteredTeachersCount: filteredTeachers.length,
          totalStudents: allStudents.length,
          activeStudents: allStudents.filter(s => s.status === 'ACTIVE').length,
          filteredStudentsCount: filteredStudents.length,
          totalEvaluators: allEvaluators.length,
          totalAdmins: allAdmins.length,
          totalUsers: users.length,
          totalCourses: internships.length,
          activeCourses: internships.filter(c => c.isActive !== false).length,
          totalEnrollments: enrollments.length,
          completedEnrollments: enrollments.filter(e => e.status === 'COMPLETED').length,
          pendingLogsCount: dailyLogs.filter(l => l.approvalStatus === 'PENDING').length,
          approvedLogsCount: dailyLogs.filter(l => l.approvalStatus === 'APPROVED').length,
          openGrievancesCount: grievances.filter(g => g.status !== 'RESOLVED').length,
          totalMousCount: collegeMous.length,
          validCertificatesCount: certificates.filter(c => !c.isRevoked).length,
          newLeadsCount: serviceEnquiries.filter(e => (e.pipelineStatus || 'NEW') === 'NEW').length,
          totalLeadsCount: serviceEnquiries.length
        },
        courseBreakdown,
        filteredTeachers,
        filteredStudents
      });
    }

    // 5A. COURSES & INTERCONNECTIONS CRUD
    if (pathname === '/api/v1/admin/internships' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_EVALUATOR']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'All courses retrieved', internships.map(enrichCourse));
    }

    if (pathname === '/api/v1/admin/internships' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      if (!parsedBody.title || !parsedBody.technology || !parsedBody.duration) {
        return sendJson(req, res, 400, false, 'Title, technology stack, and duration are required.');
      }
      const maxId = internships.reduce((max, c) => Math.max(max, c.id || 0), 0);
      const nextId = maxId + 1;
      const newCourse = {
        id: nextId,
        title: parsedBody.title.trim(),
        technology: parsedBody.technology.trim(),
        duration: parsedBody.duration.trim(),
        level: (parsedBody.level || 'Intermediate').trim(),
        description: (parsedBody.description || '').trim(),
        prerequisites: (parsedBody.prerequisites || 'Programming Fundamentals').trim(),
        syllabusSummary: (parsedBody.syllabusSummary || '').trim(),
        maxSeats: parseInt(parsedBody.maxSeats, 10) || 50,
        curriculumCode: (parsedBody.curriculumCode || `DFX-CSE-INT-2026-0${nextId}`).trim(),
        isActive: parsedBody.isActive !== false,
        linkedServiceId: parsedBody.linkedServiceId || 'web-software-dev',
        linkedServiceTitle: parsedBody.linkedServiceTitle || 'Website & Software Development',
        prerequisiteCourseIds: Array.isArray(parsedBody.prerequisiteCourseIds) ? parsedBody.prerequisiteCourseIds.map(Number) : [],
        nextCourseIds: Array.isArray(parsedBody.nextCourseIds) ? parsedBody.nextCourseIds.map(Number) : [],
        modules: Array.isArray(parsedBody.modules) && parsedBody.modules.length > 0
          ? parsedBody.modules
          : [
            { id: `m${nextId}-1`, title: 'Core Architecture & Foundations', hours: 80 },
            { id: `m${nextId}-2`, title: 'Applied Implementation & Testing', hours: 100 },
            { id: `m${nextId}-3`, title: 'Capstone Delivery & Audit Review', hours: 100 }
          ]
      };
      internships.push(newCourse);
      recordAudit('COURSE_CREATED', currentUser, `Created course "${newCourse.title}" (${newCourse.curriculumCode})`, req);
      return sendJson(req, res, 200, true, `Course "${newCourse.title}" created`, enrichCourse(newCourse));
    }

    if (pathname.startsWith('/api/v1/admin/internships/') && !pathname.includes('/videos') && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.split('/').pop(), 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only update courses assigned to them.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) {
        return sendJson(req, res, 404, false, 'Course track not found.');
      }
      if (parsedBody.title !== undefined) course.title = parsedBody.title.trim();
      if (parsedBody.technology !== undefined) course.technology = parsedBody.technology.trim();
      if (parsedBody.duration !== undefined) course.duration = parsedBody.duration.trim();
      if (parsedBody.level !== undefined) course.level = parsedBody.level.trim();
      if (parsedBody.description !== undefined) course.description = parsedBody.description.trim();
      if (parsedBody.prerequisites !== undefined) course.prerequisites = parsedBody.prerequisites.trim();
      if (parsedBody.syllabusSummary !== undefined) course.syllabusSummary = parsedBody.syllabusSummary.trim();
      if (parsedBody.maxSeats !== undefined) course.maxSeats = parseInt(parsedBody.maxSeats, 10) || course.maxSeats;
      if (parsedBody.curriculumCode !== undefined) course.curriculumCode = parsedBody.curriculumCode.trim();
      if (parsedBody.isActive !== undefined) course.isActive = Boolean(parsedBody.isActive);
      if (parsedBody.linkedServiceId !== undefined) course.linkedServiceId = parsedBody.linkedServiceId;
      if (parsedBody.linkedServiceTitle !== undefined) course.linkedServiceTitle = parsedBody.linkedServiceTitle;
      if (Array.isArray(parsedBody.prerequisiteCourseIds)) {
        course.prerequisiteCourseIds = parsedBody.prerequisiteCourseIds.map(Number).filter(id => id !== courseId);
      }
      if (Array.isArray(parsedBody.nextCourseIds)) {
        course.nextCourseIds = parsedBody.nextCourseIds.map(Number).filter(id => id !== courseId);
      }
      if (Array.isArray(parsedBody.modules)) {
        course.modules = parsedBody.modules;
      }
      recordAudit('COURSE_UPDATED', currentUser, `Updated course "${course.title}"`, req);
      return sendJson(req, res, 200, true, `Course "${course.title}" updated`, enrichCourse(course));
    }

    if (pathname.startsWith('/api/v1/admin/internships/') && !pathname.includes('/videos') && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.split('/').pop(), 10);
      const idx = internships.findIndex(c => c.id === courseId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'Course track not found.');
      }
      internships.splice(idx, 1);
      // Clean interconnection references in remaining courses
      internships.forEach(c => {
        c.prerequisiteCourseIds = (c.prerequisiteCourseIds || []).filter(id => id !== courseId);
        c.nextCourseIds = (c.nextCourseIds || []).filter(id => id !== courseId);
      });
      users.forEach(u => {
        if (Array.isArray(u.assignedCourseIds)) {
          u.assignedCourseIds = u.assignedCourseIds.filter(id => id !== courseId);
        }
      });
      courseVideos.filter(v => v.courseId === courseId).forEach(removeUploadedVideoFile);
      courseVideos = courseVideos.filter(v => v.courseId !== courseId);
      persistCourseVideos();
      persistCustomUsers(users);
      recordAudit('COURSE_DELETED', currentUser, `Deleted course track #${courseId}`, req);
      return sendJson(req, res, 200, true, `Course track #${courseId} deleted`);
    }

    // 5A-2. COURSE LECTURE VIDEOS UPLOAD & MANAGEMENT + STUDENT ENROLLED ACCESS
    if (/^\/api\/v1\/admin\/internships\/\d+\/videos$/.test(pathname) && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.match(/^\/api\/v1\/admin\/internships\/(\d+)\/videos$/)[1], 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Course videos are restricted to assigned faculty or admin.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) {
        return sendJson(req, res, 404, false, 'Course track not found.');
      }
      const videos = courseVideos.filter(v => v.courseId === courseId).map(serializeCourseVideo);
      return sendJson(req, res, 200, true, `Course videos retrieved for ${course.title}`, videos);
    }

    if (/^\/api\/v1\/admin\/internships\/\d+\/videos\/upload$/.test(pathname) && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.match(/^\/api\/v1\/admin\/internships\/(\d+)\/videos\/upload$/)[1], 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only upload videos to assigned courses.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) {
        return sendJson(req, res, 404, false, 'Target course track not found.');
      }

      const contentType = req.headers['content-type'] || '';
      let title = '';
      let description = '';
      let durationLabel = '';
      let moduleId = '';
      let stagedSourcePath = null;
      let fileSizeBytes = 0;
      let originalFileName = '';
      let mimeType = 'video/mp4';

      fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
      if (contentType.includes('multipart/form-data')) {
        const parsedForm = videoTempPath && fs.existsSync(videoTempPath)
          ? await parseMultipartVideoFileToDisk(videoTempPath, contentType, VIDEO_UPLOAD_DIR)
          : null;
        const uploadedFile = parsedForm?.videoFileMeta;
        if (!uploadedFile || !uploadedFile.stagedPath || uploadedFile.sizeBytes === 0) {
          if (uploadedFile?.stagedPath && fs.existsSync(uploadedFile.stagedPath)) {
            try { fs.unlinkSync(uploadedFile.stagedPath); } catch (e) {}
          }
          return sendJson(req, res, 400, false, 'Please select a valid video file (.mp4, .webm, .mov) to upload.');
        }
        title = (parsedForm.fields.title || '').trim();
        description = (parsedForm.fields.description || '').trim();
        durationLabel = (parsedForm.fields.durationLabel || '').trim();
        moduleId = (parsedForm.fields.moduleId || '').trim();
        originalFileName = uploadedFile.filename || 'lecture.mp4';
        mimeType = uploadedFile.contentType || 'video/mp4';
        stagedSourcePath = uploadedFile.stagedPath;
        fileSizeBytes = uploadedFile.sizeBytes;
      } else {
        const tempStat = videoTempPath && fs.existsSync(videoTempPath) ? fs.statSync(videoTempPath) : null;
        if (!tempStat || tempStat.size === 0) {
          return sendJson(req, res, 400, false, 'Video file payload is empty.');
        }
        title = decodeURIComponent(req.headers['x-video-title'] || '').trim();
        description = decodeURIComponent(req.headers['x-video-description'] || '').trim();
        durationLabel = decodeURIComponent(req.headers['x-video-duration'] || '').trim();
        moduleId = decodeURIComponent(req.headers['x-video-module-id'] || '').trim();
        originalFileName = path.basename(decodeURIComponent(req.headers['x-file-name'] || 'lecture.mp4'));
        mimeType = (contentType || 'video/mp4').split(';')[0].trim().toLowerCase();
        stagedSourcePath = videoTempPath;
        fileSizeBytes = tempStat.size;
      }

      const ext = (path.extname(originalFileName) || '.mp4').toLowerCase();
      if (!ALLOWED_VIDEO_EXTENSIONS.has(ext) || !mimeType.startsWith('video/')) {
        if (stagedSourcePath && fs.existsSync(stagedSourcePath)) {
          try { fs.unlinkSync(stagedSourcePath); } catch (e) {}
        }
        return sendJson(
          req,
          res,
          400,
          false,
          'Unsupported file type. Please upload MP4, WebM, MOV, OGG, or MKV video files.'
        );
      }

      if (!title) {
        title = path.basename(originalFileName, ext).replace(/[-_]+/g, ' ').trim() || 'Course Video Lecture';
      }
      if (moduleId && !(course.modules || []).some(m => m.id === moduleId)) {
        moduleId = '';
      }

      const safeBase = path.basename(originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'lecture';
      const storedFileName = `course-${courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
      const finalVideoPath = path.join(VIDEO_UPLOAD_DIR, storedFileName);
      fs.renameSync(stagedSourcePath, finalVideoPath);

      const maxVideoId = courseVideos.reduce((max, v) => Math.max(max, v.id || 0), 0);
      const createdVideo = {
        id: maxVideoId + 1,
        courseId,
        moduleId,
        title,
        description,
        durationLabel: durationLabel || 'Recorded Session',
        sourceType: 'UPLOAD',
        videoUrl: null,
        fileName: storedFileName,
        originalFileName,
        mimeType: VIDEO_MIME_BY_EXT[ext] || (mimeType.startsWith('video/') ? mimeType : 'video/mp4'),
        fileSizeBytes,
        uploadedBy: currentUser.name,
        uploadedAt: new Date().toISOString()
      };
      courseVideos.push(createdVideo);
      persistCourseVideos();
      recordAudit('COURSE_VIDEO_UPLOADED', currentUser, `Uploaded "${createdVideo.title}" to ${course.title}`, req);
      return sendJson(req, res, 201, true, `Video "${createdVideo.title}" uploaded to ${course.title}`, serializeCourseVideo(createdVideo));
    }

    if (/^\/api\/v1\/admin\/internships\/\d+\/videos$/.test(pathname) && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.match(/^\/api\/v1\/admin\/internships\/(\d+)\/videos$/)[1], 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only add videos to assigned courses.');
      }
      const course = internships.find(c => c.id === courseId);
      if (!course) {
        return sendJson(req, res, 404, false, 'Target course track not found.');
      }

      const title = (parsedBody.title || '').trim();
      const videoUrl = (parsedBody.videoUrl || '').trim();
      if (title.length < 2 || !/^https?:\/\//i.test(videoUrl)) {
        return sendJson(req, res, 400, false, 'Valid lecture title and http/https video URL are required.');
      }
      const moduleId = parsedBody.moduleId && (course.modules || []).some(m => m.id === parsedBody.moduleId)
        ? parsedBody.moduleId
        : '';

      const maxVideoId = courseVideos.reduce((max, v) => Math.max(max, v.id || 0), 0);
      const createdVideo = {
        id: maxVideoId + 1,
        courseId,
        moduleId,
        title,
        description: (parsedBody.description || '').trim(),
        durationLabel: (parsedBody.durationLabel || 'Recorded Session').trim(),
        sourceType: 'EXTERNAL_URL',
        videoUrl,
        fileName: null,
        originalFileName: null,
        mimeType: 'video/external',
        fileSizeBytes: 0,
        uploadedBy: currentUser.name,
        uploadedAt: new Date().toISOString()
      };
      courseVideos.push(createdVideo);
      persistCourseVideos();
      recordAudit('COURSE_VIDEO_LINKED', currentUser, `Added video "${createdVideo.title}" to ${course.title}`, req);
      return sendJson(req, res, 201, true, `Video "${createdVideo.title}" added to ${course.title}`, serializeCourseVideo(createdVideo));
    }

    if (/^\/api\/v1\/admin\/internships\/\d+\/videos\/\d+$/.test(pathname) && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const match = pathname.match(/^\/api\/v1\/admin\/internships\/(\d+)\/videos\/(\d+)$/);
      const courseId = parseInt(match[1], 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only update videos in assigned courses.');
      }
      const videoId = parseInt(match[2], 10);
      const video = courseVideos.find(v => v.id === videoId && v.courseId === courseId);
      if (!video) {
        return sendJson(req, res, 404, false, 'Course video not found.');
      }
      const course = internships.find(c => c.id === courseId);

      const rawContentType = String(req.headers['content-type'] || '');
      const contentType = rawContentType.toLowerCase();
      if (contentType.includes('multipart/form-data')) {
        fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
        const parsedForm = videoTempPath && fs.existsSync(videoTempPath)
          ? await parseMultipartVideoFileToDisk(videoTempPath, rawContentType, VIDEO_UPLOAD_DIR)
          : null;
        const fields = parsedForm?.fields || {};
        const uploadedVideo = parsedForm?.videoFileMeta;
        if (fields.title && String(fields.title).trim().length >= 2) video.title = String(fields.title).trim();
        if (fields.description !== undefined) video.description = String(fields.description).trim();
        if (fields.durationLabel !== undefined) video.durationLabel = String(fields.durationLabel).trim();
        if (fields.moduleId !== undefined) {
          video.moduleId = (course?.modules || []).some(m => m.id === fields.moduleId) ? fields.moduleId : '';
        }
        if (uploadedVideo && uploadedVideo.stagedPath && uploadedVideo.sizeBytes > 0) {
          const origName = path.basename(uploadedVideo.filename || 'lecture.mp4');
          const ext = (path.extname(origName) || '.mp4').toLowerCase();
          const mimeType = (uploadedVideo.contentType || 'video/mp4').split(';')[0].trim().toLowerCase();
          if (!ALLOWED_VIDEO_EXTENSIONS.has(ext) || !mimeType.startsWith('video/')) {
            try { if (fs.existsSync(uploadedVideo.stagedPath)) fs.unlinkSync(uploadedVideo.stagedPath); } catch (e) {}
            return sendJson(req, res, 400, false, 'Unsupported file type. Please upload MP4, WebM, MOV, OGG, or MKV video files.');
          }
          if (video.fileName) {
            try {
              const oldPath = path.join(VIDEO_UPLOAD_DIR, path.basename(video.fileName));
              if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            } catch (e) { }
          }
          const safeBase = path.basename(origName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'lecture';
          const storedFileName = `course-${courseId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
          fs.renameSync(uploadedVideo.stagedPath, path.join(VIDEO_UPLOAD_DIR, storedFileName));
          video.sourceType = 'UPLOAD';
          video.videoUrl = null;
          video.fileName = storedFileName;
          video.originalFileName = origName;
          video.mimeType = VIDEO_MIME_BY_EXT[ext] || (mimeType.startsWith('video/') ? mimeType : 'video/mp4');
          video.fileSizeBytes = uploadedVideo.sizeBytes;
        }
      } else {
        if (parsedBody.title && parsedBody.title.trim().length >= 2) video.title = parsedBody.title.trim();
        if (parsedBody.description !== undefined) video.description = String(parsedBody.description).trim();
        if (parsedBody.durationLabel !== undefined) video.durationLabel = String(parsedBody.durationLabel).trim();
        if (parsedBody.moduleId !== undefined) {
          video.moduleId = (course?.modules || []).some(m => m.id === parsedBody.moduleId) ? parsedBody.moduleId : '';
        }
        if (video.sourceType === 'EXTERNAL_URL' && parsedBody.videoUrl && /^https?:\/\//i.test(parsedBody.videoUrl.trim())) {
          video.videoUrl = parsedBody.videoUrl.trim();
        }
      }
      persistCourseVideos();
      recordAudit('COURSE_VIDEO_UPDATED', currentUser, `Updated video #${videoId} in course #${courseId}`, req);
      return sendJson(req, res, 200, true, `Video "${video.title}" updated`, serializeCourseVideo(video));
    }

    if (/^\/api\/v1\/admin\/internships\/\d+\/videos\/\d+$/.test(pathname) && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_TEACHER']);
      if (!currentUser) return;

      const match = pathname.match(/^\/api\/v1\/admin\/internships\/(\d+)\/videos\/(\d+)$/);
      const courseId = parseInt(match[1], 10);
      if (!canManageCourse(currentUser, courseId)) {
        return sendJson(req, res, 403, false, 'Access denied: Teachers may only remove videos from assigned courses.');
      }
      const videoId = parseInt(match[2], 10);
      const idx = courseVideos.findIndex(v => v.id === videoId && v.courseId === courseId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'Course video not found.');
      }
      const [removed] = courseVideos.splice(idx, 1);
      removeUploadedVideoFile(removed);
      persistCourseVideos();
      recordAudit('COURSE_VIDEO_DELETED', currentUser, `Deleted video "${removed.title}" from course #${courseId}`, req);
      return sendJson(req, res, 200, true, `Video "${removed.title}" removed`);
    }

    if (/^\/api\/v1\/student\/courses\/\d+\/videos$/.test(pathname) && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.match(/^\/api\/v1\/student\/courses\/(\d+)\/videos$/)[1], 10);
      const course = internships.find(c => c.id === courseId);
      if (!course) {
        return sendJson(req, res, 404, false, 'Course track not found.');
      }

      if (currentUser.role === 'ROLE_STUDENT') {
        const isEnrolled = enrollments.some(
          e => e.user?.id === currentUser.id && e.internship?.id === courseId
        );
        if (!isEnrolled) {
          return sendJson(
            req,
            res,
            403,
            false,
            'Access denied: Course lecture videos are restricted to students registered/enrolled in this course.'
          );
        }
      }

      const videos = courseVideos.filter(v => v.courseId === courseId).map(serializeCourseVideo);
      return sendJson(req, res, 200, true, `Lecture videos retrieved for ${course.title}`, videos);
    }

    if (/^\/api\/v1\/courses\/\d+\/videos\/\d+\/stream$/.test(pathname) && req.method === 'GET') {
      const currentUser = getCurrentUser(req);
      if (!currentUser) {
        return sendJson(req, res, 401, false, 'Authentication required to stream course lectures.');
      }

      const streamMatch = pathname.match(/^\/api\/v1\/courses\/(\d+)\/videos\/(\d+)\/stream$/);
      const courseId = parseInt(streamMatch[1], 10);
      const videoId = parseInt(streamMatch[2], 10);
      const video = courseVideos.find(v => v.id === videoId && v.courseId === courseId);
      if (!video) {
        return sendJson(req, res, 404, false, 'Course video not found.');
      }

      if (currentUser.role === 'ROLE_STUDENT') {
        const isEnrolled = enrollments.some(
          e => e.user?.id === currentUser.id && e.internship?.id === courseId
        );
        if (!isEnrolled) {
          return sendJson(req, res, 403, false, 'Access denied: Enroll in this course to stream lecture videos.');
        }
      } else if (currentUser.role === 'ROLE_TEACHER') {
        if (!canManageCourse(currentUser, courseId)) {
          return sendJson(req, res, 403, false, 'Access denied: Teacher not assigned to this course.');
        }
      } else if (!['ROLE_ADMIN', 'ROLE_EVALUATOR'].includes(currentUser.role)) {
        return sendJson(req, res, 403, false, 'Access denied.');
      }

      if (video.sourceType !== 'UPLOAD' || !video.fileName) {
        return sendJson(req, res, 400, false, 'This lecture uses an external URL rather than a local uploaded file.');
      }

      const filePath = path.join(VIDEO_UPLOAD_DIR, path.basename(video.fileName));
      if (!fs.existsSync(filePath)) {
        return sendJson(req, res, 404, false, 'Uploaded video file not found on storage.');
      }

      const stat = fs.statSync(filePath);
      const fileSize = stat.size;
      const range = req.headers.range;
      const corsHeaders = getCorsHeaders(req);
      delete corsHeaders['Content-Type'];

      if (range) {
        const rangeParts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(rangeParts[0], 10);
        const end = rangeParts[1] ? Math.min(parseInt(rangeParts[1], 10), fileSize - 1) : fileSize - 1;
        if (Number.isNaN(start) || start >= fileSize || end < start) {
          res.writeHead(416, { ...corsHeaders, 'Content-Range': `bytes */${fileSize}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          ...corsHeaders,
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': video.mimeType || 'video/mp4',
          'Cache-Control': 'private, max-age=3600'
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      res.writeHead(200, {
        ...corsHeaders,
        'Accept-Ranges': 'bytes',
        'Content-Length': fileSize,
        'Content-Type': video.mimeType || 'video/mp4',
        'Cache-Control': 'private, max-age=3600'
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // 5B. COLLEGE MOUS CRUD
    if (pathname === '/api/v1/admin/mous' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'All institutional MOUs retrieved', collegeMous);
    }

    if (pathname === '/api/v1/admin/mous' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      if (!parsedBody.collegeName || !parsedBody.contactPerson) {
        return sendJson(req, res, 400, false, 'College name and contact person are required.');
      }
      const maxId = collegeMous.reduce((max, m) => Math.max(max, m.id || 0), 0);
      const newMou = {
        id: maxId + 1,
        collegeName: parsedBody.collegeName.trim(),
        collegeCode: (parsedBody.collegeCode || `MOU-DFX-${maxId + 1}`).trim(),
        contactPerson: parsedBody.contactPerson.trim(),
        contactEmail: (parsedBody.contactEmail || '').trim(),
        mouSignDate: parsedBody.mouSignDate || new Date().toISOString().split('T')[0],
        validUntil: parsedBody.validUntil || '2029-12-31',
        activeInternsCount: parseInt(parsedBody.activeInternsCount, 10) || 0,
        mouDocumentUrl: parsedBody.mouDocumentUrl || '#'
      };
      collegeMous.unshift(newMou);
      recordAudit('MOU_CREATED', currentUser, `Published MOU for ${newMou.collegeName}`, req);
      return sendJson(req, res, 200, true, `Institutional MOU created for ${newMou.collegeName}`, newMou);
    }

    if (pathname.startsWith('/api/v1/admin/mous/') && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const mouId = parseInt(pathname.split('/').pop(), 10);
      const mou = collegeMous.find(m => m.id === mouId);
      if (!mou) {
        return sendJson(req, res, 404, false, 'MOU record not found.');
      }
      if (parsedBody.collegeName !== undefined) mou.collegeName = parsedBody.collegeName.trim();
      if (parsedBody.collegeCode !== undefined) mou.collegeCode = parsedBody.collegeCode.trim();
      if (parsedBody.contactPerson !== undefined) mou.contactPerson = parsedBody.contactPerson.trim();
      if (parsedBody.contactEmail !== undefined) mou.contactEmail = parsedBody.contactEmail.trim();
      if (parsedBody.mouSignDate !== undefined) mou.mouSignDate = parsedBody.mouSignDate;
      if (parsedBody.validUntil !== undefined) mou.validUntil = parsedBody.validUntil;
      if (parsedBody.activeInternsCount !== undefined) mou.activeInternsCount = parseInt(parsedBody.activeInternsCount, 10) || 0;
      return sendJson(req, res, 200, true, `Institutional MOU #${mouId} updated`, mou);
    }

    if (pathname.startsWith('/api/v1/admin/mous/') && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const mouId = parseInt(pathname.split('/').pop(), 10);
      const idx = collegeMous.findIndex(m => m.id === mouId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'MOU record not found.');
      }
      collegeMous.splice(idx, 1);
      return sendJson(req, res, 200, true, `Institutional MOU #${mouId} deleted`);
    }

    // 5C. USERS & ROLE ACCESS CRUD
    if (pathname === '/api/v1/admin/users' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendPaginatedJson(req, res, 'User registry retrieved', users.map(sanitizeUser), parsedUrl.query);
    }

    if (pathname === '/api/v1/admin/users' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const name = (parsedBody.name || '').trim();
      const email = (parsedBody.email || '').trim();
      const rawPassword = parsedBody.password || '';
      const role = (parsedBody.role || '').trim().toUpperCase();
      const allowedRoleList = ['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_STUDENT'];
      const isFacultyProvision = role === 'ROLE_TEACHER' || role === 'ROLE_EVALUATOR';
      const autoGenerated = isFacultyProvision && (!rawPassword || Boolean(parsedBody.autoGeneratePassword));

      const adminUserPhone = (parsedBody.phone || '').trim();
      if (!name || !isValidStandardEmail(email) || !allowedRoleList.includes(role) || (!isFacultyProvision && rawPassword.length < 8) || (isFacultyProvision && rawPassword && rawPassword.length < 8)) {
        return sendJson(
          req,
          res,
          400,
          false,
          isFacultyProvision
            ? 'Valid name, standard registered email, and role are required.'
            : 'Valid name, standard email, 8+ char password, and valid role are required.'
        );
      }
      if (adminUserPhone && !isValidTenDigitPhone(adminUserPhone)) {
        return sendJson(req, res, 400, false, 'Phone number must be exactly 10 digits (0-9 only).');
      }
      if (findUserByEmail(email)) {
        return sendJson(req, res, 400, false, 'An account with this email already exists.');
      }

      const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
      const assignedCourseIds = Array.isArray(parsedBody.assignedCourseIds)
        ? parsedBody.assignedCourseIds.map(Number).filter(id => internships.some(c => c.id === id))
        : [];
      const assignedCollege = (parsedBody.assignedCollege || '').trim();
      const orgValue = assignedCollege && (!parsedBody.organizationOrCollege || parsedBody.organizationOrCollege.trim() === 'DIGIFOX NEO TECHNOLOGIES')
        ? assignedCollege
        : (parsedBody.organizationOrCollege || assignedCollege || 'DIGIFOX NEO TECHNOLOGIES').trim();
      const generatedPassword = autoGenerated ? generateStrongRandomPassword(14) : rawPassword;
      const enforceFirstLogin = isFacultyProvision;
      const created = {
        id: maxId + 1,
        name,
        email,
        passwordHash: await runBoundedAuthScrypt(() => hashPasswordAsync(generatedPassword)),
        role,
        status: 'PENDING_VERIFICATION',
        emailVerified: false,
        firstLoginOtpPending: enforceFirstLogin,
        mustChangePassword: enforceFirstLogin,
        phone: (parsedBody.phone || '').trim(),
        organizationOrCollege: orgValue,
        assignedCollege: role === 'ROLE_EVALUATOR' ? (assignedCollege || orgValue) : assignedCollege,
        enrollmentNumber: (parsedBody.enrollmentNumber || (role === 'ROLE_TEACHER' ? `FAC-DFX-${maxId + 1}` : role === 'ROLE_EVALUATOR' ? `EVL-DFX-${maxId + 1}` : `USR-DFX-${maxId + 1}`)).trim(),
        designation: (parsedBody.designation || (role === 'ROLE_TEACHER' ? 'Technical Faculty & Mentor' : role === 'ROLE_EVALUATOR' ? 'College Academic Evaluator' : '')).trim(),
        qualification: (parsedBody.qualification || '').trim(),
        departmentName: (parsedBody.departmentName || '').trim(),
        experienceYears: parseInt(parsedBody.experienceYears, 10) || 0,
        bio: (parsedBody.bio || '').trim(),
        assignedCourseIds
      };
      users.push(created);
      persistCustomUsers(users);
      recordSecurityEvent('USER_PROVISIONED', created, req, `Created by ${currentUser.email}; autoGenerated=${autoGenerated}`);
      recordAudit(
        'USER_PROVISIONED',
        currentUser,
        `Created ${role} account for ${email} (credentials dispatched without OTP; first-login OTP + password change enforced)`,
        req
      );

      const assignedCourseTitles = assignedCourseIds
        .map(cid => internships.find(c => c.id === cid)?.title)
        .filter(Boolean);

      // Dispatch credentials email with registered email + generated strong password (NO OTP included)
      sendProvisionedCredentialsEmail({
        name: created.name,
        email: created.email,
        password: generatedPassword,
        role: created.role,
        organizationOrCollege: created.assignedCollege || created.organizationOrCollege,
        assignedCourseTitles,
        requirePasswordChange: enforceFirstLogin
      }).then(mailRes => {
        return sendJson(
          req,
          res,
          200,
          true,
          mailRes.sent
            ? `${role === 'ROLE_TEACHER' ? 'Teacher' : role === 'ROLE_EVALUATOR' ? 'Evaluator' : 'User'} account created for ${email}. Login credentials (generated strong password, no OTP) sent to ${email}. First-login OTP & password setup will trigger on initial sign-in.`
            : `Account created for ${email} (PENDING_VERIFICATION), but credential email delivery failed. Verify SMTP settings on the server.`,
          {
            ...sanitizeUser(created),
            autoGeneratedPassword: autoGenerated,
            firstLoginOtpEnforced: enforceFirstLogin,
            credentialsEmailed: mailRes.sent,
            emailDispatched: mailRes.sent
          }
        );
      });
      return;
    }

    if (pathname === '/api/v1/admin/attendance' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'Admin attendance ledger retrieved', attendanceRecords);
    }

    if (pathname === '/api/v1/admin/attendance' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const targetUserId = parseInt(parsedBody.targetUserId, 10);
      const courseId = parsedBody.courseId ? parseInt(parsedBody.courseId, 10) : null;
      const status = String(parsedBody.status || 'PRESENT').trim().toUpperCase();
      const date = String(parsedBody.date || new Date().toISOString().split('T')[0]).trim();
      const remarks = String(parsedBody.remarks || '').trim();

      if (!['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status)) {
        return sendJson(req, res, 400, false, 'Attendance status must be PRESENT, ABSENT, LATE, or EXCUSED.');
      }
      const targetUser = users.find(u => u.id === targetUserId && ['ROLE_TEACHER', 'ROLE_STUDENT'].includes(u.role));
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'Target teacher or student account not found.');
      }

      const course = courseId ? internships.find(c => c.id === courseId) : null;
      const existing = attendanceRecords.find(a => a.targetUserId === targetUserId && a.courseId === courseId && a.date === date);
      let record;
      if (existing) {
        existing.status = status;
        existing.remarks = remarks;
        existing.markedById = currentUser.id;
        existing.markedByName = currentUser.name;
        existing.markedByRole = currentUser.role;
        existing.updatedAt = new Date().toISOString();
        record = existing;
      } else {
        const maxAttId = attendanceRecords.reduce((max, a) => Math.max(max, a.id || 0), 0);
        record = {
          id: maxAttId + 1,
          targetUserId,
          targetRole: targetUser.role,
          targetName: targetUser.name,
          targetEmail: targetUser.email,
          courseId,
          courseTitle: course?.title || (targetUser.role === 'ROLE_TEACHER' ? 'Faculty Attendance' : 'General Cohort'),
          date,
          status,
          remarks,
          markedById: currentUser.id,
          markedByName: currentUser.name,
          markedByRole: currentUser.role,
          updatedAt: new Date().toISOString()
        };
        attendanceRecords.unshift(record);
      }

      if (targetUser.role === 'ROLE_STUDENT' && courseId) {
        recalculateEnrollmentAttendance(targetUserId, courseId);
      }
      recordAudit('ADMIN_ATTENDANCE_MARKED', currentUser, `${targetUser.role} ${targetUser.email} -> ${status} (${date})`, req);
      return sendJson(req, res, 200, true, `Marked ${targetUser.name} (${targetUser.role}) as ${status} for ${date}`, record);
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/verify-otp') && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      const otp = String(parsedBody.otp || '').replace(/\D/g, '');
      if (otp.length !== 6) {
        return sendJson(req, res, 400, false, 'Please enter the 6-digit verification OTP.');
      }
      const check = verifyOtpRecord(targetUser.email, 'ACCOUNT_VERIFY', otp);
      if (!check.ok) {
        return sendJson(req, res, check.status, false, check.message);
      }

      const tempPassword = generateStrongRandomPassword(14);
      targetUser.status = 'ACTIVE';
      targetUser.emailVerified = true;
      targetUser.verifiedAt = new Date().toISOString();
      targetUser.passwordHash = await runBoundedAuthScrypt(() => hashPasswordAsync(tempPassword));
      targetUser.mustChangePassword = true;
      targetUser.passwordUpdatedByUser = false;
      persistCustomUsers(users);

      const assignedCourseTitles = (Array.isArray(targetUser.assignedCourseIds) ? targetUser.assignedCourseIds : [])
        .map(cid => internships.find(c => c.id === cid)?.title)
        .filter(Boolean);

      recordAudit('ADMIN_OTP_VERIFIED_CREDENTIALS_SENT', currentUser, `Verified OTP for ${targetUser.email} and issued temporary random credentials`, req);
      sendProvisionedCredentialsEmail({
        name: targetUser.name,
        email: targetUser.email,
        password: tempPassword,
        role: targetUser.role,
        organizationOrCollege: targetUser.assignedCollege || targetUser.organizationOrCollege,
        assignedCourseTitles,
        requirePasswordChange: true
      }).then(mailRes => {
        if (!mailRes.sent) {
          return sendJson(
            req,
            res,
            502,
            false,
            `OTP verified and account activated, but SMTP failed to deliver credentials (${mailRes.error}).`,
            { ...sanitizeUser(targetUser), credentialsEmailed: false, emailDispatched: false }
          );
        }
        return sendJson(
          req,
          res,
          200,
          true,
          `OTP verified! Strong random temporary credentials have been emailed to ${targetUser.email}.`,
          { ...sanitizeUser(targetUser), credentialsEmailed: true, emailDispatched: true }
        );
      });
      return;
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/resend-otp') && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      if (targetUser.status === 'ACTIVE') {
        return sendJson(req, res, 400, false, 'This account is already verified and active.');
      }
      const otpTicket = createOtpRecord(targetUser.email, 'ACCOUNT_VERIFY', false);
      sendAccountVerificationOtpEmail({
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        otp: otpTicket.otp,
        expiresInMinutes: 10,
        organizationOrCollege: targetUser.organizationOrCollege
      }).then(mailRes => {
        if (!mailRes.sent) {
          return sendJson(req, res, 502, false, `Failed to resend OTP (${mailRes.error}).`, { emailDispatched: false });
        }
        recordAudit('USER_OTP_RESENT', currentUser, `Resent activation OTP to ${targetUser.email}`, req);
        return sendJson(req, res, 200, true, `Verification OTP resent to ${targetUser.email}.`, { emailDispatched: true });
      });
      return;
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/revoke-sessions') && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = findUserById(targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }

      revokeUserSessions(targetUser.id, `ADMIN_REVOKED:${currentUser.email}`);
      revokeUserTrustedDevices(targetUser.id, `ADMIN_REVOKED:${currentUser.email}`);
      recordSecurityEvent('ADMIN_REVOKED_SESSIONS', targetUser, req, `Admin ${currentUser.email} revoked sessions & trusted devices`);
      recordAudit('ADMIN_REVOKED_SESSIONS', currentUser, `Revoked active sessions & trusted devices for ${targetUser.email}`, req);
      return sendJson(
        req,
        res,
        200,
        true,
        `All active sessions and trusted devices revoked for ${targetUser.email}. OTP will be required on their next sign-in.`,
        { userId: targetUser.id, email: targetUser.email }
      );
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/status') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = findUserById(targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      if (targetUser.id === currentUser.id) {
        return sendJson(req, res, 400, false, 'Administrators cannot suspend their own active session.');
      }
      const nextStatus = String(parsedBody.status || '').toUpperCase();
      if (!['ACTIVE', 'SUSPENDED'].includes(nextStatus)) {
        return sendJson(req, res, 400, false, 'Status must be ACTIVE or SUSPENDED.');
      }
      targetUser.status = nextStatus;
      if (nextStatus === 'ACTIVE') {
        targetUser.emailVerified = true;
        targetUser.firstLoginOtpPending = false;
        targetUser.mustChangePassword = false;
        targetUser.verifiedAt = targetUser.verifiedAt || new Date().toISOString();
        targetUser.activatedAt = targetUser.activatedAt || new Date().toISOString();
      } else {
        revokeUserSessions(targetUser.id, 'ACCOUNT_SUSPENDED');
        revokeUserTrustedDevices(targetUser.id, 'ACCOUNT_SUSPENDED');
      }
      persistCustomUsers(users);
      recordSecurityEvent('USER_STATUS_UPDATED', targetUser, req, `Status=${nextStatus} by ${currentUser.email}`);
      recordAudit('USER_STATUS_UPDATED', currentUser, `${targetUser.email} -> ${nextStatus}`, req);
      return sendJson(req, res, 200, true, `User #${targetId} status updated to ${nextStatus}`, sanitizeUser(targetUser));
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/role') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      if (targetUser.id === currentUser.id) {
        return sendJson(req, res, 400, false, 'Administrators cannot reassign their own active role.');
      }
      const nextRole = (parsedBody.role || '').toUpperCase();
      if (!['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_STUDENT'].includes(nextRole)) {
        return sendJson(req, res, 400, false, 'Role must be ROLE_ADMIN, ROLE_TEACHER, ROLE_EVALUATOR, or ROLE_STUDENT.');
      }
      targetUser.role = nextRole;
      persistCustomUsers(users);
      revokeUserSessions(targetUser.id, `ROLE_CHANGED:${nextRole}`);
      recordSecurityEvent('USER_ROLE_UPDATED', targetUser, req, `Role=${nextRole} by ${currentUser.email}`);
      recordAudit('USER_ROLE_UPDATED', currentUser, `${targetUser.email} -> ${nextRole}`, req);
      return sendJson(req, res, 200, true, `User #${targetId} reassigned to ${nextRole}`, sanitizeUser(targetUser));
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/profile') && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }

      const profile = sanitizeUser(targetUser);
      if (targetUser.role === 'ROLE_TEACHER' || targetUser.role === 'ROLE_EVALUATOR') {
        const assignedIds = Array.isArray(targetUser.assignedCourseIds) ? targetUser.assignedCourseIds : [];
        const assignedCourses = internships.filter(c => assignedIds.includes(c.id)).map(enrichCourse);
        const studentsInCourses = enrollments.filter(e => assignedIds.includes(e.internship?.id));
        const enrIdSet = new Set(studentsInCourses.map(e => e.id));
        const logsInCourses = dailyLogs.filter(l => enrIdSet.has(l.enrollmentId));
        return sendJson(req, res, 200, true, 'Faculty profile dossier retrieved', {
          profileType: 'FACULTY',
          profile,
          assignedCourses,
          studentsInAssignedCourses: studentsInCourses.map(e => ({
            enrollmentId: e.id,
            studentId: e.user?.id,
            studentName: e.user?.name,
            studentEmail: e.user?.email,
            courseTitle: e.internship?.title,
            attendancePercentage: e.attendancePercentage,
            status: e.status
          })),
          pendingLogsCount: logsInCourses.filter(l => l.approvalStatus === 'PENDING').length,
          approvedLogsCount: logsInCourses.filter(l => l.approvalStatus === 'APPROVED').length,
          remarksCount: evaluatorRemarks.filter(r => r.evaluatorId === targetUser.id).length
        });
      }

      const studentEnrollments = enrollments.filter(e => e.user?.id === targetUser.id).map(e => {
        const liveCourse = internships.find(c => c.id === e.internship?.id);
        const totalModules = (liveCourse?.modules || e.internship?.modules || []).length;
        const doneModules = (e.completedModuleIds || []).length;
        return {
          ...e,
          internship: liveCourse ? enrichCourse(liveCourse) : e.internship,
          moduleCompletionPct: totalModules > 0 ? Math.round((doneModules / totalModules) * 100) : 0
        };
      });
      const studentEnrIds = new Set(studentEnrollments.map(e => e.id));
      const studentLogs = dailyLogs.filter(l => studentEnrIds.has(l.enrollmentId));
      const totalApprovedHours = studentLogs
        .filter(l => l.approvalStatus === 'APPROVED')
        .reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
      const studentCerts = certificates.filter(c => studentEnrIds.has(c.enrollmentId));
      const studentRemarks = evaluatorRemarks.filter(r => studentEnrIds.has(r.enrollmentId));
      const studentGrievances = grievances.filter(g => g.userId === targetUser.id);

      return sendJson(req, res, 200, true, 'Student profile dossier retrieved', {
        profileType: 'STUDENT',
        profile,
        enrollments: studentEnrollments,
        totalApprovedHours: parseFloat(totalApprovedHours.toFixed(2)),
        logs: studentLogs,
        certificates: studentCerts,
        evaluatorRemarks: studentRemarks,
        grievances: studentGrievances
      });
    }

    if (
      pathname.startsWith('/api/v1/admin/users/') &&
      !pathname.endsWith('/status') &&
      !pathname.endsWith('/role') &&
      !pathname.endsWith('/resend-otp') &&
      !pathname.endsWith('/revoke-sessions') &&
      !pathname.endsWith('/profile') &&
      req.method === 'PUT'
    ) {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const targetId = parseInt(pathname.split('/').pop(), 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }

      if (parsedBody.name && parsedBody.name.trim().length >= 2) targetUser.name = parsedBody.name.trim();
      if (parsedBody.phone !== undefined) targetUser.phone = String(parsedBody.phone).trim();
      if (parsedBody.assignedCollege !== undefined) {
        targetUser.assignedCollege = String(parsedBody.assignedCollege).trim();
        if (targetUser.role === 'ROLE_EVALUATOR' && targetUser.assignedCollege) {
          targetUser.organizationOrCollege = targetUser.assignedCollege;
        }
      }
      if (parsedBody.organizationOrCollege !== undefined) targetUser.organizationOrCollege = String(parsedBody.organizationOrCollege).trim();
      if (parsedBody.enrollmentNumber !== undefined) targetUser.enrollmentNumber = String(parsedBody.enrollmentNumber).trim();
      if (parsedBody.designation !== undefined) targetUser.designation = String(parsedBody.designation).trim();
      if (parsedBody.qualification !== undefined) targetUser.qualification = String(parsedBody.qualification).trim();
      if (parsedBody.departmentName !== undefined) targetUser.departmentName = String(parsedBody.departmentName).trim();
      if (parsedBody.experienceYears !== undefined) targetUser.experienceYears = parseInt(parsedBody.experienceYears, 10) || 0;
      if (parsedBody.bio !== undefined) targetUser.bio = String(parsedBody.bio).trim();
      if (Array.isArray(parsedBody.assignedCourseIds)) {
        targetUser.assignedCourseIds = parsedBody.assignedCourseIds
          .map(Number)
          .filter(id => internships.some(c => c.id === id));
      }

      persistCustomUsers(users);
      recordAudit('USER_PROFILE_UPDATED', currentUser, `Updated details/courses for ${targetUser.email}`, req);
      return sendJson(req, res, 200, true, `Profile updated for ${targetUser.name}`, sanitizeUser(targetUser));
    }

    if (
      pathname.startsWith('/api/v1/admin/users/') &&
      !pathname.endsWith('/status') &&
      !pathname.endsWith('/role') &&
      !pathname.endsWith('/resend-otp') &&
      !pathname.endsWith('/revoke-sessions') &&
      !pathname.endsWith('/profile') &&
      req.method === 'DELETE'
    ) {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const targetId = parseInt(pathname.split('/').pop(), 10);
      if (targetId === currentUser.id) {
        return sendJson(req, res, 400, false, 'Cannot delete your own active administrator account.');
      }
      const idx = users.findIndex((u) => u.id === targetId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      const [removed] = users.splice(idx, 1);
      revokeUserSessions(removed.id, 'USER_DELETED');
      revokeUserTrustedDevices(removed.id, 'USER_DELETED');
      deletedUsersArchive = deletedUsersArchive.filter(entry => entry.deletedUser?.id !== removed.id);
      deletedUsersArchive.unshift({
        deletedUser: removed,
        deletedById: currentUser.id,
        deletedByRole: currentUser.role,
        deletedAt: new Date().toISOString()
      });
      if (deletedUsersArchive.length > 100) deletedUsersArchive.length = 100;
      persistCustomUsers(users);
      saveSqliteCollection('deletedUsersArchive', deletedUsersArchive);
      recordAudit('USER_DELETED', currentUser, `Deleted ${removed.email}`, req);
      return sendJson(req, res, 200, true, `User #${targetId} deleted`, {
        id: removed.id,
        email: removed.email,
        name: removed.name,
        role: removed.role,
        canRestore: true
      });
    }

    if (/^\/api\/v1\/admin\/users\/\d+\/restore$/.test(pathname) && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const archIdx = deletedUsersArchive.findIndex(entry => entry.deletedUser?.id === targetId);
      if (archIdx === -1) {
        return sendJson(req, res, 404, false, 'Deleted user record not found in undo archive.');
      }
      const [restoredEntry] = deletedUsersArchive.splice(archIdx, 1);
      if (!users.some(u => u.id === restoredEntry.deletedUser.id)) {
        users.push(restoredEntry.deletedUser);
      }
      persistCustomUsers(users);
      saveSqliteCollection('deletedUsersArchive', deletedUsersArchive);
      recordAudit('USER_RESTORED', currentUser, `Restored ${restoredEntry.deletedUser.email}`, req);
      return sendJson(req, res, 200, true, `Account ${restoredEntry.deletedUser.email} restored`, sanitizeUser(restoredEntry.deletedUser));
    }

    if (pathname === '/api/v1/admin/logs/all' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const allMapped = dailyLogs.map(l => {
        const enr = enrollments.find(e => e.id === l.enrollmentId);
        return {
          ...l,
          studentName: enr?.user?.name || 'Registered Student',
          studentEmail: enr?.user?.email || '',
          internship: enr?.internship?.title || 'Technical Track',
          gitCommit: l.gitCommitOrPrLink
        };
      });
      return sendJson(req, res, 200, true, 'All student work logs retrieved', allMapped);
    }

    if (pathname === '/api/v1/admin/logs/pending' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const pending = dailyLogs
        .filter((l) => l.approvalStatus === 'PENDING')
        .map((l) => {
          const enr = enrollments.find((e) => e.id === l.enrollmentId);
          return {
            ...l,
            studentName: enr?.user?.name || 'Registered Student',
            studentEmail: enr?.user?.email || '',
            internship: enr?.internship?.title || 'Technical Track',
            gitCommit: l.gitCommitOrPrLink
          };
        });
      return sendJson(req, res, 200, true, 'Pending logs retrieved', pending);
    }

    if (pathname === '/api/v1/admin/enrollments' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'All enrollments retrieved', enrollments);
    }

    if (pathname.startsWith('/api/v1/admin/logs/') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const action = parts.pop();
      const logId = parseInt(parts.pop(), 10);
      const log = dailyLogs.find((l) => l.id === logId);
      if (!log) {
        return sendJson(req, res, 404, false, 'Work log not found');
      }
      if (action === 'approve') {
        log.approvalStatus = 'APPROVED';
        log.mentorFeedback = parsedBody.feedback || 'Verified & approved by Technical Mentor';
      } else if (action === 'reject') {
        log.approvalStatus = 'REJECTED';
        log.mentorFeedback = parsedBody.feedback || 'Revision requested by Mentor';
      } else {
        return sendJson(req, res, 400, false, 'Unsupported log review action.');
      }

      const enr = enrollments.find((e) => e.id === log.enrollmentId);
      if (enr) {
        const enrLogs = dailyLogs.filter((l) => l.enrollmentId === enr.id);
        const approvedCount = enrLogs.filter((l) => l.approvalStatus === 'APPROVED').length;
        enr.attendancePercentage = enrLogs.length > 0 ? parseFloat(((approvedCount / enrLogs.length) * 100).toFixed(2)) : 100.0;
      }
      recordAudit(action === 'approve' ? 'LOG_APPROVED' : 'LOG_REJECTED', currentUser, `Work log #${logId} (${log.approvalStatus})`, req);
      return sendJson(req, res, 200, true, `Work log #${logId} ${log.approvalStatus.toLowerCase()}`, log);
    }

    if (pathname === '/api/v1/admin/certificates' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'Issued certificates retrieved', certificates);
    }

    if (/^\/api\/v1\/certificates\/\d+\/pdf$/.test(pathname) && req.method === 'GET') {
      const currentUser = getCurrentUser(req);
      if (!currentUser) {
        return sendJson(req, res, 401, false, 'Authentication required to download certificate PDF.');
      }
      const certIdNum = parseInt(pathname.match(/^\/api\/v1\/certificates\/(\d+)\/pdf$/)[1], 10);
      const cert = certificates.find(c => c.id === certIdNum);
      if (!cert) {
        return sendJson(req, res, 404, false, 'Certificate record not found.');
      }
      const enr = enrollments.find(e => e.id === cert.enrollmentId);
      if (currentUser.role === 'ROLE_STUDENT' && enr?.user?.id !== currentUser.id) {
        return sendJson(req, res, 403, false, 'Access denied: Cannot download another student’s certificate.');
      }
      if (currentUser.role === 'ROLE_TEACHER' && (!enr || !canManageCourse(currentUser, enr.internship?.id))) {
        return sendJson(req, res, 403, false, 'Access denied for this course certificate.');
      }
      if (currentUser.role === 'ROLE_EVALUATOR' && !matchesEvaluatorCollege(getEvaluatorAssignedCollege(currentUser), enr?.user?.organizationOrCollege)) {
        return sendJson(req, res, 403, false, 'Access denied: Student belongs to a different partner college.');
      }
      const pdfBuffer = await generateCertificatePdfBuffer(cert);
      const safeFile = `${(cert.certificateId || `DFX-CERT-${cert.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      res.writeHead(200, {
        ...getCorsHeaders(req),
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFile}"`,
        'Content-Length': pdfBuffer.length,
        'Cache-Control': 'private, no-store'
      });
      res.end(pdfBuffer);
      return;
    }

    if (/^\/api\/v1\/certificates\/verify\/[^/]+\/pdf$/.test(pathname) && req.method === 'GET') {
      const hash = pathname.split('/')[5];
      const cert = certificates.find(c => c.uniqueHash === hash && !c.isRevoked);
      if (!cert) {
        return sendJson(req, res, 404, false, 'Verified active certificate not found.');
      }
      const pdfBuffer = await generateCertificatePdfBuffer(cert);
      const safeFile = `${(cert.certificateId || `DFX-CERT-${cert.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      res.writeHead(200, {
        ...getCorsHeaders(req),
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFile}"`,
        'Content-Length': pdfBuffer.length,
        'Cache-Control': 'private, no-store'
      });
      res.end(pdfBuffer);
      return;
    }

    if (pathname.startsWith('/api/v1/certificates/admin/issue/') && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const enrollmentId = parseInt(pathname.split('/').pop(), 10);
      const enrollment = enrollments.find((e) => e.id === enrollmentId);
      if (!enrollment) {
        return sendJson(req, res, 404, false, `Enrollment #${enrollmentId} not found. Student must enroll first.`);
      }
      const newCert = issueCertificateForEnrollment(enrollment, currentUser, req, {
        projectTitle: parsedBody.projectTitle,
        grade: parsedBody.grade,
        forceNew: true
      });
      return sendJson(req, res, 200, true, 'Certificate issued and emailed as downloadable PDF', newCert);
    }

    if (
      (pathname.startsWith('/api/v1/admin/certificates/') || pathname.startsWith('/api/v1/certificates/admin/')) &&
      pathname.endsWith('/revoke') &&
      req.method === 'PATCH'
    ) {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const certIdNum = parseInt(parts[parts.length - 2], 10);
      const cert = certificates.find((c) => c.id === certIdNum);
      if (!cert) {
        return sendJson(req, res, 404, false, 'Certificate record not found.');
      }
      cert.isRevoked = !cert.isRevoked;
      saveSqliteCollection('certificates', certificates);
      recordAudit(
        cert.isRevoked ? 'CERTIFICATE_REVOKED' : 'CERTIFICATE_REINSTATED',
        currentUser,
        cert.certificateId,
        req
      );
      return sendJson(
        req,
        res,
        200,
        true,
        `Certificate ${cert.certificateId} ${cert.isRevoked ? 'revoked' : 'reinstated'}`,
        cert
      );
    }

    // =========================================================================
    // 6. GRIEVANCES (AUTHENTICATED SUBMIT / SELF TRACK / ADMIN RESOLVE)
    // =========================================================================
    if (pathname === '/api/v1/grievances/submit' && req.method === 'POST') {
      if (isRateLimited(req, 'grievance', 15, 60000)) {
        return sendJson(req, res, 429, false, 'Too many grievance submissions. Please wait a minute and try again.');
      }
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const category = String(parsedBody.category || 'GENERAL').trim().slice(0, 60);
      const subject = String(parsedBody.subject || '').trim().slice(0, 200);
      const description = String(parsedBody.description || '').trim().slice(0, 4000);
      if (subject.length < 3 || description.length < 10) {
        return sendJson(req, res, 400, false, 'Grievance subject (min 3 chars) and description (min 10 chars) are required.');
      }

      const nowMs = Date.now();
      const duplicateGrievance = grievances.find((g) =>
        g.userId === currentUser.id &&
        String(g.category || '') === category &&
        String(g.subject || '') === subject &&
        String(g.description || '') === description &&
        g.createdAt && (nowMs - Date.parse(g.createdAt)) < 60000
      );
      if (duplicateGrievance) {
        return sendJson(req, res, 200, true, `Grievance ticket already submitted (${duplicateGrievance.ticketCode})`, duplicateGrievance);
      }

      const maxGId = grievances.reduce((max, g) => Math.max(max, g.id || 100), 100);
      const seqNum = String(grievances.length + 1).padStart(4, '0');
      const ticketCode = `DFX-TKT-${new Date().getFullYear()}-${seqNum}`;
      const newGrievance = {
        id: maxGId + 1,
        ticketCode,
        userId: currentUser.id,
        studentName: currentUser.name,
        requesterEmail: currentUser.email,
        category,
        subject,
        description,
        priority: String(parsedBody.priority || 'MEDIUM').toUpperCase(),
        status: 'SUBMITTED',
        adminResponse: null,
        createdAt: new Date().toISOString()
      };
      grievances.push(newGrievance);
      saveSqliteCollection('grievances', grievances);
      recordAudit('GRIEVANCE_SUBMITTED', currentUser, `${ticketCode}: ${newGrievance.subject}`, req);
      void sendGrievanceNotification(newGrievance, currentUser.email);
      return sendJson(req, res, 200, true, `Grievance ticket created (${ticketCode})`, newGrievance);
    }

    if (pathname === '/api/v1/grievances/my-tickets' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;
      const mine = currentUser.role === 'ROLE_ADMIN'
        ? grievances
        : grievances.filter(g => g.userId === currentUser.id);
      return sendJson(req, res, 200, true, 'Tickets retrieved', mine);
    }

    if (pathname === '/api/v1/grievances/admin/all' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendPaginatedJson(req, res, 'All tickets retrieved', grievances, parsedUrl.query);
    }

    if (pathname.startsWith('/api/v1/grievances/admin/') && pathname.endsWith('/resolve') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const ticketId = parseInt(parts[parts.length - 2], 10);
      const ticket = grievances.find(g => g.id === ticketId);
      if (!ticket) {
        return sendJson(req, res, 404, false, 'Grievance ticket not found');
      }
      ticket.status = 'RESOLVED';
      ticket.adminResponse = parsedBody.adminResponse || 'Reviewed and resolved by Grievance Officer.';
      saveSqliteCollection('grievances', grievances);
      const ticketOwner = users.find(u => u.id === ticket.userId);
      recordAudit('GRIEVANCE_RESOLVED', currentUser, `Resolved grievance #${ticketId}`, req);
      void sendGrievanceResolutionEmail(ticket, ticketOwner?.email);
      return sendJson(req, res, 200, true, `Ticket #${ticketId} resolved`, ticket);
    }

    // =========================================================================
    // 6B. ADMIN COMMERCIAL LEADS CRM & SYSTEM AUDIT LEDGER
    // =========================================================================
    if (pathname === '/api/v1/admin/enquiries' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendPaginatedJson(req, res, 'Commercial service enquiries retrieved', serviceEnquiries, parsedUrl.query);
    }

    if (pathname.startsWith('/api/v1/admin/enquiries/') && pathname.endsWith('/status') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const enqId = parseInt(parts[parts.length - 2], 10);
      const enquiry = serviceEnquiries.find(e => e.id === enqId);
      if (!enquiry) {
        return sendJson(req, res, 404, false, 'Service enquiry record not found.');
      }

      const nextStage = (parsedBody.pipelineStatus || enquiry.pipelineStatus || 'NEW').toUpperCase();
      const validStages = ['NEW', 'UNDER_REVIEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED'];
      if (!validStages.includes(nextStage)) {
        return sendJson(req, res, 400, false, `Invalid pipeline status. Allowed: ${validStages.join(', ')}`);
      }
      enquiry.pipelineStatus = nextStage;
      if (parsedBody.adminNotes !== undefined) {
        enquiry.adminNotes = String(parsedBody.adminNotes).trim();
      }
      if (parsedBody.owner !== undefined) {
        enquiry.owner = String(parsedBody.owner).trim().slice(0, 120);
      }
      if (parsedBody.nextAction !== undefined) {
        enquiry.nextAction = String(parsedBody.nextAction).trim().slice(0, 240);
      }
      if (parsedBody.dueDate !== undefined) {
        enquiry.dueDate = String(parsedBody.dueDate).trim().slice(0, 40);
      }
      const nowIso = new Date().toISOString();
      enquiry.updatedAt = nowIso;
      if (!Array.isArray(enquiry.history)) enquiry.history = [];
      enquiry.history.push({
        status: nextStage,
        actorId: currentUser.id,
        at: nowIso,
        note: parsedBody.owner ? `Assigned: ${enquiry.owner}` : 'Status updated'
      });
      saveSqliteCollection('serviceEnquiries', serviceEnquiries);

      const replyMessage = (parsedBody.replyMessage || '').trim();
      if (replyMessage) {
        sendEnquiryFollowUpEmail({
          enquiry,
          replyMessage,
          pipelineStatus: nextStage,
          responderName: currentUser.name
        }).then(mailRes => {
          recordAudit('ENQUIRY_REPLY_SENT', currentUser, `${enquiry.referenceId} (${nextStage}) reply sent=${mailRes.sent}`, req);
          return sendJson(req, res, 200, true, mailRes.sent
            ? `Enquiry ${enquiry.referenceId} updated (${nextStage}) & reply emailed to ${enquiry.email}.`
            : `Enquiry ${enquiry.referenceId} updated (${nextStage}), but email reply delivery failed.`, {
            ...enquiry,
            replyDispatched: mailRes.sent
          });
        });
        return;
      }

      recordAudit('ENQUIRY_PIPELINE_UPDATED', currentUser, `${enquiry.referenceId} -> ${nextStage}`, req);
      return sendJson(req, res, 200, true, `Enquiry ${enquiry.referenceId} updated to ${nextStage}`, enquiry);
    }

    if (pathname.startsWith('/api/v1/admin/enquiries/') && !pathname.endsWith('/status') && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const enqId = parseInt(pathname.split('/').pop(), 10);
      const idx = serviceEnquiries.findIndex(e => e.id === enqId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'Service enquiry record not found.');
      }
      const removed = serviceEnquiries.splice(idx, 1)[0];
      recordAudit('ENQUIRY_DELETED', currentUser, `Deleted enquiry ${removed.referenceId}`, req);
      return sendJson(req, res, 200, true, `Enquiry ${removed.referenceId} removed`);
    }

    if (pathname === '/api/v1/admin/audit-logs' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendPaginatedJson(req, res, 'Audit logs retrieved', auditLogs, parsedUrl.query);
    }

    // Admin-only aggregated business analytics & reporting (no PII, strictly ROLE_ADMIN)
    if (pathname === '/api/v1/admin/analytics/summary' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const nowMs = Date.now();
      const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

      const enqByService = {};
      const enqByStatus = {};
      const enqEmailStatus = { SENT: 0, FAILED: 0, PENDING: 0, UNKNOWN: 0 };
      let unansweredEnquiries = 0;
      for (const e of serviceEnquiries) {
        const svc = e.serviceTitle || 'Unspecified';
        enqByService[svc] = (enqByService[svc] || 0) + 1;
        const st = (e.pipelineStatus || 'NEW').toUpperCase();
        enqByStatus[st] = (enqByStatus[st] || 0) + 1;
        const es = String(e.emailStatus || 'UNKNOWN').toUpperCase();
        if (Object.prototype.hasOwnProperty.call(enqEmailStatus, es)) {
          enqEmailStatus[es] += 1;
        } else {
          enqEmailStatus.UNKNOWN += 1;
        }
        if (st === 'NEW' || st === 'UNDER_REVIEW') unansweredEnquiries += 1;
      }

      const roleCounts = { ROLE_STUDENT: 0, ROLE_TEACHER: 0, ROLE_EVALUATOR: 0, ROLE_ADMIN: 0 };
      let verifiedStudents = 0;
      let totalStudents = 0;
      for (const u of users) {
        const r = u.role || 'ROLE_STUDENT';
        roleCounts[r] = (roleCounts[r] || 0) + 1;
        if (r === 'ROLE_STUDENT') {
          totalStudents += 1;
          if (u.emailVerified !== false && u.status !== 'PENDING_OTP') verifiedStudents += 1;
        }
      }

      const attendanceList = Array.isArray(typeof attendanceRecords !== 'undefined' ? attendanceRecords : null) ? attendanceRecords : [];
      const attendedCount = attendanceList.filter((a) => String(a.status || '').toUpperCase() === 'PRESENT').length;

      const openingList = Array.isArray(typeof careerOpenings !== 'undefined' ? careerOpenings : null) ? careerOpenings : [];
      const appList = Array.isArray(typeof careerApplications !== 'undefined' ? careerApplications : null) ? careerApplications : [];
      const appByStage = {};
      for (const a of appList) {
        const s = String(a.status || 'APPLIED').toUpperCase();
        appByStage[s] = (appByStage[s] || 0) + 1;
      }

      const recentAudits = auditLogs.filter((l) => {
        const ts = Date.parse(l.timestamp || l.createdAt || '');
        return Number.isFinite(ts) && ts >= sevenDaysAgoMs;
      });
      const failedOrBlockedEvents = recentAudits.filter((l) =>
        /FAIL|ERROR|BLOCKED|DENIED|LOCKED/i.test(String(l.action || ''))
      ).length;

      const activeStudents = users.filter((u) => u.role === 'ROLE_STUDENT' && u.status === 'ACTIVE').length;
      const activeInstitutions = new Set(
        users
          .filter((u) => u.organizationOrCollege)
          .map((u) => String(u.organizationOrCollege).trim().toLowerCase())
      ).size;
      const pendingEvaluations = Array.isArray(typeof dailyLogs !== 'undefined' ? dailyLogs : null)
        ? dailyLogs.filter((l) => String(l.status || '').toUpperCase() === 'SUBMITTED' || String(l.status || '').toUpperCase() === 'PENDING').length
        : 0;
      const attendanceExceptions = enrollments.filter((e) => Number(e.attendancePercentage ?? 100) < 75).length;
      const pendingGrievances = Array.isArray(typeof grievances !== 'undefined' ? grievances : null)
        ? grievances.filter((g) => !['RESOLVED', 'CLOSED'].includes(String(g.status || '').toUpperCase())).length
        : 0;
      const pendingCertificates = enrollments.filter(
        (e) => Number(e.attendancePercentage ?? 0) >= 75 && !e.certificateId
      ).length;

      return sendJson(req, res, 200, true, 'Admin analytics summary retrieved', {
        generatedAt: new Date(nowMs).toISOString(),
        window: 'All committed server records (reliability window: last 7 days)',
        operationalKpis: {
          activeStudents,
          activeInstitutions,
          pendingEvaluations,
          attendanceExceptions,
          pendingGrievances,
          failedNotifications: enqEmailStatus.FAILED,
          pendingCertificates,
          openInquiries: unansweredEnquiries
        },
        serviceInterest: {
          totalEnquiries: serviceEnquiries.length,
          unansweredCount: unansweredEnquiries,
          byService: enqByService,
          byStatus: enqByStatus,
          emailDelivery: enqEmailStatus,
          wonRatePct: serviceEnquiries.length > 0
            ? Number((((enqByStatus.WON || 0) / serviceEnquiries.length) * 100).toFixed(1))
            : null
        },
        studentApplications: {
          totalStudents,
          verifiedStudents,
          verificationRatePct: totalStudents > 0
            ? Number(((verifiedStudents / totalStudents) * 100).toFixed(1))
            : null,
          roleCounts,
          totalEnrolments: enrollments.length
        },
        learningOutcomes: {
          confirmedEnrolments: enrollments.length,
          attendanceRecorded: attendanceList.length,
          attendancePresent: attendedCount,
          attendanceRatePct: attendanceList.length > 0
            ? Number(((attendedCount / attendanceList.length) * 100).toFixed(1))
            : null,
          certificatesIssued: certificates.filter((c) => !c.isRevoked).length,
          certificatesRevoked: certificates.filter((c) => c.isRevoked).length
        },
        recruitment: {
          openRoles: openingList.filter((o) => String(o.status || '').toUpperCase() === 'OPEN').length,
          closedRoles: openingList.filter((o) => String(o.status || '').toUpperCase() !== 'OPEN').length,
          totalApplications: appList.length,
          byStage: appByStage
        },
        reliability: {
          auditEvents7d: recentAudits.length,
          failedOrBlockedEvents7d: failedOrBlockedEvents,
          failureRatePct: recentAudits.length > 0
            ? Number(((failedOrBlockedEvents / recentAudits.length) * 100).toFixed(1))
            : null
        }
      });
    }

    // =========================================================================
    // 7. ADMIN SMTP HEALTH & TEST EMAIL
    // =========================================================================
    if (pathname === '/api/v1/admin/storage/status' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const refVideos = new Set(courseVideos.filter((v) => v.fileName).map((v) => path.basename(v.fileName)));
      const refNotes = new Set(courseNotes.filter((n) => n.fileName).map((n) => path.basename(n.fileName)));
      const storage = inspectStorageHealth({
        dbPath: SQLITE_DB_PATH,
        videoDir: VIDEO_UPLOAD_DIR,
        noteDir: NOTE_UPLOAD_DIR,
        referencedVideoFiles: refVideos,
        referencedNoteFiles: refNotes
      });
      return sendJson(req, res, 200, true, 'Storage and disk-space telemetry retrieved', storage);
    }

    // =========================================================================
    // CAREERS & INTERNSHIP OPENINGS (PUBLIC + ADMIN MANAGEMENT)
    // =========================================================================
    const saveCareerApplication = (req, res, opening, body) => {
      const name = String(body.name || '').trim().slice(0, 120);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
      const phone = String(body.phone || '').replace(/[^\d+]/g, '').slice(0, 18);
      const applicationTypeRaw = String(body.applicationType || opening?.type || 'INTERNSHIP').trim().toUpperCase();
      const applicationType = ['JOB', 'INTERNSHIP'].includes(applicationTypeRaw) ? applicationTypeRaw : 'INTERNSHIP';
      const entryMode = String(body.entryMode || 'MANUAL').trim().toUpperCase() === 'AUTO_FILL' ? 'AUTO_FILL' : 'MANUAL';
      const safeUrl = (val) => {
        const s = String(val || '').trim().slice(0, 500);
        if (!s) return '';
        return /^https?:\/\//i.test(s) ? s : null;
      };
      const resumeUrl = safeUrl(body.resumeUrl);
      const linkedinUrl = safeUrl(body.linkedinUrl);
      const githubUrl = safeUrl(body.githubUrl);
      const portfolioUrl = safeUrl(body.portfolioUrl);
      const resumeFileId = String(body.resumeFileId || '').trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 140);
      const resumeFileName = String(body.resumeFileName || '').trim().slice(0, 180);

      if (name.length < 2) return sendJson(req, res, 400, false, 'Full name is required.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return sendJson(req, res, 400, false, 'A valid email address is required.');
      if (phone.replace(/\D/g, '').length < 10) return sendJson(req, res, 400, false, 'A valid 10-digit phone number is required.');
      if (resumeUrl === null) return sendJson(req, res, 400, false, 'Resume link must start with http:// or https://.');
      if (linkedinUrl === null) return sendJson(req, res, 400, false, 'LinkedIn URL must start with http:// or https://.');
      if (githubUrl === null) return sendJson(req, res, 400, false, 'GitHub URL must start with http:// or https://.');
      if (portfolioUrl === null) return sendJson(req, res, 400, false, 'Portfolio URL must start with http:// or https://.');

      const targetOpeningId = opening ? opening.id : 0;
      const duplicate = careerApplications.find(
        (a) => a.openingId === targetOpeningId && a.email === email && (targetOpeningId !== 0 || a.applicationType === applicationType)
      );
      if (duplicate) {
        return sendJson(
          req,
          res,
          409,
          false,
          targetOpeningId !== 0
            ? 'You have already submitted an application for this opening.'
            : `You have already submitted a general ${applicationType.toLowerCase()} application with this email.`
        );
      }

      const maxAppId = careerApplications.reduce((m, a) => Math.max(m, a.id || 0), 0);
      const nowIso = new Date().toISOString();
      const appRecord = {
        id: maxAppId + 1,
        openingId: targetOpeningId,
        openingTitle: opening ? opening.title : `General ${applicationType === 'JOB' ? 'Job' : 'Internship'} Application`,
        applicationType,
        entryMode,
        name,
        email,
        phone,
        location: String(body.location || '').trim().slice(0, 120),
        preferredWorkMode: applicationType === 'INTERNSHIP' ? 'REMOTE' : String(body.preferredWorkMode || '').trim().toUpperCase().slice(0, 20),
        availability: String(body.availability || '').trim().slice(0, 80),
        // Student / Internship details
        collegeOrOrg: String(body.collegeOrOrg || '').trim().slice(0, 180),
        degreeBranch: String(body.degreeBranch || '').trim().slice(0, 140),
        currentYear: String(body.currentYear || '').trim().slice(0, 60),
        graduationYear: String(body.graduationYear || '').trim().slice(0, 16),
        cgpa: String(body.cgpa || '').trim().slice(0, 40),
        durationPreference: String(body.durationPreference || '').trim().slice(0, 80),
        nocRequired: String(body.nocRequired || '').trim().slice(0, 20),
        // Job / Experienced details
        experienceYears: String(body.experienceYears || '').trim().slice(0, 40),
        currentCompany: String(body.currentCompany || '').trim().slice(0, 140),
        currentTitle: String(body.currentTitle || '').trim().slice(0, 140),
        noticePeriod: String(body.noticePeriod || '').trim().slice(0, 60),
        expectedCtc: String(body.expectedCtc || '').trim().slice(0, 60),
        highestQualification: String(body.highestQualification || '').trim().slice(0, 120),
        // Common profile & links
        skills: String(body.skills || '').trim().slice(0, 500),
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        resumeUrl,
        resumeFileId: resumeFileId && fs.existsSync(path.join(CAREER_RESUME_UPLOAD_DIR, resumeFileId)) ? resumeFileId : '',
        resumeFileName: resumeFileId ? resumeFileName : '',
        coverNote: String(body.coverNote || '').trim().slice(0, 2000),
        consentAcceptedAt: body.consentAccepted ? nowIso : '',
        status: 'APPLIED',
        createdAt: nowIso,
        updatedAt: nowIso
      };
      careerApplications.push(appRecord);
      recordAudit('CAREER_APPLICATION_SUBMITTED', email, 'PUBLIC', req, `Applied to #${targetOpeningId} (${appRecord.openingTitle})`);
      queueMailAsync(() => sendCareerApplicationNotification(appRecord));
      return sendJson(req, res, 201, true, 'Application submitted successfully! Our hiring team will review your profile.', {
        applicationId: appRecord.id,
        openingId: targetOpeningId,
        openingTitle: appRecord.openingTitle,
        status: appRecord.status
      });
    };

    if (pathname === '/api/v1/careers' && req.method === 'GET') {
      syncExpiredCareers();
      const published = careerOpenings
        .filter((j) => j.status === 'PUBLISHED')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const closedRecent = careerOpenings
        .filter((j) => j.status === 'CLOSED' && j.autoClosedByDeadline)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime())
        .slice(0, 10);
      return sendJson(req, res, 200, true, 'Career openings retrieved', {
        openings: published.map((j) => ({ ...j, isOpen: true })),
        closedOpenings: closedRecent.map((j) => ({ ...j, isOpen: false }))
      });
    }

    if (pathname === '/api/v1/careers/resume-upload' && req.method === 'POST') {
      if (isRateLimited(req, 'career-resume-upload', 10, 60000)) {
        return sendJson(req, res, 429, false, 'Too many resume uploads from this network. Please wait a minute and try again.');
      }
      const contentType = req.headers['content-type'] || '';
      if (!contentType.includes('multipart/form-data')) {
        return sendJson(req, res, 400, false, 'Please upload a resume file using multipart form data.');
      }
      const parsedForm = parseMultipartFormData(rawBuffer, contentType);
      const uploaded = parsedForm?.files?.resume || parsedForm?.files?.file;
      if (!uploaded || !uploaded.buffer || uploaded.buffer.length === 0) {
        return sendJson(req, res, 400, false, 'No resume file received.');
      }
      if (uploaded.buffer.length > MAX_CAREER_RESUME_BYTES) {
        return sendJson(req, res, 413, false, 'Resume file must be 5 MB or smaller.');
      }
      const originalFileName = path.basename(uploaded.filename || 'resume.pdf');
      const ext = path.extname(originalFileName).toLowerCase();
      if (!ALLOWED_CAREER_RESUME_EXTS.has(ext)) {
        return sendJson(req, res, 400, false, 'Allowed resume formats: PDF, DOC, DOCX, or TXT.');
      }
      const safety = inspectUploadedFileSafety(uploaded.buffer, originalFileName);
      if (!safety.safe) {
        return sendJson(req, res, 400, false, safety.reason || 'Uploaded resume failed safety verification.');
      }

      fs.mkdirSync(CAREER_RESUME_UPLOAD_DIR, { recursive: true });
      const safeBase = path.basename(originalFileName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 36) || 'resume';
      const resumeFileId = `res-${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeBase}${ext}`;
      fs.writeFileSync(path.join(CAREER_RESUME_UPLOAD_DIR, resumeFileId), uploaded.buffer);

      let extracted = {};
      try {
        const text = extractResumeText(uploaded.buffer, ext);
        extracted = parseResumeFields(text);
      } catch {
        extracted = {};
      }

      return sendJson(req, res, 201, true, 'Resume uploaded successfully.', {
        resumeFileId,
        resumeFileName: originalFileName,
        fileSizeBytes: uploaded.buffer.length,
        extracted,
        extractedCount: Object.keys(extracted).length
      });
    }

    if (pathname === '/api/v1/careers/apply' && req.method === 'POST') {
      if (isRateLimited(req, 'career-apply', 10, 60000)) {
        return sendJson(req, res, 429, false, 'Too many applications submitted from this network. Please wait a minute and try again.');
      }
      syncExpiredCareers();
      const requestedOpeningId = parseInt(parsedBody?.openingId, 10);
      let opening = null;
      if (Number.isFinite(requestedOpeningId) && requestedOpeningId > 0) {
        opening = careerOpenings.find((j) => j.id === requestedOpeningId);
        if (!opening) return sendJson(req, res, 404, false, 'Selected opening not found.');
        if (opening.status !== 'PUBLISHED') {
          return sendJson(req, res, 400, false, opening.autoClosedByDeadline ? 'Applications for this opening have automatically closed past the deadline.' : 'Applications for this opening are currently closed.');
        }
      }
      return saveCareerApplication(req, res, opening, parsedBody || {});
    }

    const publicCareerApplyMatch = pathname.match(/^\/api\/v1\/careers\/(\d+)\/apply$/);
    if (publicCareerApplyMatch && req.method === 'POST') {
      if (isRateLimited(req, 'career-apply', 10, 60000)) {
        return sendJson(req, res, 429, false, 'Too many applications submitted from this network. Please wait a minute and try again.');
      }
      syncExpiredCareers();
      const openingId = parseInt(publicCareerApplyMatch[1], 10);
      const opening = careerOpenings.find((j) => j.id === openingId);
      if (!opening) return sendJson(req, res, 404, false, 'Opening not found.');
      if (opening.status !== 'PUBLISHED') {
        return sendJson(req, res, 400, false, opening.autoClosedByDeadline ? 'Applications for this opening have automatically closed past the deadline.' : 'Applications for this opening are currently closed.');
      }
      return saveCareerApplication(req, res, opening, parsedBody || {});
    }

    const adminResumeDownloadMatch = pathname.match(/^\/api\/v1\/admin\/careers\/resumes\/([a-zA-Z0-9._-]+)$/);
    if (adminResumeDownloadMatch && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const fileId = path.basename(adminResumeDownloadMatch[1]);
      const fullPath = path.join(CAREER_RESUME_UPLOAD_DIR, fileId);
      if (!fs.existsSync(fullPath)) {
        return sendJson(req, res, 404, false, 'Resume file not found.');
      }
      const ext = path.extname(fileId).toLowerCase();
      const mimeMap = {
        '.pdf': 'application/pdf',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.doc': 'application/msword',
        '.txt': 'text/plain; charset=utf-8'
      };
      res.writeHead(200, {
        ...getCorsHeaders(req),
        'Content-Type': mimeMap[ext] || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${fileId}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    if (pathname === '/api/v1/admin/careers' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      syncExpiredCareers();
      const list = careerOpenings
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(buildCareerSummary);
      return sendJson(req, res, 200, true, 'Admin career openings retrieved', list);
    }

    if (pathname === '/api/v1/admin/careers' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const validated = validateCareerOpeningPayload(parsedBody || {});
      if (validated.error) return sendJson(req, res, 400, false, validated.error);
      const maxId = careerOpenings.reduce((m, j) => Math.max(m, j.id || 0), 0);
      const nowIso = new Date().toISOString();
      const created = {
        id: maxId + 1,
        ...validated.data,
        autoClosedByDeadline: false,
        createdBy: currentUser.email,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      careerOpenings.push(created);
      syncExpiredCareers();
      recordAudit('CAREER_OPENING_CREATED', currentUser.email, currentUser.role, req, `Created ${created.type} #${created.id}: ${created.title}`);
      return sendJson(req, res, 201, true, 'Career opening created.', buildCareerSummary(created));
    }

    const adminCareerItemMatch = pathname.match(/^\/api\/v1\/admin\/careers\/(\d+)$/);
    if (adminCareerItemMatch && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const openingId = parseInt(adminCareerItemMatch[1], 10);
      const job = careerOpenings.find((j) => j.id === openingId);
      if (!job) return sendJson(req, res, 404, false, 'Opening not found.');
      const validated = validateCareerOpeningPayload(parsedBody || {}, job);
      if (validated.error) return sendJson(req, res, 400, false, validated.error);
      Object.assign(job, validated.data, { autoClosedByDeadline: false, updatedAt: new Date().toISOString() });
      syncExpiredCareers();
      recordAudit('CAREER_OPENING_UPDATED', currentUser.email, currentUser.role, req, `Updated #${job.id}: ${job.title}`);
      return sendJson(req, res, 200, true, 'Career opening updated.', buildCareerSummary(job));
    }

    if (adminCareerItemMatch && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const openingId = parseInt(adminCareerItemMatch[1], 10);
      const idx = careerOpenings.findIndex((j) => j.id === openingId);
      if (idx === -1) return sendJson(req, res, 404, false, 'Opening not found.');
      const [removed] = careerOpenings.splice(idx, 1);
      careerApplications = careerApplications.filter((a) => a.openingId !== openingId);
      recordAudit('CAREER_OPENING_DELETED', currentUser.email, currentUser.role, req, `Deleted #${openingId}: ${removed.title}`);
      return sendJson(req, res, 200, true, 'Career opening removed.', { id: openingId });
    }

    const adminCareerStatusMatch = pathname.match(/^\/api\/v1\/admin\/careers\/(\d+)\/status$/);
    if (adminCareerStatusMatch && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const openingId = parseInt(adminCareerStatusMatch[1], 10);
      const job = careerOpenings.find((j) => j.id === openingId);
      if (!job) return sendJson(req, res, 404, false, 'Opening not found.');
      const status = String(parsedBody?.status || '').trim().toUpperCase();
      if (!['DRAFT', 'PUBLISHED', 'CLOSED'].includes(status)) {
        return sendJson(req, res, 400, false, 'Status must be DRAFT, PUBLISHED, or CLOSED.');
      }
      if (status === 'PUBLISHED' && job.deadline) {
        const deadlineMs = Date.parse(job.deadline.length === 10 ? `${job.deadline}T23:59:59.999+05:30` : job.deadline);
        if (Number.isFinite(deadlineMs) && Date.now() > deadlineMs) {
          return sendJson(req, res, 400, false, 'Cannot publish an opening whose deadline has already passed. Extend the deadline first.');
        }
      }
      job.status = status;
      job.autoClosedByDeadline = false;
      job.updatedAt = new Date().toISOString();
      recordAudit('CAREER_OPENING_STATUS', currentUser.email, currentUser.role, req, `Opening #${job.id} -> ${status}`);
      return sendJson(req, res, 200, true, `Opening status updated to ${status}.`, buildCareerSummary(job));
    }

    const adminCareerAppsMatch = pathname.match(/^\/api\/v1\/admin\/careers\/(\d+)\/applications$/);
    if (adminCareerAppsMatch && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const openingId = parseInt(adminCareerAppsMatch[1], 10);
      const job = careerOpenings.find((j) => j.id === openingId);
      if (!job) return sendJson(req, res, 404, false, 'Opening not found.');
      const apps = careerApplications
        .filter((a) => a.openingId === openingId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return sendJson(req, res, 200, true, 'Applications retrieved', { opening: buildCareerSummary(job), applications: apps });
    }

    const adminCareerAppStatusMatch = pathname.match(/^\/api\/v1\/admin\/careers\/(\d+)\/applications\/(\d+)\/status$/);
    if (adminCareerAppStatusMatch && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const openingId = parseInt(adminCareerAppStatusMatch[1], 10);
      const appId = parseInt(adminCareerAppStatusMatch[2], 10);
      const app = careerApplications.find((a) => a.openingId === openingId && a.id === appId);
      if (!app) return sendJson(req, res, 404, false, 'Application not found.');
      const nextStatus = String(parsedBody?.status || '').trim().toUpperCase();
      if (!['APPLIED', 'SHORTLISTED', 'SELECTED', 'REJECTED'].includes(nextStatus)) {
        return sendJson(req, res, 400, false, 'Invalid status. Use APPLIED, SHORTLISTED, SELECTED, or REJECTED.');
      }
      app.status = nextStatus;
      app.updatedAt = new Date().toISOString();
      recordAudit('CAREER_APP_STATUS', currentUser.email, currentUser.role, req, `App #${app.id} (${app.email}) -> ${nextStatus}`);
      return sendJson(req, res, 200, true, `Applicant marked as ${nextStatus}.`, app);
    }

    if (pathname === '/api/v1/admin/smtp/status' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      verifySmtpConnection().then(status => {
        if (!status.ok && status.error) console.warn('[SMTP STATUS]', status.error);
        sendJson(
          req,
          res,
          status.ok ? 200 : 502,
          status.ok,
          status.ok ? 'SMTP connection verified' : 'SMTP verification failed',
          { ok: Boolean(status.ok), configured: Boolean(SMTP_CONFIG.configured) }
        );
      });
      return;
    }

    if (pathname === '/api/v1/admin/smtp/test' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      const recipient = (parsedBody.to || SMTP_CONFIG.notifyTo).trim();
      sendMailSafe({
        to: recipient,
        subject: 'DIGIFOX NEO TECHNOLOGIES — SMTP Configuration Verified',
        text: `This is an automated test message confirming SMTP transport via ${SMTP_CONFIG.host}:${SMTP_CONFIG.port} (${SMTP_CONFIG.user}).`,
        html: `<p>SMTP transport is active and verified via <strong>${SMTP_CONFIG.host}:${SMTP_CONFIG.port}</strong> (${SMTP_CONFIG.user}).</p>`
      }).then(result => {
        if (!result.sent && result.error) console.warn('[SMTP TEST]', result.error);
        sendJson(
          req,
          res,
          result.sent ? 200 : 500,
          result.sent,
          result.sent ? `Test email sent to ${recipient}` : 'SMTP test email delivery failed. Check server SMTP settings.',
          { sent: Boolean(result.sent) }
        );
      });
      return;
    }

    sendJson(req, res, 404, false, `Endpoint ${pathname} not found`);
  } catch (err) {
    logger.error('request_unhandled_error', {
      requestId: req.requestId,
      method: req.method,
      pathname,
      err
    });
    if (!res.headersSent) {
      sendJson(req, res, 500, false, 'Internal server error processing request.');
    } else {
      try { res.end(); } catch {}
    }
  } finally {
    cleanupVideoTemp();
  }
});
});

server.requestTimeout = 300000;
server.headersTimeout = 15000;
server.keepAliveTimeout = 65000;

function gracefulShutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.warn('server_shutdown_initiated', { signal });

  const forceTimer = setTimeout(() => {
    logger.error('server_shutdown_forced_timeout', { signal });
    process.exit(exitCode || 1);
  }, 10000);
  forceTimer.unref();

  try {
    persistAllCollections();
  } catch (err) {
    logger.error('shutdown_persist_failed', { err });
  }

  server.close(() => {
    try { closeMailer(); } catch {}
    try { checkpointSqliteWal('TRUNCATE'); } catch {}
    try { stateDb.close(); } catch {}
    clearTimeout(forceTimer);
    logger.info('server_shutdown_complete', { signal });
    process.exit(exitCode);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM', 0));
process.on('SIGINT', () => gracefulShutdown('SIGINT', 0));
process.on('unhandledRejection', (reason) => {
  logger.error('unhandled_promise_rejection', { err: reason instanceof Error ? reason : String(reason) });
});
process.on('uncaughtException', (err) => {
  logger.error('uncaught_exception', { err });
  gracefulShutdown('UNCAUGHT_EXCEPTION', 1);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\x1b[31m[BACKEND ERROR] Port ${PORT} is already in use by another running service.\x1b[0m`);
    console.error(`\x1b[33mTo release port ${PORT}, terminate existing node processes or run: Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\x1b[0m`);
  } else {
    console.error(`[BACKEND ERROR]`, err.message);
  }
  process.exit(1);
});

if (require.main === module) {
  const onListen = () => {
    const hostLabel = HOST || 'all interfaces';
    console.log(`==================================================================`);
    console.log(`  DIGIFOX NEO TECHNOLOGIES - API GATEWAY RUNNING ON ${hostLabel}:${PORT} `);
    console.log(`  SMTP Configured: ${SMTP_CONFIG.configured ? `Yes (${SMTP_CONFIG.user})` : 'No (set backend/.env)'}`);
    console.log(`  Health Check: http://${HOST || 'localhost'}:${PORT}/api/v1/health`);
    console.log(`==================================================================`);
  };
  if (HOST) {
    server.listen(PORT, HOST, onListen);
  } else {
    server.listen(PORT, onListen);
  }
}

module.exports = { server };
