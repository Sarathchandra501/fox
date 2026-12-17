// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - END-TO-END 4-ROLE RBAC, SECURITY & PERSISTENCE SUITE
// Spawns dev-server.js against an isolated temp SQLite DB, verifies security
// controls, exercises all 4 roles (Student, Teacher, Evaluator, Admin), restarts
// the server, and verifies full SQLite persistence across restarts.
// ==============================================================================

const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');

const SERVER_ENTRY = path.join(__dirname, 'dev-server.js');
const TEST_PORT = 18089;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api/v1`;
const ROOT_URL = `http://127.0.0.1:${TEST_PORT}/`;

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'digifox-backend-test-'));
const tempDbPath = path.join(tempDir, 'test-portal.sqlite');

function startLocalSmtpCapture() {
  const capturedEmails = [];
  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let dataBuf = '';
    let currentTo = '';
    let authStep = 0;
    socket.on('error', () => { });
    socket.write('220 localhost ESMTP DigifoxTest\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (inData) {
        dataBuf += buffer;
        buffer = '';
        const endIdx = dataBuf.indexOf('\r\n.\r\n');
        if (endIdx !== -1) {
          const rawMsg = dataBuf.slice(0, endIdx);
          inData = false;
          dataBuf = '';
          const subjMatch = rawMsg.match(/^Subject:\s*(.+)$/im);
          capturedEmails.push({
            to: currentTo,
            subject: subjMatch ? subjMatch[1].trim() : '',
            raw: rawMsg
          });
          socket.write('250 2.0.0 OK queued\r\n');
        }
        return;
      }
      while (buffer.includes('\r\n')) {
        const idx = buffer.indexOf('\r\n');
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const upper = line.toUpperCase();
        if (authStep === 1) {
          authStep = 2;
          socket.write('334 UGFzc3dvcmQ6\r\n');
        } else if (authStep === 2) {
          authStep = 0;
          socket.write('235 2.7.0 Authentication successful\r\n');
        } else if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-localhost\r\n250 AUTH PLAIN LOGIN\r\n');
        } else if (upper.startsWith('AUTH LOGIN')) {
          authStep = 1;
          socket.write('334 VXNlcm5hbWU6\r\n');
        } else if (upper.startsWith('AUTH PLAIN')) {
          socket.write('235 2.7.0 Authentication successful\r\n');
        } else if (upper.startsWith('MAIL FROM')) {
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper.startsWith('RCPT TO')) {
          const m = line.match(/<([^>]+)>/);
          currentTo = m ? m[1].toLowerCase() : '';
          socket.write('250 2.1.5 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
          if (buffer) {
            dataBuf += buffer;
            buffer = '';
            const endIdx = dataBuf.indexOf('\r\n.\r\n');
            if (endIdx !== -1) {
              const rawMsg = dataBuf.slice(0, endIdx);
              inData = false;
              dataBuf = '';
              const subjMatch = rawMsg.match(/^Subject:\s*(.+)$/im);
              capturedEmails.push({
                to: currentTo,
                subject: subjMatch ? subjMatch[1].trim() : '',
                raw: rawMsg
              });
              socket.write('250 2.0.0 OK queued\r\n');
            }
          }
          break;
        } else if (upper.startsWith('QUIT')) {
          socket.write('221 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port, capturedEmails });
    });
  });
}

function spawnBackend(extraEnv = {}) {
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
        SMTP_PASS: '',
        ...extraEnv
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
      } catch (e) { }
      resolve();
    }, 2000);
  });
}

async function rawReq(fullUrl, method = 'GET', body = null, token = null, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(fullUrl, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  const setCookie = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie()
    : (res.headers.get('set-cookie') ? [res.headers.get('set-cookie')] : []);
  return { status: res.status, headers: res.headers, setCookie, json };
}

function apiReq(method, endpoint, body = null, token = null, extraHeaders = {}) {
  return rawReq(`${BASE_URL}${endpoint}`, method, body, token, extraHeaders);
}

function extractCookiePair(setCookies, name = 'digifox_td') {
  for (const raw of setCookies || []) {
    const m = String(raw).match(new RegExp(`${name}=([^;]+)`));
    if (m) return `${name}=${m[1]}`;
  }
  return '';
}

function decodeEmailBody(raw) {
  const normalized = String(raw || '').replace(/=\r?\n/g, '');
  return normalized.replace(/=([0-9A-F]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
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
  let server3 = null;
  let smtpServer = null;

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
    check(
      health.status === 200 &&
      health.json.data?.status === 'UP' &&
      health.json.data?.registeredUsers === undefined &&
      health.json.data?.smtpConfigured === undefined &&
      health.json.data?.engine === undefined,
      'Health check returns UP without exposing internal counts or config'
    );

    const evilCorsRes = await fetch(`${BASE_URL}/health`, { headers: { Origin: 'https://evil.example' } });
    const allowedCorsRes = await fetch(`${BASE_URL}/health`, { headers: { Origin: 'https://digifoxneo.com' } });
    check(
      !evilCorsRes.headers.get('access-control-allow-origin') &&
      allowedCorsRes.headers.get('access-control-allow-origin') === 'https://digifoxneo.com',
      'CORS omits Access-Control-Allow-Origin for unlisted origins and allows allowlisted origins'
    );

    const ready = await apiReq('GET', '/ready');
    check(ready.status === 200 && ready.json.data?.status === 'READY', 'Readiness probe returns READY');

    const catalog = await apiReq('GET', '/internships/catalog');
    check(catalog.status === 200 && Array.isArray(catalog.json.data) && catalog.json.data.length === 5, 'Catalog returns 5 seeded internship tracks');

    const infoRes1 = await fetch(`${BASE_URL}/company/info`);
    const infoEtag = infoRes1.headers.get('etag');
    const infoRes304 = await fetch(`${BASE_URL}/company/info`, {
      headers: infoEtag ? { 'If-None-Match': infoEtag } : {}
    });
    check(
      infoRes1.status === 200 &&
      Boolean(infoEtag) &&
      String(infoRes1.headers.get('cache-control') || '').includes('max-age=') &&
      infoRes304.status === 304,
      'Rarely-changing /company/info returns Cache-Control, ETag, and 304 Not Modified'
    );

    const badEnqRes = await apiReq('POST', '/company/enquire', {
      name: 'Bad Contact',
      email: 'not-an-email',
      phone: '+91 9876501234',
      serviceTitle: 'Branding & Graphic Design',
      message: 'Need complete visual identity and portal UI.'
    });
    check(badEnqRes.status === 400, 'Strict email & 10-digit phone validation rejects invalid enquiry');

    const enqRes = await apiReq('POST', '/company/enquire', {
      name: 'Priya Nair',
      email: 'priya@acme.io',
      phone: '9876501234',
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

    // Teacher OTP-first + strong random temporary password provisioning (Evaluator-like flow)
    const otpTeacherEmail = 'otp.teacher@college.edu';
    const otpTeacherCreate = await apiReq('POST', '/admin/users', {
      name: 'OTP Provisioned Teacher',
      email: otpTeacherEmail,
      role: 'ROLE_TEACHER',
      otpVerificationFirst: true,
      assignedCourseIds: [1]
    }, adminToken);
    check(
      otpTeacherCreate.status === 200 &&
      otpTeacherCreate.json.data?.autoGeneratedPassword === true &&
      otpTeacherCreate.json.data?.firstLoginOtpEnforced === true &&
      otpTeacherCreate.json.data?.status === 'PENDING_VERIFICATION' &&
      otpTeacherCreate.json.data?.mustChangePassword === true,
      'Admin created Teacher with automatic strong password & first-login OTP enforcement'
    );
    const otpTeacherId = otpTeacherCreate.json.data.id;

    const studentNoPass = await apiReq('POST', '/admin/users', {
      name: 'No Pass Student',
      email: 'nopass.stu@college.edu',
      role: 'ROLE_STUDENT'
    }, adminToken);
    check(studentNoPass.status === 400, 'Admin creating ROLE_STUDENT without password still rejected (400)');

    const otpTeacherWrongCode = await apiReq('POST', `/admin/users/${otpTeacherId}/verify-otp`, {
      otp: '000000'
    }, adminToken);
    check(otpTeacherWrongCode.status === 400, 'Invalid OTP rejected when verifying Teacher account');

    const pendingTeacherLogin = await apiReq('POST', '/auth/login', {
      email: otpTeacherEmail,
      password: 'AnyRandomPassword1!',
      expectedRole: 'ROLE_TEACHER'
    });
    check(pendingTeacherLogin.status === 401 || pendingTeacherLogin.status === 403, 'Unverified OTP Teacher cannot bypass login');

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
        phone: '9876501234',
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

    const vidReplaceFd = new FormData();
    vidReplaceFd.append('title', 'Week 1 Architecture Session (Replaced MP4)');
    vidReplaceFd.append('video', new Blob(['fake-mp4-binary-payload-v2'], { type: 'video/mp4' }), 'updated-lecture.mp4');
    const vidReplaceRes = await fetch(`${BASE_URL}/admin/internships/1/videos/${teacherVideoId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: vidReplaceFd
    });
    const vidReplaceJson = await vidReplaceRes.json();
    check(
      vidReplaceRes.status === 200 &&
      vidReplaceJson.data?.sourceType === 'UPLOAD' &&
      vidReplaceJson.data?.originalFileName === 'updated-lecture.mp4',
      'Teacher replaced course video with new uploaded MP4 file'
    );

    const teacherVideoDel = await apiReq('DELETE', `/admin/internships/1/videos/${teacherVideoId}`, null, teacherToken);
    check(teacherVideoDel.status === 200, 'Teacher removed course video');

    const vidUploadFd = new FormData();
    vidUploadFd.append('title', 'Streamed MP4 Upload');
    vidUploadFd.append('durationLabel', '12 mins');
    vidUploadFd.append('video', new Blob(['fake-mp4-stream-payload'], { type: 'video/mp4' }), 'streamed-lecture.mp4');
    const vidUploadRes = await fetch(`${BASE_URL}/admin/internships/1/videos/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: vidUploadFd
    });
    const vidUploadJson = await vidUploadRes.json();
    check(
      vidUploadRes.status === 201 &&
      vidUploadJson.data?.sourceType === 'UPLOAD' &&
      vidUploadJson.data?.originalFileName === 'streamed-lecture.mp4',
      'Teacher streamed new MP4 video upload to disk (201)'
    );
    if (vidUploadJson.data?.id) {
      await apiReq('DELETE', `/admin/internships/1/videos/${vidUploadJson.data.id}`, null, teacherToken);
    }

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

    const examWithSyllabusFd = new FormData();
    examWithSyllabusFd.append('courseId', '1');
    examWithSyllabusFd.append('title', 'Final Practical Exam');
    examWithSyllabusFd.append('examType', 'Practical');
    examWithSyllabusFd.append('examDate', '2026-12-28');
    examWithSyllabusFd.append('startTime', '14:00');
    examWithSyllabusFd.append('durationMinutes', '90');
    examWithSyllabusFd.append('maxMarks', '100');
    examWithSyllabusFd.append('syllabus', new Blob(['%PDF-1.4\nExam Syllabus Modules 1-4'], { type: 'application/pdf' }), 'final-exam-syllabus.pdf');
    const examWithSyllabusRes = await fetch(`${BASE_URL}/teacher/exams`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: examWithSyllabusFd
    });
    const examWithSyllabusJson = await examWithSyllabusRes.json();
    check(
      examWithSyllabusRes.status === 201 && Boolean(examWithSyllabusJson.data?.syllabusFileName),
      'Teacher scheduled exam with sanitized syllabus document'
    );
    const examWithSyllabusId = examWithSyllabusJson.data.id;

    const unsafeExamSyllabusFd = new FormData();
    unsafeExamSyllabusFd.append('courseId', '1');
    unsafeExamSyllabusFd.append('title', 'Unsafe Syllabus Exam');
    unsafeExamSyllabusFd.append('examDate', '2026-12-29');
    unsafeExamSyllabusFd.append('syllabus', new Blob([Buffer.from([0x4d, 0x5a, 0x90, 0x00])], { type: 'application/pdf' }), 'disguised-syllabus.pdf');
    const unsafeExamSyllabusRes = await fetch(`${BASE_URL}/teacher/exams`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: unsafeExamSyllabusFd
    });
    check(unsafeExamSyllabusRes.status === 400, 'Disguised PE binary (MZ header) blocked during exam syllabus upload');

    const studentExamSyllabusRes = await fetch(`${BASE_URL}/exams/${examWithSyllabusId}/syllabus/download`, {
      headers: { Authorization: `Bearer ${stuToken}` }
    });
    check(
      studentExamSyllabusRes.status === 200 &&
      studentExamSyllabusRes.headers.get('x-content-type-options') === 'nosniff',
      'Student downloaded exam syllabus document with nosniff header'
    );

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

    const pptFd = new FormData();
    pptFd.append('courseId', '1');
    pptFd.append('title', 'Spring Boot Architecture PPT');
    pptFd.append('category', 'PPT');
    pptFd.append('file', new Blob(['Fake PPTX slide content'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), 'slides.pptx');
    const pptRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: pptFd
    });
    const pptJson = await pptRes.json();
    check(pptRes.status === 201 && pptJson.data?.category === 'PPT', 'Teacher uploaded .pptx lecture under PPT category');

    const docxFd = new FormData();
    docxFd.append('courseId', '1');
    docxFd.append('title', 'Microservices Word Lab Manual');
    docxFd.append('category', 'Lab Manual');
    docxFd.append('file', new Blob(['Fake DOCX word doc content'], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'manual.docx');
    const docxRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: docxFd
    });
    const docxJson = await docxRes.json();
    check(docxRes.status === 201 && Boolean(docxJson.data?.id), 'Teacher uploaded .docx Word document format');
    const docxNoteId = docxJson.data.id;

    const otherFd = new FormData();
    otherFd.append('courseId', '1');
    otherFd.append('category', 'Slide Deck');
    otherFd.append('file', new Blob(['-- Architecture schema DDL'], { type: 'text/plain' }), 'architecture-schema.sql');
    const otherRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: otherFd
    });
    const otherJson = await otherRes.json();
    check(
      otherRes.status === 201 &&
      otherJson.data?.category === 'PPT' &&
      otherJson.data?.originalFileName === 'architecture-schema.sql',
      'Teacher uploaded other document format (.sql) and normalized Slide Deck to PPT'
    );

    const syllabusFd = new FormData();
    syllabusFd.append('courseId', '1');
    syllabusFd.append('title', 'Official Track Syllabus');
    syllabusFd.append('category', 'Syllabus');
    syllabusFd.append('file', new Blob(['Week 1: Core Java\nWeek 2: Node & SQLite'], { type: 'text/plain' }), 'track-syllabus.txt');
    const syllabusRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: syllabusFd
    });
    const syllabusJson = await syllabusRes.json();
    check(syllabusRes.status === 201 && syllabusJson.data?.category === 'Syllabus', 'Teacher uploaded course syllabus under Syllabus category');

    const disguisedMzFd = new FormData();
    disguisedMzFd.append('courseId', '1');
    disguisedMzFd.append('title', 'Disguised PE Binary');
    disguisedMzFd.append('category', 'Syllabus');
    disguisedMzFd.append('file', new Blob(['MZ\x90\x00fake-pe-binary'], { type: 'application/pdf' }), 'syllabus.pdf');
    const disguisedMzRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: disguisedMzFd
    });
    check(disguisedMzRes.status === 400, 'Disguised PE binary (MZ header) blocked during syllabus upload');

    const exeFd = new FormData();
    exeFd.append('courseId', '1');
    exeFd.append('title', 'Unsafe Executable');
    exeFd.append('file', new Blob(['MZ'], { type: 'application/octet-stream' }), 'installer.exe');
    const exeRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: exeFd
    });
    check(exeRes.status === 400, 'Unsafe executable (.exe) document upload blocked (400)');

    const sharp = require('sharp');
    const samplePngBuf = await sharp({
      create: { width: 200, height: 200, channels: 4, background: { r: 6, g: 30, b: 51, alpha: 1 } }
    }).png({ compressionLevel: 0 }).toBuffer();
    const imgFd = new FormData();
    imgFd.append('courseId', '1');
    imgFd.append('title', 'Architecture Diagram');
    imgFd.append('category', 'Reference Doc');
    imgFd.append('file', new Blob([samplePngBuf], { type: 'image/png' }), 'diagram.png');
    const imgUpRes = await fetch(`${BASE_URL}/teacher/notes/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: imgFd
    });
    const imgUpJson = await imgUpRes.json();
    check(
      imgUpRes.status === 201 &&
      imgUpJson.data?.originalFileName === 'diagram.webp' &&
      imgUpJson.data?.mimeType === 'image/webp' &&
      imgUpJson.data?.fileSizeBytes < samplePngBuf.length,
      'Image upload pipeline converts PNG to smaller .webp (quality 90) preserving metadata'
    );

    const replaceDocxFd = new FormData();
    replaceDocxFd.append('title', 'Updated Microservices Word Manual v2');
    replaceDocxFd.append('category', 'PPT');
    replaceDocxFd.append('file', new Blob(['Updated PPTX binary'], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), 'manual-v2.pptx');
    const replaceRes = await fetch(`${BASE_URL}/teacher/notes/${docxNoteId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: replaceDocxFd
    });
    const replaceJson = await replaceRes.json();
    check(
      replaceRes.status === 200 &&
      replaceJson.data?.category === 'PPT' &&
      replaceJson.data?.originalFileName === 'manual-v2.pptx',
      'Teacher updated shared document note with replacement .pptx file'
    );

    const stuNoteDl = await fetch(`${BASE_URL}/notes/${docxNoteId}/download`, {
      headers: { Authorization: `Bearer ${stuToken}` }
    });
    const stuNoteBytes = Buffer.from(await stuNoteDl.arrayBuffer());
    check(
      stuNoteDl.status === 200 &&
      stuNoteDl.headers.get('x-content-type-options') === 'nosniff' &&
      stuNoteBytes.toString('utf8') === 'Updated PPTX binary',
      'Student downloaded updated PPTX document with nosniff header'
    );

    const queryTokenNoteRes = await fetch(`${BASE_URL}/notes/${docxNoteId}/download?token=${stuToken}`);
    check(
      queryTokenNoteRes.status === 401,
      'Note download rejects ?token= query parameter without Authorization header (401)'
    );

    const blockedSvgFd = new FormData();
    blockedSvgFd.append('title', 'Blocked SVG Upload');
    blockedSvgFd.append('category', 'PDF');
    blockedSvgFd.append('file', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], { type: 'image/svg+xml' }), 'evil.svg');
    const blockedSvgRes = await fetch(`${BASE_URL}/teacher/notes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: blockedSvgFd
    });
    check(
      blockedSvgRes.status === 400,
      'Teacher note upload rejects unlisted .svg file extension (400)'
    );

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

    // Evaluator downloads .xlsx template & imports college students via .xlsx + .csv
    const tplRes = await fetch(`${BASE_URL}/evaluator/students/template`, {
      headers: { Authorization: `Bearer ${scopedEvalToken}` }
    });
    const tplBuf = Buffer.from(await tplRes.arrayBuffer());
    check(
      tplRes.status === 200 && tplBuf[0] === 0x50 && tplBuf[1] === 0x4b,
      'Evaluator downloads valid .xlsx student template'
    );

    const badExcelFd = new FormData();
    badExcelFd.append(
      'file',
      new Blob(['MZ\x90\x00not-an-excel-file'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'malware.xlsx'
    );
    const badExcelRes = await fetch(`${BASE_URL}/evaluator/students/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${scopedEvalToken}` },
      body: badExcelFd
    });
    check(badExcelRes.status === 400, 'Malicious/non-PKZIP .xlsx blocked by evaluator Excel sanitizer');

    const xlsxFd = new FormData();
    xlsxFd.append('defaultCourseId', '1');
    xlsxFd.append(
      'file',
      new Blob([tplBuf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'gitam-students.xlsx'
    );
    const xlsxImportRes = await fetch(`${BASE_URL}/evaluator/students/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${scopedEvalToken}` },
      body: xlsxFd
    });
    const xlsxImportJson = await xlsxImportRes.json();
    check(
      xlsxImportRes.status === 200 &&
      xlsxImportJson.data?.createdStudentsCount === 2 &&
      xlsxImportJson.data?.enrolledCount === 2,
      'College-scoped evaluator imports .xlsx student workbook and enrolls students'
    );

    const scopedEvalAttAfter = await apiReq('GET', '/evaluator/attendance', null, scopedEvalToken);
    check(
      scopedEvalAttAfter.status === 200 &&
      scopedEvalAttAfter.json.data?.students?.length === 2,
      'Imported college students immediately appear in evaluator attendance ledger'
    );

    const csvMixed = [
      'Full Name,Email,USN,College',
      'Gitam Batch 3,gitam.b3@college.edu,GIT-301,GITAM University',
      'Outside Student,out@otheruni.edu,OTH-999,Other University'
    ].join('\n');
    const csvFd = new FormData();
    csvFd.append('defaultCourseId', '1');
    csvFd.append('file', new Blob([csvMixed], { type: 'text/csv' }), 'mixed.csv');
    const csvRes = await fetch(`${BASE_URL}/evaluator/students/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${scopedEvalToken}` },
      body: csvFd
    });
    const csvJson = await csvRes.json();
    check(
      csvRes.status === 200 &&
      csvJson.data?.createdStudentsCount === 1 &&
      csvJson.data?.skippedCount === 1,
      'Evaluator Excel import accepts same-college student and blocks outside-college row'
    );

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

    const teacherAfterRestore = await apiReq('POST', '/auth/login', {
      email: teacherEmail,
      password: 'TeacherPass@2026',
      expectedRole: 'ROLE_TEACHER'
    });
    const teacherFreshToken = teacherAfterRestore.json.data?.token;

    const teacherPwdUpdate = await apiReq('POST', '/auth/change-password', {
      currentPassword: 'TeacherPass@2026',
      newPassword: 'TeacherFinalPass@2026',
      confirmPassword: 'TeacherFinalPass@2026'
    }, teacherFreshToken);
    check(
      teacherPwdUpdate.status === 200 &&
      Boolean(teacherPwdUpdate.json.data?.token) &&
      teacherPwdUpdate.json.data?.mustChangePassword === false,
      'Teacher updated password via /auth/change-password and cleared mustChangePassword'
    );
    const teacherRelogin = await apiReq('POST', '/auth/login', {
      email: teacherEmail,
      password: 'TeacherFinalPass@2026',
      expectedRole: 'ROLE_TEACHER'
    });
    check(
      teacherRelogin.status === 200 &&
      teacherRelogin.json.data?.mustChangePassword === false &&
      Boolean(teacherRelogin.json.data?.token),
      'Teacher signs in cleanly with updated password without forced loop'
    );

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

    console.log('\n[Phase 4: Optimized Auth, 30-Day Trusted Device Cookie, First-Login Teacher/Evaluator, Revocation & Concurrency]');
    await stopBackend(server2);
    server2 = null;
    const smtpCap = await startLocalSmtpCapture();
    smtpServer = smtpCap.server;

    server3 = await spawnBackend({
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(smtpCap.port),
      SMTP_SECURE: 'false',
      SMTP_USER: 'mailer@digifox.local',
      SMTP_PASS: 'test-smtp-pass',
      DIGIFOX_ENFORCE_DEVICE_OTP: 'true'
    });

    const latestEmailFor = (email) =>
      [...smtpCap.capturedEmails].reverse().find((m) => m.to === email.toLowerCase());
    const extractOtpFromEmail = (mail) => {
      const combined = `${mail?.subject || ''}\n${decodeEmailBody(mail?.raw || '')}`;
      const match =
        combined.match(/Verification OTP:\s*(\d{6})/i) ||
        combined.match(/Verification Code[^0-9]*(\d{6})/i) ||
        combined.match(/VERIFICATION OTP[^0-9]*(\d{6})/i) ||
        combined.match(/>\s*(\d{6})\s*</) ||
        combined.match(/\b(\d{6})\b/);
      return match ? match[1] : '';
    };
    const extractGeneratedPwdFromEmail = (mail) => {
      const decoded = decodeEmailBody(mail?.raw || '');
      const match = decoded.match(/Generated Password:\s*([^\s<]+)/i);
      return match ? match[1].trim() : '';
    };

    // 4A. Admin strict device OTP + 30-day trusted device cookie
    const adminDevChallenge = await apiReq('POST', '/auth/login', {
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN',
      trustDevice: true
    }, null, { 'User-Agent': 'DigifoxAdminBrowser/1.0' });
    check(
      adminDevChallenge.status === 403 && adminDevChallenge.json.data?.otpPurpose === 'LOGIN_OTP',
      'Admin login from new device triggers LOGIN_OTP challenge'
    );
    const adminMail = latestEmailFor('digifoxneotech@gmail.com');
    const adminOtp = extractOtpFromEmail(adminMail);
    check(adminOtp.length === 6, 'Admin LOGIN_OTP delivered via async SMTP');
    const adminOtpVerify = await apiReq('POST', '/auth/verify-otp', {
      email: 'digifoxneotech@gmail.com',
      otp: adminOtp,
      purpose: 'LOGIN_OTP',
      challengeToken: adminDevChallenge.json.data.challengeToken,
      trustDevice: true
    }, null, { 'User-Agent': 'DigifoxAdminBrowser/1.0' });
    const adminCookie = extractCookiePair(adminOtpVerify.setCookie);
    check(
      adminOtpVerify.status === 200 &&
      Boolean(adminOtpVerify.json.data?.token) &&
      Boolean(adminCookie) &&
      adminOtpVerify.setCookie.some((c) => c.includes('Max-Age=2592000') && c.includes('HttpOnly')),
      'Admin verified OTP and received 30-day HttpOnly trusted-device cookie'
    );
    const adminTrustedToken = adminOtpVerify.json.data.token;

    // 4B. Student self-registration + email OTP + 30-day trusted device cookie skip + revocation/suspicious OTP
    const selfRegEmail = 'trusted.student@college.edu';
    const selfReg = await apiReq('POST', '/auth/register/student', {
      name: 'Trusted Student',
      email: selfRegEmail,
      passwordHash: 'StudentTrust@2026',
      organizationOrCollege: 'GITAM University',
      enrollmentNumber: 'GU2026-888'
    }, null, { 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    check(selfReg.status === 201 && selfReg.json.data?.emailDispatched === true, 'Student self-registration dispatched OTP email');
    const stuRegOtp = extractOtpFromEmail(latestEmailFor(selfRegEmail));
    const stuVerify = await apiReq('POST', '/auth/verify-otp', {
      email: selfRegEmail,
      otp: stuRegOtp,
      purpose: 'ACCOUNT_VERIFY',
      trustDevice: true
    }, null, { 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    const stuCookie = extractCookiePair(stuVerify.setCookie);
    check(stuVerify.status === 200 && Boolean(stuCookie), 'Student verified OTP and received 30-day trusted-device cookie');

    const stuTrustedLogin = await apiReq('POST', '/auth/login', {
      email: selfRegEmail,
      password: 'StudentTrust@2026',
      expectedRole: 'ROLE_STUDENT'
    }, null, { Cookie: stuCookie, 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    check(stuTrustedLogin.status === 200 && Boolean(stuTrustedLogin.json.data?.token), 'Student skipped OTP on subsequent login using 30-day trusted-device cookie');
    const stuTrustedToken = stuTrustedLogin.json.data.token;

    // Logout and log back in on the same device -> must NOT require OTP
    await apiReq('POST', '/auth/logout', {}, stuTrustedToken, { Cookie: stuCookie, 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    const stuPostLogoutLogin = await apiReq('POST', '/auth/login', {
      email: selfRegEmail,
      password: 'StudentTrust@2026',
      expectedRole: 'ROLE_STUDENT'
    }, null, { Cookie: stuCookie, 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    check(stuPostLogoutLogin.status === 200 && Boolean(stuPostLogoutLogin.json.data?.token), 'Student skipped OTP on login immediately after logout');

    // Shared browser: switching from Student to Admin on same browser must not treat Student cookie as suspicious mismatch
    const adminSharedBrowserLogin = await apiReq('POST', '/auth/login', {
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN'
    }, null, {
      Cookie: `${extractCookiePair(adminOtpVerify.setCookie, 'digifox_td_1')}; ${stuCookie}`,
      'User-Agent': 'DigifoxAdminBrowser/1.0'
    });
    check(adminSharedBrowserLogin.status === 200 && Boolean(adminSharedBrowserLogin.json.data?.token), 'Shared browser preserves per-user trusted device cookies across roles');

    const stuNewDeviceLogin = await apiReq('POST', '/auth/login', {
      email: selfRegEmail,
      password: 'StudentTrust@2026',
      expectedRole: 'ROLE_STUDENT'
    }, null, { 'User-Agent': 'FreshUnknownBrowser/2.0' });
    check(stuNewDeviceLogin.status === 403 && stuNewDeviceLogin.json.data?.reason === 'NEW_DEVICE', 'Student new device without cookie requires OTP');

    // Revoke student trusted device -> next login with that cookie forces OTP
    const devRevokeRes = await apiReq('POST', '/auth/devices/revoke', {}, stuPostLogoutLogin.json.data.token, {
      Cookie: stuCookie,
      'User-Agent': 'DigifoxStudentBrowser/1.0'
    });
    check(devRevokeRes.status === 200, 'Student revoked trusted device');
    const stuAfterRevokeLogin = await apiReq('POST', '/auth/login', {
      email: selfRegEmail,
      password: 'StudentTrust@2026',
      expectedRole: 'ROLE_STUDENT'
    }, null, { Cookie: stuCookie, 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    check(stuAfterRevokeLogin.status === 403 && stuAfterRevokeLogin.json.data?.reason === 'REVOKED_DEVICE', 'Revoked device strictly requires OTP on next login');

    // Suspicious activity (3 failed logins) -> forces OTP even on a valid trusted device
    for (let i = 0; i < 3; i++) {
      await apiReq('POST', '/auth/login', { email: 'digifoxneotech@gmail.com', password: 'WrongPassword@999' });
    }
    const adminSuspiciousLogin = await apiReq('POST', '/auth/login', {
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN'
    }, null, { Cookie: adminCookie, 'User-Agent': 'DigifoxAdminBrowser/1.0' });
    check(
      adminSuspiciousLogin.status === 403 && adminSuspiciousLogin.json.data?.reason === 'SUSPICIOUS_ACTIVITY',
      'Suspicious failed login attempts force OTP even on trusted device'
    );
    const adminSuspOtp = extractOtpFromEmail(latestEmailFor('digifoxneotech@gmail.com'));
    const adminSuspVerify = await apiReq('POST', '/auth/verify-otp', {
      email: 'digifoxneotech@gmail.com',
      otp: adminSuspOtp,
      purpose: 'LOGIN_OTP',
      challengeToken: adminSuspiciousLogin.json.data.challengeToken,
      trustDevice: true
    }, null, { 'User-Agent': 'DigifoxAdminBrowser/1.0' });
    const adminCleanCookie = extractCookiePair(adminSuspVerify.setCookie, 'digifox_td_1');
    const adminPostSuspLogin = await apiReq('POST', '/auth/login', {
      email: 'digifoxneotech@gmail.com',
      password: 'AdminTestPass@2026',
      expectedRole: 'ROLE_ADMIN'
    }, null, { Cookie: adminCleanCookie, 'User-Agent': 'DigifoxAdminBrowser/1.0' });
    check(
      adminPostSuspLogin.status === 200 && Boolean(adminPostSuspLogin.json.data?.token),
      'After verifying suspicious-activity OTP, subsequent trusted login skips OTP'
    );

    // 4C. Teacher & Evaluator: Admin-created with auto-generated password, NO OTP in credential email,
    // first-login generates OTP -> verify OTP -> mandatory password change -> activation before dashboard access
    const autoTeacherEmail = 'auto.teacher@college.edu';
    const autoEvalEmail = 'auto.eval@college.edu';

    const provTeacher = await apiReq('POST', '/admin/users', {
      name: 'Auto Teacher',
      email: autoTeacherEmail,
      role: 'ROLE_TEACHER',
      assignedCourseIds: [1],
      autoGeneratePassword: true
    }, adminTrustedToken);
    check(provTeacher.status === 200 && provTeacher.json.data?.autoGeneratedPassword === true, 'Admin created Teacher with automatic strong password');
    const teacherCredMail = latestEmailFor(autoTeacherEmail);
    const teacherGenPwd = extractGeneratedPwdFromEmail(teacherCredMail);
    check(
      teacherGenPwd.length >= 12 &&
      !teacherCredMail.subject.includes('OTP') &&
      !teacherCredMail.raw.includes('ACTIVATION OTP'),
      'Teacher credential email includes generated strong password and ZERO OTPs'
    );

    const provEval = await apiReq('POST', '/admin/users', {
      name: 'Auto Evaluator',
      email: autoEvalEmail,
      role: 'ROLE_EVALUATOR',
      assignedCollege: 'GITAM University',
      autoGeneratePassword: true
    }, adminTrustedToken);
    check(provEval.status === 200 && provEval.json.data?.autoGeneratedPassword === true, 'Admin created Evaluator with automatic strong password');
    const evalCredMail = latestEmailFor(autoEvalEmail);
    const evalGenPwd = extractGeneratedPwdFromEmail(evalCredMail);
    check(
      evalGenPwd.length >= 12 &&
      !evalCredMail.subject.includes('OTP') &&
      !evalCredMail.raw.includes('ACTIVATION OTP'),
      'Evaluator credential email includes generated strong password and ZERO OTPs'
    );

    // First-login Teacher flow
    const teacherFirstLogin = await apiReq('POST', '/auth/login', {
      email: autoTeacherEmail,
      password: teacherGenPwd,
      expectedRole: 'ROLE_TEACHER'
    }, null, { 'User-Agent': 'TeacherBrowser/1.0' });
    check(
      teacherFirstLogin.status === 403 &&
      teacherFirstLogin.json.data?.otpPurpose === 'FIRST_LOGIN_VERIFY' &&
      teacherFirstLogin.json.data?.requiresPasswordChangeAfterOtp === true,
      'Teacher first login with generated credentials triggers FIRST_LOGIN_VERIFY OTP'
    );
    const teacherOtp = extractOtpFromEmail(latestEmailFor(autoTeacherEmail));
    const teacherOtpVerify = await apiReq('POST', '/auth/verify-otp', {
      email: autoTeacherEmail,
      otp: teacherOtp,
      purpose: 'FIRST_LOGIN_VERIFY',
      challengeToken: teacherFirstLogin.json.data.challengeToken,
      trustDevice: true
    }, null, { 'User-Agent': 'TeacherBrowser/1.0' });
    check(
      teacherOtpVerify.status === 200 &&
      teacherOtpVerify.json.data?.mustChangePassword === true &&
      teacherOtpVerify.json.data?.status === 'PENDING_ACTIVATION',
      'Teacher first-login OTP verified; mandatory password change required before activation'
    );
    const teacherTempToken = teacherOtpVerify.json.data.token;
    check(
      (await apiReq('GET', '/teacher/dashboard', null, teacherTempToken)).status === 403,
      'Teacher blocked from /teacher/dashboard before mandatory password change & activation'
    );

    const teacherActivate = await apiReq('POST', '/auth/change-password', {
      currentPassword: teacherGenPwd,
      newPassword: 'TeacherPerm@2026',
      confirmPassword: 'TeacherPerm@2026'
    }, teacherTempToken, { 'User-Agent': 'TeacherBrowser/1.0' });
    check(
      teacherActivate.status === 200 &&
      teacherActivate.json.data?.status === 'ACTIVE' &&
      teacherActivate.json.data?.mustChangePassword === false &&
      Boolean(teacherActivate.json.data?.token),
      'Teacher changed temporary password and activated account'
    );
    check(
      (await apiReq('GET', '/auth/me', null, teacherTempToken)).status === 401,
      'Temporary first-login JWT revoked immediately after password change'
    );
    check(
      (await apiReq('GET', '/teacher/dashboard', null, teacherActivate.json.data.token)).status === 200,
      'Activated Teacher can access /teacher/dashboard'
    );

    // First-login Evaluator flow
    const evalFirstLogin = await apiReq('POST', '/auth/login', {
      email: autoEvalEmail,
      password: evalGenPwd,
      expectedRole: 'ROLE_EVALUATOR'
    }, null, { 'User-Agent': 'EvalBrowser/1.0' });
    check(
      evalFirstLogin.status === 403 && evalFirstLogin.json.data?.otpPurpose === 'FIRST_LOGIN_VERIFY',
      'Evaluator first login with generated credentials triggers FIRST_LOGIN_VERIFY OTP'
    );
    const evalOtp = extractOtpFromEmail(latestEmailFor(autoEvalEmail));
    const evalOtpVerify = await apiReq('POST', '/auth/verify-otp', {
      email: autoEvalEmail,
      otp: evalOtp,
      purpose: 'FIRST_LOGIN_VERIFY',
      challengeToken: evalFirstLogin.json.data.challengeToken,
      trustDevice: true
    }, null, { 'User-Agent': 'EvalBrowser/1.0' });
    const evalTempToken = evalOtpVerify.json.data.token;
    check(
      (await apiReq('GET', '/evaluator/summary', null, evalTempToken)).status === 403,
      'Evaluator blocked from /evaluator/summary before mandatory password change & activation'
    );
    const evalActivate = await apiReq('POST', '/auth/change-password', {
      currentPassword: evalGenPwd,
      newPassword: 'EvaluatorPerm@2026',
      confirmPassword: 'EvaluatorPerm@2026'
    }, evalTempToken, { 'User-Agent': 'EvalBrowser/1.0' });
    check(
      evalActivate.status === 200 && evalActivate.json.data?.status === 'ACTIVE',
      'Evaluator changed temporary password and activated account'
    );
    check(
      (await apiReq('GET', '/evaluator/summary', null, evalActivate.json.data.token)).status === 200,
      'Activated Evaluator can access /evaluator/summary'
    );

    // 4D. Session revocation & Logout invalidation
    const teacherActiveToken = teacherActivate.json.data.token;
    const teacherLogout = await apiReq('POST', '/auth/logout', {}, teacherActiveToken);
    check(teacherLogout.status === 200, 'Teacher signed out cleanly via /auth/logout');
    check(
      (await apiReq('GET', '/auth/me', null, teacherActiveToken)).status === 401,
      'Revoked session JWT immediately rejected with 401'
    );

    const adminRevokeUser = await apiReq('POST', `/admin/users/${provEval.json.data.id}/revoke-sessions`, {}, adminTrustedToken);
    check(adminRevokeUser.status === 200, 'Admin revoked Evaluator active sessions and trusted devices');
    check(
      (await apiReq('GET', '/evaluator/summary', null, evalActivate.json.data.token)).status === 401,
      'Admin-revoked Evaluator JWT immediately rejected with 401'
    );

    // 4E. Concurrency & performance check (25 parallel auth/me + 10 parallel trusted logins)
    const stuVerifiedOtp2 = extractOtpFromEmail(latestEmailFor(selfRegEmail));
    const stuReverify = await apiReq('POST', '/auth/verify-otp', {
      email: selfRegEmail,
      otp: stuVerifiedOtp2,
      purpose: 'LOGIN_OTP',
      challengeToken: stuAfterRevokeLogin.json.data.challengeToken,
      trustDevice: true
    }, null, { 'User-Agent': 'DigifoxStudentBrowser/1.0' });
    const stuCookie2 = extractCookiePair(stuReverify.setCookie);
    const stuActiveTok = stuReverify.json.data.token;

    const tStart = Date.now();
    const parallelMe = await Promise.all(
      Array.from({ length: 25 }, () => apiReq('GET', '/auth/me', null, stuActiveTok))
    );
    const parallelLogins = await Promise.all(
      Array.from({ length: 10 }, () =>
        apiReq('POST', '/auth/login', {
          email: selfRegEmail,
          password: 'StudentTrust@2026',
          expectedRole: 'ROLE_STUDENT'
        }, null, { Cookie: stuCookie2, 'User-Agent': 'DigifoxStudentBrowser/1.0' })
      )
    );
    const elapsedMs = Date.now() - tStart;
    check(
      parallelMe.every((r) => r.status === 200) && parallelLogins.every((r) => r.status === 200),
      `Concurrency test passed: 25 /auth/me + 10 trusted logins in ${elapsedMs}ms`
    );

    // 4E. HttpOnly session cookie + double-submit CSRF enforcement
    const sessionCookiePair = extractCookiePair(stuReverify.setCookie, 'digifox_session');
    const csrfCookiePair = extractCookiePair(stuReverify.setCookie, 'digifox_csrf');
    const csrfTokenVal = csrfCookiePair ? csrfCookiePair.split('=').slice(1).join('=') : '';
    check(
      Boolean(sessionCookiePair && csrfCookiePair && csrfTokenVal),
      'OTP verification issues HttpOnly digifox_session and digifox_csrf cookies'
    );
    const cookieMeRes = await apiReq('GET', '/auth/me', null, null, { Cookie: sessionCookiePair });
    check(cookieMeRes.status === 200 && cookieMeRes.json.data?.email === selfRegEmail, 'Cookie-only GET /auth/me succeeds without Bearer header');

    const csrfBlockedRes = await apiReq(
      'POST',
      '/grievances/submit',
      { category: 'TECHNICAL', subject: 'CSRF Check', description: 'Testing missing CSRF header rejection.' },
      null,
      { Cookie: `${sessionCookiePair}; ${csrfCookiePair}` }
    );
    check(csrfBlockedRes.status === 403, 'Cookie-authenticated POST without X-CSRF-Token rejected with 403');

    const csrfAllowedRes = await apiReq(
      'POST',
      '/grievances/submit',
      { category: 'TECHNICAL', subject: 'CSRF Valid Check', description: 'Testing valid double-submit CSRF header acceptance.' },
      null,
      { Cookie: `${sessionCookiePair}; ${csrfCookiePair}`, 'X-CSRF-Token': decodeURIComponent(csrfTokenVal) }
    );
    check(csrfAllowedRes.status === 200, 'Cookie-authenticated POST with valid X-CSRF-Token succeeds (200)');

    // 4F. Admin storage telemetry & DPDP data export / erasure-request
    const adminStorageRes = await apiReq('GET', '/admin/storage/status', null, adminToken);
    check(
      adminStorageRes.status === 200 && typeof adminStorageRes.json.data?.dbBytes === 'number',
      'Admin storage status endpoint returns DB & disk telemetry'
    );
    const stuStorageBlocked = await apiReq('GET', '/admin/storage/status', null, stuActiveTok);
    check(stuStorageBlocked.status === 403, 'Student blocked from /admin/storage/status (403)');

    const dpdpExportRes = await apiReq('GET', '/auth/me/export', null, stuActiveTok);
    check(
      dpdpExportRes.status === 200 &&
      dpdpExportRes.json.data?.profile?.email === selfRegEmail &&
      Boolean(dpdpExportRes.json.data?.consentAcceptedAt),
      'DPDP personal data export includes profile and recorded consentAcceptedAt'
    );

    const dpdpErasureRes = await apiReq('POST', '/auth/me/erasure-request', {
      reason: 'Please review and erase non-mandatory contact details.'
    }, stuActiveTok);
    check(
      dpdpErasureRes.status === 201 &&
      String(dpdpErasureRes.json.data?.ticketCode || '').startsWith('DFX-DPDP-'),
      'DPDP erasure request creates audited DFX-DPDP ticket'
    );

    const pagedUsersRes = await fetch(`${BASE_URL}/admin/users?page=1&limit=1`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const pagedUsersJson = await pagedUsersRes.json();
    check(
      pagedUsersRes.status === 200 &&
      Array.isArray(pagedUsersJson.data) &&
      pagedUsersJson.data.length === 1 &&
      Number(pagedUsersRes.headers.get('x-total-count')) >= 2 &&
      pagedUsersRes.headers.get('x-page') === '1' &&
      pagedUsersRes.headers.get('x-limit') === '1',
      'Admin users list supports ?page=1&limit=1 pagination with X-Total-Count headers'
    );

    console.log(`\nALL ${passed} BACKEND E2E, RBAC, SECURITY & PERSISTENCE CHECKS PASSED.`);
  } finally {
    await stopBackend(server1);
    await stopBackend(server2);
    await stopBackend(server3);
    if (smtpServer) {
      try { smtpServer.close(); } catch (e) { }
    }
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) { }
  }
}

run().catch((err) => {
  console.error('\n[TEST FAILURE]', err);
  process.exit(1);
});
