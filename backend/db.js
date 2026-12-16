// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - PERSISTENT RELATIONAL DATABASE ENGINE (node:sqlite)
// Mirrors database/schema.sql with zero external runtime dependencies on Node 24+
// ==============================================================================

const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const { promisify } = require('util');
const fs = require('fs');
const os = require('os');
const path = require('path');

const scryptAsync = promisify(crypto.scrypt);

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

async function hashPasswordAsync(plainText) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(plainText, salt, 64)).toString('hex');
  return `${salt}:${derived}`;
}

async function verifyPasswordAsync(plainText, storedHash) {
  if (!plainText || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = await scryptAsync(plainText, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

const DEFAULT_COURSES = [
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

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function createDatabase(dbFilePath) {
  const resolvedPath = dbFilePath || process.env.DIGIFOX_DB_PATH || path.join(__dirname, 'data', 'digifox.sqlite');
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'ROLE_STUDENT',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      phone TEXT DEFAULT '',
      organization_or_college TEXT DEFAULT '',
      enrollment_number TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS internships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      technology TEXT NOT NULL,
      duration TEXT NOT NULL,
      level TEXT DEFAULT 'Intermediate',
      description TEXT NOT NULL,
      prerequisites TEXT DEFAULT '',
      syllabus_summary TEXT DEFAULT '',
      max_seats INTEGER DEFAULT 50,
      curriculum_code TEXT DEFAULT '',
      linked_service_id TEXT DEFAULT 'web-software-dev',
      linked_service_title TEXT DEFAULT 'Website & Software Development',
      prerequisite_course_ids_json TEXT DEFAULT '[]',
      next_course_ids_json TEXT DEFAULT '[]',
      modules_json TEXT DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      internship_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
      mentor_name TEXT DEFAULT 'Senior Technical Lead, DIGIFOX NEO TECHNOLOGIES',
      attendance_percentage REAL DEFAULT 100.0,
      certificate_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE RESTRICT,
      UNIQUE(user_id, internship_id)
    );

    CREATE TABLE IF NOT EXISTS enrollment_module_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id INTEGER NOT NULL,
      module_id TEXT NOT NULL,
      completed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
      UNIQUE(enrollment_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS daily_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id INTEGER NOT NULL,
      log_date TEXT NOT NULL,
      task_description TEXT NOT NULL,
      learning_outcomes TEXT DEFAULT '',
      hours_logged REAL NOT NULL DEFAULT 8.0,
      approval_status TEXT NOT NULL DEFAULT 'PENDING',
      mentor_feedback TEXT DEFAULT 'Under review by Technical Lead',
      git_commit_or_pr_link TEXT DEFAULT '',
      verified_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id INTEGER NOT NULL UNIQUE,
      certificate_id TEXT NOT NULL UNIQUE,
      unique_hash TEXT NOT NULL UNIQUE,
      student_name TEXT NOT NULL,
      college_or_organization TEXT DEFAULT '',
      internship_title TEXT NOT NULL,
      technology_domain TEXT DEFAULT '',
      duration TEXT DEFAULT '',
      start_date TEXT,
      completion_date TEXT,
      total_hours_completed REAL NOT NULL DEFAULT 0,
      grade_or_evaluation TEXT DEFAULT 'Distinction (A+)',
      project_title TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      is_revoked INTEGER NOT NULL DEFAULT 0,
      revocation_reason TEXT,
      authorized_signatory TEXT DEFAULT 'Leadership & Technical Mentors, DIGIFOX NEO TECHNOLOGIES',
      corporate_partner_reg TEXT DEFAULT 'UDYAM-KR-03-0189421',
      corporate_partner_cin TEXT DEFAULT 'UDYAM-KR-03-0189421',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grievances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_code TEXT UNIQUE,
      user_id INTEGER NOT NULL,
      requester_email TEXT NOT NULL DEFAULT '',
      student_name TEXT NOT NULL,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      status TEXT NOT NULL DEFAULT 'SUBMITTED',
      assigned_desk TEXT NOT NULL DEFAULT 'Academic & Support Desk',
      sla_hours INTEGER NOT NULL DEFAULT 48,
      sla_due_at TEXT,
      notification_status TEXT DEFAULT 'OUTBOX_RECORDED_REGISTERED_EMAIL',
      admin_response TEXT,
      resolved_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ticket_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      recipient_email TEXT NOT NULL,
      event_type TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_preview TEXT NOT NULL,
      delivery_status TEXT NOT NULL DEFAULT 'OUTBOX_RECORDED_REGISTERED_EMAIL',
      sent_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (ticket_id) REFERENCES grievances(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS college_mous (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      college_name TEXT NOT NULL,
      college_code TEXT NOT NULL,
      contact_person TEXT NOT NULL,
      contact_email TEXT DEFAULT '',
      mou_sign_date TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      active_interns_count INTEGER DEFAULT 0,
      mou_document_url TEXT DEFAULT '#',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS evaluator_remarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id INTEGER NOT NULL,
      evaluator_id INTEGER NOT NULL,
      evaluator_name TEXT NOT NULL,
      recommendation TEXT NOT NULL DEFAULT 'SATISFACTORY_CREDIT_ELIGIBLE',
      remark_text TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS service_enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      service_title TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      notified_email TEXT NOT NULL DEFAULT 'digifoxneotech@gmail.com',
      notification_status TEXT DEFAULT 'OUTBOX_RECORDED_DIGIFOX_EMAIL',
      admin_notes TEXT DEFAULT '',
      assigned_to_user_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS enquiry_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_id INTEGER NOT NULL,
      recipient_email TEXT NOT NULL,
      client_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_preview TEXT NOT NULL,
      delivery_status TEXT NOT NULL DEFAULT 'OUTBOX_RECORDED_DIGIFOX_EMAIL',
      sent_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (enquiry_id) REFERENCES service_enquiries(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      performed_by TEXT NOT NULL,
      user_role TEXT NOT NULL,
      ip_address TEXT DEFAULT '',
      details TEXT DEFAULT '',
      timestamp TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users(lower(email));
    CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
    CREATE INDEX IF NOT EXISTS idx_users_college ON users(organization_or_college);
    CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
    CREATE INDEX IF NOT EXISTS idx_enrollments_internship ON enrollments(internship_id);
    CREATE INDEX IF NOT EXISTS idx_daily_logs_enrollment ON daily_logs(enrollment_id);
    CREATE INDEX IF NOT EXISTS idx_daily_logs_status ON daily_logs(approval_status);
    CREATE INDEX IF NOT EXISTS idx_grievances_user ON grievances(user_id);
    CREATE INDEX IF NOT EXISTS idx_certificates_enrollment ON certificates(enrollment_id);
    CREATE INDEX IF NOT EXISTS idx_certificates_lookup ON certificates(lower(certificate_id), lower(unique_hash));
  `);

  // Idempotent migration for existing SQLite databases created before ticket workflow upgrade
  const grievanceCols = db.prepare('PRAGMA table_info(grievances)').all().map((c) => c.name);
  const migrations = [
    ['ticket_code', 'TEXT'],
    ['requester_email', "TEXT NOT NULL DEFAULT ''"],
    ['assigned_desk', "TEXT NOT NULL DEFAULT 'Academic & Support Desk'"],
    ['sla_hours', 'INTEGER NOT NULL DEFAULT 48'],
    ['sla_due_at', 'TEXT'],
    ['notification_status', "TEXT DEFAULT 'OUTBOX_RECORDED_REGISTERED_EMAIL'"]
  ];
  migrations.forEach(([col, def]) => {
    if (!grievanceCols.includes(col)) {
      db.exec(`ALTER TABLE grievances ADD COLUMN ${col} ${def};`);
    }
  });

  const enquiryCols = db.prepare('PRAGMA table_info(service_enquiries)').all().map((c) => c.name);
  [
    ['notified_email', "TEXT NOT NULL DEFAULT 'digifoxneotech@gmail.com'"],
    ['notification_status', "TEXT DEFAULT 'OUTBOX_RECORDED_DIGIFOX_EMAIL'"]
  ].forEach(([col, def]) => {
    if (!enquiryCols.includes(col)) {
      db.exec(`ALTER TABLE service_enquiries ADD COLUMN ${col} ${def};`);
    }
  });

  function seedInitialData() {
    const adminPass = process.env.DIGIFOX_ADMIN_PASSWORD || 'Digifox@2026';
    const evalPass = process.env.DIGIFOX_EVALUATOR_PASSWORD || 'Digifox@2026';
    const studentPass = process.env.DIGIFOX_STUDENT_PASSWORD || 'Digifox@2026';

    const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
    if (userCount === 0 && process.env.DIGIFOX_SEED_DEMO !== 'false') {
      const insertUser = db.prepare(`
        INSERT INTO users (name, email, password_hash, role, status, phone, organization_or_college, enrollment_number)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertUser.run(
        'Digifox Director & Admin',
        'admin@digifoxneo.com',
        hashPassword(adminPass),
        'ROLE_ADMIN',
        'ACTIVE',
        '+91 9876543210',
        'DIGIFOX NEO TECHNOLOGIES',
        'EMP-DFX-001'
      );
      insertUser.run(
        'Dr. R. K. Sharma (Institutional Evaluator)',
        'evaluator@digifoxneo.com',
        hashPassword(evalPass),
        'ROLE_EVALUATOR',
        'ACTIVE',
        '+91 9123456789',
        'Academic Evaluation Cell',
        'EVAL-DFX-784'
      );
      insertUser.run(
        'Aarav Kumar (Demo Student Intern)',
        'student@digifoxneo.com',
        hashPassword(studentPass),
        'ROLE_STUDENT',
        'ACTIVE',
        '+91 9000112233',
        'Partner Engineering College',
        'DFX-STU-2026-001'
      );

      // Migrate any legacy registered custom users from old tmp file once
      const legacyFile = path.join(os.tmpdir(), 'digifox-neo-registered-users.json');
      try {
        if (fs.existsSync(legacyFile)) {
          const saved = JSON.parse(fs.readFileSync(legacyFile, 'utf8'));
          if (Array.isArray(saved)) {
            const existsStmt = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)');
            saved.forEach((u) => {
              if (u && u.email && u.passwordHash && !existsStmt.get(u.email)) {
                insertUser.run(
                  u.name || 'Student Intern',
                  u.email.trim().toLowerCase(),
                  u.passwordHash,
                  u.role || 'ROLE_STUDENT',
                  u.status || 'ACTIVE',
                  u.phone || '',
                  u.organizationOrCollege || '',
                  u.enrollmentNumber || ''
                );
              }
            });
          }
        }
      } catch (e) {
        // Ignore corrupt legacy tmp file
      }
    }

    const courseCount = db.prepare('SELECT COUNT(*) AS cnt FROM internships').get().cnt;
    if (courseCount === 0) {
      const insertCourse = db.prepare(`
        INSERT INTO internships (
          id, title, technology, duration, level, description, prerequisites, syllabus_summary,
          max_seats, curriculum_code, linked_service_id, linked_service_title,
          prerequisite_course_ids_json, next_course_ids_json, modules_json, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      DEFAULT_COURSES.forEach((c) => {
        insertCourse.run(
          c.id,
          c.title,
          c.technology,
          c.duration,
          c.level,
          c.description,
          c.prerequisites,
          c.syllabusSummary,
          c.maxSeats,
          c.curriculumCode,
          c.linkedServiceId,
          c.linkedServiceTitle,
          JSON.stringify(c.prerequisiteCourseIds),
          JSON.stringify(c.nextCourseIds),
          JSON.stringify(c.modules),
          c.isActive ? 1 : 0
        );
      });
    }
  }

  seedInitialData();

  function mapUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      status: row.status,
      phone: row.phone || '',
      organizationOrCollege: row.organization_or_college || '',
      enrollmentNumber: row.enrollment_number || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function mapCourse(row) {
    if (!row) return null;
    return {
      id: row.id,
      title: row.title,
      technology: row.technology,
      duration: row.duration,
      level: row.level || 'Intermediate',
      description: row.description,
      prerequisites: row.prerequisites || '',
      syllabusSummary: row.syllabus_summary || '',
      maxSeats: row.max_seats,
      curriculumCode: row.curriculum_code || '',
      isActive: Boolean(row.is_active),
      linkedServiceId: row.linked_service_id || 'web-software-dev',
      linkedServiceTitle: row.linked_service_title || 'Website & Software Development',
      prerequisiteCourseIds: parseJsonSafe(row.prerequisite_course_ids_json, []),
      nextCourseIds: parseJsonSafe(row.next_course_ids_json, []),
      modules: parseJsonSafe(row.modules_json, [])
    };
  }

  function mapDailyLog(row) {
    if (!row) return null;
    return {
      id: row.id,
      enrollmentId: row.enrollment_id,
      logDate: row.log_date,
      taskDescription: row.task_description,
      learningOutcomes: row.learning_outcomes || '',
      hoursLogged: Number(row.hours_logged),
      approvalStatus: row.approval_status,
      mentorFeedback: row.mentor_feedback || '',
      gitCommitOrPrLink: row.git_commit_or_pr_link || '',
      verifiedAt: row.verified_at || null,
      createdAt: row.created_at
    };
  }

  function mapCertificate(row) {
    if (!row) return null;
    return {
      id: row.id,
      enrollmentId: row.enrollment_id,
      certificateId: row.certificate_id,
      uniqueHash: row.unique_hash,
      studentName: row.student_name,
      collegeOrOrganization: row.college_or_organization,
      internshipTitle: row.internship_title,
      technologyDomain: row.technology_domain,
      duration: row.duration,
      startDate: row.start_date,
      completionDate: row.completion_date,
      totalHoursCompleted: Number(row.total_hours_completed),
      gradeOrEvaluation: row.grade_or_evaluation,
      projectTitle: row.project_title,
      issueDate: row.issue_date,
      isRevoked: Boolean(row.is_revoked),
      revocationReason: row.revocation_reason || null,
      authorizedSignatory: row.authorized_signatory,
      corporatePartnerReg: row.corporate_partner_reg,
      corporatePartnerCin: row.corporate_partner_cin
    };
  }

  function mapGrievance(row) {
    if (!row) return null;
    const seqCode = row.ticket_code || `DFX-TKT-2026-${String(row.id).padStart(4, '0')}`;
    return {
      id: row.id,
      ticketCode: seqCode,
      userId: row.user_id,
      requesterEmail: row.requester_email || '',
      studentName: row.student_name,
      category: row.category,
      subject: row.subject,
      description: row.description,
      priority: row.priority,
      status: row.status,
      assignedDesk: row.assigned_desk || 'Academic & Support Desk',
      slaHours: row.sla_hours || 48,
      slaDueAt: row.sla_due_at || null,
      notificationStatus: row.notification_status || 'OUTBOX_RECORDED_REGISTERED_EMAIL',
      adminResponse: row.admin_response || null,
      resolvedAt: row.resolved_at || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at || row.created_at
    };
  }

  function mapTicketNotification(row) {
    if (!row) return null;
    return {
      id: row.id,
      ticketId: row.ticket_id,
      recipientEmail: row.recipient_email,
      eventType: row.event_type,
      subject: row.subject,
      bodyPreview: row.body_preview,
      deliveryStatus: row.delivery_status,
      sentAt: row.sent_at
    };
  }

  function mapMou(row) {
    if (!row) return null;
    return {
      id: row.id,
      collegeName: row.college_name,
      collegeCode: row.college_code,
      contactPerson: row.contact_person,
      contactEmail: row.contact_email || '',
      mouSignDate: row.mou_sign_date,
      validUntil: row.valid_until,
      activeInternsCount: row.active_interns_count || 0,
      mouDocumentUrl: row.mou_document_url || '#',
      isVerified: Boolean(row.is_verified)
    };
  }

  function mapEnquiry(row) {
    if (!row) return null;
    return {
      id: row.id,
      referenceId: row.reference_id,
      name: row.name,
      email: row.email,
      phone: row.phone || '',
      serviceTitle: row.service_title,
      message: row.message,
      status: row.status,
      notifiedEmail: row.notified_email || 'digifoxneotech@gmail.com',
      notificationStatus: row.notification_status || 'OUTBOX_RECORDED_DIGIFOX_EMAIL',
      adminNotes: row.admin_notes || '',
      assignedToUserId: row.assigned_to_user_id || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function mapEnquiryNotification(row) {
    if (!row) return null;
    return {
      id: row.id,
      enquiryId: row.enquiry_id,
      recipientEmail: row.recipient_email,
      clientEmail: row.client_email,
      subject: row.subject,
      bodyPreview: row.body_preview,
      deliveryStatus: row.delivery_status,
      sentAt: row.sent_at
    };
  }

  function mapRemark(row) {
    if (!row) return null;
    return {
      id: row.id,
      enrollmentId: row.enrollment_id,
      studentName: row.student_name || 'Student',
      internshipTitle: row.internship_title || 'Course',
      evaluatorId: row.evaluator_id,
      evaluatorName: row.evaluator_name,
      recommendation: row.recommendation,
      remarkText: row.remark_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function mapAuditLog(row) {
    if (!row) return null;
    return {
      id: row.id,
      action: row.action,
      performedBy: row.performed_by,
      userRole: row.user_role,
      ipAddress: row.ip_address || '',
      details: row.details || '',
      timestamp: row.timestamp
    };
  }

  return {
    dbPath: resolvedPath,
    hashPassword,
    verifyPassword,

    ping() {
      const row = db.prepare('SELECT 1 AS ok').get();
      return row && row.ok === 1;
    },

    recordAudit(action, performedBy, userRole, ipAddress, details) {
      db.prepare(`
        INSERT INTO audit_logs (action, performed_by, user_role, ip_address, details)
        VALUES (?, ?, ?, ?, ?)
      `).run(action, performedBy || 'anonymous', userRole || 'PUBLIC', ipAddress || '', details || '');
    },

    listAuditLogs(limit = 100) {
      return db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?').all(limit).map(mapAuditLog);
    },

    // --- USERS ---
    getUserById(id) {
      return mapUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
    },
    getUserByEmail(email) {
      return mapUser(db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email));
    },
    listUsers() {
      return db.prepare('SELECT * FROM users ORDER BY id ASC').all().map(mapUser);
    },
    createUser({ name, email, passwordHash, role, status, phone, organizationOrCollege, enrollmentNumber }) {
      const res = db.prepare(`
        INSERT INTO users (name, email, password_hash, role, status, phone, organization_or_college, enrollment_number)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        name,
        email.trim().toLowerCase(),
        passwordHash,
        role || 'ROLE_STUDENT',
        status || 'ACTIVE',
        phone || '',
        organizationOrCollege || '',
        enrollmentNumber || ''
      );
      return this.getUserById(Number(res.lastInsertRowid));
    },
    updateUserProfile(id, { name, phone, organizationOrCollege }) {
      const existing = this.getUserById(id);
      if (!existing) return null;
      db.prepare(`
        UPDATE users
        SET name = ?, phone = ?, organization_or_college = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        name !== undefined ? name : existing.name,
        phone !== undefined ? phone : existing.phone,
        organizationOrCollege !== undefined ? organizationOrCollege : existing.organizationOrCollege,
        id
      );
      return this.getUserById(id);
    },
    updateUserStatus(id, status) {
      db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
      return this.getUserById(id);
    },
    updateUserRole(id, role) {
      db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(role, id);
      return this.getUserById(id);
    },
    deleteUser(id) {
      return db.prepare('DELETE FROM users WHERE id = ?').run(id).changes > 0;
    },

    // --- COURSES / INTERNSHIPS ---
    listCourses({ activeOnly = false } = {}) {
      const sql = activeOnly
        ? 'SELECT * FROM internships WHERE is_active = 1 ORDER BY id ASC'
        : 'SELECT * FROM internships ORDER BY id ASC';
      return db.prepare(sql).all().map(mapCourse);
    },
    getCourseById(id) {
      return mapCourse(db.prepare('SELECT * FROM internships WHERE id = ?').get(id));
    },
    createCourse(course) {
      const res = db.prepare(`
        INSERT INTO internships (
          title, technology, duration, level, description, prerequisites, syllabus_summary,
          max_seats, curriculum_code, linked_service_id, linked_service_title,
          prerequisite_course_ids_json, next_course_ids_json, modules_json, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        course.title,
        course.technology,
        course.duration,
        course.level || 'Intermediate',
        course.description || '',
        course.prerequisites || 'Programming Fundamentals',
        course.syllabusSummary || '',
        course.maxSeats || 50,
        course.curriculumCode || '',
        course.linkedServiceId || 'web-software-dev',
        course.linkedServiceTitle || 'Website & Software Development',
        JSON.stringify(course.prerequisiteCourseIds || []),
        JSON.stringify(course.nextCourseIds || []),
        JSON.stringify(course.modules || []),
        course.isActive !== false ? 1 : 0
      );
      const id = Number(res.lastInsertRowid);
      if (!course.curriculumCode) {
        const autoCode = `DFX-CSE-INT-2026-0${id}`;
        db.prepare('UPDATE internships SET curriculum_code = ? WHERE id = ?').run(autoCode, id);
      }
      return this.getCourseById(id);
    },
    updateCourse(id, updates) {
      const existing = this.getCourseById(id);
      if (!existing) return null;
      const merged = { ...existing, ...updates };
      db.prepare(`
        UPDATE internships SET
          title = ?, technology = ?, duration = ?, level = ?, description = ?,
          prerequisites = ?, syllabus_summary = ?, max_seats = ?, curriculum_code = ?,
          linked_service_id = ?, linked_service_title = ?,
          prerequisite_course_ids_json = ?, next_course_ids_json = ?, modules_json = ?,
          is_active = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        merged.title,
        merged.technology,
        merged.duration,
        merged.level,
        merged.description,
        merged.prerequisites,
        merged.syllabusSummary,
        merged.maxSeats,
        merged.curriculumCode,
        merged.linkedServiceId,
        merged.linkedServiceTitle,
        JSON.stringify(merged.prerequisiteCourseIds || []),
        JSON.stringify(merged.nextCourseIds || []),
        JSON.stringify(merged.modules || []),
        merged.isActive ? 1 : 0,
        id
      );
      return this.getCourseById(id);
    },
    deleteCourse(id) {
      const res = db.prepare('DELETE FROM internships WHERE id = ?').run(id);
      if (res.changes > 0) {
        const remaining = this.listCourses();
        const upd = db.prepare('UPDATE internships SET prerequisite_course_ids_json = ?, next_course_ids_json = ? WHERE id = ?');
        remaining.forEach((c) => {
          const p = (c.prerequisiteCourseIds || []).filter((cid) => cid !== id);
          const n = (c.nextCourseIds || []).filter((cid) => cid !== id);
          upd.run(JSON.stringify(p), JSON.stringify(n), c.id);
        });
        return true;
      }
      return false;
    },
    countEnrollmentsByCourse(internshipId) {
      return db.prepare('SELECT COUNT(*) AS cnt FROM enrollments WHERE internship_id = ?').get(internshipId).cnt;
    },

    // --- ENROLLMENTS & MODULE PROGRESS ---
    getEnrollmentRawById(id) {
      return db.prepare('SELECT * FROM enrollments WHERE id = ?').get(id) || null;
    },
    getEnrollmentByUserAndCourse(userId, internshipId) {
      return db.prepare('SELECT * FROM enrollments WHERE user_id = ? AND internship_id = ?').get(userId, internshipId) || null;
    },
    listEnrollmentRows(userId = null) {
      if (userId !== null) {
        return db.prepare('SELECT * FROM enrollments WHERE user_id = ? ORDER BY id ASC').all(userId);
      }
      return db.prepare('SELECT * FROM enrollments ORDER BY id ASC').all();
    },
    getCompletedModuleIds(enrollmentId) {
      return db
        .prepare('SELECT module_id FROM enrollment_module_progress WHERE enrollment_id = ? ORDER BY id ASC')
        .all(enrollmentId)
        .map((r) => r.module_id);
    },
    toggleEnrollmentModule(enrollmentId, moduleId) {
      const existing = db
        .prepare('SELECT id FROM enrollment_module_progress WHERE enrollment_id = ? AND module_id = ?')
        .get(enrollmentId, moduleId);
      if (existing) {
        db.prepare('DELETE FROM enrollment_module_progress WHERE id = ?').run(existing.id);
      } else {
        db.prepare('INSERT INTO enrollment_module_progress (enrollment_id, module_id) VALUES (?, ?)').run(
          enrollmentId,
          moduleId
        );
      }
      return this.getCompletedModuleIds(enrollmentId);
    },
    createEnrollment({ userId, internshipId, startDate, mentorName }) {
      const res = db.prepare(`
        INSERT INTO enrollments (user_id, internship_id, start_date, status, mentor_name, attendance_percentage)
        VALUES (?, ?, ?, 'IN_PROGRESS', ?, 100.0)
      `).run(
        userId,
        internshipId,
        startDate || new Date().toISOString().split('T')[0],
        mentorName || 'Senior Technical Lead, DIGIFOX NEO TECHNOLOGIES'
      );
      return this.getEnrollmentRawById(Number(res.lastInsertRowid));
    },
    deleteEnrollment(id) {
      return db.prepare('DELETE FROM enrollments WHERE id = ?').run(id).changes > 0;
    },
    recalculateAttendance(enrollmentId) {
      const logs = this.listLogsByEnrollment(enrollmentId);
      const approvedCount = logs.filter((l) => l.approvalStatus === 'APPROVED').length;
      const pct = logs.length > 0 ? parseFloat(((approvedCount / logs.length) * 100).toFixed(2)) : 100.0;
      db.prepare("UPDATE enrollments SET attendance_percentage = ?, updated_at = datetime('now') WHERE id = ?").run(
        pct,
        enrollmentId
      );
      return pct;
    },
    markEnrollmentCompleted(enrollmentId, endDate, certificateId) {
      db.prepare(`
        UPDATE enrollments SET status = 'COMPLETED', end_date = ?, certificate_id = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(endDate, certificateId, enrollmentId);
    },

    // --- DAILY LOGS ---
    listLogsByEnrollment(enrollmentId) {
      return db
        .prepare('SELECT * FROM daily_logs WHERE enrollment_id = ? ORDER BY id DESC')
        .all(enrollmentId)
        .map(mapDailyLog);
    },
    listPendingLogs() {
      return db
        .prepare("SELECT * FROM daily_logs WHERE approval_status = 'PENDING' ORDER BY id DESC")
        .all()
        .map(mapDailyLog);
    },
    getDailyLogById(id) {
      return mapDailyLog(db.prepare('SELECT * FROM daily_logs WHERE id = ?').get(id));
    },
    createDailyLog({ enrollmentId, logDate, taskDescription, learningOutcomes, hoursLogged, gitCommitOrPrLink }) {
      const res = db.prepare(`
        INSERT INTO daily_logs (
          enrollment_id, log_date, task_description, learning_outcomes,
          hours_logged, approval_status, mentor_feedback, git_commit_or_pr_link
        ) VALUES (?, ?, ?, ?, ?, 'PENDING', 'Under review by Technical Lead', ?)
      `).run(
        enrollmentId,
        logDate,
        taskDescription,
        learningOutcomes || '',
        hoursLogged || 8.0,
        gitCommitOrPrLink || ''
      );
      return this.getDailyLogById(Number(res.lastInsertRowid));
    },
    updateDailyLogByStudent(id, { logDate, taskDescription, learningOutcomes, hoursLogged, gitCommitOrPrLink }) {
      const existing = this.getDailyLogById(id);
      if (!existing) return null;
      db.prepare(`
        UPDATE daily_logs SET
          log_date = ?, task_description = ?, learning_outcomes = ?, hours_logged = ?,
          git_commit_or_pr_link = ?, approval_status = 'PENDING',
          mentor_feedback = 'Revised by intern — pending mentor re-evaluation',
          updated_at = datetime('now')
        WHERE id = ?
      `).run(
        logDate || existing.logDate,
        taskDescription || existing.taskDescription,
        learningOutcomes !== undefined ? learningOutcomes : existing.learningOutcomes,
        hoursLogged || existing.hoursLogged,
        gitCommitOrPrLink !== undefined ? gitCommitOrPrLink : existing.gitCommitOrPrLink,
        id
      );
      return this.getDailyLogById(id);
    },
    reviewDailyLog(id, approvalStatus, mentorFeedback) {
      const verifiedAt = approvalStatus === 'APPROVED' ? new Date().toISOString() : null;
      db.prepare(`
        UPDATE daily_logs SET approval_status = ?, mentor_feedback = ?, verified_at = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(approvalStatus, mentorFeedback, verifiedAt, id);
      return this.getDailyLogById(id);
    },
    deleteDailyLog(id) {
      return db.prepare('DELETE FROM daily_logs WHERE id = ?').run(id).changes > 0;
    },

    // --- CERTIFICATES ---
    listCertificates() {
      return db.prepare('SELECT * FROM certificates ORDER BY id DESC').all().map(mapCertificate);
    },
    getCertificateById(id) {
      return mapCertificate(db.prepare('SELECT * FROM certificates WHERE id = ?').get(id));
    },
    findCertificateByQuery(query) {
      return mapCertificate(
        db
          .prepare('SELECT * FROM certificates WHERE lower(certificate_id) = lower(?) OR lower(unique_hash) = lower(?)')
          .get(query, query)
      );
    },
    createCertificate(cert) {
      const count = db.prepare('SELECT COUNT(*) AS cnt FROM certificates').get().cnt;
      const certId = cert.certificateId || `DFX-2026-CERT-${1000 + count + 1}`;
      const existing = db.prepare('SELECT id FROM certificates WHERE enrollment_id = ?').get(cert.enrollmentId);
      if (existing) {
        db.prepare('DELETE FROM certificates WHERE id = ?').run(existing.id);
      }
      const res = db.prepare(`
        INSERT INTO certificates (
          enrollment_id, certificate_id, unique_hash, student_name, college_or_organization,
          internship_title, technology_domain, duration, start_date, completion_date,
          total_hours_completed, grade_or_evaluation, project_title, issue_date, is_revoked
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `).run(
        cert.enrollmentId,
        certId,
        cert.uniqueHash,
        cert.studentName,
        cert.collegeOrOrganization,
        cert.internshipTitle,
        cert.technologyDomain,
        cert.duration,
        cert.startDate,
        cert.completionDate,
        cert.totalHoursCompleted,
        cert.gradeOrEvaluation,
        cert.projectTitle,
        cert.issueDate
      );
      return this.getCertificateById(Number(res.lastInsertRowid));
    },
    toggleCertificateRevocation(id) {
      const existing = this.getCertificateById(id);
      if (!existing) return null;
      const next = existing.isRevoked ? 0 : 1;
      db.prepare('UPDATE certificates SET is_revoked = ? WHERE id = ?').run(next, id);
      return this.getCertificateById(id);
    },

    // --- EVALUATOR REMARKS ---
    listRemarks(enrollmentId = null) {
      const baseQuery = `
        SELECT er.*, u.name AS student_name, i.title AS internship_title
        FROM evaluator_remarks er
        LEFT JOIN enrollments e ON e.id = er.enrollment_id
        LEFT JOIN users u ON u.id = e.user_id
        LEFT JOIN internships i ON i.id = e.internship_id
      `;
      if (enrollmentId !== null) {
        return db.prepare(`${baseQuery} WHERE er.enrollment_id = ? ORDER BY er.id DESC`).all(enrollmentId).map(mapRemark);
      }
      return db.prepare(`${baseQuery} ORDER BY er.id DESC`).all().map(mapRemark);
    },
    getRemarkById(id) {
      const row = db.prepare(`
        SELECT er.*, u.name AS student_name, i.title AS internship_title
        FROM evaluator_remarks er
        LEFT JOIN enrollments e ON e.id = er.enrollment_id
        LEFT JOIN users u ON u.id = e.user_id
        LEFT JOIN internships i ON i.id = e.internship_id
        WHERE er.id = ?
      `).get(id);
      return mapRemark(row);
    },
    createRemark({ enrollmentId, evaluatorId, evaluatorName, recommendation, remarkText }) {
      const res = db.prepare(`
        INSERT INTO evaluator_remarks (enrollment_id, evaluator_id, evaluator_name, recommendation, remark_text)
        VALUES (?, ?, ?, ?, ?)
      `).run(enrollmentId, evaluatorId, evaluatorName, recommendation, remarkText);
      return this.getRemarkById(Number(res.lastInsertRowid));
    },
    updateRemark(id, { recommendation, remarkText }) {
      const existing = this.getRemarkById(id);
      if (!existing) return null;
      db.prepare(`
        UPDATE evaluator_remarks SET recommendation = ?, remark_text = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        recommendation || existing.recommendation,
        remarkText || existing.remark_text,
        id
      );
      return this.getRemarkById(id);
    },
    deleteRemark(id) {
      return db.prepare('DELETE FROM evaluator_remarks WHERE id = ?').run(id).changes > 0;
    },

    // --- GRIEVANCES (PRIORITY-ORDERED AUTH WORKFLOW) ---
    listGrievances(userId = null) {
      const orderBy = `
        ORDER BY
          CASE WHEN status IN ('RESOLVED', 'REJECTED') THEN 1 ELSE 0 END ASC,
          CASE priority
            WHEN 'CRITICAL' THEN 1
            WHEN 'HIGH' THEN 2
            WHEN 'MEDIUM' THEN 3
            ELSE 4
          END ASC,
          id DESC
      `;
      if (userId !== null) {
        return db.prepare(`SELECT * FROM grievances WHERE user_id = ? ${orderBy}`).all(userId).map(mapGrievance);
      }
      return db.prepare(`SELECT * FROM grievances ${orderBy}`).all().map(mapGrievance);
    },
    getGrievanceById(id) {
      return mapGrievance(db.prepare('SELECT * FROM grievances WHERE id = ?').get(id));
    },
    createGrievance({
      userId,
      requesterEmail,
      studentName,
      category,
      subject,
      description,
      priority,
      status,
      assignedDesk,
      slaHours,
      slaDueAt
    }) {
      const maxRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM grievances').get();
      const nextId = (maxRow.maxId || 0) + 1;
      const ticketCode = `DFX-TKT-${new Date().getFullYear()}-${String(nextId).padStart(4, '0')}`;
      db.prepare(`
        INSERT INTO grievances (
          id, ticket_code, user_id, requester_email, student_name, category, subject,
          description, priority, status, assigned_desk, sla_hours, sla_due_at, notification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_DISPATCH')
      `).run(
        nextId,
        ticketCode,
        userId,
        (requesterEmail || '').trim().toLowerCase(),
        studentName,
        category,
        subject,
        description,
        priority || 'MEDIUM',
        status || 'SUBMITTED',
        assignedDesk || 'Academic & Support Desk',
        slaHours || 48,
        slaDueAt || null
      );
      return this.getGrievanceById(nextId);
    },
    resolveGrievance(id, status, adminResponse) {
      const nextStatus = status || 'RESOLVED';
      const resolvedAt = nextStatus === 'RESOLVED' || nextStatus === 'ACTION_TAKEN' ? new Date().toISOString() : null;
      db.prepare(`
        UPDATE grievances SET status = ?, admin_response = ?, resolved_at = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(nextStatus, adminResponse, resolvedAt, id);
      return this.getGrievanceById(id);
    },
    updateGrievanceNotificationStatus(id, notificationStatus) {
      db.prepare("UPDATE grievances SET notification_status = ?, updated_at = datetime('now') WHERE id = ?").run(
        notificationStatus,
        id
      );
      return this.getGrievanceById(id);
    },
    recordTicketNotification({ ticketId, recipientEmail, eventType, subject, bodyPreview, deliveryStatus }) {
      const res = db.prepare(`
        INSERT INTO ticket_notifications (ticket_id, recipient_email, event_type, subject, body_preview, delivery_status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(ticketId, recipientEmail, eventType, subject, bodyPreview, deliveryStatus);
      return mapTicketNotification(
        db.prepare('SELECT * FROM ticket_notifications WHERE id = ?').get(Number(res.lastInsertRowid))
      );
    },
    listTicketNotifications(ticketId = null) {
      if (ticketId !== null) {
        return db
          .prepare('SELECT * FROM ticket_notifications WHERE ticket_id = ? ORDER BY id DESC')
          .all(ticketId)
          .map(mapTicketNotification);
      }
      return db.prepare('SELECT * FROM ticket_notifications ORDER BY id DESC LIMIT 100').all().map(mapTicketNotification);
    },

    // --- COLLEGE MOUS ---
    listMous() {
      return db.prepare('SELECT * FROM college_mous ORDER BY id DESC').all().map(mapMou);
    },
    getMouById(id) {
      return mapMou(db.prepare('SELECT * FROM college_mous WHERE id = ?').get(id));
    },
    createMou(mou) {
      const count = db.prepare('SELECT COUNT(*) AS cnt FROM college_mous').get().cnt;
      const res = db.prepare(`
        INSERT INTO college_mous (
          college_name, college_code, contact_person, contact_email,
          mou_sign_date, valid_until, active_interns_count, mou_document_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        mou.collegeName,
        mou.collegeCode || `MOU-DFX-${count + 1}`,
        mou.contactPerson,
        mou.contactEmail || '',
        mou.mouSignDate || new Date().toISOString().split('T')[0],
        mou.validUntil || '2029-12-31',
        parseInt(mou.activeInternsCount, 10) || 0,
        mou.mouDocumentUrl || '#'
      );
      return this.getMouById(Number(res.lastInsertRowid));
    },
    updateMou(id, updates) {
      const existing = this.getMouById(id);
      if (!existing) return null;
      const merged = { ...existing, ...updates };
      db.prepare(`
        UPDATE college_mous SET
          college_name = ?, college_code = ?, contact_person = ?, contact_email = ?,
          mou_sign_date = ?, valid_until = ?, active_interns_count = ?, mou_document_url = ?
        WHERE id = ?
      `).run(
        merged.collegeName,
        merged.collegeCode,
        merged.contactPerson,
        merged.contactEmail,
        merged.mouSignDate,
        merged.validUntil,
        merged.activeInternsCount,
        merged.mouDocumentUrl,
        id
      );
      return this.getMouById(id);
    },
    deleteMou(id) {
      return db.prepare('DELETE FROM college_mous WHERE id = ?').run(id).changes > 0;
    },

    // --- SERVICE ENQUIRIES (CRM LEADS) ---
    createEnquiry({ name, email, phone, serviceTitle, message, notifiedEmail }) {
      const count = db.prepare('SELECT COUNT(*) AS cnt FROM service_enquiries').get().cnt;
      const referenceId = `DFX-ENQ-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
      const res = db.prepare(`
        INSERT INTO service_enquiries (
          reference_id, name, email, phone, service_title, message, status, notified_email, notification_status
        ) VALUES (?, ?, ?, ?, ?, ?, 'NEW', ?, 'PENDING_DISPATCH')
      `).run(
        referenceId,
        name,
        email.trim().toLowerCase(),
        phone || '',
        serviceTitle,
        message,
        notifiedEmail || 'digifoxneotech@gmail.com'
      );
      return mapEnquiry(db.prepare('SELECT * FROM service_enquiries WHERE id = ?').get(Number(res.lastInsertRowid)));
    },
    updateEnquiryNotificationStatus(id, notificationStatus) {
      db.prepare("UPDATE service_enquiries SET notification_status = ?, updated_at = datetime('now') WHERE id = ?").run(
        notificationStatus,
        id
      );
      return this.getEnquiryById(id);
    },
    recordEnquiryNotification({ enquiryId, recipientEmail, clientEmail, subject, bodyPreview, deliveryStatus }) {
      const res = db.prepare(`
        INSERT INTO enquiry_notifications (enquiry_id, recipient_email, client_email, subject, body_preview, delivery_status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(enquiryId, recipientEmail, clientEmail, subject, bodyPreview, deliveryStatus);
      return mapEnquiryNotification(
        db.prepare('SELECT * FROM enquiry_notifications WHERE id = ?').get(Number(res.lastInsertRowid))
      );
    },
    listEnquiryNotifications(enquiryId = null) {
      if (enquiryId !== null) {
        return db
          .prepare('SELECT * FROM enquiry_notifications WHERE enquiry_id = ? ORDER BY id DESC')
          .all(enquiryId)
          .map(mapEnquiryNotification);
      }
      return db.prepare('SELECT * FROM enquiry_notifications ORDER BY id DESC LIMIT 100').all().map(mapEnquiryNotification);
    },
    listEnquiries() {
      return db.prepare('SELECT * FROM service_enquiries ORDER BY id DESC').all().map(mapEnquiry);
    },
    getEnquiryById(id) {
      return mapEnquiry(db.prepare('SELECT * FROM service_enquiries WHERE id = ?').get(id));
    },
    updateEnquiry(id, { status, adminNotes, assignedToUserId }) {
      const existing = this.getEnquiryById(id);
      if (!existing) return null;
      db.prepare(`
        UPDATE service_enquiries SET
          status = ?, admin_notes = ?, assigned_to_user_id = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        status || existing.status,
        adminNotes !== undefined ? adminNotes : existing.adminNotes,
        assignedToUserId !== undefined ? assignedToUserId : existing.assignedToUserId,
        id
      );
      return this.getEnquiryById(id);
    },
    deleteEnquiry(id) {
      return db.prepare('DELETE FROM service_enquiries WHERE id = ?').run(id).changes > 0;
    },

    close() {
      db.close();
    }
  };
}

module.exports = {
  createDatabase,
  hashPassword,
  verifyPassword,
  hashPasswordAsync,
  verifyPasswordAsync
};
