-- ==============================================================================
-- DIGIFOX NEO TECHNOLOGIES - PRODUCTION INITIALIZATION SCRIPT
-- ==============================================================================

USE digifox_portal;

-- 1. Insert Administrative & Evaluation Reviewer Accounts
-- Default access password: "Digifox@2026"
-- BCrypt hash: $2a$12$R9h/cIPz0gi.URNNWB32.O6r6c7hBvyu0XGvI85i4E2U2zWjR0kma
INSERT INTO users (id, name, email, password_hash, role, status, phone, organization_or_college, enrollment_number) VALUES
(1, 'Digifox Director & Admin', 'admin@digifoxneo.com', '$2a$12$R9h/cIPz0gi.URNNWB32.O6r6c7hBvyu0XGvI85i4E2U2zWjR0kma', 'ROLE_ADMIN', 'ACTIVE', '+91 9876543210', 'DIGIFOX NEO TECHNOLOGIES', 'EMP-DFX-001'),
(2, 'Dr. R. K. Sharma (Institutional Evaluator)', 'evaluator@digifoxneo.com', '$2a$12$R9h/cIPz0gi.URNNWB32.O6r6c7hBvyu0XGvI85i4E2U2zWjR0kma', 'ROLE_EVALUATOR', 'ACTIVE', '+91 9123456789', 'Academic Evaluation Cell', 'EVAL-DFX-784');

-- 2. Insert Technical Internship Tracks
INSERT INTO internships (id, title, technology, duration, description, prerequisites, syllabus_summary, max_seats, aicte_curriculum_code, is_active) VALUES
(1, 'Enterprise Full Stack Java & Cloud Development', 'Java / Spring Boot / React', '16 Weeks', 'Comprehensive industry immersion covering microservices architecture, Spring Security, JWT, JPA/Hibernate, React.js frontend, Docker, and CI/CD pipelines.', 'Core Java, OOPs, Basic Web Concepts', 'Module 1: Advanced Java & Collections; Module 2: Spring Boot Microservices; Module 3: React.js SPA & Redux/Context; Module 4: Cloud Deployment & Testing', 60, 'DFX-CSE-INT-2026-01', TRUE),
(2, 'Python Development & Applied AI/ML', 'Python / Django / TensorFlow', '12 Weeks', 'Industry-led practical training in Python backend programming, data pipelines, RESTful APIs, and practical AI/Machine Learning models for enterprise data analytics.', 'Python Fundamentals, Basic Linear Algebra', 'Module 1: Advanced Python & AsyncIO; Module 2: Django REST Framework; Module 3: Pandas, NumPy & Scikit-learn; Module 4: Deep Learning with TensorFlow', 50, 'DFX-CSE-INT-2026-02', TRUE),
(3, 'Modern Web Engineering & React Ecosystem', 'React.js / Node.js / Tailwind CSS', '12 Weeks', 'Hands-on enterprise frontend engineering with modern React 18+, Tailwind CSS styling, state machines, REST integrations, and high-performance WCAG accessibility.', 'HTML5, CSS3, JavaScript ES6+', 'Module 1: Modern JavaScript & DOM; Module 2: React Functional Components & Hooks; Module 3: Context API & State Flow; Module 4: REST APIs & Tailwind UI', 50, 'DFX-CSE-INT-2026-03', TRUE),
(4, 'Enterprise Automation & Cloud DevOps', 'Docker / Kubernetes / Jenkins / AWS', '16 Weeks', 'Real-world infrastructure automation, cloud orchestration, containerization, and production release strategies.', 'Linux basics, Networking fundamentals', 'Module 1: Linux & Shell Scripting; Module 2: Docker Containerization; Module 3: CI/CD Pipelines with GitHub Actions; Module 4: Kubernetes Cluster Operations', 40, 'DFX-CSE-INT-2026-04', TRUE),
(5, 'Forward Deployed Engineering (FDE) & Applied AI Solutions', 'Python / FastAPI / React / LangGraph / AWS', '16 Weeks', 'Comprehensive engineering program combining full-stack development, Generative & Agentic AI, enterprise system integration, and cloud deployment.', 'Basic programming knowledge and computer fundamentals', 'Module 1: FDE Fundamentals; Module 2-3: Full Stack & Enterprise APIs; Module 4-5: Applied RAG & Agentic AI; Module 6-8: Cloud, Observability & Client Delivery', 45, 'DFX-CSE-INT-2026-05', TRUE);

-- 3. Insert System Audit Log
INSERT INTO audit_logs (action, performed_by, user_role, ip_address, details) VALUES
('SYSTEM_INITIALIZATION', 'admin@digifoxneo.com', 'ROLE_ADMIN', '127.0.0.1', 'Enterprise portal schema initialized for operations.');
