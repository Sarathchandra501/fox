// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - UNIT & WHITE-BOX TEST SUITE
// Covers: db.js, uploadUtils.js, logger.js, storageGuard.js, excelParser.js,
//         certificatePdf.js, and frontend/src/utils/formatters.js
// ==============================================================================

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const {
  createDatabase,
  hashPassword,
  verifyPassword,
  hashPasswordAsync,
  verifyPasswordAsync
} = require('./db');
const {
  ALLOWED_VIDEO_EXTENSIONS,
  BLOCKED_NOTE_EXTENSIONS,
  ALLOWED_NOTE_EXTENSIONS,
  inspectUploadedFileSafety,
  parseMultipartFormData
} = require('./uploadUtils');
const logger = require('./logger');
const {
  getMinFreeDiskBytes,
  checkDiskSpace,
  cleanupStaleTempFiles,
  inspectStorageHealth
} = require('./storageGuard');
const {
  parseStudentSpreadsheet,
  buildSampleStudentsXlsxBuffer
} = require('./excelParser');
const { generateCertificatePdfBuffer } = require('./certificatePdf');

let passed = 0;
let failed = 0;

function unit(name, fn) {
  try {
    const res = fn();
    if (res && typeof res.then === 'function') {
      return res.then(
        () => {
          passed += 1;
          console.log(`  [PASS] ${name}`);
        },
        (err) => {
          failed += 1;
          console.error(`  [FAIL] ${name}: ${err.message}`);
        }
      );
    }
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
  return Promise.resolve();
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'digifox-unit-test-'));
  console.log('==================================================================');
  console.log('  DIGIFOX UNIT & WHITE-BOX TEST SUITE (ISOLATED MODULES)');
  console.log('==================================================================\n');

  try {
    // ------------------------------------------------------------------
    // 1. db.js (scrypt hashing + isolated SQLite schema/index setup)
    // ------------------------------------------------------------------
    console.log('[Suite 1: db.js Cryptography & Schema]');
    await unit('hashPassword uses unique random salts per invocation', () => {
      const h1 = hashPassword('Digifox@2026');
      const h2 = hashPassword('Digifox@2026');
      assert.notStrictEqual(h1, h2);
      assert.ok(h1.includes(':'));
      assert.strictEqual(verifyPassword('Digifox@2026', h1), true);
      assert.strictEqual(verifyPassword('WrongPass@2026', h1), false);
    });

    await unit('verifyPassword fails closed on null, empty, or malformed stored hashes', () => {
      assert.strictEqual(verifyPassword('anything', ''), false);
      assert.strictEqual(verifyPassword('anything', null), false);
      assert.strictEqual(verifyPassword('anything', 'not-hex-no-colon'), false);
      assert.strictEqual(verifyPassword('anything', 'abc:def'), false);
    });

    await unit('hashPasswordAsync and verifyPasswordAsync round-trip cleanly', async () => {
      const h = await hashPasswordAsync('AsyncPass#99');
      assert.strictEqual(await verifyPasswordAsync('AsyncPass#99', h), true);
      assert.strictEqual(await verifyPasswordAsync('AsyncPass#00', h), false);
    });

    await unit('createDatabase initializes schema, collections, and relational indexes idempotently', () => {
      const { DatabaseSync } = require('node:sqlite');
      const dbPath = path.join(tmpDir, 'unit-schema.sqlite');
      const store = createDatabase(dbPath);
      assert.ok(Array.isArray(store.listUsers()));
      store.close();
      const rawDb = new DatabaseSync(dbPath);
      const tables = rawDb
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((r) => r.name);
      assert.ok(tables.includes('users'));
      assert.ok(tables.includes('enrollments'));
      assert.ok(tables.includes('daily_logs'));
      assert.ok(tables.includes('audit_logs'));
      const indexes = rawDb
        .prepare("SELECT name FROM sqlite_master WHERE type='index'")
        .all()
        .map((r) => r.name);
      assert.ok(indexes.length >= 3, `Expected search indexes, found ${indexes.length}`);
      rawDb.close();
      // Re-open idempotently
      const store2 = createDatabase(dbPath);
      store2.close();
    });

    // ------------------------------------------------------------------
    // 2. uploadUtils.js (white-box magic-byte, extension & multipart checks)
    // ------------------------------------------------------------------
    console.log('\n[Suite 2: uploadUtils.js Sanitization & Multipart Parser]');
    await unit('Extension sets have zero overlap between allowed and blocked notes', () => {
      for (const ext of ALLOWED_NOTE_EXTENSIONS) {
        assert.strictEqual(BLOCKED_NOTE_EXTENSIONS.has(ext), false, `Overlap on ${ext}`);
      }
      assert.ok(ALLOWED_VIDEO_EXTENSIONS.has('.mp4'));
    });

    await unit('inspectUploadedFileSafety rejects empty buffer, missing extension, and dangerous extensions', () => {
      assert.strictEqual(inspectUploadedFileSafety(Buffer.alloc(0), 'a.pdf').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('hello'), 'noext').safe, false);
      for (const bad of ['.exe', '.bat', '.ps1', '.svg', '.html', '.js', '.xlsm', '.docm', '.pptm']) {
        const res = inspectUploadedFileSafety(Buffer.from('payload'), `file${bad}`);
        assert.strictEqual(res.safe, false, `Expected ${bad} to be rejected`);
      }
    });

    await unit('inspectUploadedFileSafety blocks MZ PE, ELF, Mach-O, and #! shebang spoofing', () => {
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from([0x4d, 0x5a, 0x90, 0x00]), 'fake.pdf').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02]), 'fake.txt').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from([0xfe, 0xed, 0xfa, 0xcf]), 'fake.pdf').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('#!/bin/bash\nrm -rf /'), 'notes.md').safe, false);
    });

    await unit('inspectUploadedFileSafety blocks fake PNG/JPEG/ZIP headers and embedded XSS/PHP scripts', () => {
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('not a png'), 'img.png').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('not a jpg'), 'img.jpg').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('not a zip'), 'bundle.zip').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('Hi <script>alert(1)</script>'), 'doc.txt').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('<?php system($_GET["c"]); ?>'), 'doc.md').safe, false);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('javascript:alert(1)'), 'doc.txt').safe, false);
    });

    await unit('inspectUploadedFileSafety accepts legitimate PDF, PNG magic bytes, and excelOnly spreadsheets', () => {
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('%PDF-1.7\nModules'), 'syllabus.pdf').safe, true);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'ok.png').safe, true);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('name,email\nA,a@b.com'), 'students.csv', { excelOnly: true }).safe, true);
      assert.strictEqual(inspectUploadedFileSafety(Buffer.from('%PDF-1.7'), 'students.pdf', { excelOnly: true }).safe, false);
    });

    await unit('parseMultipartFormData extracts fields/files and strips path traversal sequences', () => {
      const boundary = '----DigifoxTestBoundary123';
      const bodyStr =
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="title"\r\n\r\nMidterm Exam\r\n` +
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="syllabus"; filename="../../etc/evil.pdf"\r\n` +
        `Content-Type: application/pdf\r\n\r\n%PDF-1.4\nContent\r\n` +
        `--${boundary}--\r\n`;
      const parsed = parseMultipartFormData(Buffer.from(bodyStr, 'utf8'), `multipart/form-data; boundary=${boundary}`);
      assert.strictEqual(parsed.fields.title, 'Midterm Exam');
      assert.strictEqual(parsed.files.syllabus.filename, 'evil.pdf');
      assert.strictEqual(parsed.files.syllabus.contentType, 'application/pdf');
      assert.strictEqual(parseMultipartFormData(Buffer.from('invalid'), 'application/json'), null);
    });

    // ------------------------------------------------------------------
    // 3. logger.js (white-box secret, JWT & cookie redaction)
    // ------------------------------------------------------------------
    console.log('\n[Suite 3: logger.js Secret & PII Redaction]');
    await unit('logger.redactValue redacts sensitive keys, Bearer JWTs, cookies, and cycles/deep objects', () => {
      const redacted = logger.redactValue({
        password: 'MyPassword123',
        jwtToken: 'eyJ.abc.xyz',
        otpCode: '123456',
        nested: {
          smtp_pass: 'app-secret',
          header: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.signature123',
          cookie: 'digifox_session=secretval; digifox_csrf=tokenval; other=ok'
        },
        err: new Error('Failed with Bearer abc.def.ghi'),
        deep: { a: { b: { c: { d: { e: 'too-deep' } } } } },
        normal: 'safe-value'
      });
      assert.strictEqual(redacted.password, '[REDACTED]');
      assert.strictEqual(redacted.jwtToken, '[REDACTED]');
      assert.strictEqual(redacted.otpCode, '[REDACTED]');
      assert.strictEqual(redacted.nested.smtp_pass, '[REDACTED]');
      assert.strictEqual(redacted.nested.header, 'Bearer [REDACTED]');
      assert.strictEqual(redacted.nested.cookie, '[REDACTED]');
      assert.ok(redacted.err.message.includes('Bearer [REDACTED]'));
      assert.strictEqual(redacted.deep.a.b.c.d, '[TRUNCATED]');
      assert.strictEqual(redacted.normal, 'safe-value');
    });

    // ------------------------------------------------------------------
    // 4. storageGuard.js (disk checks, temp cleanup, orphan detection)
    // ------------------------------------------------------------------
    console.log('\n[Suite 4: storageGuard.js Disk & Orphan Cleanup]');
    await unit('getMinFreeDiskBytes respects env override and ignores invalid values', () => {
      const prev = process.env.DIGIFOX_MIN_FREE_DISK_BYTES;
      delete process.env.DIGIFOX_MIN_FREE_DISK_BYTES;
      assert.strictEqual(getMinFreeDiskBytes(), 512 * 1024 * 1024);
      process.env.DIGIFOX_MIN_FREE_DISK_BYTES = '1048576';
      assert.strictEqual(getMinFreeDiskBytes(), 1048576);
      process.env.DIGIFOX_MIN_FREE_DISK_BYTES = '-5';
      assert.strictEqual(getMinFreeDiskBytes(), 512 * 1024 * 1024);
      if (prev === undefined) delete process.env.DIGIFOX_MIN_FREE_DISK_BYTES;
      else process.env.DIGIFOX_MIN_FREE_DISK_BYTES = prev;
    });

    await unit('cleanupStaleTempFiles purges expired .tmp-/.staged- files while keeping live data', () => {
      const upDir = path.join(tmpDir, 'uploads');
      fs.mkdirSync(upDir, { recursive: true });
      const oldTmp = path.join(upDir, '.tmp-old.mp4');
      const freshTmp = path.join(upDir, '.staged-new.mp4');
      const permFile = path.join(upDir, 'lesson.mp4');
      fs.writeFileSync(oldTmp, 'stale');
      fs.writeFileSync(freshTmp, 'fresh');
      fs.writeFileSync(permFile, 'keep');
      const past = new Date(Date.now() - 2 * 60 * 60 * 1000);
      fs.utimesSync(oldTmp, past, past);

      const removed = cleanupStaleTempFiles([upDir], 60 * 60 * 1000);
      assert.strictEqual(removed, 1);
      assert.strictEqual(fs.existsSync(oldTmp), false);
      assert.strictEqual(fs.existsSync(freshTmp), true);
      assert.strictEqual(fs.existsSync(permFile), true);

      const health = inspectStorageHealth({
        dbPath: path.join(tmpDir, 'unit-schema.sqlite'),
        videoDir: upDir,
        noteDir: upDir,
        referencedVideoFiles: new Set(['lesson.mp4']),
        referencedNoteFiles: new Set()
      });
      assert.strictEqual(health.disk.ok, true);
      assert.strictEqual(health.videos.orphanedFiles.length, 0);
      assert.strictEqual(health.notes.orphanedFiles.length, 1);
    });

    // ------------------------------------------------------------------
    // 5. excelParser.js & certificatePdf.js
    // ------------------------------------------------------------------
    console.log('\n[Suite 5: excelParser.js & certificatePdf.js]');
    await unit('buildSampleStudentsXlsxBuffer + parseStudentSpreadsheet round-trips cleanly', () => {
      const buf = buildSampleStudentsXlsxBuffer();
      assert.ok(Buffer.isBuffer(buf) && buf.length > 200);
      assert.strictEqual(buf[0], 0x50);
      assert.strictEqual(buf[1], 0x4b);
      const parsed = parseStudentSpreadsheet(buf, 'sample.xlsx');
      assert.ok(Array.isArray(parsed) && parsed.length >= 1, 'Expected sample rows');
      assert.ok(Boolean(parsed[0].email) && Boolean(parsed[0].name));
    });

    await unit('parseStudentSpreadsheet handles CSV quoted fields and rejects invalid .xlsx archives', () => {
      const csv = 'name,email,college,phone\n"Asha, R",asha@example.com,"GITAM, Vizag",9876543210\n';
      const parsed = parseStudentSpreadsheet(Buffer.from(csv, 'utf8'), 'cohort.csv');
      assert.strictEqual(parsed.length, 1);
      assert.strictEqual(parsed[0].name, 'Asha, R');
      assert.strictEqual(parsed[0].college, 'GITAM, Vizag');
      assert.throws(() => parseStudentSpreadsheet(Buffer.from('corrupt-zip'), 'bad.xlsx'));
    });

    await unit('generateCertificatePdfBuffer emits valid PDF binary for full and minimal payloads', async () => {
      const fullPdf = await generateCertificatePdfBuffer({
        studentName: 'Test Engineer',
        certificateId: 'DFX-CERT-001',
        internshipTitle: 'Full Stack Engineering',
        collegeName: 'Test University',
        duration: '16 Weeks',
        issuedAt: '2026-12-17',
        uniqueHash: 'a'.repeat(64)
      });
      assert.ok(fullPdf.subarray(0, 8).toString('utf8').startsWith('%PDF-1.'));
      assert.ok(fullPdf.length > 2000);

      const minPdf = await generateCertificatePdfBuffer({});
      assert.ok(minPdf.subarray(0, 8).toString('utf8').startsWith('%PDF-1.'));
    });

    // ------------------------------------------------------------------
    // 6. Frontend utilities: formatters.js (ESM import)
    // ------------------------------------------------------------------
    console.log('\n[Suite 6: frontend/src/utils/formatters.js]');
    const fmtUrl = pathToFileURL(path.resolve(__dirname, '..', 'frontend', 'src', 'utils', 'formatters.js')).href;
    const fmt = await import(fmtUrl);

    await unit('hyphenateCode & phone/email validators handle valid and boundary inputs', () => {
      assert.strictEqual(fmt.hyphenateCode('ROLE_STUDENT'), 'ROLE-STUDENT');
      assert.strictEqual(fmt.hyphenateCode(null), '');
      assert.strictEqual(fmt.sanitizeTenDigitPhone('+91 98765-432109'), '9198765432');
      assert.strictEqual(fmt.isValidTenDigitPhone('9876543210'), true);
      assert.strictEqual(fmt.isValidTenDigitPhone('987654321'), false);
      assert.strictEqual(fmt.isValidTenDigitPhone('98765432101'), false);
      assert.strictEqual(fmt.isValidStandardEmail('student.name+tag@college.edu.in'), true);
      assert.strictEqual(fmt.isValidStandardEmail('bad@@college..com'), false);
      assert.strictEqual(fmt.isValidStandardEmail('no-domain@localhost'), false);
    });

    await unit('validateSafeDocumentFile enforces 0-byte, blocked, unlisted, and excelOnly rules', () => {
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'empty.pdf', size: 0 }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'evil.exe', size: 100 }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'vector.svg', size: 100 }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'macro.xlsm', size: 100 }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'unknown.xyz', size: 100 }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'roster.pdf', size: 100 }, { excelOnly: true }).valid, false);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'roster.xlsx', size: 100 }, { excelOnly: true }).valid, true);
      assert.strictEqual(fmt.validateSafeDocumentFile({ name: 'syllabus.pdf', size: 1024 }).valid, true);
    });
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }

  console.log('\n==================================================================');
  console.log(`  UNIT & WHITE-BOX SUMMARY: ${passed} passed, ${failed} failed`);
  console.log('==================================================================');
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
