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
    role ENUM('ROLE_ADMIN', 'ROLE_STUDENT', 'ROLE_EVALUATOR') NOT NULL DEFAULT 'ROLE_STUDENT',
    status ENUM('ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED') NOT NULL DEFAULT 'PENDING_VERIFICATION',
    phone VARCHAR(20),
    organization_or_college VARCHAR(255),
    enrollment_number VARCHAR(100),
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
    description TEXT NOT NULL,
    prerequisites VARCHAR(255),
    syllabus_summary TEXT,
    max_seats INT DEFAULT 50,
    aicte_curriculum_code VARCHAR(50), -- Reference code for AICTE compliance mapping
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_enrollment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_enrollment_internship FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE RESTRICT,
    INDEX idx_enrollment_user (user_id),
    INDEX idx_enrollment_internship (internship_id),
    INDEX idx_enrollment_status (status)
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
    user_id BIGINT NOT NULL,
    category ENUM('TECHNICAL_MENTORSHIP', 'ATTENDANCE_LOGS', 'CERTIFICATION', 'HARASSMENT_ETHICS', 'INFRASTRUCTURE', 'OTHER') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    admin_response TEXT,
    resolved_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_grievance_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_grievance_user (user_id),
    INDEX idx_grievance_status (status)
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
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

