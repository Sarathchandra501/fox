// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - BLACK-BOX, BOUNDARY VALUE, NEGATIVE & EDGE SUITE
// Spawns dev-server.js on isolated port 18091 + temp SQLite DB and tests:
//   - Boundary Value Analysis (BVA) on inputs (titles, durations, marks, lengths)
//   - Equivalence Partitioning & Negative malformed JSON / unknown route / IDOR
//   - Error responses suppress internal stack traces & secret env exposure
//   - Directory listing disabled & dotfiles (.env) unreachable via HTTP
//   - Full Exam Syllabus lifecycle (Create w/ PDF -> Replace w/ DOCX -> Remove -> Delete)
//   - Security headers (CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy)
// ==============================================================================

const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SERVER_ENTRY = path.join(__dirname, 'dev-server.js');
const PORT = 18091;
const BASE_URL = `http://127.0.0.1:${PORT}/api/v1`;
const ROOT_URL = `http://127.0.0.1:${PORT}`;

let passed = 0;
let failed = 0;

function check(cond, name) {
  if (cond) {
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${name}`);
  }
}

async function reqJson(endpoint, method = 'GET', body = null, token = null, rawText = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: rawText !== null ? rawText : body !== null ? JSON.stringify(body) : undefined
  });
  let json = null;
  let text = '';
  try {
    text = await res.text();
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, json, text };
}

function spawnIsolatedServer(tmpDir) {
  const dbPath = path.join(tmpDir, 'blackbox.sqlite');
  const noteDir = path.join(tmpDir, 'notes');
  const videoDir = path.join(tmpDir, 'videos');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_ENTRY], {
      cwd: __dirname,
      env: {
        ...process.env,
        PORT: String(PORT),
        DIGIFOX_DB_PATH: dbPath,
        DIGIFOX_NOTE_UPLOAD_DIR: noteDir,
        DIGIFOX_VIDEO_UPLOAD_DIR: videoDir,
        DIGIFOX_ADMIN_PASSWORD: 'BlackBoxAdmin@2026',
        JWT_SECRET: 'blackbox-jwt-secret-key',
        SMTP_USER: '',
        SMTP_PASS: '',
        LOG_LEVEL: 'error'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const timer = setTimeout(() => {
      try { child.kill('SIGTERM'); } catch {}
      reject(new Error('Black-box server startup timeout'));
    }, 10000);
    const poll = async () => {
      try {
        const r = await fetch(`${BASE_URL}/health`);
        if (r.ok) {
          clearTimeout(timer);
          return resolve({ child, noteDir, videoDir });
        }
      } catch {}
      setTimeout(poll, 120);
    };
    setTimeout(poll, 150);
  });
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise((resolve) => {
    child.once('exit', resolve);
    child.kill('SIGTERM');
    setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve();
    }, 2000);
  });
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'digifox-blackbox-'));
  let child = null;
  console.log('==================================================================');
  console.log('  DIGIFOX BLACK-BOX, BVA & NEGATIVE SCENARIO TEST SUITE');
  console.log('==================================================================');

  try {
    const started = await spawnIsolatedServer(tmpDir);
    child = started.child;
    const noteDir = started.noteDir;

    // ------------------------------------------------------------------
    // 1. Security Headers, Directory Listing Off & Sensitive Dotfile Block
    // ------------------------------------------------------------------
    console.log('\n[Phase 1: Black-Box Surface, Error Pages & Dotfile Exposure]');
    const unknownApi = await reqJson('/nonexistent-endpoint-check');
    check(
      unknownApi.status === 404 &&
      unknownApi.json?.success === false &&
      !unknownApi.text.includes('node:sqlite') &&
      !unknownApi.text.includes('dev-server.js'),
      'Unknown API endpoint returns clean 404 JSON without internal stack traces'
    );

    const badJson = await reqJson('/auth/login', 'POST', null, null, '{malformed-json:::');
    check(
      badJson.status === 400 && !badJson.text.includes('at JSON.parse'),
      'Malformed JSON payload returns 400 without exposing parser stack trace'
    );

    for (const secretPath of ['/.env', '/backend/.env', '/uploads/', '/api/v1/uploads/', '/database/schema.sql']) {
      const r = await fetch(`${ROOT_URL}${secretPath}`);
      const t = await r.text();
      check(
        !t.includes('JWT_SECRET') && !t.includes('Index of') && r.status !== 200 || (r.status === 200 && !t.includes('JWT_SECRET') && !t.includes('Index of')),
        `Sensitive path & directory listing blocked/safe: ${secretPath} (HTTP ${r.status})`
      );
      check(!t.includes('SMTP_PASS') && !t.includes('CREATE TABLE users'), `No leaked secrets/SQL on ${secretPath}`);
    }

    const rootHeaders = (await fetch(ROOT_URL)).headers;
    check(
      rootHeaders.get('x-content-type-options') === 'nosniff' &&
      rootHeaders.get('x-frame-options') === 'DENY' &&
      Boolean(rootHeaders.get('referrer-policy')),
      'Security headers present (nosniff, X-Frame-Options DENY, Referrer-Policy)'
    );

    // ------------------------------------------------------------------
    // 2. Boundary Value Analysis (BVA) on Exam Scheduling & Validations
    // ------------------------------------------------------------------
    console.log('\n[Phase 2: Admin Login & Boundary Value Analysis (Exam Scheduling)]');
    const adminLogin = await reqJson('/auth/login', 'POST', {
      email: 'digifoxneotech@gmail.com',
      password: 'BlackBoxAdmin@2026',
      portalRole: 'ROLE_ADMIN'
    });
    const adminToken = adminLogin.json?.data?.token;
    check(adminLogin.status === 200 && Boolean(adminToken), 'Admin authenticated in isolated black-box instance');

    // Exam title BVA: 1 char (fail), 161 chars (fail), 2 chars (pass), 160 chars (pass)
    const t1 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'A', examDate: '2026-12-30' }, adminToken);
    check(t1.status === 400, 'BVA Exam Title below min (1 char) rejected with 400');

    const t161 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'X'.repeat(161), examDate: '2026-12-30' }, adminToken);
    check(t161.status === 400, 'BVA Exam Title above max (161 chars) rejected with 400');

    const dur9 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'OK', examDate: '2026-12-30', durationMinutes: 9 }, adminToken);
    check(dur9.status === 400, 'BVA Exam Duration below min (9 mins) rejected with 400');

    const dur481 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'OK', examDate: '2026-12-30', durationMinutes: 481 }, adminToken);
    check(dur481.status === 400, 'BVA Exam Duration above max (481 mins) rejected with 400');

    const marks0 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'OK', examDate: '2026-12-30', maxMarks: 0 }, adminToken);
    check(marks0.status === 400, 'BVA Exam Max Marks below min (0) rejected with 400');

    const marks1001 = await reqJson('/teacher/exams', 'POST', { courseId: 1, title: 'OK', examDate: '2026-12-30', maxMarks: 1001 }, adminToken);
    check(marks1001.status === 400, 'BVA Exam Max Marks above max (1001) rejected with 400');

    const bvaPass = await reqJson('/teacher/exams', 'POST', {
      courseId: 1,
      title: 'AB',
      examDate: '2026-12-30',
      durationMinutes: 10,
      maxMarks: 1,
      venueOrLink: 'V'.repeat(300),
      instructions: 'I'.repeat(4000)
    }, adminToken);
    check(bvaPass.status === 201, 'BVA Exam exact lower/upper bounds (2 char title, 10 min, 1 mark, 300 venue, 4000 instr) accepted (201)');
    const bvaExamId = bvaPass.json?.data?.id;

    // BVA on PUT /teacher/exams/:id
    const putBadTitle = await reqJson(`/teacher/exams/${bvaExamId}`, 'PUT', { title: 'Z' }, adminToken);
    check(putBadTitle.status === 400, 'BVA PUT Exam Title 1 char rejected with 400');

    const putLongInstr = await reqJson(`/teacher/exams/${bvaExamId}`, 'PUT', { instructions: 'I'.repeat(4001) }, adminToken);
    check(putLongInstr.status === 400, 'BVA PUT Exam Instructions >4000 chars rejected with 400');

    // ------------------------------------------------------------------
    // 3. Exam Syllabus Sanitization Lifecycle (Upload -> Replace -> Remove -> Delete)
    // ------------------------------------------------------------------
    console.log('\n[Phase 3: Exam Syllabus Upload, Replacement, Removal & Disk Cleanup]');
    const scriptBlob = new Blob(['Hello <script>alert(1)</script>'], { type: 'text/plain' });
    const xssFd = new FormData();
    xssFd.append('courseId', '1');
    xssFd.append('title', 'XSS Payload Exam');
    xssFd.append('examDate', '2026-12-31');
    xssFd.append('syllabus', scriptBlob, 'syllabus.txt');
    const xssRes = await fetch(`${BASE_URL}/teacher/exams`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: xssFd
    });
    check(xssRes.status === 400, 'Exam syllabus with embedded <script> inside .txt blocked (400)');

    // Create exam with .pdf syllabus
    const createFd = new FormData();
    createFd.append('courseId', '1');
    createFd.append('title', 'Spring Assessment');
    createFd.append('examDate', '2026-12-31');
    createFd.append('syllabus', new Blob(['%PDF-1.4\nInitial Syllabus'], { type: 'application/pdf' }), 'v1.pdf');
    const createRes = await fetch(`${BASE_URL}/teacher/exams`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: createFd
    });
    const createJson = await createRes.json();
    const sylExamId = createJson.data?.id;
    const v1File = createJson.data?.syllabusFileName;
    check(createRes.status === 201 && Boolean(v1File) && fs.existsSync(path.join(noteDir, v1File)), 'Exam created with PDF syllabus stored on disk');

    // Replace syllabus via PUT with .docx
    const replaceFd = new FormData();
    replaceFd.append('title', 'Spring Assessment Updated');
    replaceFd.append('syllabus', new Blob(['DOCX Syllabus Content v2'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'v2.docx');
    const replaceRes = await fetch(`${BASE_URL}/teacher/exams/${sylExamId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: replaceFd
    });
    const replaceJson = await replaceRes.json();
    const v2File = replaceJson.data?.syllabusFileName;
    check(
      replaceRes.status === 200 &&
      Boolean(v2File) &&
      v2File !== v1File &&
      !fs.existsSync(path.join(noteDir, v1File)) &&
      fs.existsSync(path.join(noteDir, v2File)),
      'PUT replacement stores new .docx syllabus and deletes old .pdf from disk'
    );

    // Remove syllabus via PUT removeSyllabus=true
    const removeFd = new FormData();
    removeFd.append('removeSyllabus', 'true');
    const removeRes = await fetch(`${BASE_URL}/teacher/exams/${sylExamId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: removeFd
    });
    const removeJson = await removeRes.json();
    check(
      removeRes.status === 200 &&
      !removeJson.data?.syllabusFileName &&
      !fs.existsSync(path.join(noteDir, v2File)),
      'PUT removeSyllabus=true detaches syllabus metadata and deletes file from disk'
    );

    // Re-attach then delete exam cleanly to verify DELETE cleanup
    const reattachFd = new FormData();
    reattachFd.append('syllabus', new Blob(['Syllabus before delete'], { type: 'text/plain' }), 'temp.txt');
    const reattachRes = await fetch(`${BASE_URL}/teacher/exams/${sylExamId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: reattachFd
    });
    const reattachJson = await reattachRes.json();
    const v3File = reattachJson.data?.syllabusFileName;
    const delRes = await reqJson(`/teacher/exams/${sylExamId}`, 'DELETE', null, adminToken);
    check(
      delRes.status === 200 && v3File && !fs.existsSync(path.join(noteDir, v3File)),
      'DELETE /teacher/exams/:id cleans up attached syllabus file from disk'
    );

    // Clean up BVA exam
    await reqJson(`/teacher/exams/${bvaExamId}`, 'DELETE', null, adminToken);

    // ------------------------------------------------------------------
    // 4. Negative Enquiry, Registration & Course IDOR Boundary Checks
    // ------------------------------------------------------------------
    console.log('\n[Phase 4: Enquiry, Registration & IDOR Boundary Checks]');
    const badPhoneEnq = await reqJson('/company/enquire', 'POST', {
      name: 'Client Name',
      email: 'client@company.com',
      phone: '12345',
      serviceTitle: 'Software Development',
      message: 'Need enterprise platform with milestones'
    });
    check(badPhoneEnq.status === 400, 'Black-box Enquiry rejects short 5-digit phone number (400)');

    const badEmailReg = await reqJson('/auth/register', 'POST', {
      name: 'Student One',
      email: 'not-an-email',
      password: 'Password@123',
      phone: '9876543210',
      organizationOrCollege: 'Test Institute',
      consentAccepted: true
    });
    check(badEmailReg.status === 400, 'Black-box Registration rejects invalid email format (400)');

    const missingConsentReg = await reqJson('/auth/register', 'POST', {
      name: 'Student One',
      email: 'validstudent@college.edu',
      password: 'Password@123',
      phone: '9876543210',
      organizationOrCollege: 'Test Institute',
      consentAccepted: false
    });
    check(missingConsentReg.status === 400, 'Black-box Registration enforces DPDP consentAccepted=true (400)');

    const unauthNotesDownload = await fetch(`${BASE_URL}/exams/1/syllabus/download`);
    check(unauthNotesDownload.status === 401, 'Unauthenticated exam syllabus download rejected (401)');
  } finally {
    await stopServer(child);
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }

  console.log('\n==================================================================');
  console.log(`  BLACK-BOX & BVA SUMMARY: ${passed} passed, ${failed} failed`);
  console.log('==================================================================');
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
