// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - END-TO-END BACKEND API & PERSISTENCE TEST SUITE
// Spawns dev-server.js against an isolated temp SQLite DB, exercises full RBAC
// CRUD across all roles, restarts the process, and verifies SQLite persistence.
// ==============================================================================

const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SERVER_ENTRY = path.join(__dirname, 'dev-server.js');
const TEST_PORT = 18089;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api/v1`;

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'digifox-backend-test-'));
const tempDbPath = path.join(tempDir, 'test-portal.sqlite');

function spawnBackend() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_ENTRY], {
      cwd: __dirname,
      env: {
        ...process.env,
        PORT: String(TEST_PORT),
        DIGIFOX_DB_PATH: tempDbPath,
        JWT_SECRET: 'test-jwt-secret-key-for-ci'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stderrBuf = '';
    child.stderr.on('data', (d) => {
      stderrBuf += d.toString();
    });

    const timeout = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`Server boot timed out. stderr: ${stderrBuf}`));
    }, 10000);

    const pollHealth = async () => {
      try {
        const res = await fetch(`${BASE_URL}/health`);
        if (res.ok) {
          clearTimeout(timeout);
          return resolve(child);
        }
      } catch (e) {
        // Server still binding
      }
      if (!child.killed) {
        setTimeout(pollHealth, 100);
      }
    };
    setTimeout(pollHealth, 150);
  });
}

function stopBackend(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null) return resolve();
    child.once('exit', () => resolve());
    child.kill('SIGTERM');
    setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch (e) {}
      resolve();
    }, 2000);
  });
}

async function apiReq(method, endpoint, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, json };
}

async function run() {
  let passed = 0;
  const check = (cond, name) => {
    assert(cond, `FAILED: ${name}`);
    passed += 1;
    console.log(`  [PASS] ${name}`);
  };

  console.log('==================================================================');
  console.log('  DIGIFOX BACKEND E2E API, RBAC & PERSISTENCE TEST SUITE');
  console.log(`  Isolated SQLite DB: ${tempDbPath}`);
  console.log('==================================================================');

  let server1 = null;
  let server2 = null;

  try {
    console.log('\n[Phase 1: Live CRUD, RBAC & CRM Enquiry Flow]');
    server1 = await spawnBackend();

    const health = await apiReq('GET', '/health');
    check(health.status === 200 && health.json.data?.status === 'UP', 'Health check returns UP');

    const catalog = await apiReq('GET', '/internships/catalog');
    check(catalog.status === 200 && Array.isArray(catalog.json.data) && catalog.json.data.length === 5, 'Catalog returns 5 seeded internship tracks');

    // Public Service Enquiry
    const enqRes = await apiReq('POST', '/company/enquire', {
      name: 'Priya Nair',
      email: 'priya@acme.io',
      phone: '+91 9876501234',
      serviceTitle: 'Branding & Graphic Design',
      message: 'Need complete visual identity and portal UI.'
    });
    check(enqRes.status === 201 && enqRes.json.data?.referenceId?.startsWith('DFX-ENQ-'), 'Public service enquiry created with referenceId');
    const enquiryId = enqRes.json.data.id;

    // Student self-registration + RBAC negative check
    const stuEmail = 'test.intern@college.edu';
    const regRes = await apiReq('POST', '/auth/register/student', {
      name: 'Test Intern',
      email: stuEmail,
      passwordHash: 'SecurePass@2026',
      phone: '+91 9111222333',
      organizationOrCollege: 'NIT Sample Institute',
      enrollmentNumber: 'CS2026-099'
    });
    check(regRes.status === 200 && regRes.json.success, 'Student self-registration succeeded');

    const wrongRoleLogin = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'SecurePass@2026',
      expectedRole: 'ROLE_ADMIN'
    });
    check(wrongRoleLogin.status === 403, 'Student blocked from signing into ROLE_ADMIN portal');

    const unauthCheck = await apiReq('GET', '/student/enrollments');
    check(unauthCheck.status === 401, 'Unauthenticated access to /student/enrollments returns 401');

    const stuLogin = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'SecurePass@2026',
      expectedRole: 'ROLE_STUDENT'
    });
    check(stuLogin.status === 200 && stuLogin.json.data?.token, 'Student JWT login succeeded');
    const stuToken = stuLogin.json.data.token;

    const forbiddenAdmin = await apiReq('GET', '/admin/enquiries', null, stuToken);
    check(forbiddenAdmin.status === 403, 'Student blocked from /admin/enquiries with 403');

    // Student enrolls, updates module progress, submits & edits daily log, files grievance
    const enrollRes = await apiReq('POST', '/student/enroll', { internshipId: 1 }, stuToken);
    check(enrollRes.status === 200 && enrollRes.json.data?.id, 'Student enrolled in Track #1');
    const enrollmentId = enrollRes.json.data.id;

    const modRes = await apiReq('PATCH', `/student/enrollments/${enrollmentId}/modules`, { moduleId: 'm1-1' }, stuToken);
    check(modRes.status === 200 && modRes.json.data.completedModuleIds.includes('m1-1'), 'Module completion toggled & saved');

    const logCreate = await apiReq('POST', '/student/logs', {
      enrollmentId,
      logDate: '2026-12-10',
      taskDescription: 'Built initial REST handlers',
      learningOutcomes: 'Node HTTP & SQLite parameterization',
      hoursLogged: 8,
      gitCommitOrPrLink: 'https://github.com/digifox/repo/commit/abc123'
    }, stuToken);
    check(logCreate.status === 200 && logCreate.json.data?.id, 'Student created daily log');
    const logId = logCreate.json.data.id;

    const logEdit = await apiReq('PUT', `/student/logs/${logId}`, {
      taskDescription: 'Built persistent SQLite REST handlers & unit tests'
    }, stuToken);
    check(logEdit.status === 200 && logEdit.json.data.taskDescription.includes('SQLite'), 'Student updated pending daily log');

    const unauthGriev = await apiReq('POST', '/grievances/submit', {
      category: 'TECHNICAL_MENTORSHIP',
      subject: 'Guest ticket attempt',
      description: 'Should fail without auth.',
      priority: 'HIGH'
    });
    check(unauthGriev.status === 401, 'Unauthenticated ticket submission rejected with 401');

    const grievCreate = await apiReq('POST', '/grievances/submit', {
      category: 'TECHNICAL_MENTORSHIP',
      subject: 'Need cloud staging access',
      description: 'Requesting test credentials for staging environment.',
      priority: 'HIGH'
    }, stuToken);
    check(
      grievCreate.status === 200 &&
        grievCreate.json.data?.ticketCode === `DFX-TKT-${new Date().getFullYear()}-0001` &&
        grievCreate.json.data?.slaHours === 24 &&
        grievCreate.json.data?.status === 'UNDER_REVIEW' &&
        grievCreate.json.data?.requesterEmail === stuEmail,
      'HIGH priority ticket assigned sequential DFX-TKT code, 24h SLA, UNDER_REVIEW status & requester registered email'
    );
    const grievanceId = grievCreate.json.data.id;

    const grievLow = await apiReq('POST', '/grievances/submit', {
      category: 'OTHER',
      subject: 'Minor syllabus clarification',
      description: 'Checking optional reference book.',
      priority: 'LOW'
    }, stuToken);
    const grievCrit = await apiReq('POST', '/grievances/submit', {
      category: 'INFRASTRUCTURE',
      subject: 'Portal down before deadline',
      description: 'Unable to submit assignment before lock.',
      priority: 'CRITICAL'
    }, stuToken);
    check(
      grievLow.json.data?.ticketCode?.endsWith('-0002') &&
        grievCrit.json.data?.ticketCode?.endsWith('-0003') &&
        grievCrit.json.data?.slaHours === 4,
      'Sequential ticket numbers (0002, 0003) & CRITICAL 4h SLA assigned deterministically'
    );

    const myTicketsSorted = await apiReq('GET', '/grievances/my-tickets', null, stuToken);
    check(
      myTicketsSorted.status === 200 &&
        myTicketsSorted.json.data[0]?.priority === 'CRITICAL' &&
        myTicketsSorted.json.data[myTicketsSorted.json.data.length - 1]?.priority === 'LOW',
      'Ticket queue sorted strictly by priority SLA (CRITICAL first, LOW last)'
    );

    const tktNotifs = await apiReq('GET', `/grievances/${grievanceId}/notifications`, null, stuToken);
    check(
      tktNotifs.status === 200 &&
        tktNotifs.json.data.length === 1 &&
        tktNotifs.json.data[0].recipientEmail === stuEmail,
      'Ticket notification logged strictly for registered user email ID'
    );

    // Admin reviews enquiries, approves log, issues certificate, resolves grievance
    const adminLogin = await apiReq('POST', '/auth/login', {
      email: 'admin@digifoxneo.com',
      password: process.env.DIGIFOX_ADMIN_PASSWORD || 'Digifox@2026',
      expectedRole: 'ROLE_ADMIN'
    });
    check(adminLogin.status === 200 && adminLogin.json.data?.token, 'Admin JWT login succeeded');
    const adminToken = adminLogin.json.data.token;

    const adminEnqList = await apiReq('GET', '/admin/enquiries', null, adminToken);
    check(adminEnqList.status === 200 && adminEnqList.json.data.length === 1, 'Admin fetched service enquiries list');

    const adminEnqPatch = await apiReq('PATCH', `/admin/enquiries/${enquiryId}`, {
      status: 'CONTACTED',
      adminNotes: 'Discovery call scheduled'
    }, adminToken);
    check(adminEnqPatch.status === 200 && adminEnqPatch.json.data.status === 'CONTACTED', 'Admin updated service enquiry status');

    const approveLog = await apiReq('PATCH', `/admin/logs/${logId}/approve`, { feedback: 'Clean commit verified' }, adminToken);
    check(approveLog.status === 200 && approveLog.json.data.approvalStatus === 'APPROVED', 'Admin approved student daily log');

    const issueCert = await apiReq('POST', `/certificates/admin/issue/${enrollmentId}`, {
      projectTitle: 'Persistent Portal Architecture',
      grade: 'Distinction (A+)'
    }, adminToken);
    check(issueCert.status === 200 && issueCert.json.data?.certificateId, 'Admin issued SHA-256 certificate');
    const certId = issueCert.json.data.certificateId;

    const resolveGriev = await apiReq('PATCH', `/grievances/admin/${grievanceId}/resolve`, {
      status: 'RESOLVED',
      adminResponse: 'Staging credentials provisioned.'
    }, adminToken);
    check(resolveGriev.status === 200 && resolveGriev.json.data.status === 'RESOLVED', 'Admin resolved grievance ticket');

    const tktNotifsAfterResolve = await apiReq('GET', `/grievances/${grievanceId}/notifications`, null, stuToken);
    check(
      tktNotifsAfterResolve.status === 200 &&
        tktNotifsAfterResolve.json.data.length === 2 &&
        tktNotifsAfterResolve.json.data[0].recipientEmail === stuEmail,
      'Resolution update email notification dispatched to registered student email'
    );

    // Evaluator summary, dossier & remark CRUD
    const evalLogin = await apiReq('POST', '/auth/login', {
      email: 'evaluator@digifoxneo.com',
      password: process.env.DIGIFOX_EVALUATOR_PASSWORD || 'Digifox@2026',
      expectedRole: 'ROLE_EVALUATOR'
    });
    check(evalLogin.status === 200 && evalLogin.json.data?.token, 'Evaluator JWT login succeeded');
    const evalToken = evalLogin.json.data.token;

    const evalSummary = await apiReq('GET', '/evaluator/summary', null, evalToken);
    check(evalSummary.status === 200 && evalSummary.json.data.verifiedCertificatesIssued === 1, 'Evaluator summary reflects issued certificate');

    const remarkCreate = await apiReq('POST', '/evaluator/remarks', {
      enrollmentId,
      recommendation: 'EXCEPTIONAL_DISTINCTION',
      remarkText: 'Strong engineering rigor and verified commits.'
    }, evalToken);
    check(remarkCreate.status === 200 && remarkCreate.json.data?.id, 'Evaluator created official remark');

    // Restart backend process to verify SQLite persistence
    console.log('\n[Phase 2: Process Restart & SQLite Persistence Verification]');
    await stopBackend(server1);
    server1 = null;
    server2 = await spawnBackend();

    const stuLoginAfter = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'SecurePass@2026',
      expectedRole: 'ROLE_STUDENT'
    });
    check(stuLoginAfter.status === 200 && stuLoginAfter.json.data?.token, 'Registered student login persisted across restart');
    const stuToken2 = stuLoginAfter.json.data.token;

    const enrollmentsAfter = await apiReq('GET', '/student/enrollments', null, stuToken2);
    check(
      enrollmentsAfter.status === 200 &&
        enrollmentsAfter.json.data.length === 1 &&
        enrollmentsAfter.json.data[0].completedModuleIds.includes('m1-1') &&
        enrollmentsAfter.json.data[0].status === 'COMPLETED',
      'Enrollment, module progress & COMPLETED status persisted across restart'
    );

    const certVerify = await apiReq('GET', `/certificates/verify/${certId}`);
    check(certVerify.status === 200 && certVerify.json.data.verified === true, 'Issued certificate remains verifiable across restart');

    const adminLogin2 = await apiReq('POST', '/auth/login', {
      email: 'admin@digifoxneo.com',
      password: process.env.DIGIFOX_ADMIN_PASSWORD || 'Digifox@2026'
    });
    const adminToken2 = adminLogin2.json.data.token;

    const enqAfter = await apiReq('GET', '/admin/enquiries', null, adminToken2);
    check(enqAfter.status === 200 && enqAfter.json.data[0]?.status === 'CONTACTED', 'Service enquiry status persisted across restart');

    const auditAfter = await apiReq('GET', '/admin/audit-logs?limit=20', null, adminToken2);
    check(auditAfter.status === 200 && auditAfter.json.data.length >= 6, 'Audit logs persisted & queryable by Admin');

    console.log(`\nALL ${passed} BACKEND API & PERSISTENCE CHECKS PASSED.`);
  } finally {
    await stopBackend(server1);
    await stopBackend(server2);
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
  }
}

run().catch((err) => {
  console.error('\n[TEST FAILURE]', err);
  process.exit(1);
});
