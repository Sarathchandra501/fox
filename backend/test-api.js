// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - END-TO-END 4-ROLE RBAC, SECURITY & PERSISTENCE SUITE
// Spawns dev-server.js against an isolated temp SQLite DB, verifies security
// controls, exercises all 4 roles (Student, Teacher, Evaluator, Admin), restarts
// the server, and verifies full SQLite persistence across restarts.
// ==============================================================================

const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SERVER_ENTRY = path.join(__dirname, 'dev-server.js');
const TEST_PORT = 18089;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api/v1`;
const ROOT_URL = `http://127.0.0.1:${TEST_PORT}/`;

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
        DIGIFOX_NOTE_UPLOAD_DIR: path.join(tempDir, 'notes'),
        DIGIFOX_ADMIN_PASSWORD: 'AdminTestPass@2026',
        JWT_SECRET: 'test-jwt-secret-key-for-ci',
        SMTP_USER: '',
        SMTP_PASS: ''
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

async function rawReq(fullUrl, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(fullUrl, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, headers: res.headers, json };
}

function apiReq(method, endpoint, body = null, token = null) {
  return rawReq(`${BASE_URL}${endpoint}`, method, body, token);
}

async function run() {
  let passed = 0;
  const check = (cond, name) => {
    assert(cond, `FAILED: ${name}`);
    passed += 1;
    console.log(`  [PASS] ${name}`);
  };

  console.log('==================================================================');
  console.log('  DIGIFOX 4-ROLE RBAC, SECURITY & SQLITE PERSISTENCE TEST SUITE');
  console.log(`  Isolated SQLite DB: ${tempDbPath}`);
  console.log('==================================================================');

  let server1 = null;
  let server2 = null;

  try {
    console.log('\n[Phase 1: Gateway, Security Headers & Public Endpoint Checks]');
    server1 = await spawnBackend();

    const rootRes = await rawReq(ROOT_URL);
    check(
      rootRes.status === 200 &&
        rootRes.headers.get('x-content-type-options') === 'nosniff' &&
        rootRes.headers.get('x-frame-options') === 'DENY',
      'Root gateway returns 200 with security headers'
    );

    const health = await apiReq('GET', '/health');
    check(health.status === 200 && health.json.data?.status === 'UP', 'Health check returns UP');

    const catalog = await apiReq('GET', '/internships/catalog');
    check(catalog.status === 200 && Array.isArray(catalog.json.data) && catalog.json.data.length === 5, 'Catalog returns 5 seeded internship tracks');

    const enqRes = await apiReq('POST', '/company/enquire', {
      name: 'Priya Nair',
      email: 'priya@acme.io',
      phone: '+91 9876501234',
      serviceTitle: 'Branding & Graphic Design',
      message: 'Need complete visual identity and portal UI.'
    });
    check(
      enqRes.status === 201 &&
        enqRes.json.data?.referenceId?.startsWith('DFX-ENQ-') &&
        !String(enqRes.json.message || '').includes('digifoxneotech@gmail.com'),
      'Service enquiry returns 201 without exposing internal alert email'
    );

    // Security negative checks
    for (const privRole of ['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR']) {
      const privAttempt = await apiReq('POST', '/auth/register', {
        name: 'Privilege Attacker',
        email: `priv-${privRole.toLowerCase()}@evil.com`,
        password: 'Password123!',
        role: privRole
      });
      check(privAttempt.status === 403, `Public self-registration as ${privRole} blocked with 403`);
    }

    const algNoneJwt =
      Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url') +
      '.' +
      Buffer.from(JSON.stringify({ id: 1, email: 'digifoxneotech@gmail.com', role: 'ROLE_ADMIN', exp: 9999999999 })).toString('base64url') +
      '.';
    const forgedCheck = await apiReq('GET', '/admin/overview', null, algNoneJwt);
    check(forgedCheck.status === 401, 'Forged alg:none JWT rejected with 401');

    const unauthCheck = await apiReq('GET', '/student/enrollments');
    check(unauthCheck.status === 401, 'Unauthenticated /student/enrollments rejected with 401');

    console.log('\n[Phase 2: 4-Role Provisioning & RBAC Regression]');
    const adminLogin = await apiReq('POST', '/auth/login', {
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN'
    });
    check(
      adminLogin.status === 200 &&
        Boolean(adminLogin.json.data?.token) &&
        adminLogin.headers.get('cache-control') === 'no-store',
      'Admin login succeeded with Cache-Control: no-store'
    );
    const adminToken = adminLogin.json.data.token;

    // Provision Student, Teacher, Evaluator via Admin and activate them
    const createAndActivate = async (name, email, password, role, extra = {}) => {
      const created = await apiReq('POST', '/admin/users', { name, email, password, role, ...extra }, adminToken);
      assert(created.status === 200 && created.json.data?.id, `Admin failed to provision ${role}: ${JSON.stringify(created.json)}`);
      const uid = created.json.data.id;
      const act = await apiReq('PATCH', `/admin/users/${uid}/status`, { status: 'ACTIVE' }, adminToken);
      assert(act.status === 200 && act.json.data?.status === 'ACTIVE', `Admin failed to activate ${role}`);
      return uid;
    };

    const stuEmail = 'test.intern@college.edu';
    const teacherEmail = 'test.teacher@college.edu';
    const evalEmail = 'test.evaluator@college.edu';

    const stuId = await createAndActivate('Test Intern', stuEmail, 'StudentPass@2026', 'ROLE_STUDENT');
    const teacherId = await createAndActivate('Test Teacher', teacherEmail, 'TeacherPass@2026', 'ROLE_TEACHER', { assignedCourseIds: [1] });
    await createAndActivate('Test Evaluator', evalEmail, 'EvaluatorPass@2026', 'ROLE_EVALUATOR');

    const wrongRoleLogin = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'StudentPass@2026',
      expectedRole: 'ROLE_ADMIN'
    });
    check(wrongRoleLogin.status === 403, 'Student blocked from signing into ROLE_ADMIN portal');

    const stuLogin = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'StudentPass@2026',
      expectedRole: 'ROLE_STUDENT'
    });
    check(stuLogin.status === 200 && Boolean(stuLogin.json.data?.token), 'Student JWT login succeeded');
    const stuToken = stuLogin.json.data.token;

    check((await apiReq('GET', '/admin/enquiries', null, stuToken)).status === 403, 'Student blocked from /admin/enquiries (403)');
    check((await apiReq('GET', '/teacher/dashboard', null, stuToken)).status === 403, 'Student blocked from /teacher/dashboard (403)');
    check((await apiReq('GET', '/evaluator/summary', null, stuToken)).status === 403, 'Student blocked from /evaluator/summary (403)');

    // Student workflow
    const badEnrollRes = await apiReq('POST', '/student/enroll', { internshipId: 1 }, stuToken);
    check(badEnrollRes.status === 400, 'Incomplete course registration rejected with 400');

    const enrollRes = await apiReq('POST', '/student/enroll', {
      internshipId: 1,
      registrationDetails: {
        fullName: 'Test Intern',
        phone: '+91 9876501234',
        collegeAndDepartment: 'NIT Sample CSE',
        enrollmentNumber: 'CS2026-099',
        academicYear: '3rd Year (Semester V / VI)',
        priorSkillLevel: 'Intermediate',
        technicalBackground: 'Core Java, REST APIs, Git',
        preferredSchedule: 'Weekday Evening Cohort (10–15 hrs/week)',
        whyThisCourse: 'I want to master Spring Boot and full-stack microservices with mentor review.',
        confirmedAccuracy: true
      }
    }, stuToken);
    check(enrollRes.status === 200 && Boolean(enrollRes.json.data?.id), 'Student enrolled in Track #1');
    const enrollmentId = enrollRes.json.data.id;

    const modRes = await apiReq('PATCH', `/student/enrollments/${enrollmentId}/modules`, { moduleId: 'm1-1' }, stuToken);
    check(modRes.status === 200 && modRes.json.data.completedModuleIds.includes('m1-1'), 'Student module completion saved');

    const logCreate = await apiReq('POST', '/student/logs', {
      enrollmentId,
      logDate: '2026-12-10',
      taskDescription: 'Built initial REST handlers',
      learningOutcomes: 'Node HTTP & SQLite persistence',
      hoursLogged: 8,
      gitCommitOrPrLink: 'https://github.com/digifox/repo/commit/abc123'
    }, stuToken);
    check(logCreate.status === 200 && Boolean(logCreate.json.data?.id), 'Student created daily log');
    const logId = logCreate.json.data.id;

    const logEdit = await apiReq('PUT', `/student/logs/${logId}`, {
      taskDescription: 'Built persistent SQLite REST handlers & unit tests'
    }, stuToken);
    check(logEdit.status === 200 && logEdit.json.data.taskDescription.includes('SQLite'), 'Student updated pending daily log');

    check(
      (await apiReq('POST', '/grievances/submit', { category: 'OTHER', subject: 'Guest', description: 'Should fail unauthenticated' })).status === 401,
      'Unauthenticated grievance rejected with 401'
    );
    check(
      (await apiReq('POST', '/grievances/submit', { category: 'OTHER', subject: 'hi', description: 'short' }, stuToken)).status === 400,
      'Invalid short grievance rejected with 400'
    );

    const grievCreate = await apiReq('POST', '/grievances/submit', {
      category: 'TECHNICAL_MENTORSHIP',
      subject: 'Need cloud staging access',
      description: 'Requesting test credentials for staging environment.'
    }, stuToken);
    check(
      grievCreate.status === 200 &&
        grievCreate.json.data?.ticketCode === `DFX-TKT-${new Date().getFullYear()}-0001` &&
        grievCreate.json.data?.requesterEmail === stuEmail,
      'Authenticated grievance created with sequential DFX-TKT-0001'
    );
    const grievanceId = grievCreate.json.data.id;

    // Teacher workflow
    const teacherLogin = await apiReq('POST', '/auth/login', {
      email: teacherEmail,
      password: 'TeacherPass@2026',
      expectedRole: 'ROLE_TEACHER'
    });
    check(teacherLogin.status === 200 && Boolean(teacherLogin.json.data?.token), 'Teacher JWT login succeeded');
    const teacherToken = teacherLogin.json.data.token;

    const teacherDash = await apiReq('GET', '/teacher/dashboard', null, teacherToken);
    check(teacherDash.status === 200 && teacherDash.json.data?.assignedCourses?.length === 1, 'Teacher dashboard shows assigned Course #1');

    const teacherCourseEditOk = await apiReq('PUT', '/admin/internships/1', { level: 'Intermediate -> Capstone (Updated)' }, teacherToken);
    check(teacherCourseEditOk.status === 200, 'Teacher can manage/update assigned Course #1');

    const teacherCourseEditBlocked = await apiReq('PUT', '/admin/internships/2', { level: 'Hacked' }, teacherToken);
    check(teacherCourseEditBlocked.status === 403, 'Teacher blocked from editing unassigned Course #2 (403)');

    const teacherVideoAdd = await apiReq('POST', '/admin/internships/1/videos', {
      title: 'Week 1 Architecture Session',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      durationLabel: '45 mins'
    }, teacherToken);
    check(teacherVideoAdd.status === 201 && Boolean(teacherVideoAdd.json.data?.id), 'Teacher added video to assigned Course #1');
    const teacherVideoId = teacherVideoAdd.json.data.id;

    const teacherVideoUpdate = await apiReq('PUT', `/admin/internships/1/videos/${teacherVideoId}`, {
      title: 'Week 1 Architecture Session (Updated)'
    }, teacherToken);
    check(teacherVideoUpdate.status === 200 && teacherVideoUpdate.json.data?.title?.includes('Updated'), 'Teacher updated course video');

    const teacherVideoDel = await apiReq('DELETE', `/admin/internships/1/videos/${teacherVideoId}`, null, teacherToken);
    check(teacherVideoDel.status === 200, 'Teacher removed course video');

    check((await apiReq('POST', '/admin/internships/2/videos', { title: 'Blocked', videoUrl: 'https://example.com/v.mp4' }, teacherToken)).status === 403, 'Teacher blocked from adding videos to unassigned Course #2 (403)');

    const teacherStuProfile = await apiReq('GET', `/teacher/students/${stuId}/profile`, null, teacherToken);
    check(teacherStuProfile.status === 200 && teacherStuProfile.json.data?.profile?.email === stuEmail, 'Teacher can view enrolled student profile & progress');

    const teacherMarkAtt = await apiReq('POST', '/teacher/attendance', {
      targetUserId: stuId,
      courseId: 1,
      date: '2026-12-11',
      status: 'PRESENT',
      remarks: 'Active participation'
    }, teacherToken);
    check(teacherMarkAtt.status === 200 && teacherMarkAtt.json.data?.status === 'PRESENT', 'Teacher marked student attendance');

    const adminMarkTeacherAtt = await apiReq('POST', '/admin/attendance', {
      targetUserId: teacherId,
      courseId: 1,
      date: '2026-12-11',
      status: 'PRESENT',
      remarks: 'Conducted live cohort'
    }, adminToken);
    check(adminMarkTeacherAtt.status === 200 && adminMarkTeacherAtt.json.data?.targetRole === 'ROLE_TEACHER', 'Admin marked teacher attendance');

    const teacherApprove = await apiReq('PATCH', `/teacher/logs/${logId}/approve`, {
      feedback: 'Verified by Faculty Teacher'
    }, teacherToken);
    check(teacherApprove.status === 200 && teacherApprove.json.data?.approvalStatus === 'APPROVED', 'Teacher approved student daily log');

    const teacherTickets = await apiReq('GET', '/grievances/my-tickets', null, teacherToken);
    check(teacherTickets.status === 200, 'Teacher can access /grievances/my-tickets');

    // Teacher exam scheduling, note upload & <75% attendance alerts
    const teacherExamCreate = await apiReq('POST', '/teacher/exams', {
      courseId: 1,
      title: 'Midterm Architecture Viva',
      examType: 'Viva',
      examDate: '2026-12-20',
      startTime: '10:30',
      durationMinutes: 45,
      maxMarks: 100
    }, teacherToken);
    check(teacherExamCreate.status === 201 && Boolean(teacherExamCreate.json.data?.id), 'Teacher scheduled exam via /teacher/exams');
    const examId = teacherExamCreate.json.data.id;

    const teacherExamList = await apiReq('GET', '/teacher/exams', null, teacherToken);
    check(teacherExamList.status === 200 && teacherExamList.json.data?.some(e => e.id === examId), 'Teacher retrieved scheduled exams list');

    const noteFd = new FormData();
    noteFd.append('courseId', '1');
    noteFd.append('title', 'Architecture Cheat Sheet');
    noteFd.append('category', 'Reference Doc');
    noteFd.append('content', 'Key microservices patterns');
    noteFd.append('file', new Blob(['Microservices patterns guide'], { type: 'text/plain' }), 'arch-guide.txt');
    const noteUploadRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: noteFd
    });
    const noteUploadJson = await noteUploadRes.json();
    check(noteUploadRes.status === 201 && Boolean(noteUploadJson.data?.fileName), 'Teacher uploaded multipart note file without invalid JSON error');

    const teacherMarkAbsent = await apiReq('POST', '/teacher/attendance', {
      targetUserId: stuId,
      courseId: 1,
      date: '2026-12-12',
      status: 'ABSENT',
      remarks: 'Missed live lab'
    }, teacherToken);
    check(teacherMarkAbsent.status === 200, 'Teacher marked student ABSENT (attendance drops below 75%)');

    const teacherSendAlert = await apiReq('POST', '/teacher/attendance/alert', {
      sendToAllLowAttendance: true
    }, teacherToken);
    check(teacherSendAlert.status === 201 && teacherSendAlert.json.data?.sentCount >= 1, 'Teacher dispatched <75% low attendance alert');

    const stuAttCheck = await apiReq('GET', '/student/attendance', null, stuToken);
    check(
      stuAttCheck.status === 200 &&
      stuAttCheck.json.data?.records?.length >= 2 &&
      stuAttCheck.json.data?.alerts?.length >= 1,
      'Student attendance tracking endpoint returns records and <75% alerts'
    );

    const stuExamCheck = await apiReq('GET', '/student/exams', null, stuToken);
    check(stuExamCheck.status === 200 && stuExamCheck.json.data?.some(e => e.id === examId), 'Student can view scheduled exams');

    const stuNoteCheck = await apiReq('GET', '/student/notes', null, stuToken);
    check(stuNoteCheck.status === 200 && stuNoteCheck.json.data?.length >= 1, 'Student can view shared course notes');

    // Evaluator workflow
    const evalLogin = await apiReq('POST', '/auth/login', {
      email: evalEmail,
      password: 'EvaluatorPass@2026',
      expectedRole: 'ROLE_EVALUATOR'
    });
    check(evalLogin.status === 200 && Boolean(evalLogin.json.data?.token), 'Evaluator JWT login succeeded');
    const evalToken = evalLogin.json.data.token;

    const evalSummary = await apiReq('GET', '/evaluator/summary', null, evalToken);
    check(evalSummary.status === 200, 'Evaluator audit summary retrieved');

    const evalAttendance = await apiReq('GET', '/evaluator/attendance', null, evalToken);
    check(
      evalAttendance.status === 200 &&
        evalAttendance.json.data?.students?.some(s => s.studentId === stuId) &&
        evalAttendance.json.data?.records?.length >= 2 &&
        evalAttendance.json.data?.alerts?.length >= 1,
      'Evaluator tracks student attendance breakdown, session records, and <75% alerts'
    );

    const scopedEvalEmail = 'scoped.eval@gitam.edu';
    await createAndActivate('Scoped GITAM Evaluator', scopedEvalEmail, 'EvaluatorPass@2026', 'ROLE_EVALUATOR', {
      assignedCollege: 'GITAM University'
    });
    const scopedEvalLogin = await apiReq('POST', '/auth/login', {
      email: scopedEvalEmail,
      password: 'EvaluatorPass@2026',
      expectedRole: 'ROLE_EVALUATOR'
    });
    const scopedEvalToken = scopedEvalLogin.json.data?.token;
    const scopedEvalAtt = await apiReq('GET', '/evaluator/attendance', null, scopedEvalToken);
    check(
      scopedEvalAtt.status === 200 &&
        scopedEvalAtt.json.data?.assignedCollege === 'GITAM University' &&
        scopedEvalAtt.json.data?.students?.length === 0,
      'College-scoped evaluator sees only students from their assigned college'
    );
    const outOfScopeDossier = await apiReq('GET', `/evaluator/enrollments/${enrollmentId}/details`, null, scopedEvalToken);
    check(outOfScopeDossier.status === 403, 'College-scoped evaluator blocked from inspecting another college student (403)');

    const remarkCreate = await apiReq('POST', '/evaluator/remarks', {
      enrollmentId,
      recommendation: 'EXCEPTIONAL_DISTINCTION',
      remarkText: 'Strong engineering rigor and verified commits.'
    }, evalToken);
    check(remarkCreate.status === 200 && Boolean(remarkCreate.json.data?.id), 'Evaluator created official remark');

    // Admin workflow
    const adminEnqList = await apiReq('GET', '/admin/enquiries', null, adminToken);
    check(adminEnqList.status === 200 && adminEnqList.json.data.length === 1, 'Admin fetched service enquiries list');
    const enquiryId = adminEnqList.json.data[0].id;

    const adminEnqPatch = await apiReq('PATCH', `/admin/enquiries/${enquiryId}/status`, {
      pipelineStatus: 'CONTACTED',
      adminNotes: 'Discovery call scheduled'
    }, adminToken);
    check(adminEnqPatch.status === 200 && adminEnqPatch.json.data.pipelineStatus === 'CONTACTED', 'Admin updated service enquiry status');

    const issueCert = await apiReq('POST', `/certificates/admin/issue/${enrollmentId}`, {
      projectTitle: 'Persistent Portal Architecture',
      grade: 'Distinction (A+)'
    }, adminToken);
    check(issueCert.status === 200 && Boolean(issueCert.json.data?.certificateId), 'Admin issued SHA-256 certificate');
    const certId = issueCert.json.data.certificateId;
    const certNumericId = issueCert.json.data.id;

    const certPdfRes = await fetch(`${BASE_URL}/certificates/${certNumericId}/pdf`, {
      headers: { Authorization: `Bearer ${stuToken}` }
    });
    const certPdfBytes = Buffer.from(await certPdfRes.arrayBuffer());
    check(
      certPdfRes.status === 200 &&
      certPdfRes.headers.get('content-type') === 'application/pdf' &&
      certPdfBytes.subarray(0, 4).toString('utf8') === '%PDF',
      'Student downloaded valid PDF certificate with corporate banner'
    );

    const revokeCert = await apiReq('PATCH', `/admin/certificates/${certNumericId}/revoke`, {}, adminToken);
    check(revokeCert.status === 200 && revokeCert.json.data?.isRevoked === true, 'Admin revoked certificate via /admin/certificates/:id/revoke');
    const reinstateCert = await apiReq('PATCH', `/admin/certificates/${certNumericId}/revoke`, {}, adminToken);
    check(reinstateCert.status === 200 && reinstateCert.json.data?.isRevoked === false, 'Admin reinstated certificate');

    const resolveGriev = await apiReq('PATCH', `/grievances/admin/${grievanceId}/resolve`, {
      adminResponse: 'Staging credentials provisioned.'
    }, adminToken);
    check(resolveGriev.status === 200 && resolveGriev.json.data.status === 'RESOLVED', 'Admin resolved grievance ticket');

    const teacherDelStu = await apiReq('DELETE', `/teacher/students/${stuId}`, null, teacherToken);
    check(teacherDelStu.status === 200 && teacherDelStu.json.data?.canRestore === true, 'Teacher deleted student account with undo archive');
    const teacherUndoStu = await apiReq('POST', `/teacher/students/${stuId}/restore`, {}, teacherToken);
    check(teacherUndoStu.status === 200 && teacherUndoStu.json.data?.email === stuEmail, 'Teacher restored deleted student via undo');

    const adminDelTeacher = await apiReq('DELETE', `/admin/users/${teacherId}`, null, adminToken);
    check(adminDelTeacher.status === 200 && adminDelTeacher.json.data?.canRestore === true, 'Admin deleted teacher account with undo archive');
    const adminUndoTeacher = await apiReq('POST', `/admin/users/${teacherId}/restore`, {}, adminToken);
    check(adminUndoTeacher.status === 200 && adminUndoTeacher.json.data?.email === teacherEmail, 'Admin restored deleted teacher via undo');

    console.log('\n[Phase 3: Process Restart & SQLite Persistence Verification]');
    await stopBackend(server1);
    server1 = null;
    server2 = await spawnBackend();

    const stuLoginAfter = await apiReq('POST', '/auth/login', {
      email: stuEmail,
      password: 'StudentPass@2026',
      expectedRole: 'ROLE_STUDENT'
    });
    check(stuLoginAfter.status === 200 && Boolean(stuLoginAfter.json.data?.token), 'Student persisted across restart');

    const enrollmentsAfter = await apiReq('GET', '/student/enrollments', null, stuLoginAfter.json.data.token);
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
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN'
    });
    const adminToken2 = adminLogin2.json.data.token;

    const enqAfter = await apiReq('GET', '/admin/enquiries', null, adminToken2);
    check(enqAfter.status === 200 && enqAfter.json.data[0]?.pipelineStatus === 'CONTACTED', 'Service enquiry status persisted across restart');

    const grievAfter = await apiReq('GET', '/grievances/admin/all', null, adminToken2);
    check(grievAfter.status === 200 && grievAfter.json.data[0]?.status === 'RESOLVED', 'Resolved grievance persisted across restart');

    const auditAfter = await apiReq('GET', '/admin/audit-logs?limit=20', null, adminToken2);
    check(auditAfter.status === 200 && auditAfter.json.data.length >= 6, 'Audit logs persisted across restart');

    console.log(`\nALL ${passed} BACKEND E2E, RBAC, SECURITY & PERSISTENCE CHECKS PASSED.`);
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
