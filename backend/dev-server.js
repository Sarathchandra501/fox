// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - EMBEDDED BACKEND REST API SERVER (PORT 8080)
// High-fidelity RBAC-enforced engine supporting full role-based CRUD &
// interconnected course pathways across Student, Evaluator, and Admin roles.
// ==============================================================================

const http = require('http');
const url = require('url');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = process.env.PORT || 8080;
const DEV_JWT_SECRET = process.env.JWT_SECRET || 'digifox-dev-hmac-secret-2026';
const REGISTERED_USERS_FILE = path.join(os.tmpdir(), 'digifox-neo-registered-users.json');

function hashPassword(plainText) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainText, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(plainText, storedHash) {
  if (!plainText || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(plainText, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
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
    if (sig !== expectedSig) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    const liveUser = users.find(u => u.id === decoded.id && u.email.toLowerCase() === (decoded.email || '').toLowerCase());
    return liveUser || null;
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

const ADMIN_BOOTSTRAP_PASS = process.env.DIGIFOX_ADMIN_PASSWORD || 'Digifox@2026';
const EVALUATOR_BOOTSTRAP_PASS = process.env.DIGIFOX_EVALUATOR_PASSWORD || 'Digifox@2026';

const SEED_USERS = [
  {
    id: 1,
    name: 'Digifox Director & Admin',
    email: 'admin@digifoxneo.com',
    passwordHash: hashPassword(ADMIN_BOOTSTRAP_PASS),
    role: 'ROLE_ADMIN',
    status: 'ACTIVE',
    phone: '+91 9876543210',
    organizationOrCollege: 'DIGIFOX NEO TECHNOLOGIES',
    enrollmentNumber: 'EMP-DFX-001'
  },
  {
    id: 2,
    name: 'Dr. R. K. Sharma (Institutional Evaluator)',
    email: 'evaluator@digifoxneo.com',
    passwordHash: hashPassword(EVALUATOR_BOOTSTRAP_PASS),
    role: 'ROLE_EVALUATOR',
    status: 'ACTIVE',
    phone: '+91 9123456789',
    organizationOrCollege: 'Academic Evaluation Cell',
    enrollmentNumber: 'EVAL-DFX-784'
  }
];

function loadUsers() {
  try {
    if (fs.existsSync(REGISTERED_USERS_FILE)) {
      const saved = JSON.parse(fs.readFileSync(REGISTERED_USERS_FILE, 'utf8'));
      if (Array.isArray(saved)) {
        const merged = [...SEED_USERS];
        saved.forEach(u => {
          if (u && u.email && !merged.some(s => s.email.toLowerCase() === u.email.toLowerCase())) {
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
    const customOnly = allUsers.filter(u => !SEED_USERS.some(s => s.email.toLowerCase() === u.email.toLowerCase()));
    fs.writeFileSync(REGISTERED_USERS_FILE, JSON.stringify(customOnly, null, 2));
  } catch (e) { }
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
    linkedServiceTitle: 'Branding, UI/UX & Corporate Identity',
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
}

function getCorsHeaders(req) {
  const origin = req.headers.origin || 'http://localhost:5173';
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': origin,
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

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, getCorsHeaders(req));
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    let parsedBody = {};
    if (body) {
      try { parsedBody = JSON.parse(body); } catch (e) { }
    }

    // =========================================================================
    // 1. AUTHENTICATION, ROLE AUTHORIZATION & SELF PROFILE
    // =========================================================================
    if (pathname === '/api/v1/auth/login' && req.method === 'POST') {
      const email = (parsedBody.email || '').trim().toLowerCase();
      const password = parsedBody.password || '';
      const expectedRole = (parsedBody.expectedRole || '').trim().toUpperCase();

      if (!email || !password) {
        return sendJson(req, res, 400, false, 'Email and password are required.');
      }

      const user = users.find(u => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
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
      if (parsedBody.name && parsedBody.name.trim().length >= 2) {
        currentUser.name = parsedBody.name.trim();
      }
      if (parsedBody.phone !== undefined) {
        currentUser.phone = String(parsedBody.phone).trim();
      }
      if (parsedBody.organizationOrCollege !== undefined) {
        currentUser.organizationOrCollege = String(parsedBody.organizationOrCollege).trim();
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

    if (pathname === '/api/v1/auth/register/student' && req.method === 'POST') {
      const email = (parsedBody.email || '').trim();
      const name = (parsedBody.name || '').trim();
      const passwordRaw = parsedBody.passwordHash || '';
      if (!name || !email || !passwordRaw || passwordRaw.length < 8) {
        return sendJson(req, res, 400, false, 'Valid full name, email, and minimum 8-character password are required.');
      }
      const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
      if (exists) {
        return sendJson(req, res, 400, false, 'An account with this email is already registered.');
      }
      const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
      const newUser = {
        id: maxId + 1,
        name,
        email,
        passwordHash: hashPassword(passwordRaw),
        role: 'ROLE_STUDENT',
        status: 'ACTIVE',
        phone: (parsedBody.phone || '').trim(),
        organizationOrCollege: (parsedBody.organizationOrCollege || '').trim(),
        enrollmentNumber: (parsedBody.enrollmentNumber || '').trim()
      };
      users.push(newUser);
      persistCustomUsers(users);
      return sendJson(req, res, 200, true, 'Intern registration completed successfully', newUser.email);
    }

    // =========================================================================
    // 2. PUBLIC CATALOG, INTERCONNECTIONS & SERVICES
    // =========================================================================
    if (pathname === '/api/v1/internships/catalog' && req.method === 'GET') {
      const activeCourses = internships.filter(c => c.isActive !== false).map(enrichCourse);
      return sendJson(req, res, 200, true, 'Active programs & interconnections fetched', activeCourses);
    }

    if (pathname.startsWith('/api/v1/certificates/verify/') && req.method === 'GET') {
      const query = decodeURIComponent(pathname.replace('/api/v1/certificates/verify/', ''));
      const cert = certificates.find(c =>
        c.certificateId.toLowerCase() === query.toLowerCase() ||
        c.uniqueHash.toLowerCase() === query.toLowerCase()
      );
      if (cert) {
        return sendJson(req, res, 200, true, 'Certificate authenticity verified from DIGIFOX database', {
          ...cert,
          verified: !cert.isRevoked
        });
      } else {
        return sendJson(req, res, 404, false, `No verifiable certificate record found for: ${query}`);
      }
    }

    if (pathname === '/api/v1/partnerships/mous' && req.method === 'GET') {
      return sendJson(req, res, 200, true, 'Institutional MOUs retrieved', collegeMous);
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
      return sendJson(req, res, 200, true, 'Services retrieved', [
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
          title: 'Branding, UI/UX & Corporate Identity',
          category: 'Creative Direction',
          tagline: 'Comprehensive visual systems, design tokens, human-centered UI/UX, and brand guidelines.',
          technologies: ['Figma Design Systems', 'Adobe CC', 'Tailwind CSS', 'Design Tokens'],
          features: [
            'Design System architecture and reusable component libraries',
            'Human-centered UI/UX design with WCAG 2.1 AA accessibility compliance',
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
        createdAt: new Date().toISOString()
      };
      serviceEnquiries.push(enquiry);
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
      const totalHours = approvedLogs.reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
      return sendJson(req, res, 200, true, 'Overview retrieved', {
        enrollment,
        totalHoursApproved: totalHours,
        totalLogsSubmitted: enrollmentLogs.length,
        approvedLogsCount: approvedLogs.length,
        attendancePercentage: enrollment.attendancePercentage || 0.0,
        status: enrollment.status || 'NOT_ENROLLED'
      });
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
      }

      const maxLogId = dailyLogs.reduce((max, l) => Math.max(max, l.id || 0), 0);
      const newLog = {
        id: maxLogId + 1,
        enrollmentId,
        logDate: parsedBody.logDate,
        taskDescription: parsedBody.taskDescription,
        learningOutcomes: parsedBody.learningOutcomes,
        hoursLogged: parseFloat(parsedBody.hoursLogged) || 8.0,
        approvalStatus: 'PENDING',
        mentorFeedback: 'Under review by Technical Lead',
        gitCommitOrPrLink: parsedBody.gitCommitOrPrLink
      };
      dailyLogs.unshift(newLog);
      return sendJson(req, res, 200, true, 'Daily log submitted for mentor verification', newLog);
    }

    if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'PUT') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
      if (!currentUser) return;

      const logId = parseInt(pathname.split('/').pop(), 10);
      const log = dailyLogs.find(l => l.id === logId);
      if (!log) {
        return sendJson(req, res, 404, false, 'Daily log not found.');
      }
      const enrollment = enrollments.find(e => e.id === log.enrollmentId && e.user?.id === currentUser.id);
      if (!enrollment) {
        return sendJson(req, res, 403, false, 'Access denied: Cannot edit another student’s log.');
      }
      if (log.approvalStatus === 'APPROVED') {
        return sendJson(req, res, 400, false, 'Approved logs are locked for audit integrity and cannot be modified.');
      }

      log.logDate = parsedBody.logDate || log.logDate;
      log.taskDescription = parsedBody.taskDescription || log.taskDescription;
      log.learningOutcomes = parsedBody.learningOutcomes !== undefined ? parsedBody.learningOutcomes : log.learningOutcomes;
      log.hoursLogged = parsedBody.hoursLogged ? parseFloat(parsedBody.hoursLogged) : log.hoursLogged;
      log.gitCommitOrPrLink = parsedBody.gitCommitOrPrLink !== undefined ? parsedBody.gitCommitOrPrLink : log.gitCommitOrPrLink;
      log.approvalStatus = 'PENDING';
      log.mentorFeedback = 'Revised by intern — pending mentor re-evaluation';

      return sendJson(req, res, 200, true, `Daily log #${logId} updated and resubmitted`, log);
    }

    if (pathname.startsWith('/api/v1/student/logs/') && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_STUDENT']);
      if (!currentUser) return;

      const logId = parseInt(pathname.split('/').pop(), 10);
      const idx = dailyLogs.findIndex(l => l.id === logId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'Daily log not found.');
      }
      const log = dailyLogs[idx];
      const enrollment = enrollments.find(e => e.id === log.enrollmentId && e.user?.id === currentUser.id);
      if (!enrollment) {
        return sendJson(req, res, 403, false, 'Access denied: Cannot delete another student’s log.');
      }
      if (log.approvalStatus === 'APPROVED') {
        return sendJson(req, res, 400, false, 'Approved logs cannot be deleted from the audit ledger.');
      }
      dailyLogs.splice(idx, 1);
      return sendJson(req, res, 200, true, `Daily log #${logId} deleted`);
    }

    // =========================================================================
    // 4. EVALUATOR AUDIT CONSOLE & EVALUATION REMARKS CRUD
    // =========================================================================
    if (pathname === '/api/v1/evaluator/summary' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;

      const studentUsers = users.filter(u => u.role === 'ROLE_STUDENT');
      const activeCount = enrollments.filter(e => e.status === 'IN_PROGRESS').length;
      const completedCount = enrollments.filter(e => e.status === 'COMPLETED').length;
      const total = activeCount + completedCount;
      const compRate = total > 0 ? ((completedCount / total) * 100).toFixed(2) : '0.00';
      return sendJson(req, res, 200, true, 'Audit metrics compiled successfully', {
        totalRegisteredStudents: studentUsers.length,
        activeInternshipsCount: activeCount,
        totalCompletedInternships: completedCount,
        overallCompletionRate: parseFloat(compRate),
        verifiedCertificatesIssued: certificates.filter(c => !c.isRevoked).length,
        totalInstitutionalMous: collegeMous.length,
        pendingGrievances: grievances.filter(g => g.status === 'SUBMITTED').length,
        activeCoursesCount: internships.filter(c => c.isActive !== false).length,
        recentAudits: enrollments.map(e => {
          const totalModules = (e.internship?.modules || []).length;
          const completedModules = (e.completedModuleIds || []).length;
          return {
            enrollmentId: e.id,
            studentName: e.user?.name || 'Registered Student',
            college: e.user?.organizationOrCollege || 'Institution',
            enrollmentNumber: e.user?.enrollmentNumber || '',
            internshipId: e.internship?.id,
            internshipTitle: e.internship?.title || 'Technical Track',
            curriculumCode: e.internship?.curriculumCode || '',
            status: e.status,
            modulesCompleted: completedModules,
            totalModules,
            logsApprovedCount: dailyLogs.filter(l => l.enrollmentId === e.id && l.approvalStatus === 'APPROVED').length,
            totalHoursLogged: dailyLogs.filter(l => l.enrollmentId === e.id && l.approvalStatus === 'APPROVED').reduce((sum, l) => sum + (l.hoursLogged || 0), 0),
            attendancePercentage: e.attendancePercentage || 0.0,
            certificateId: e.certificateId || null
          };
        })
      });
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

    if (pathname === '/api/v1/evaluator/remarks' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'Evaluation remarks retrieved', evaluatorRemarks);
    }

    if (pathname === '/api/v1/evaluator/remarks' && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_EVALUATOR', 'ROLE_ADMIN']);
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
    // 5. ADMIN CONSOLE FULL CRUD (COURSES, INTERCONNECTIONS, USERS, MOUS, CERTS)
    // =========================================================================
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
      const allowedRoleList = ['ROLE_ADMIN', 'ROLE_EVALUATOR', 'ROLE_STUDENT'];

      if (!name || !email || password.length < 8 || !allowedRoleList.includes(role)) {
        return sendJson(req, res, 400, false, 'Valid name, email, 8+ char password, and valid role are required.');
      }
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        return sendJson(req, res, 400, false, 'An account with this email already exists.');
      }

      const maxId = users.reduce((max, u) => Math.max(max, u.id || 0), 0);
      const created = {
        id: maxId + 1,
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        status: 'ACTIVE',
        phone: (parsedBody.phone || '').trim(),
        organizationOrCollege: (parsedBody.organizationOrCollege || 'DIGIFOX NEO TECHNOLOGIES').trim(),
        enrollmentNumber: (parsedBody.enrollmentNumber || `USR-DFX-${maxId + 1}`).trim()
      };
      users.push(created);
      persistCustomUsers(users);
      return sendJson(req, res, 200, true, `Authorized ${role} account created for ${email}`, sanitizeUser(created));
    }

    if (pathname.startsWith('/api/v1/admin/users/') && pathname.endsWith('/status') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const targetId = parseInt(parts[parts.length - 2], 10);
      const targetUser = users.find(u => u.id === targetId);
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
      targetUser.status = nextStatus;
      persistCustomUsers(users);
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
      if (!['ROLE_ADMIN', 'ROLE_EVALUATOR', 'ROLE_STUDENT'].includes(nextRole)) {
        return sendJson(req, res, 400, false, 'Role must be ROLE_ADMIN, ROLE_EVALUATOR, or ROLE_STUDENT.');
      }
      targetUser.role = nextRole;
      persistCustomUsers(users);
      return sendJson(req, res, 200, true, `User #${targetId} reassigned to ${nextRole}`, sanitizeUser(targetUser));
    }

    if (pathname.startsWith('/api/v1/admin/users/') && !pathname.endsWith('/status') && !pathname.endsWith('/role') && req.method === 'DELETE') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const targetId = parseInt(pathname.split('/').pop(), 10);
      if (targetId === currentUser.id) {
        return sendJson(req, res, 400, false, 'Administrators cannot delete their own active account.');
      }
      const idx = users.findIndex(u => u.id === targetId);
      if (idx === -1) {
        return sendJson(req, res, 404, false, 'User account not found.');
      }
      users.splice(idx, 1);
      persistCustomUsers(users);
      return sendJson(req, res, 200, true, `User account #${targetId} removed`);
    }

    // 5D. ADMIN ENROLLMENTS, LOG REVIEW & CERTIFICATES CRUD
    if (pathname === '/api/v1/admin/enrollments' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'All enrollments retrieved', enrollments);
    }

    if (pathname === '/api/v1/admin/logs/pending' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const pending = dailyLogs
        .filter(l => l.approvalStatus === 'PENDING')
        .map(l => {
          const enr = enrollments.find(e => e.id === l.enrollmentId);
          return {
            ...l,
            studentName: enr?.user?.name || 'Registered Student',
            internship: enr?.internship?.title || 'Technical Track',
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
      const log = dailyLogs.find(l => l.id === logId);
      if (!log) {
        return sendJson(req, res, 404, false, 'Work log not found');
      }
      if (action === 'approve') {
        log.approvalStatus = 'APPROVED';
        log.mentorFeedback = parsedBody.feedback || 'Verified & approved by Technical Mentor';
      } else if (action === 'reject') {
        log.approvalStatus = 'REJECTED';
        log.mentorFeedback = parsedBody.feedback || 'Revision requested by Mentor';
      }
      const enr = enrollments.find(e => e.id === log.enrollmentId);
      if (enr) {
        const enrLogs = dailyLogs.filter(l => l.enrollmentId === enr.id);
        const approvedCount = enrLogs.filter(l => l.approvalStatus === 'APPROVED').length;
        enr.attendancePercentage = enrLogs.length > 0 ? parseFloat(((approvedCount / enrLogs.length) * 100).toFixed(2)) : 100.0;
      }
      return sendJson(req, res, 200, true, `Work log #${logId} ${log.approvalStatus.toLowerCase()}`, log);
    }

    if (pathname === '/api/v1/admin/certificates' && req.method === 'GET') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;
      return sendJson(req, res, 200, true, 'Issued certificates retrieved', certificates);
    }

    if (pathname.startsWith('/api/v1/certificates/admin/issue/') && req.method === 'POST') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const enrollmentId = parseInt(pathname.split('/').pop(), 10);
      const enrollment = enrollments.find(e => e.id === enrollmentId);
      if (!enrollment) {
        return sendJson(req, res, 404, false, `Enrollment #${enrollmentId} not found. Student must enroll first.`);
      }
      const certId = `DFX-2026-CERT-${1000 + certificates.length + 1}`;
      const issueDate = new Date().toISOString().split('T')[0];
      const projectTitle = parsedBody.projectTitle || 'Enterprise Full Stack Architecture';
      const approvedHours = dailyLogs
        .filter(l => l.enrollmentId === enrollmentId && l.approvalStatus === 'APPROVED')
        .reduce((sum, l) => sum + (l.hoursLogged || 0), 0);
      const rawHash = `${certId}:${enrollment.user?.email}:${issueDate}:${projectTitle}`;
      const sha256 = crypto.createHash('sha256').update(rawHash).digest('hex');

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
      return sendJson(req, res, 200, true, 'Certificate issued and published to verifiable ledger', newCert);
    }

    if (pathname.startsWith('/api/v1/admin/certificates/') && pathname.endsWith('/revoke') && req.method === 'PATCH') {
      const currentUser = requireAuth(req, res, ['ROLE_ADMIN']);
      if (!currentUser) return;

      const parts = pathname.split('/');
      const certIdNum = parseInt(parts[parts.length - 2], 10);
      const cert = certificates.find(c => c.id === certIdNum);
      if (!cert) {
        return sendJson(req, res, 404, false, 'Certificate record not found.');
      }
      cert.isRevoked = !cert.isRevoked;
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
      return sendJson(req, res, 200, true, `Ticket #${ticketId} resolved`, ticket);
    }

    sendJson(req, res, 404, false, `Endpoint ${pathname} not found`);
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

server.listen(PORT, () => {
  console.log(`==================================================================`);
  console.log(`  DIGIFOX NEO TECHNOLOGIES - API GATEWAY ACTIVE ON PORT ${PORT}    `);
  console.log(`  Health Check: http://localhost:${PORT}/api/v1/company/info       `);
  console.log(`  Certificate Verification Ledger: http://localhost:${PORT}/api/v1/certificates/verify`);
  console.log(`==================================================================`);
});
