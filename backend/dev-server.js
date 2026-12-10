// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - PERSISTENT REST API SERVER (PORT 8080)
// RBAC-enforced backend powered by SQLite (node:sqlite) with audit logging,
// rate limiting, strict CORS allowlisting, and full role CRUD parity.
// ==============================================================================

const http = require('http');
const url = require('url');
const crypto = require('crypto');
<<<<<<< HEAD
const { createDatabase } = require('./db');
const { REGISTERED_ENQUIRY_EMAIL, dispatchRegisteredTicketEmail, dispatchServiceEnquiryEmail } = require('./mailer');
=======
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  SMTP_CONFIG,
  verifySmtpConnection,
  sendMailSafe,
  sendEnquiryNotification,
  sendEnquiryFollowUpEmail,
  sendStudentRegistrationEmail,
  sendAccountVerificationOtpEmail,
  sendAccountActivatedEmail,
  sendPasswordResetOtpEmail,
  sendPasswordResetSuccessEmail,
  sendGrievanceNotification,
  sendGrievanceResolutionEmail,
  sendCertificateIssuedEmail
} = require('./mailer');
>>>>>>> 4414ca5 (Updated project changes)

const PORT = parseInt(process.env.PORT, 10) || 8080;
const DEV_JWT_SECRET = process.env.JWT_SECRET || 'digifox-dev-hmac-secret-2026';
<<<<<<< HEAD
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB JSON payload cap
=======
const REGISTERED_USERS_FILE = path.join(os.tmpdir(), 'digifox-neo-registered-users.json');
const OTP_STORE_FILE = path.join(os.tmpdir(), 'digifox-neo-otp-store.json');
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;
>>>>>>> 4414ca5 (Updated project changes)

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

const db = createDatabase();

// Sliding-window in-memory rate limiter for sensitive unauthenticated endpoints
const rateBuckets = new Map();
function isRateLimited(req, keyPrefix, maxHits = 30, windowMs = 60000) {
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').toString().split(',')[0].trim();
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxHits) {
    rateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return false;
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

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _ignored, ...safe } = user;
  const meta = ROLE_METADATA[safe.role] || {};
  return {
    ...safe,
    roleTitle: meta.title || safe.role,
    department: meta.department || 'Portal Member',
    responsibilities: meta.responsibilities || [],
    permissions: meta.permissions || []
  };
}

function enrichCourse(course, allCoursesCache = null) {
  if (!course) return null;
  const allCourses = allCoursesCache || db.listCourses();
  const prereqTracks = (course.prerequisiteCourseIds || [])
    .map((id) => allCourses.find((c) => c.id === id))
    .filter(Boolean)
    .map((c) => ({ id: c.id, title: c.title, curriculumCode: c.curriculumCode }));
  const nextTracks = (course.nextCourseIds || [])
    .map((id) => allCourses.find((c) => c.id === id))
    .filter(Boolean)
    .map((c) => ({ id: c.id, title: c.title, curriculumCode: c.curriculumCode }));

  return {
    ...course,
    enrolledCount: db.countEnrollmentsByCourse(course.id),
    interconnections: {
      prerequisites: prereqTracks,
      nextTracks,
      linkedService: course.linkedServiceId
        ? { id: course.linkedServiceId, title: course.linkedServiceTitle || course.linkedServiceId }
        : null
    }
  };
}

function hydrateEnrollment(rawRow, allCoursesCache = null) {
  if (!rawRow) return null;
  const user = sanitizeUser(db.getUserById(rawRow.user_id));
  const course = db.getCourseById(rawRow.internship_id);
  const completedModuleIds = db.getCompletedModuleIds(rawRow.id);
  return {
    id: rawRow.id,
    user,
    internship: course ? enrichCourse(course, allCoursesCache) : null,
    startDate: rawRow.start_date,
    endDate: rawRow.end_date || null,
    status: rawRow.status,
    mentorName: rawRow.mentor_name,
    attendancePercentage: Number(rawRow.attendance_percentage || 0),
    completedModuleIds,
    certificateId: rawRow.certificate_id || null
  };
}

function signJwtToken(user) {
  const safePayload = sanitizeUser(user);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    id: safePayload.id,
    email: safePayload.email,
    name: safePayload.name,
    role: safePayload.role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400
  })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', DEV_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

function getCurrentUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const parts = auth.slice(7).split('.');
  if (parts.length !== 3) return null;
  try {
    const [header, payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', DEV_JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    const liveUser = db.getUserById(decoded.id);
    if (!liveUser || liveUser.email.toLowerCase() !== (decoded.email || '').toLowerCase()) return null;
    return liveUser;
  } catch (e) {
    return null;
  }
}

function requireAuth(req, res, allowedRoles = []) {
  const currentUser = getCurrentUser(req);
  if (!currentUser) {
    sendJson(req, res, 401, false, 'Authentication required. Please sign in with valid credentials.');
    return null;
  }
  if (currentUser.status !== 'ACTIVE') {
    sendJson(req, res, 403, false, `Account is ${currentUser.status}. Please contact corporate administrator.`);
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

<<<<<<< HEAD
function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').toString().split(',')[0].trim();
=======
const ADMIN_BOOTSTRAP_EMAIL = (process.env.DIGIFOX_ADMIN_EMAIL || 'digifoxneotech@gmail.com').trim().toLowerCase();
const ADMIN_BOOTSTRAP_PASS = process.env.DIGIFOX_ADMIN_PASSWORD || 'admin@1234';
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
        return merged;
      }
    }
  } catch (e) { }
  return [...SEED_USERS];
}

function persistCustomUsers(allUsers) {
  try {
    fs.writeFileSync(REGISTERED_USERS_FILE, JSON.stringify(allUsers, null, 2));
  } catch (e) { }
}

function loadOtpRecords() {
  try {
    if (fs.existsSync(OTP_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(OTP_STORE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (e) { }
  return {};
}

let otpRecords = loadOtpRecords();

function persistOtpRecords() {
  try {
    fs.writeFileSync(OTP_STORE_FILE, JSON.stringify(otpRecords, null, 2));
  } catch (e) { }
}

function hashOtpCode(salt, code) {
  return crypto.createHash('sha256').update(`${salt}:${String(code).trim()}`).digest('hex');
}

function createOtpRecord(email, purpose, enforceCooldown = false) {
  const normalizedEmail = email.trim().toLowerCase();
  const key = `${purpose}:${normalizedEmail}`;
  const now = Date.now();
  const existing = otpRecords[key];

  if (enforceCooldown && existing && existing.resendAvailableAt && now < existing.resendAvailableAt) {
    const waitSeconds = Math.ceil((existing.resendAvailableAt - now) / 1000);
    return { cooldown: true, waitSeconds };
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(12).toString('hex');
  otpRecords[key] = {
    email: normalizedEmail,
    purpose,
    salt,
    codeHash: hashOtpCode(salt, otp),
    attempts: 0,
    createdAt: now,
    expiresAt: now + OTP_EXPIRY_MS,
    resendAvailableAt: now + OTP_RESEND_COOLDOWN_MS
  };
  persistOtpRecords();
  return { cooldown: false, otp, expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000), resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000) };
}

function verifyOtpRecord(email, purpose, code) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const cleanCode = String(code || '').replace(/\s+/g, '').trim();
  const key = `${purpose}:${normalizedEmail}`;
  const record = otpRecords[key];

  if (!record) {
    return { ok: false, status: 400, message: 'No active OTP found for this email. Please request a new verification code.' };
  }
  if (Date.now() > record.expiresAt) {
    delete otpRecords[key];
    persistOtpRecords();
    return { ok: false, status: 400, message: 'This OTP has expired (10-minute limit). Please request a new verification code.' };
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, message: 'Please enter a valid 6-digit numeric OTP.' };
  }

  const candidateHash = hashOtpCode(record.salt, cleanCode);
  const valid = crypto.timingSafeEqual(Buffer.from(candidateHash, 'hex'), Buffer.from(record.codeHash, 'hex'));

  if (!valid) {
    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      delete otpRecords[key];
      persistOtpRecords();
      return { ok: false, status: 429, message: 'Maximum OTP attempts exceeded. Please request a fresh verification code.' };
    }
    persistOtpRecords();
    const remaining = OTP_MAX_ATTEMPTS - record.attempts;
    return { ok: false, status: 400, message: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.` };
  }

  delete otpRecords[key];
  persistOtpRecords();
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
    const expectedSig = crypto
      .createHmac('sha256', DEV_JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
    if (sig !== expectedSig) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.purpose !== 'PASSWORD_RESET') return false;
    if (!decoded.exp || Date.now() > decoded.exp) return false;
    return decoded.email === (email || '').trim().toLowerCase();
  } catch (e) {
    return false;
  }
}

let users = loadUsers();

// Structured Technical Courses & Interconnections
let internships = [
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
    title: 'Modern Web Engineering & React Ecosystem',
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

let enrollments = [];
let dailyLogs = [];
let certificates = [];
let grievances = [];
let collegeMous = [];
let evaluatorRemarks = [];
let serviceEnquiries = [];
let auditLogs = [
  {
    id: 1,
    action: 'SYSTEM_INITIALIZATION',
    performedBy: ADMIN_BOOTSTRAP_EMAIL,
    userRole: 'ROLE_ADMIN',
    ipAddress: '127.0.0.1',
    details: 'DIGIFOX Portal backend started with real Admin authentication.',
    timestamp: new Date().toISOString()
  }
];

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
    interconnections: {
      prerequisites: prereqTracks,
      nextTracks,
      linkedService: course.linkedServiceId
        ? { id: course.linkedServiceId, title: course.linkedServiceTitle || course.linkedServiceId }
        : null
    }
  };
>>>>>>> 4414ca5 (Updated project changes)
}

function getCorsHeaders(req) {
  const requestOrigin = req.headers.origin;
  let allowOrigin = EFFECTIVE_ORIGINS[0] || 'http://localhost:5173';
  if (requestOrigin && EFFECTIVE_ORIGINS.includes(requestOrigin)) {
    allowOrigin = requestOrigin;
  } else if (requestOrigin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(requestOrigin)) {
    // Allow local dev ports transparently
    allowOrigin = requestOrigin;
  }
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': allowOrigin,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Origin, X-Requested-With',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '3600'
  };
}

function sendJson(req, res, statusCode, success, message, data = null) {
  res.writeHead(statusCode, getCorsHeaders(req));
  res.end(JSON.stringify({
    success,
    message,
    data,
    timestamp: new Date().toISOString()
  }));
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

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, getCorsHeaders(req));
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  let bodyBytes = 0;
  const chunks = [];
  let aborted = false;

  req.on('data', (chunk) => {
    bodyBytes += chunk.length;
    if (bodyBytes > MAX_BODY_BYTES) {
      aborted = true;
      sendJson(req, res, 413, false, 'Request payload exceeds maximum 1 MB limit.');
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', async () => {
    if (aborted) return;
    let parsedBody = {};
    if (chunks.length > 0) {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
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
      // 0. HEALTH & READINESS PROBE
      // =======================================================================
      if (pathname === '/api/v1/health' && req.method === 'GET') {
        const dbOk = db.ping();
        return sendJson(req, res, dbOk ? 200 : 503, dbOk, dbOk ? 'API & database healthy' : 'Database unavailable', {
          status: dbOk ? 'UP' : 'DOWN',
          engine: 'sqlite',
          version: '1.0.0'
        });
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

        if (!email || !password) {
          return sendJson(req, res, 400, false, 'Email and password are required.');
        }

        const user = db.getUserByEmail(email);
        if (!user || !db.verifyPassword(password, user.passwordHash)) {
          db.recordAudit('LOGIN_FAILED', email, 'PUBLIC', getClientIp(req), 'Invalid credentials');
          return sendJson(req, res, 401, false, 'Invalid email address or password.');
        }

        if (user.status !== 'ACTIVE') {
          return sendJson(req, res, 403, false, `Account access restricted (Status: ${user.status}). Contact Corporate Admin.`);
        }

        if (expectedRole && user.role !== expectedRole) {
          const portalLabels = {
            ROLE_STUDENT: 'Student Intern Portal',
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

        db.recordAudit('LOGIN_SUCCESS', user.email, user.role, getClientIp(req), 'Authenticated via JWT');
        const safe = sanitizeUser(user);
        return sendJson(req, res, 200, true, 'Authentication and role authorization successful', {
          token: signJwtToken(user),
          type: 'Bearer',
          ...safe
        });
      }

<<<<<<< HEAD
      if (pathname === '/api/v1/auth/me' && req.method === 'GET') {
        const currentUser = requireAuth(req, res);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Authenticated user profile', sanitizeUser(currentUser));
=======
      if (user.status === 'PENDING_VERIFICATION') {
        return sendJson(
          req,
          res,
          403,
          false,
          'Email verification required. Enter the 6-digit OTP sent to your registered email to activate your account.',
          {
            code: 'EMAIL_VERIFICATION_REQUIRED',
            requiresVerification: true,
            email: user.email,
            role: user.role
          }
        );
      }

      if (user.status !== 'ACTIVE') {
        return sendJson(req, res, 403, false, `Account access restricted (Status: ${user.status}). Contact Corporate Admin.`);
>>>>>>> 4414ca5 (Updated project changes)
      }

      if (pathname === '/api/v1/auth/me' && req.method === 'PUT') {
        const currentUser = requireAuth(req, res);
        if (!currentUser) return;
        const updates = {};
        if (parsedBody.name && parsedBody.name.trim().length >= 2) {
          updates.name = parsedBody.name.trim();
        }
        if (parsedBody.phone !== undefined) {
          updates.phone = String(parsedBody.phone).trim();
        }
        if (parsedBody.organizationOrCollege !== undefined) {
          updates.organizationOrCollege = String(parsedBody.organizationOrCollege).trim();
        }
        const updatedUser = db.updateUserProfile(currentUser.id, updates);
        db.recordAudit('PROFILE_UPDATED', updatedUser.email, updatedUser.role, getClientIp(req), 'Self profile update');
        return sendJson(req, res, 200, true, 'Profile updated successfully', sanitizeUser(updatedUser));
      }

      if (pathname === '/api/v1/auth/register/student' && req.method === 'POST') {
        if (isRateLimited(req, 'register', 20, 60000)) {
          return sendJson(req, res, 429, false, 'Too many registration attempts. Please try again shortly.');
        }

        const email = (parsedBody.email || '').trim().toLowerCase();
        const name = (parsedBody.name || '').trim();
        const passwordRaw = parsedBody.passwordHash || parsedBody.password || '';
        if (!name || name.length < 2 || !email || !email.includes('@') || !passwordRaw || passwordRaw.length < 8) {
          return sendJson(req, res, 400, false, 'Valid full name, email, and minimum 8-character password are required.');
        }
        if (db.getUserByEmail(email)) {
          return sendJson(req, res, 400, false, 'An account with this email is already registered.');
        }
        const newUser = db.createUser({
          name,
          email,
          passwordHash: db.hashPassword(passwordRaw),
          role: 'ROLE_STUDENT',
          status: 'ACTIVE',
          phone: (parsedBody.phone || '').trim(),
          organizationOrCollege: (parsedBody.organizationOrCollege || '').trim(),
          enrollmentNumber: (parsedBody.enrollmentNumber || '').trim()
        });
        db.recordAudit('STUDENT_REGISTERED', newUser.email, 'ROLE_STUDENT', getClientIp(req), `College: ${newUser.organizationOrCollege}`);
        return sendJson(req, res, 200, true, 'Intern registration completed successfully', newUser.email);
      }

      // =======================================================================
      // 2. PUBLIC CATALOG, VERIFICATION, MOUS & COMMERCIAL ENQUIRIES
      // =======================================================================
      if (pathname === '/api/v1/internships/catalog' && req.method === 'GET') {
        const allCourses = db.listCourses();
        const activeCourses = allCourses.filter((c) => c.isActive).map((c) => enrichCourse(c, allCourses));
        return sendJson(req, res, 200, true, 'Active programs & interconnections fetched', activeCourses);
      }

      if (pathname.startsWith('/api/v1/certificates/verify/') && req.method === 'GET') {
        const query = decodeURIComponent(pathname.replace('/api/v1/certificates/verify/', '')).trim();
        const cert = query ? db.findCertificateByQuery(query) : null;
        if (cert) {
          return sendJson(req, res, 200, true, 'Certificate authenticity verified from DIGIFOX database', {
            ...cert,
            verified: !cert.isRevoked
          });
        }
        return sendJson(req, res, 404, false, `No verifiable certificate record found for: ${query}`);
      }

      if (pathname === '/api/v1/partnerships/mous' && req.method === 'GET') {
        return sendJson(req, res, 200, true, 'Institutional MOUs retrieved', db.listMous());
      }

      if (pathname === '/api/v1/company/info' && req.method === 'GET') {
        return sendJson(req, res, 200, true, 'Company info', {
          companyName: 'DIGIFOX NEO TECHNOLOGIES',
          registrationId: 'UDYAM-KR-03-0189421',
          cin: 'UDYAM-KR-03-0189421',
          gstNumber: '29AAFCD1234F1Z8',
          officeAddress: 'Sreemitra Heights, Block 1, RRV Puram, 530029, India',
          officialEmail: 'digifoxneotech@gmail.com',
          phone: '7780376984, 8919254335',
          entityStatus: 'ACTIVE_ENTERPRISE',
          industryDomain: 'Information Technology & Software Services'
        });
      }

      if (pathname === '/api/v1/company/services' && req.method === 'GET') {
        return sendJson(req, res, 200, true, 'Services retrieved', COMMERCIAL_SERVICES);
      }

      if (pathname === '/api/v1/company/enquire' && req.method === 'POST') {
        if (isRateLimited(req, 'enquire', 15, 60000)) {
          return sendJson(req, res, 429, false, 'Too many enquiry submissions. Please try again in a minute.');
        }

        const name = (parsedBody.name || '').trim();
        const email = (parsedBody.email || '').trim();
        const serviceTitle = (parsedBody.serviceTitle || 'Our Services').trim();
        const message = (parsedBody.message || '').trim();
        if (name.length < 2 || !email.includes('@') || message.length < 5) {
          return sendJson(req, res, 400, false, 'Please provide valid name, email, and requirements.');
        }
        const enquiry = db.createEnquiry({
          name,
          email,
          phone: (parsedBody.phone || '').trim(),
          serviceTitle,
          message,
          notifiedEmail: REGISTERED_ENQUIRY_EMAIL
        });
        const notification = await dispatchServiceEnquiryEmail({ db, enquiry });
        const finalEnquiry = db.updateEnquiryNotificationStatus(
          enquiry.id,
          notification?.deliveryStatus || 'OUTBOX_RECORDED_DIGIFOX_EMAIL'
        );
        db.recordAudit(
          'SERVICE_ENQUIRY_CREATED',
          email,
          'PUBLIC',
          getClientIp(req),
          `${finalEnquiry.referenceId} (${serviceTitle}) -> Notified ${REGISTERED_ENQUIRY_EMAIL}`
        );
        return sendJson(
          req,
          res,
          201,
          true,
          `Service enquiry submitted. Notification sent to ${REGISTERED_ENQUIRY_EMAIL}.`,
          {
            ...finalEnquiry,
            latestNotification: notification
          }
        );
      }

      // =======================================================================
      // 3. STUDENT PORTAL CRUD (ROLE_STUDENT)
      // =======================================================================
      if (pathname === '/api/v1/student/enroll' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

<<<<<<< HEAD
        const internshipId = parseInt(parsedBody.internshipId, 10);
        const course = db.getCourseById(internshipId);
        if (!course || !course.isActive) {
          return sendJson(req, res, 404, false, 'Selected internship course track not found or inactive.');
=======
    if (pathname === '/api/v1/auth/me' && req.method === 'GET') {
      const currentUser = requireAuth(req, res);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'Authenticated user profile', sanitizeUser(currentUser));
    }

    if (pathname === '/api/v1/auth/me' && req.method === 'PUT') {
      const currentUser = requireAuth(req, res);
      if (!currentUser) return;
      if (parsedBody.name && parsedBody.name.trim().length >= 2) {
        currentUser.name = parsedBody.name.trim();
      }
      if (parsedBody.phone !== undefined) {
        currentUser.phone = String(parsedBody.phone).trim();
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
>>>>>>> 4414ca5 (Updated project changes)
        }

<<<<<<< HEAD
        const existingRaw = db.getEnrollmentByUserAndCourse(currentUser.id, internshipId);
        if (existingRaw) {
          return sendJson(req, res, 200, true, 'Already enrolled in this internship track', hydrateEnrollment(existingRaw));
        }
=======
    if ((pathname === '/api/v1/auth/register/student' || pathname === '/api/v1/auth/register') && req.method === 'POST') {
      const email = (parsedBody.email || '').trim();
      const name = (parsedBody.name || '').trim();
      const passwordRaw = parsedBody.passwordHash || parsedBody.password || '';
      const requestedRole = (parsedBody.role || 'ROLE_STUDENT').trim().toUpperCase();
      const allowedRoles = ['ROLE_STUDENT', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_ADMIN'];

      if (!name || !email || !email.includes('@') || !passwordRaw || passwordRaw.length < 8) {
        return sendJson(req, res, 400, false, 'Valid full name, email, and minimum 8-character password are required.');
      }
      if (!allowedRoles.includes(requestedRole)) {
        return sendJson(req, res, 400, false, 'Invalid role specified. Choose ROLE_STUDENT, ROLE_TEACHER, ROLE_EVALUATOR, or ROLE_ADMIN.');
      }

      let targetUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (targetUser && targetUser.status !== 'PENDING_VERIFICATION') {
        return sendJson(req, res, 400, false, 'An account with this email is already registered and verified.');
      }

      if (targetUser && targetUser.status === 'PENDING_VERIFICATION') {
        targetUser.name = name;
        targetUser.passwordHash = hashPassword(passwordRaw);
        targetUser.role = requestedRole;
        targetUser.phone = (parsedBody.phone || '').trim();
        targetUser.organizationOrCollege = (parsedBody.organizationOrCollege || '').trim();
        targetUser.enrollmentNumber = (parsedBody.enrollmentNumber || '').trim();
      } else {
        const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
        targetUser = {
          id: maxId + 1,
          name,
          email,
          passwordHash: hashPassword(passwordRaw),
          role: requestedRole,
          status: 'PENDING_VERIFICATION',
          emailVerified: false,
          phone: (parsedBody.phone || '').trim(),
          organizationOrCollege: (parsedBody.organizationOrCollege || '').trim(),
          enrollmentNumber: (parsedBody.enrollmentNumber || '').trim(),
          designation: (parsedBody.designation || '').trim(),
          qualification: (parsedBody.qualification || '').trim(),
          departmentName: (parsedBody.departmentName || '').trim(),
          experienceYears: parseInt(parsedBody.experienceYears, 10) || 0,
          bio: (parsedBody.bio || '').trim(),
          assignedCourseIds: Array.isArray(parsedBody.assignedCourseIds) ? parsedBody.assignedCourseIds.map(Number) : []
        };
        users.push(targetUser);
      }

      persistCustomUsers(users);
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
            `Account created, but SMTP failed to deliver the verification OTP (${mailRes.error}). Update SMTP settings and click Resend OTP.`,
            {
              email: targetUser.email,
              role: targetUser.role,
              requiresOtpVerification: true,
              emailDispatched: false,
              smtpError: mailRes.error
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

    if (pathname === '/api/v1/auth/verify-otp' && req.method === 'POST') {
      const email = (parsedBody.email || '').trim();
      const otp = (parsedBody.otp || '').trim();
      if (!email || !otp) {
        return sendJson(req, res, 400, false, 'Email address and 6-digit OTP are required.');
      }
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        return sendJson(req, res, 404, false, 'No account found for this email address.');
      }
      if (user.status === 'ACTIVE') {
        return sendJson(req, res, 200, true, 'Account email is already verified. You can sign in.', sanitizeUser(user));
      }
      const check = verifyOtpRecord(user.email, 'ACCOUNT_VERIFY', otp);
      if (!check.ok) {
        return sendJson(req, res, check.status, false, check.message);
      }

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

      return sendJson(req, res, 200, true, 'Email verified successfully! Your account is now active and ready to sign in.', sanitizeUser(user));
    }

    if (pathname === '/api/v1/auth/resend-otp' && req.method === 'POST') {
      const email = (parsedBody.email || '').trim();
      const purpose = (parsedBody.purpose || 'ACCOUNT_VERIFY').trim().toUpperCase();
      if (!email || !['ACCOUNT_VERIFY', 'PASSWORD_RESET'].includes(purpose)) {
        return sendJson(req, res, 400, false, 'Valid email and OTP purpose are required.');
      }
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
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

      const senderPromise = purpose === 'PASSWORD_RESET'
        ? sendPasswordResetOtpEmail({ name: user.name, email: user.email, role: user.role, otp: otpTicket.otp, expiresInMinutes: 10 })
        : sendAccountVerificationOtpEmail({ name: user.name, email: user.email, role: user.role, otp: otpTicket.otp, expiresInMinutes: 10, organizationOrCollege: user.organizationOrCollege });

      senderPromise.then(mailRes => {
        if (!mailRes.sent) {
          return sendJson(req, res, 502, false, `Unable to deliver OTP via SMTP (${mailRes.error}).`, { emailDispatched: false, smtpError: mailRes.error });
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
          return sendJson(req, res, 502, false, `Account verified, but SMTP failed to send reset OTP (${mailRes.error}).`, {
            exists: true,
            email: user.email,
            emailDispatched: false,
            smtpError: mailRes.error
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
      const email = (parsedBody.email || '').trim();
      const resetToken = parsedBody.resetToken || '';
      const newPassword = parsedBody.newPassword || '';
      const confirmPassword = parsedBody.confirmPassword || '';

      if (!email || !resetToken) {
        return sendJson(req, res, 400, false, 'Email and verified reset session token are required.');
      }
      if (!newPassword || newPassword.length < 8) {
        return sendJson(req, res, 400, false, 'New password must be at least 8 characters long.');
      }
      if (newPassword !== confirmPassword) {
        return sendJson(req, res, 400, false, 'Password and Confirm Password do not match.');
      }
      if (!verifyPasswordResetToken(email, resetToken)) {
        return sendJson(req, res, 401, false, 'Password reset session has expired or is invalid. Please request a new OTP.');
      }

      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        return sendJson(req, res, 404, false, 'Account not found.');
      }

      user.passwordHash = hashPassword(newPassword);
      user.passwordUpdatedByUser = true;
      if (user.status === 'PENDING_VERIFICATION') {
        user.status = 'ACTIVE';
        user.emailVerified = true;
        user.verifiedAt = new Date().toISOString();
      }
      persistCustomUsers(users);
      void sendPasswordResetSuccessEmail({ name: user.name, email: user.email, role: user.role });

      return sendJson(req, res, 200, true, 'Password reset successful! You can now sign in with your new password.', {
        email: user.email,
        role: user.role
      });
    }
>>>>>>> 4414ca5 (Updated project changes)

        const createdRaw = db.createEnrollment({
          userId: currentUser.id,
          internshipId,
          startDate: new Date().toISOString().split('T')[0],
          mentorName: 'Senior Technical Lead, DIGIFOX NEO TECHNOLOGIES'
        });
        db.recordAudit('STUDENT_ENROLLED', currentUser.email, currentUser.role, getClientIp(req), `Track #${internshipId}`);
        return sendJson(req, res, 200, true, `Enrolled in ${course.title}`, hydrateEnrollment(createdRaw));
      }

      if (pathname === '/api/v1/student/enrollments' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const allCourses = db.listCourses();
        const rows = currentUser.role === 'ROLE_STUDENT'
          ? db.listEnrollmentRows(currentUser.id)
          : db.listEnrollmentRows();
        return sendJson(req, res, 200, true, 'Enrollments retrieved', rows.map((r) => hydrateEnrollment(r, allCourses)));
      }

      if (pathname.startsWith('/api/v1/student/enrollments/') && pathname.endsWith('/modules') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const enrollmentId = parseInt(parts[parts.length - 2], 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr || rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 404, false, 'Enrollment not found or unauthorized.');
        }
<<<<<<< HEAD
        const moduleId = parsedBody.moduleId;
        if (!moduleId) {
          return sendJson(req, res, 400, false, 'moduleId is required.');
        }
        db.toggleEnrollmentModule(enrollmentId, String(moduleId));
        return sendJson(req, res, 200, true, 'Course module completion updated', hydrateEnrollment(db.getEnrollmentRawById(enrollmentId)));
      }

      if (pathname.startsWith('/api/v1/student/enrollments/') && !pathname.endsWith('/modules') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr || rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (rawEnr.status === 'COMPLETED') {
          return sendJson(req, res, 400, false, 'Cannot withdraw from an already completed & certified course.');
        }
        db.deleteEnrollment(enrollmentId);
        db.recordAudit('ENROLLMENT_WITHDRAWN', currentUser.email, currentUser.role, getClientIp(req), `Enrollment #${enrollmentId}`);
        return sendJson(req, res, 200, true, `Withdrawn from enrollment #${enrollmentId}`);
=======
      ]);
    }

    if (pathname === '/api/v1/company/enquire' && req.method === 'POST') {
      const name = (parsedBody.name || '').trim();
      const email = (parsedBody.email || '').trim();
      const serviceTitle = (parsedBody.serviceTitle || 'Our Services').trim();
      const message = (parsedBody.message || '').trim();
      if (name.length < 2 || !email.includes('@') || message.length < 5) {
        return sendJson(req, res, 400, false, 'Please provide valid name, email, and requirements.');
      }
      const enquiry = {
        id: serviceEnquiries.length + 1,
        referenceId: `DFX-ENQ-${1000 + serviceEnquiries.length + 1}`,
        name,
        email,
        phone: (parsedBody.phone || '').trim(),
        serviceTitle,
        message,
        pipelineStatus: 'NEW',
        adminNotes: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      serviceEnquiries.unshift(enquiry);
      recordAudit('ENQUIRY_RECEIVED', { email, role: 'PUBLIC_VISITOR' }, `${enquiry.referenceId}: ${serviceTitle}`, req);
      void sendEnquiryNotification(enquiry);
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
        certificateId: null
      };
      enrollments.push(newEnrollment);
      return sendJson(req, res, 200, true, `Enrolled in ${course.title}`, newEnrollment);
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
      if (enrollment && currentUser.role === 'ROLE_STUDENT' && enrollment.user?.id !== currentUser.id) {
        return sendJson(req, res, 403, false, 'Access denied: Cannot access another student’s work logs.');
      }
      const filtered = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
      return sendJson(req, res, 200, true, 'Logs retrieved', filtered);
    }

    if (pathname === '/api/v1/student/logs' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
      if (!currentUser) return;

      const enrollmentId = parseInt(parsedBody.enrollmentId, 10);
      const enrollment = enrollments.find(e => e.id === enrollmentId && e.user?.id === currentUser.id);
      if (!enrollment) {
        return sendJson(req, res, 403, false, 'Access denied: Active enrollment ownership required to log work.');
>>>>>>> 4414ca5 (Updated project changes)
      }
      const taskDescription = (parsedBody.taskDescription || '').trim();
      const hoursVal = parseFloat(parsedBody.hoursLogged);
      if (!parsedBody.logDate || taskDescription.length < 5) {
        return sendJson(req, res, 400, false, 'Log date and meaningful task description (min 5 chars) are required.');
      }
      if (Number.isNaN(hoursVal) || hoursVal < 0.5 || hoursVal > 16) {
        return sendJson(req, res, 400, false, 'Hours logged must be between 0.5 and 16.0 per day.');
      }

<<<<<<< HEAD
      if (pathname.startsWith('/api/v1/student/overview/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;
=======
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
>>>>>>> 4414ca5 (Updated project changes)

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr) {
          return sendJson(req, res, 404, false, 'Enrollment record not found.');
        }
        if (currentUser.role === 'ROLE_STUDENT' && rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot inspect another student’s overview.');
        }

        const enrollmentLogs = db.listLogsByEnrollment(enrollmentId);
        const approvedLogs = enrollmentLogs.filter((l) => l.approvalStatus === 'APPROVED');
        const totalHours = approvedLogs.reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
        return sendJson(req, res, 200, true, 'Overview retrieved', {
          enrollment: hydrateEnrollment(rawEnr),
          totalHoursApproved: totalHours,
          totalLogsSubmitted: enrollmentLogs.length,
          approvedLogsCount: approvedLogs.length,
          attendancePercentage: Number(rawEnr.attendance_percentage || 0),
          status: rawEnr.status || 'NOT_ENROLLED'
        });
      }

<<<<<<< HEAD
      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;
=======
      log.logDate = parsedBody.logDate || log.logDate;
      log.taskDescription = parsedBody.taskDescription || log.taskDescription;
      log.learningOutcomes = parsedBody.learningOutcomes !== undefined ? parsedBody.learningOutcomes : log.learningOutcomes;
      log.hoursLogged = parsedBody.hoursLogged ? parseFloat(parsedBody.hoursLogged) : log.hoursLogged;
      log.gitCommitOrPrLink = parsedBody.gitCommitOrPrLink !== undefined ? parsedBody.gitCommitOrPrLink : log.gitCommitOrPrLink;
      log.approvalStatus = 'PENDING';
      log.mentorFeedback = 'Revised by intern — pending mentor re-evaluation';
      const enrLogsPut = dailyLogs.filter(l => l.enrollmentId === enrollment.id);
      const approvedPut = enrLogsPut.filter(l => l.approvalStatus === 'APPROVED').length;
      enrollment.attendancePercentage = enrLogsPut.length > 0 ? parseFloat(((approvedPut / enrLogsPut.length) * 100).toFixed(2)) : 100.0;
>>>>>>> 4414ca5 (Updated project changes)

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (rawEnr && currentUser.role === 'ROLE_STUDENT' && rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot access another student’s work logs.');
        }
        return sendJson(req, res, 200, true, 'Logs retrieved', db.listLogsByEnrollment(enrollmentId));
      }
<<<<<<< HEAD
=======
      const log = dailyLogs[idx];
      const enrollment = enrollments.find(e => e.id === log.enrollmentId && e.user?.id === currentUser.id);
      if (!enrollment) {
        return sendJson(req, res, 403, false, 'Access denied: Cannot delete another student’s log.');
      }
      if (log.approvalStatus === 'APPROVED') {
        return sendJson(req, res, 400, false, 'Approved logs cannot be deleted from the audit ledger.');
      }
      dailyLogs.splice(idx, 1);
      const enrLogsDel = dailyLogs.filter(l => l.enrollmentId === enrollment.id);
      const approvedDel = enrLogsDel.filter(l => l.approvalStatus === 'APPROVED').length;
      enrollment.attendancePercentage = enrLogsDel.length > 0 ? parseFloat(((approvedDel / enrLogsDel.length) * 100).toFixed(2)) : 100.0;
      return sendJson(req, res, 200, true, `Daily log #${logId} deleted`);
    }
>>>>>>> 4414ca5 (Updated project changes)

      if (pathname === '/api/v1/student/logs' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const enrollmentId = parseInt(parsedBody.enrollmentId, 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr || rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Active enrollment ownership required to log work.');
        }
        if (!parsedBody.logDate || !parsedBody.taskDescription || !parsedBody.taskDescription.trim()) {
          return sendJson(req, res, 400, false, 'Log date and task description are required.');
        }
        const newLog = db.createDailyLog({
          enrollmentId,
          logDate: parsedBody.logDate,
          taskDescription: parsedBody.taskDescription.trim(),
          learningOutcomes: (parsedBody.learningOutcomes || '').trim(),
          hoursLogged: parseFloat(parsedBody.hoursLogged) || 8.0,
          gitCommitOrPrLink: (parsedBody.gitCommitOrPrLink || '').trim()
        });
        return sendJson(req, res, 200, true, 'Daily log submitted for mentor verification', newLog);
      }

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const logId = parseInt(pathname.split('/').pop(), 10);
        const existingLog = db.getDailyLogById(logId);
        if (!existingLog) {
          return sendJson(req, res, 404, false, 'Daily log not found.');
        }
        const rawEnr = db.getEnrollmentRawById(existingLog.enrollmentId);
        if (!rawEnr || rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot edit another student’s log.');
        }
        if (existingLog.approvalStatus === 'APPROVED') {
          return sendJson(req, res, 400, false, 'Approved logs are locked for audit integrity and cannot be modified.');
        }

        const updated = db.updateDailyLogByStudent(logId, {
          logDate: parsedBody.logDate,
          taskDescription: parsedBody.taskDescription,
          learningOutcomes: parsedBody.learningOutcomes,
          hoursLogged: parsedBody.hoursLogged ? parseFloat(parsedBody.hoursLogged) : undefined,
          gitCommitOrPrLink: parsedBody.gitCommitOrPrLink
        });
        return sendJson(req, res, 200, true, `Daily log #${logId} updated and resubmitted`, updated);
      }

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
        if (!currentUser) return;

        const logId = parseInt(pathname.split('/').pop(), 10);
        const existingLog = db.getDailyLogById(logId);
        if (!existingLog) {
          return sendJson(req, res, 404, false, 'Daily log not found.');
        }
        const rawEnr = db.getEnrollmentRawById(existingLog.enrollmentId);
        if (!rawEnr || rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot delete another student’s log.');
        }
        if (existingLog.approvalStatus === 'APPROVED') {
          return sendJson(req, res, 400, false, 'Approved logs cannot be deleted from the audit ledger.');
        }
        db.deleteDailyLog(logId);
        return sendJson(req, res, 200, true, `Daily log #${logId} deleted`);
      }

      // =======================================================================
      // 4. EVALUATOR AUDIT CONSOLE & EVALUATION REMARKS CRUD
      // =======================================================================
      if (pathname === '/api/v1/evaluator/summary' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const allUsers = db.listUsers();
        const allCourses = db.listCourses();
        const enrollmentRows = db.listEnrollmentRows();
        const allCertificates = db.listCertificates();
        const allMous = db.listMous();
        const allGrievances = db.listGrievances();

        const studentUsers = allUsers.filter((u) => u.role === 'ROLE_STUDENT');
        const activeCount = enrollmentRows.filter((e) => e.status === 'IN_PROGRESS').length;
        const completedCount = enrollmentRows.filter((e) => e.status === 'COMPLETED').length;
        const total = activeCount + completedCount;
        const compRate = total > 0 ? ((completedCount / total) * 100).toFixed(2) : '0.00';

        const recentAudits = enrollmentRows.map((rawEnr) => {
          const enr = hydrateEnrollment(rawEnr, allCourses);
          const enrLogs = db.listLogsByEnrollment(rawEnr.id);
          const approvedLogs = enrLogs.filter((l) => l.approvalStatus === 'APPROVED');
          const totalModules = (enr.internship?.modules || []).length;
          const completedModules = (enr.completedModuleIds || []).length;
          return {
            enrollmentId: enr.id,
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
            attendancePercentage: enr.attendancePercentage || 0.0,
            certificateId: enr.certificateId || null
          };
        });

<<<<<<< HEAD
        return sendJson(req, res, 200, true, 'Audit metrics compiled successfully', {
          totalRegisteredStudents: studentUsers.length,
          activeInternshipsCount: activeCount,
          totalCompletedInternships: completedCount,
          overallCompletionRate: parseFloat(compRate),
          verifiedCertificatesIssued: allCertificates.filter((c) => !c.isRevoked).length,
          totalInstitutionalMous: allMous.length,
          pendingGrievances: allGrievances.filter((g) => g.status === 'SUBMITTED').length,
          activeCoursesCount: allCourses.filter((c) => c.isActive).length,
          recentAudits
        });
      }

      if (pathname.startsWith('/api/v1/evaluator/enrollments/') && pathname.endsWith('/details') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
=======
    if (pathname.startsWith('/api/v1/evaluator/enrollments/') && pathname.endsWith('/details') && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const enrollmentId = parseInt(parts[parts.length - 2], 10);
      const enrollment = enrollments.find(e => e.id === enrollmentId);
      if (!enrollment) {
        return sendJson(req, res, 404, false, 'Enrollment audit record not found.');
      }
      const logs = dailyLogs.filter(l => l.enrollmentId === enrollmentId);
      const remarks = evaluatorRemarks.filter(r => r.enrollmentId === enrollmentId);
      const liveCourse = internships.find(c => c.id === enrollment.internship?.id);
      return sendJson(req, res, 200, true, 'Detailed audit dossier retrieved', {
        enrollment: {
          ...enrollment,
          internship: liveCourse ? enrichCourse(liveCourse) : enrollment.internship
        },
        logs,
        remarks
      });
    }

    if (pathname.startsWith('/api/v1/evaluator/remarks') && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_TEACHER', 'ROLE_ADMIN']);
      if (!currentUser) return;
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
        remarks: evaluatorRemarks.filter(r => cohortEnrollmentIds.has(r.enrollmentId))
      });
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
      if (action === 'approve') {
        log.approvalStatus = 'APPROVED';
        log.mentorFeedback = parsedBody.feedback || `Verified & approved by Faculty (${currentUser.name})`;
      } else if (action === 'reject') {
        log.approvalStatus = 'REJECTED';
        log.mentorFeedback = parsedBody.feedback || `Revision requested by Faculty (${currentUser.name})`;
      } else {
        return sendJson(req, res, 400, false, 'Action must be approve or reject.');
      }
      const enr = enrollments.find(e => e.id === log.enrollmentId);
      if (enr) {
        const enrLogs = dailyLogs.filter(l => l.enrollmentId === enr.id);
        const approvedCount = enrLogs.filter(l => l.approvalStatus === 'APPROVED').length;
        enr.attendancePercentage = enrLogs.length > 0 ? parseFloat(((approvedCount / enrLogs.length) * 100).toFixed(2)) : 100.0;
      }
      recordAudit(action === 'approve' ? 'FACULTY_LOG_APPROVED' : 'FACULTY_LOG_REJECTED', currentUser, `Work log #${logId}`, req);
      return sendJson(req, res, 200, true, `Work log #${logId} ${log.approvalStatus.toLowerCase()}`, log);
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

    if (pathname.startsWith('/api/v1/admin/internships/') && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const courseId = parseInt(pathname.split('/').pop(), 10);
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

    if (pathname.startsWith('/api/v1/admin/internships/') && req.method === 'DELETE') {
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
      persistCustomUsers(users);
      recordAudit('COURSE_DELETED', currentUser, `Deleted course track #${courseId}`, req);
      return sendJson(req, res, 200, true, `Course track #${courseId} deleted`);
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
      return sendJson(req, res, 200, true, 'User registry retrieved', users.map(sanitizeUser));
    }

    if (pathname === '/api/v1/admin/users' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const name = (parsedBody.name || '').trim();
      const email = (parsedBody.email || '').trim();
      const password = parsedBody.password || '';
      const role = (parsedBody.role || '').trim().toUpperCase();
      const allowedRoleList = ['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_STUDENT'];

      if (!name || !email || password.length < 8 || !allowedRoleList.includes(role)) {
        return sendJson(req, res, 400, false, 'Valid name, email, 8+ char password, and valid role are required.');
      }
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        return sendJson(req, res, 400, false, 'An account with this email already exists.');
      }

      const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
      const assignedCourseIds = Array.isArray(parsedBody.assignedCourseIds)
        ? parsedBody.assignedCourseIds.map(Number).filter(id => internships.some(c => c.id === id))
        : [];
      const created = {
        id: maxId + 1,
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        status: 'PENDING_VERIFICATION',
        emailVerified: false,
        phone: (parsedBody.phone || '').trim(),
        organizationOrCollege: (parsedBody.organizationOrCollege || 'DIGIFOX NEO TECHNOLOGIES').trim(),
        enrollmentNumber: (parsedBody.enrollmentNumber || (role === 'ROLE_TEACHER' ? `FAC-DFX-${maxId + 1}` : `USR-DFX-${maxId + 1}`)).trim(),
        designation: (parsedBody.designation || (role === 'ROLE_TEACHER' ? 'Technical Faculty & Mentor' : '')).trim(),
        qualification: (parsedBody.qualification || '').trim(),
        departmentName: (parsedBody.departmentName || '').trim(),
        experienceYears: parseInt(parsedBody.experienceYears, 10) || 0,
        bio: (parsedBody.bio || '').trim(),
        assignedCourseIds
      };
      users.push(created);
      persistCustomUsers(users);
      recordAudit('USER_PROVISIONED', currentUser, `Created ${role} account for ${email}`, req);
      const otpTicket = createOtpRecord(created.email, 'ACCOUNT_VERIFY', false);
      sendAccountVerificationOtpEmail({
        name: created.name,
        email: created.email,
        role: created.role,
        otp: otpTicket.otp,
        expiresInMinutes: 10,
        organizationOrCollege: created.organizationOrCollege
      }).then(mailRes => {
        return sendJson(
          req,
          res,
          200,
          true,
          mailRes.sent
            ? `Authorized ${role} account created for ${email}. Verification OTP sent to ${email}.`
            : `Authorized ${role} account created for ${email} (PENDING_VERIFICATION), but SMTP failed to send OTP: ${mailRes.error}`,
          {
            ...sanitizeUser(created),
            requiresOtpVerification: true,
            emailDispatched: mailRes.sent,
            smtpError: mailRes.error || null
          }
        );
      });
      return;
    }
>>>>>>> 4414ca5 (Updated project changes)

        const parts = pathname.split('/');
        const enrollmentId = parseInt(parts[parts.length - 2], 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr) {
          return sendJson(req, res, 404, false, 'Enrollment audit record not found.');
        }
        return sendJson(req, res, 200, true, 'Detailed audit dossier retrieved', {
          enrollment: hydrateEnrollment(rawEnr),
          logs: db.listLogsByEnrollment(enrollmentId),
          remarks: db.listRemarks(enrollmentId)
        });
      }
<<<<<<< HEAD

      if (pathname === '/api/v1/evaluator/remarks' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Evaluation remarks retrieved', db.listRemarks());
=======
      if (targetUser.id === currentUser.id) {
        return sendJson(req, res, 400, false, 'Administrators cannot suspend their own active session.');
      }
      const nextStatus = (parsedBody.status || '').toUpperCase();
      if (!['ACTIVE', 'SUSPENDED'].includes(nextStatus)) {
        return sendJson(req, res, 400, false, 'Status must be ACTIVE or SUSPENDED.');
      }
      targetUser.status = nextStatus;
      persistCustomUsers(users);
      recordAudit('USER_STATUS_UPDATED', currentUser, `${targetUser.email} -> ${nextStatus}`, req);
      return sendJson(req, res, 200, true, `User #${targetId} status updated to ${nextStatus}`, sanitizeUser(targetUser));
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

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/role') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) {
        return sendJson(req, res, 404, false, 'User account not found.');
>>>>>>> 4414ca5 (Updated project changes)
      }

      if (pathname === '/api/v1/evaluator/remarks' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(parsedBody.enrollmentId, 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr) {
          return sendJson(req, res, 404, false, 'Target student enrollment not found.');
        }
        if (!parsedBody.remarkText || !parsedBody.remarkText.trim()) {
          return sendJson(req, res, 400, false, 'Evaluation remark text is required.');
        }
        const newRemark = db.createRemark({
          enrollmentId,
          evaluatorId: currentUser.id,
          evaluatorName: currentUser.name,
          recommendation: parsedBody.recommendation || 'SATISFACTORY_CREDIT_ELIGIBLE',
          remarkText: parsedBody.remarkText.trim()
        });
        db.recordAudit('EVALUATOR_REMARK_CREATED', currentUser.email, currentUser.role, getClientIp(req), `Enrollment #${enrollmentId}`);
        return sendJson(req, res, 200, true, 'Official evaluation remark recorded', newRemark);
      }
<<<<<<< HEAD

      if (pathname.startsWith('/api/v1/evaluator/remarks/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const remarkId = parseInt(pathname.split('/').pop(), 10);
        const remark = db.getRemarkById(remarkId);
        if (!remark) {
          return sendJson(req, res, 404, false, 'Evaluation remark not found.');
        }
        if (currentUser.role !== 'ROLE_ADMIN' && remark.evaluatorId !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot edit another evaluator’s remark.');
        }
        const updated = db.updateRemark(remarkId, {
          recommendation: parsedBody.recommendation,
          remarkText: parsedBody.remarkText ? parsedBody.remarkText.trim() : undefined
        });
        return sendJson(req, res, 200, true, `Evaluation remark #${remarkId} updated`, updated);
      }

      if (pathname.startsWith('/api/v1/evaluator/remarks/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
=======
      const nextRole = (parsedBody.role || '').toUpperCase();
      if (!['ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_EVALUATOR', 'ROLE_STUDENT'].includes(nextRole)) {
        return sendJson(req, res, 400, false, 'Role must be ROLE_ADMIN, ROLE_TEACHER, ROLE_EVALUATOR, or ROLE_STUDENT.');
      }
      targetUser.role = nextRole;
      persistCustomUsers(users);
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
      !pathname.endsWith('/profile') &&
      req.method === 'DELETE'
    ) {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
>>>>>>> 4414ca5 (Updated project changes)

        const remarkId = parseInt(pathname.split('/').pop(), 10);
        const remark = db.getRemarkById(remarkId);
        if (!remark) {
          return sendJson(req, res, 404, false, 'Evaluation remark not found.');
        }
        if (currentUser.role !== 'ROLE_ADMIN' && remark.evaluatorId !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot delete another evaluator’s remark.');
        }
        db.deleteRemark(remarkId);
        return sendJson(req, res, 200, true, `Evaluation remark #${remarkId} removed`);
      }

      // =======================================================================
      // 5. ADMIN CONSOLE FULL CRUD
      // =======================================================================
      // 5A. COURSES & INTERCONNECTIONS CRUD
      if (pathname === '/api/v1/admin/internships' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_EVALUATOR']);
        if (!currentUser) return;
        const allCourses = db.listCourses();
        return sendJson(req, res, 200, true, 'All courses retrieved', allCourses.map((c) => enrichCourse(c, allCourses)));
      }

      if (pathname === '/api/v1/admin/internships' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

<<<<<<< HEAD
        if (!parsedBody.title || !parsedBody.technology || !parsedBody.duration) {
          return sendJson(req, res, 400, false, 'Title, technology stack, and duration are required.');
        }
        const newCourse = db.createCourse({
          title: parsedBody.title.trim(),
          technology: parsedBody.technology.trim(),
          duration: parsedBody.duration.trim(),
          level: (parsedBody.level || 'Intermediate').trim(),
          description: (parsedBody.description || '').trim(),
          prerequisites: (parsedBody.prerequisites || 'Programming Fundamentals').trim(),
          syllabusSummary: (parsedBody.syllabusSummary || '').trim(),
          maxSeats: parseInt(parsedBody.maxSeats, 10) || 50,
          curriculumCode: (parsedBody.curriculumCode || '').trim(),
          isActive: parsedBody.isActive !== false,
          linkedServiceId: parsedBody.linkedServiceId || 'web-software-dev',
          linkedServiceTitle: parsedBody.linkedServiceTitle || 'Website & Software Development',
          prerequisiteCourseIds: Array.isArray(parsedBody.prerequisiteCourseIds) ? parsedBody.prerequisiteCourseIds.map(Number) : [],
          nextCourseIds: Array.isArray(parsedBody.nextCourseIds) ? parsedBody.nextCourseIds.map(Number) : [],
          modules: Array.isArray(parsedBody.modules) && parsedBody.modules.length > 0
            ? parsedBody.modules
            : [
                { id: `m-${Date.now()}-1`, title: 'Core Architecture & Foundations', hours: 80 },
                { id: `m-${Date.now()}-2`, title: 'Applied Implementation & Testing', hours: 100 },
                { id: `m-${Date.now()}-3`, title: 'Capstone Delivery & Audit Review', hours: 100 }
              ]
        });
        db.recordAudit('COURSE_CREATED', currentUser.email, currentUser.role, getClientIp(req), `${newCourse.title}`);
        return sendJson(req, res, 200, true, `Course "${newCourse.title}" created`, enrichCourse(newCourse));
      }
=======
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
>>>>>>> 4414ca5 (Updated project changes)

      if (pathname.startsWith('/api/v1/admin/internships/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const courseId = parseInt(pathname.split('/').pop(), 10);
        const existing = db.getCourseById(courseId);
        if (!existing) {
          return sendJson(req, res, 404, false, 'Course track not found.');
        }
        const updates = {};
        if (parsedBody.title !== undefined) updates.title = parsedBody.title.trim();
        if (parsedBody.technology !== undefined) updates.technology = parsedBody.technology.trim();
        if (parsedBody.duration !== undefined) updates.duration = parsedBody.duration.trim();
        if (parsedBody.level !== undefined) updates.level = parsedBody.level.trim();
        if (parsedBody.description !== undefined) updates.description = parsedBody.description.trim();
        if (parsedBody.prerequisites !== undefined) updates.prerequisites = parsedBody.prerequisites.trim();
        if (parsedBody.syllabusSummary !== undefined) updates.syllabusSummary = parsedBody.syllabusSummary.trim();
        if (parsedBody.maxSeats !== undefined) updates.maxSeats = parseInt(parsedBody.maxSeats, 10) || existing.maxSeats;
        if (parsedBody.curriculumCode !== undefined) updates.curriculumCode = parsedBody.curriculumCode.trim();
        if (parsedBody.isActive !== undefined) updates.isActive = Boolean(parsedBody.isActive);
        if (parsedBody.linkedServiceId !== undefined) updates.linkedServiceId = parsedBody.linkedServiceId;
        if (parsedBody.linkedServiceTitle !== undefined) updates.linkedServiceTitle = parsedBody.linkedServiceTitle;
        if (Array.isArray(parsedBody.prerequisiteCourseIds)) {
          updates.prerequisiteCourseIds = parsedBody.prerequisiteCourseIds.map(Number).filter((id) => id !== courseId);
        }
        if (Array.isArray(parsedBody.nextCourseIds)) {
          updates.nextCourseIds = parsedBody.nextCourseIds.map(Number).filter((id) => id !== courseId);
        }
        if (Array.isArray(parsedBody.modules)) {
          updates.modules = parsedBody.modules;
        }
        const updated = db.updateCourse(courseId, updates);
        return sendJson(req, res, 200, true, `Course "${updated.title}" updated`, enrichCourse(updated));
      }

      if (pathname.startsWith('/api/v1/admin/internships/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const courseId = parseInt(pathname.split('/').pop(), 10);
        const existing = db.getCourseById(courseId);
        if (!existing) {
          return sendJson(req, res, 404, false, 'Course track not found.');
        }
        if (db.countEnrollmentsByCourse(courseId) > 0) {
          return sendJson(req, res, 400, false, 'Cannot delete course track while students are actively enrolled.');
        }
        db.deleteCourse(courseId);
        db.recordAudit('COURSE_DELETED', currentUser.email, currentUser.role, getClientIp(req), `Course #${courseId}`);
        return sendJson(req, res, 200, true, `Course track #${courseId} deleted`);
      }

      // 5B. COLLEGE MOUS CRUD
      if (pathname === '/api/v1/admin/mous' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'All institutional MOUs retrieved', db.listMous());
      }

      if (pathname === '/api/v1/admin/mous' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        if (!parsedBody.collegeName || !parsedBody.contactPerson) {
          return sendJson(req, res, 400, false, 'College name and contact person are required.');
        }
        const newMou = db.createMou({
          collegeName: parsedBody.collegeName.trim(),
          collegeCode: (parsedBody.collegeCode || '').trim(),
          contactPerson: parsedBody.contactPerson.trim(),
          contactEmail: (parsedBody.contactEmail || '').trim(),
          mouSignDate: parsedBody.mouSignDate,
          validUntil: parsedBody.validUntil,
          activeInternsCount: parsedBody.activeInternsCount,
          mouDocumentUrl: parsedBody.mouDocumentUrl
        });
        db.recordAudit('MOU_CREATED', currentUser.email, currentUser.role, getClientIp(req), newMou.collegeName);
        return sendJson(req, res, 200, true, `Institutional MOU created for ${newMou.collegeName}`, newMou);
      }

      if (pathname.startsWith('/api/v1/admin/mous/') && req.method === 'PUT') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const mouId = parseInt(pathname.split('/').pop(), 10);
        const existing = db.getMouById(mouId);
        if (!existing) {
          return sendJson(req, res, 404, false, 'MOU record not found.');
        }
        const updates = {};
        if (parsedBody.collegeName !== undefined) updates.collegeName = parsedBody.collegeName.trim();
        if (parsedBody.collegeCode !== undefined) updates.collegeCode = parsedBody.collegeCode.trim();
        if (parsedBody.contactPerson !== undefined) updates.contactPerson = parsedBody.contactPerson.trim();
        if (parsedBody.contactEmail !== undefined) updates.contactEmail = parsedBody.contactEmail.trim();
        if (parsedBody.mouSignDate !== undefined) updates.mouSignDate = parsedBody.mouSignDate;
        if (parsedBody.validUntil !== undefined) updates.validUntil = parsedBody.validUntil;
        if (parsedBody.activeInternsCount !== undefined) updates.activeInternsCount = parseInt(parsedBody.activeInternsCount, 10) || 0;
        const updated = db.updateMou(mouId, updates);
        return sendJson(req, res, 200, true, `Institutional MOU #${mouId} updated`, updated);
      }

      if (pathname.startsWith('/api/v1/admin/mous/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const mouId = parseInt(pathname.split('/').pop(), 10);
        if (!db.deleteMou(mouId)) {
          return sendJson(req, res, 404, false, 'MOU record not found.');
        }
        return sendJson(req, res, 200, true, `Institutional MOU #${mouId} deleted`);
      }

      // 5C. USERS & ROLE ACCESS CRUD
      if (pathname === '/api/v1/admin/users' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'User registry retrieved', db.listUsers().map(sanitizeUser));
      }

      if (pathname === '/api/v1/admin/users' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const name = (parsedBody.name || '').trim();
        const email = (parsedBody.email || '').trim().toLowerCase();
        const password = parsedBody.password || '';
        const role = (parsedBody.role || '').trim().toUpperCase();
        const allowedRoleList = ['ROLE_ADMIN', 'ROLE_EVALUATOR', 'ROLE_STUDENT'];

        if (!name || !email || !email.includes('@') || password.length < 8 || !allowedRoleList.includes(role)) {
          return sendJson(req, res, 400, false, 'Valid name, email, 8+ char password, and valid role are required.');
        }
        if (db.getUserByEmail(email)) {
          return sendJson(req, res, 400, false, 'An account with this email already exists.');
        }

        const created = db.createUser({
          name,
          email,
          passwordHash: db.hashPassword(password),
          role,
          status: 'ACTIVE',
          phone: (parsedBody.phone || '').trim(),
          organizationOrCollege: (parsedBody.organizationOrCollege || 'DIGIFOX NEO TECHNOLOGIES').trim(),
          enrollmentNumber: (parsedBody.enrollmentNumber || `USR-DFX-${Date.now().toString().slice(-4)}`).trim()
        });
        db.recordAudit('USER_PROVISIONED', currentUser.email, currentUser.role, getClientIp(req), `${created.email} (${role})`);
        return sendJson(req, res, 200, true, `Authorized ${role} account created for ${email}`, sanitizeUser(created));
      }

      if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/status') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const targetId = parseInt(parts[parts.length - 2], 10);
        const targetUser = db.getUserById(targetId);
        if (!targetUser) {
          return sendJson(req, res, 404, false, 'User account not found.');
        }
        if (targetUser.id === currentUser.id) {
          return sendJson(req, res, 400, false, 'Administrators cannot suspend their own active session.');
        }
        const nextStatus = (parsedBody.status || '').toUpperCase();
        if (!['ACTIVE', 'SUSPENDED'].includes(nextStatus)) {
          return sendJson(req, res, 400, false, 'Status must be ACTIVE or SUSPENDED.');
        }
        const updated = db.updateUserStatus(targetId, nextStatus);
        db.recordAudit('USER_STATUS_CHANGED', currentUser.email, currentUser.role, getClientIp(req), `User #${targetId} -> ${nextStatus}`);
        return sendJson(req, res, 200, true, `User #${targetId} status updated to ${nextStatus}`, sanitizeUser(updated));
      }

      if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/role') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const targetId = parseInt(parts[parts.length - 2], 10);
        const targetUser = db.getUserById(targetId);
        if (!targetUser) {
          return sendJson(req, res, 404, false, 'User account not found.');
        }
        if (targetUser.id === currentUser.id) {
          return sendJson(req, res, 400, false, 'Administrators cannot reassign their own active role.');
        }
        const nextRole = (parsedBody.role || '').toUpperCase();
        if (!['ROLE_ADMIN', 'ROLE_EVALUATOR', 'ROLE_STUDENT'].includes(nextRole)) {
          return sendJson(req, res, 400, false, 'Role must be ROLE_ADMIN, ROLE_EVALUATOR, or ROLE_STUDENT.');
        }
        const updated = db.updateUserRole(targetId, nextRole);
        db.recordAudit('USER_ROLE_CHANGED', currentUser.email, currentUser.role, getClientIp(req), `User #${targetId} -> ${nextRole}`);
        return sendJson(req, res, 200, true, `User #${targetId} reassigned to ${nextRole}`, sanitizeUser(updated));
      }

      if (pathname.startsWith('/api/v1/admin/users/') && !pathname.endsWith('/status') && !pathname.endsWith('/role') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const targetId = parseInt(pathname.split('/').pop(), 10);
        if (targetId === currentUser.id) {
          return sendJson(req, res, 400, false, 'Administrators cannot delete their own active account.');
        }
        if (!db.deleteUser(targetId)) {
          return sendJson(req, res, 404, false, 'User account not found.');
        }
        db.recordAudit('USER_DELETED', currentUser.email, currentUser.role, getClientIp(req), `User #${targetId}`);
        return sendJson(req, res, 200, true, `User account #${targetId} removed`);
      }

      // 5D. ADMIN ENROLLMENTS, LOG REVIEW & CERTIFICATES CRUD
      if (pathname === '/api/v1/admin/enrollments' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        const allCourses = db.listCourses();
        const hydrated = db.listEnrollmentRows().map((r) => hydrateEnrollment(r, allCourses));
        return sendJson(req, res, 200, true, 'All enrollments retrieved', hydrated);
      }

      if (pathname === '/api/v1/admin/logs/pending' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const pending = db.listPendingLogs().map((l) => {
          const rawEnr = db.getEnrollmentRawById(l.enrollmentId);
          const student = rawEnr ? db.getUserById(rawEnr.user_id) : null;
          const course = rawEnr ? db.getCourseById(rawEnr.internship_id) : null;
          return {
            ...l,
            studentName: student?.name || 'Registered Student',
            internship: course?.title || 'Technical Track',
            gitCommit: l.gitCommitOrPrLink
          };
        });
        return sendJson(req, res, 200, true, 'Pending logs retrieved', pending);
      }

      if (pathname.startsWith('/api/v1/admin/logs/') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const action = parts.pop();
        const logId = parseInt(parts.pop(), 10);
        const existingLog = db.getDailyLogById(logId);
        if (!existingLog) {
          return sendJson(req, res, 404, false, 'Work log not found');
        }
        let nextStatus = existingLog.approvalStatus;
        let feedback = existingLog.mentorFeedback;
        if (action === 'approve') {
          nextStatus = 'APPROVED';
          feedback = parsedBody.feedback || 'Verified & approved by Technical Mentor';
        } else if (action === 'reject') {
          nextStatus = 'REJECTED';
          feedback = parsedBody.feedback || 'Revision requested by Mentor';
        } else {
          return sendJson(req, res, 400, false, 'Unsupported log review action.');
        }

        const updatedLog = db.reviewDailyLog(logId, nextStatus, feedback);
        db.recalculateAttendance(updatedLog.enrollmentId);
        db.recordAudit(`LOG_${nextStatus}`, currentUser.email, currentUser.role, getClientIp(req), `Log #${logId}`);
        return sendJson(req, res, 200, true, `Work log #${logId} ${updatedLog.approvalStatus.toLowerCase()}`, updatedLog);
      }

      if (pathname === '/api/v1/admin/certificates' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Issued certificates retrieved', db.listCertificates());
      }
<<<<<<< HEAD
=======
      recordAudit(action === 'approve' ? 'LOG_APPROVED' : 'LOG_REJECTED', currentUser, `Work log #${logId} (${log.approvalStatus})`, req);
      return sendJson(req, res, 200, true, `Work log #${logId} ${log.approvalStatus.toLowerCase()}`, log);
    }
>>>>>>> 4414ca5 (Updated project changes)

      if (pathname.startsWith('/api/v1/certificates/admin/issue/') && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (!rawEnr) {
          return sendJson(req, res, 404, false, `Enrollment #${enrollmentId} not found. Student must enroll first.`);
        }
        const enr = hydrateEnrollment(rawEnr);
        const certCount = db.listCertificates().length;
        const certId = `DFX-2026-CERT-${1000 + certCount + 1}`;
        const issueDate = new Date().toISOString().split('T')[0];
        const projectTitle = (parsedBody.projectTitle || 'Enterprise Full Stack Architecture').trim();
        const approvedHours = db
          .listLogsByEnrollment(enrollmentId)
          .filter((l) => l.approvalStatus === 'APPROVED')
          .reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
        const rawHash = `${certId}:${enr.user?.email}:${issueDate}:${projectTitle}`;
        const sha256 = crypto.createHash('sha256').update(rawHash).digest('hex');

        const newCert = db.createCertificate({
          enrollmentId,
          certificateId: certId,
          uniqueHash: sha256,
          studentName: enr.user?.name || 'Student Intern',
          collegeOrOrganization: enr.user?.organizationOrCollege || 'Engineering College',
          internshipTitle: enr.internship?.title || 'Enterprise Software Engineering',
          technologyDomain: enr.internship?.technology || 'Full Stack',
          duration: enr.internship?.duration || '16 Weeks',
          startDate: enr.startDate,
          completionDate: issueDate,
          totalHoursCompleted: approvedHours,
          gradeOrEvaluation: parsedBody.grade || 'Distinction (A+)',
          projectTitle,
          issueDate
        });
        db.markEnrollmentCompleted(enrollmentId, issueDate, certId);
        db.recordAudit('CERTIFICATE_ISSUED', currentUser.email, currentUser.role, getClientIp(req), `${certId} -> Enrollment #${enrollmentId}`);
        return sendJson(req, res, 200, true, 'Certificate issued and published to verifiable ledger', newCert);
      }

<<<<<<< HEAD
      if (pathname.startsWith('/api/v1/admin/certificates/') && pathname.endsWith('/revoke') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
=======
      const newCert = {
        id: certificates.length + 1,
        enrollmentId,
        certificateId: certId,
        uniqueHash: sha256,
        studentName: enrollment.user?.name || 'Student Intern',
        collegeOrOrganization: enrollment.user?.organizationOrCollege || 'Engineering College',
        internshipTitle: enrollment.internship?.title || 'Enterprise Software Engineering',
        technologyDomain: enrollment.internship?.technology || 'Full Stack',
        duration: enrollment.internship?.duration || '16 Weeks',
        startDate: enrollment.startDate,
        completionDate: issueDate,
        totalHoursCompleted: approvedHours,
        gradeOrEvaluation: parsedBody.grade || 'Distinction (A+)',
        projectTitle,
        issueDate,
        isRevoked: false,
        authorizedSignatory: 'Leadership & Technical Mentors, DIGIFOX NEO TECHNOLOGIES',
        corporatePartnerReg: 'UDYAM-KR-03-0189421',
        corporatePartnerCin: 'UDYAM-KR-03-0189421'
      };
      certificates.push(newCert);
      enrollment.status = 'COMPLETED';
      enrollment.endDate = issueDate;
      enrollment.certificateId = certId;
      recordAudit('CERTIFICATE_ISSUED', currentUser, `Issued ${certId} for enrollment #${enrollmentId}`, req);
      void sendCertificateIssuedEmail(newCert, enrollment.user?.email);
      return sendJson(req, res, 200, true, 'Certificate issued and published to verifiable ledger', newCert);
    }
>>>>>>> 4414ca5 (Updated project changes)

        const parts = pathname.split('/');
        const certIdNum = parseInt(parts[parts.length - 2], 10);
        const updatedCert = db.toggleCertificateRevocation(certIdNum);
        if (!updatedCert) {
          return sendJson(req, res, 404, false, 'Certificate record not found.');
        }
        db.recordAudit(
          updatedCert.isRevoked ? 'CERTIFICATE_REVOKED' : 'CERTIFICATE_REINSTATED',
          currentUser.email,
          currentUser.role,
          getClientIp(req),
          updatedCert.certificateId
        );
        return sendJson(
          req,
          res,
          200,
          true,
          `Certificate ${updatedCert.certificateId} ${updatedCert.isRevoked ? 'revoked' : 'reinstated'}`,
          updatedCert
        );
      }
<<<<<<< HEAD

      // 5E. SERVICE ENQUIRIES CRM & AUDIT LOGS
      if (pathname === '/api/v1/admin/enquiries' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Service enquiries retrieved', db.listEnquiries());
      }

      if (pathname.startsWith('/api/v1/admin/enquiries/') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const enquiryId = parseInt(pathname.split('/').pop(), 10);
        const existing = db.getEnquiryById(enquiryId);
        if (!existing) {
          return sendJson(req, res, 404, false, 'Service enquiry not found.');
        }
        const allowedStatuses = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED'];
        const nextStatus = parsedBody.status ? String(parsedBody.status).toUpperCase() : undefined;
        if (nextStatus && !allowedStatuses.includes(nextStatus)) {
          return sendJson(req, res, 400, false, `Status must be one of: ${allowedStatuses.join(', ')}`);
        }
        const updated = db.updateEnquiry(enquiryId, {
          status: nextStatus,
          adminNotes: parsedBody.adminNotes !== undefined ? String(parsedBody.adminNotes).trim() : undefined,
          assignedToUserId: parsedBody.assignedToUserId !== undefined ? parsedBody.assignedToUserId : currentUser.id
        });
        db.recordAudit('ENQUIRY_UPDATED', currentUser.email, currentUser.role, getClientIp(req), `${updated.referenceId} -> ${updated.status}`);
        return sendJson(req, res, 200, true, `Enquiry ${updated.referenceId} updated`, updated);
      }

      if (pathname.startsWith('/api/v1/admin/enquiries/') && req.method === 'DELETE') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const enquiryId = parseInt(pathname.split('/').pop(), 10);
        if (!db.deleteEnquiry(enquiryId)) {
          return sendJson(req, res, 404, false, 'Service enquiry not found.');
        }
        return sendJson(req, res, 200, true, `Enquiry #${enquiryId} removed`);
      }

      if (pathname === '/api/v1/admin/enquiries/notifications' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Enquiry email notifications retrieved', db.listEnquiryNotifications());
      }

      if (pathname === '/api/v1/admin/audit-logs' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN', 'ROLE_EVALUATOR']);
        if (!currentUser) return;
        const limit = Math.min(Math.max(parseInt(parsedUrl.query?.limit, 10) || 100, 1), 500);
        return sendJson(req, res, 200, true, 'Audit logs retrieved', db.listAuditLogs(limit));
      }

      // =======================================================================
      // 6. GRIEVANCES (AUTHENTICATED SUBMIT / SELF TRACK / ADMIN RESOLVE)
      // =======================================================================
      if (pathname === '/api/v1/grievances/submit' && req.method === 'POST') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;

        if (!parsedBody.category || !parsedBody.subject || !parsedBody.description) {
          return sendJson(req, res, 400, false, 'Category, subject, and description are required.');
        }

        const createdTicket = db.createGrievance({
          userId: currentUser.id,
          requesterEmail: currentUser.email,
          studentName: currentUser.name,
          category: parsedBody.category,
          subject: parsedBody.subject.trim(),
          description: parsedBody.description.trim(),
          priority: 'MEDIUM',
          status: 'SUBMITTED',
          assignedDesk: 'Academic & Grievance Redressal Cell',
          slaHours: 0,
          slaDueAt: null
        });

        const notification = await dispatchRegisteredTicketEmail({
          db,
          ticket: createdTicket,
          eventType: 'TICKET_CREATED'
        });

        const finalTicket = db.updateGrievanceNotificationStatus(
          createdTicket.id,
          notification?.deliveryStatus || 'OUTBOX_RECORDED_REGISTERED_EMAIL'
        );

        db.recordAudit(
          'GRIEVANCE_SUBMITTED',
          currentUser.email,
          currentUser.role,
          getClientIp(req),
          `${finalTicket.ticketCode} -> ${currentUser.email}`
        );

        return sendJson(
          req,
          res,
          200,
          true,
          `Grievance ticket ${finalTicket.ticketCode} logged under ${currentUser.email}.`,
          {
            ...finalTicket,
            latestNotification: notification
          }
        );
      }

      if (pathname === '/api/v1/grievances/my-tickets' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const tickets = currentUser.role === 'ROLE_ADMIN'
          ? db.listGrievances()
          : db.listGrievances(currentUser.id);
        return sendJson(req, res, 200, true, 'Tickets retrieved', tickets);
      }

      if (pathname.startsWith('/api/v1/grievances/') && pathname.endsWith('/notifications') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
        const parts = pathname.split('/');
        const ticketId = parseInt(parts[parts.length - 2], 10);
        const ticket = db.getGrievanceById(ticketId);
        if (!ticket) {
          return sendJson(req, res, 404, false, 'Ticket not found');
        }
        if (currentUser.role !== 'ROLE_ADMIN' && ticket.userId !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot inspect another user’s ticket notifications.');
        }
        return sendJson(req, res, 200, true, 'Registered email notification logs retrieved', db.listTicketNotifications(ticketId));
      }

      if (pathname === '/api/v1/grievances/admin/all' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'All tickets retrieved (priority-ordered)', db.listGrievances());
      }

      if (
        ((pathname.startsWith('/api/v1/grievances/admin/') && pathname.endsWith('/resolve')) ||
         pathname.startsWith('/api/v1/grievances/admin/resolve/')) &&
        req.method === 'PATCH'
      ) {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

        const parts = pathname.split('/');
        const ticketId = pathname.endsWith('/resolve')
          ? parseInt(parts[parts.length - 2], 10)
          : parseInt(parts[parts.length - 1], 10);

        const existingTicket = db.getGrievanceById(ticketId);
        if (!existingTicket) {
          return sendJson(req, res, 404, false, 'Grievance ticket not found');
        }
        const allowedStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'RESOLVED', 'REJECTED'];
        const requestedStatus = String(parsedBody.status || parsedUrl.query?.status || 'RESOLVED').trim().toUpperCase();
        if (!allowedStatuses.includes(requestedStatus)) {
          return sendJson(req, res, 400, false, `Invalid ticket status. Allowed: ${allowedStatuses.join(', ')}`);
        }
        const responseText =
          parsedBody.adminResponse ||
          parsedUrl.query?.resolutionNotes ||
          'Reviewed and resolved by Grievance Officer.';
        const updatedTicket = db.resolveGrievance(ticketId, requestedStatus, responseText);

        // Dispatch update notification strictly to the ticket owner's registered email
        const recipientFallback = db.getUserById(updatedTicket.userId)?.email || '';
        if (!updatedTicket.requesterEmail && recipientFallback) {
          updatedTicket.requesterEmail = recipientFallback;
        }
        const notification = await dispatchRegisteredTicketEmail({
          db,
          ticket: updatedTicket,
          eventType: `TICKET_${requestedStatus}`
        });
        const finalTicket = db.updateGrievanceNotificationStatus(
          updatedTicket.id,
          notification?.deliveryStatus || 'OUTBOX_RECORDED_REGISTERED_EMAIL'
        );

        db.recordAudit(
          'GRIEVANCE_STATUS_UPDATED',
          currentUser.email,
          currentUser.role,
          getClientIp(req),
          `${finalTicket.ticketCode} -> ${requestedStatus} (Notified ${finalTicket.requesterEmail})`
        );
        return sendJson(
          req,
          res,
          200,
          true,
          `Ticket ${finalTicket.ticketCode} marked ${requestedStatus}. Update dispatched to ${finalTicket.requesterEmail}.`,
          {
            ...finalTicket,
            latestNotification: notification
          }
        );
      }

      sendJson(req, res, 404, false, `Endpoint ${pathname} not found`);
    } catch (err) {
      console.error('[BACKEND INTERNAL ERROR]', err);
      sendJson(req, res, 500, false, 'Internal server error processing request.');
    }
=======
      cert.isRevoked = !cert.isRevoked;
      recordAudit('CERTIFICATE_STATUS_TOGGLED', currentUser, `${cert.certificateId} -> ${cert.isRevoked ? 'REVOKED' : 'VALID'}`, req);
      return sendJson(req, res, 200, true, `Certificate ${cert.certificateId} ${cert.isRevoked ? 'revoked' : 'reinstated'}`, cert);
    }

    // =========================================================================
    // 6. GRIEVANCES (AUTHENTICATED SUBMIT / SELF TRACK / ADMIN RESOLVE)
    // =========================================================================
    if (pathname === '/api/v1/grievances/submit' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const maxGId = grievances.reduce((max, g) => Math.max(max, g.id || 100), 100);
      const newGrievance = {
        id: maxGId + 1,
        userId: currentUser.id,
        studentName: currentUser.name,
        category: parsedBody.category,
        subject: parsedBody.subject,
        description: parsedBody.description,
        priority: parsedBody.priority || 'MEDIUM',
        status: 'SUBMITTED',
        adminResponse: null,
        createdAt: new Date().toISOString()
      };
      grievances.push(newGrievance);
      void sendGrievanceNotification(newGrievance, currentUser.email);
      return sendJson(req, res, 200, true, `Grievance ticket created with ID: #${newGrievance.id}`, newGrievance);
    }

    if (pathname === '/api/v1/grievances/my-tickets' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;
      const mine = currentUser.role === 'ROLE_ADMIN'
        ? grievances
        : grievances.filter(g => g.userId === currentUser.id);
      return sendJson(req, res, 200, true, 'Tickets retrieved', mine);
    }

    if (pathname === '/api/v1/grievances/admin/all' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'All tickets retrieved', grievances);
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
      return sendJson(req, res, 200, true, 'Commercial service enquiries retrieved', serviceEnquiries);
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
      const validStages = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED'];
      if (!validStages.includes(nextStage)) {
        return sendJson(req, res, 400, false, `Invalid pipeline status. Allowed: ${validStages.join(', ')}`);
      }
      enquiry.pipelineStatus = nextStage;
      if (parsedBody.adminNotes !== undefined) {
        enquiry.adminNotes = String(parsedBody.adminNotes).trim();
      }
      enquiry.updatedAt = new Date().toISOString();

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
            : `Enquiry ${enquiry.referenceId} updated (${nextStage}), but email reply failed: ${mailRes.error}`, {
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
      return sendJson(req, res, 200, true, 'Audit logs retrieved', auditLogs);
    }

    // =========================================================================
    // 7. ADMIN SMTP HEALTH & TEST EMAIL
    // =========================================================================
    if (pathname === '/api/v1/admin/smtp/status' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      verifySmtpConnection().then(status => {
        sendJson(req, res, status.ok ? 200 : 502, status.ok, status.ok ? 'SMTP connection verified' : 'SMTP verification failed', status);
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
        sendJson(req, res, result.sent ? 200 : 500, result.sent, result.sent ? `Test email sent to ${recipient}` : `SMTP error: ${result.error}`, result);
      });
      return;
    }

    sendJson(req, res, 404, false, `Endpoint ${pathname} not found`);
>>>>>>> 4414ca5 (Updated project changes)
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\x1b[31m[BACKEND ERROR] Port ${PORT} is already in use by another running service.\x1b[0m`);
    console.error(`\x1b[33mTo release port ${PORT}, terminate existing node/java processes or run: Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\x1b[0m`);
  } else {
    console.error(`[BACKEND ERROR]`, err.message);
  }
  process.exit(1);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`==================================================================`);
    console.log(`  DIGIFOX NEO TECHNOLOGIES - PERSISTENT API GATEWAY ON PORT ${PORT} `);
    console.log(`  SQLite Database: ${db.dbPath}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/v1/health`);
    console.log(`==================================================================`);
  });
}

module.exports = { server, db };
