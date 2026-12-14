-- ==============================================================================
-- DIGIFOX NEO TECHNOLOGIES - ENTERPRISE AICTE COMPLIANT DATABASE SCHEMA
-- Target Database: MySQL 8.0+
-- Standard: AICTE Industry Partner Approval & Verifiable Internship Tracking
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS digifox_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE digifox_portal;

-- Disable foreign key checks during schema creation
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------------------------
-- 1. USERS TABLE (Role-Based Access Control)
-- Roles: ROLE_ADMIN (Company), ROLE_STUDENT (Intern), ROLE_EVALUATOR (AICTE/University Coordinator)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS users;
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ROLE_ADMIN', 'ROLE_TEACHER', 'ROLE_STUDENT', 'ROLE_EVALUATOR') NOT NULL DEFAULT 'ROLE_STUDENT',
    status ENUM('ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED') NOT NULL DEFAULT 'PENDING_VERIFICATION',
    phone VARCHAR(20),
    organization_or_college VARCHAR(255),
    enrollment_number VARCHAR(100),
    designation VARCHAR(120),
    qualification VARCHAR(150),
    department_name VARCHAR(150),
    experience_years INT DEFAULT 0,
    bio TEXT,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    first_login_otp_pending BOOLEAN NOT NULL DEFAULT FALSE,
    activated_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email),
    INDEX idx_user_role (role),
    INDEX idx_user_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 2. INTERNSHIPS TABLE (Curriculum & Course Catalog)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS internships;
CREATE TABLE internships (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    technology VARCHAR(100) NOT NULL,
    duration VARCHAR(50) NOT NULL, -- e.g., '12 Weeks', '6 Months'
    level VARCHAR(100) DEFAULT 'Intermediate',
    description TEXT NOT NULL,
    prerequisites VARCHAR(255),
    syllabus_summary TEXT,
    max_seats INT DEFAULT 50,
    aicte_curriculum_code VARCHAR(50), -- Reference code for AICTE compliance mapping
    linked_service_id VARCHAR(100),
    linked_service_title VARCHAR(200),
    prerequisite_course_ids_json JSON,
    next_course_ids_json JSON,
    modules_json JSON,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_internship_tech (technology),
    INDEX idx_internship_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 3. ENROLLMENTS TABLE (Student Internship Registrations)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS enrollments;
CREATE TABLE enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    internship_id BIGINT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    status ENUM('APPLIED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'TERMINATED') NOT NULL DEFAULT 'APPLIED',
    mentor_name VARCHAR(150),
    mentor_email VARCHAR(180),
    college_guide_name VARCHAR(150),
    college_guide_email VARCHAR(180),
    attendance_percentage DECIMAL(5, 2) DEFAULT 0.00,
    completed_modules_json JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_enrollment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_enrollment_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE RESTRICT,
    INDEX idx_enrollment_user (user_id),
    INDEX idx_enrollment_internship (internship_id),
    INDEX idx_enrollment_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 3B. ENROLLMENT_MODULE_PROGRESS TABLE (BR-05 Syllabus Module Completion Tracking)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS enrollment_module_progress;
CREATE TABLE enrollment_module_progress (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id BIGINT NOT NULL,
    module_id VARCHAR(100) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT TRUE,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_emp_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
    UNIQUE KEY uk_enrollment_module (enrollment_id, module_id),
    INDEX idx_emp_enrollment (enrollment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 4. DAILY_LOGS TABLE (Verifiable Day-to-Day Internship Tracking)
-- Mandatory AICTE anti-fraud requirement to verify actual student technical work.
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS daily_logs;
CREATE TABLE daily_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id BIGINT NOT NULL,
    log_date DATE NOT NULL,
    task_description TEXT NOT NULL,
    learning_outcomes TEXT,
    hours_logged DECIMAL(4, 2) NOT NULL DEFAULT 8.00,
    approval_status ENUM('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED') NOT NULL DEFAULT 'PENDING',
    mentor_feedback TEXT,
    git_commit_or_pr_link VARCHAR(500),
    verified_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_dailylog_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
    INDEX idx_dailylog_enrollment (enrollment_id),
    INDEX idx_dailylog_date (log_date),
    INDEX idx_dailylog_approval (approval_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 5. CERTIFICATES TABLE (Cryptographically Verifiable Credentialing)
-- Public verification endpoint checks unique_hash against this table.
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS certificates;
CREATE TABLE certificates (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id BIGINT NOT NULL UNIQUE,
    certificate_id VARCHAR(60) NOT NULL UNIQUE, -- Human-readable e.g., DFX-2026-AICTE-0914
    unique_hash VARCHAR(128) NOT NULL UNIQUE,   -- SHA-256 tamper-proof verification hash
    issue_date DATE NOT NULL,
    grade_or_evaluation VARCHAR(50) DEFAULT 'Distinction (A+)',
    total_hours_completed INT NOT NULL DEFAULT 480,
    project_title VARCHAR(255) NOT NULL,
    public_verification_url VARCHAR(500),
    is_revoked BOOLEAN DEFAULT FALSE,
    revocation_reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_certificate_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE RESTRICT,
    INDEX idx_cert_id (certificate_id),
    INDEX idx_cert_hash (unique_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 6. GRIEVANCES TABLE (Mandatory AICTE Transparency & Redressal Mechanism)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS grievances;
CREATE TABLE grievances (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_code VARCHAR(40) NOT NULL UNIQUE, -- Sequential code e.g. DFX-TKT-2026-0001
    user_id BIGINT NOT NULL,
    requester_email VARCHAR(180) NOT NULL,
    category ENUM('TECHNICAL_MENTORSHIP', 'ATTENDANCE_LOGS', 'CERTIFICATION', 'HARASSMENT_ETHICS', 'INFRASTRUCTURE', 'OTHER') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    assigned_desk VARCHAR(120) DEFAULT 'Academic Support Desk',
    sla_hours INT NOT NULL DEFAULT 48,
    sla_due_at TIMESTAMP NULL DEFAULT NULL,
    notification_status VARCHAR(60) DEFAULT 'DISPATCHED',
    admin_response TEXT,
    resolved_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_grievance_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_grievance_user (user_id),
    INDEX idx_grievance_status (status),
    INDEX idx_grievance_priority (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 6B. TICKET_NOTIFICATIONS TABLE (Registered-Email Delivery Ledger)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS ticket_notifications;
CREATE TABLE ticket_notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    recipient_email VARCHAR(180) NOT NULL,
    event_type VARCHAR(60) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_preview TEXT NOT NULL,
    delivery_status VARCHAR(60) NOT NULL DEFAULT 'QUEUED',
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tktnotif_ticket FOREIGN KEY (ticket_id) REFERENCES grievances(id) ON DELETE CASCADE,
    INDEX idx_tktnotif_ticket (ticket_id),
    INDEX idx_tktnotif_email (recipient_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 7. COLLEGE_MOUS TABLE (Educational Partnerships & Accreditations)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS college_mous;
CREATE TABLE college_mous (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    college_name VARCHAR(255) NOT NULL,
    aicte_college_code VARCHAR(100),
    contact_person VARCHAR(150),
    contact_email VARCHAR(180),
    mou_sign_date DATE NOT NULL,
    valid_until DATE NOT NULL,
    active_interns_count INT DEFAULT 0,
    mou_document_url VARCHAR(500),
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 8. AUDIT_LOGS TABLE (Government & Evaluator Compliance Logging)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS audit_logs;
CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    performed_by VARCHAR(180) NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    ip_address VARCHAR(45),
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_action (action),
    INDEX idx_audit_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 9. SERVICE_ENQUIRIES TABLE (Commercial Client Leads & CRM Pipeline)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS service_enquiries;
CREATE TABLE service_enquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference_id VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(30),
    service_title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('NEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
    notified_email VARCHAR(180) NOT NULL DEFAULT 'digifoxneotech@gmail.com',
    notification_status VARCHAR(60) DEFAULT 'OUTBOX_RECORDED_DIGIFOX_EMAIL',
    admin_notes TEXT,
    assigned_to_user_id BIGINT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_enquiry_assignee FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_enquiry_status (status),
    INDEX idx_enquiry_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 9B. ENQUIRY_NOTIFICATIONS TABLE (Service Lead Email Dispatch Ledger)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS enquiry_notifications;
CREATE TABLE enquiry_notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enquiry_id BIGINT NOT NULL,
    recipient_email VARCHAR(180) NOT NULL,
    client_email VARCHAR(180) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_preview TEXT NOT NULL,
    delivery_status VARCHAR(60) NOT NULL DEFAULT 'OUTBOX_RECORDED_DIGIFOX_EMAIL',
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_enqnotif_enquiry FOREIGN KEY (enquiry_id) REFERENCES service_enquiries(id) ON DELETE CASCADE,
    INDEX idx_enqnotif_enquiry (enquiry_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 10. EVALUATOR_REMARKS TABLE (Institutional / AICTE Inspection Reviews)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS evaluator_remarks;
CREATE TABLE evaluator_remarks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id BIGINT NOT NULL,
    evaluator_user_id BIGINT NOT NULL,
    recommendation ENUM('SATISFACTORY_CREDIT_ELIGIBLE', 'NEEDS_IMPROVEMENT', 'EXCEPTIONAL_DISTINCTION', 'AUDIT_HOLD') NOT NULL DEFAULT 'SATISFACTORY_CREDIT_ELIGIBLE',
    remark_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_remark_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
    CONSTRAINT fk_remark_evaluator FOREIGN KEY (evaluator_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_remark_enrollment (enrollment_id),
    INDEX idx_remark_evaluator (evaluator_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 9. SERVICE_ENQUIRIES TABLE (BR-02 Commercial Lead Capture & Admin CRM)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS service_enquiries;
CREATE TABLE service_enquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(30),
    service_title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    pipeline_status ENUM('NEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_enquiry_status (pipeline_status),
    INDEX idx_enquiry_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 10. TEACHER_COURSE_ASSIGNMENTS TABLE (Faculty <-> Course Mapping)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS teacher_course_assignments;
CREATE TABLE teacher_course_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    internship_id BIGINT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tca_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_tca_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    UNIQUE KEY uk_teacher_course (user_id, internship_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 11. AUTH_SESSIONS TABLE (JWT Session Registry & Revocation)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS auth_sessions;
CREATE TABLE auth_sessions (
    session_id VARCHAR(96) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    role VARCHAR(50) NOT NULL,
    device_fingerprint VARCHAR(128),
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revoked_reason VARCHAR(150),
    created_at BIGINT NOT NULL,
    last_seen_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_auth_sessions_user (user_id, is_revoked),
    INDEX idx_auth_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 12. TRUSTED_DEVICES TABLE (30-Day Cookie Device Trust & Revocation)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS trusted_devices;
CREATE TABLE trusted_devices (
    token_hash VARCHAR(128) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    device_fingerprint VARCHAR(128) NOT NULL,
    user_agent VARCHAR(255),
    ip_address VARCHAR(45),
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revoked_reason VARCHAR(150),
    created_at BIGINT NOT NULL,
    last_used_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    CONSTRAINT fk_trusted_device_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_trusted_devices_user (user_id, is_revoked),
    INDEX idx_trusted_devices_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 13. AUTH_OTP_RECORDS TABLE (Hashed OTP Storage & Attempt Counters)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS auth_otp_records;
CREATE TABLE auth_otp_records (
    otp_key VARCHAR(255) PRIMARY KEY,
    email VARCHAR(180) NOT NULL,
    purpose VARCHAR(50) NOT NULL,
    salt VARCHAR(64) NOT NULL,
    code_hash VARCHAR(128) NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    resend_available_at BIGINT NOT NULL,
    INDEX idx_auth_otp_email_purpose (email, purpose),
    INDEX idx_auth_otp_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 14. AUTH_SECURITY_EVENTS TABLE (Brute-Force & Anomaly Telemetry)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS auth_security_events;
CREATE TABLE auth_security_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL,
    email VARCHAR(180),
    event_type VARCHAR(80) NOT NULL,
    ip_address VARCHAR(45),
    device_fingerprint VARCHAR(128),
    details TEXT,
    created_at BIGINT NOT NULL,
    INDEX idx_auth_sec_user (user_id, created_at),
    INDEX idx_auth_sec_email (email, created_at),
    INDEX idx_auth_sec_ip (ip_address, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

