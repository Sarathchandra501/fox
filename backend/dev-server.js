// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - PERSISTENT REST API SERVER (PORT 8080)
// RBAC-enforced backend powered by SQLite (node:sqlite) with audit logging,
// rate limiting, strict CORS allowlisting, and full role CRUD parity.
// ==============================================================================

const http = require('http');
const url = require('url');
const crypto = require('crypto');
const { createDatabase } = require('./db');
const { REGISTERED_ENQUIRY_EMAIL, dispatchRegisteredTicketEmail, dispatchServiceEnquiryEmail } = require('./mailer');

const PORT = parseInt(process.env.PORT, 10) || 8080;
const DEV_JWT_SECRET = process.env.JWT_SECRET || 'digifox-dev-hmac-secret-2026';
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB JSON payload cap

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

function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').toString().split(',')[0].trim();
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

      if (pathname === '/api/v1/auth/me' && req.method === 'GET') {
        const currentUser = requireAuth(req, res);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Authenticated user profile', sanitizeUser(currentUser));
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

        const internshipId = parseInt(parsedBody.internshipId, 10);
        const course = db.getCourseById(internshipId);
        if (!course || !course.isActive) {
          return sendJson(req, res, 404, false, 'Selected internship course track not found or inactive.');
        }

        const existingRaw = db.getEnrollmentByUserAndCourse(currentUser.id, internshipId);
        if (existingRaw) {
          return sendJson(req, res, 200, true, 'Already enrolled in this internship track', hydrateEnrollment(existingRaw));
        }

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
      }

      if (pathname.startsWith('/api/v1/student/overview/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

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

      if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_STUDENT', 'ROLE_ADMIN']);
        if (!currentUser) return;

        const enrollmentId = parseInt(pathname.split('/').pop(), 10);
        const rawEnr = db.getEnrollmentRawById(enrollmentId);
        if (rawEnr && currentUser.role === 'ROLE_STUDENT' && rawEnr.user_id !== currentUser.id) {
          return sendJson(req, res, 403, false, 'Access denied: Cannot access another student’s work logs.');
        }
        return sendJson(req, res, 200, true, 'Logs retrieved', db.listLogsByEnrollment(enrollmentId));
      }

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

      if (pathname === '/api/v1/evaluator/remarks' && req.method === 'GET') {
        const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
        if (!currentUser) return;
        return sendJson(req, res, 200, true, 'Evaluation remarks retrieved', db.listRemarks());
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

      if (pathname.startsWith('/api/v1/admin/certificates/') && pathname.endsWith('/revoke') && req.method === 'PATCH') {
        const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
        if (!currentUser) return;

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
