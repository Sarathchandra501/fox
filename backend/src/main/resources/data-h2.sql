-- ==============================================================================
-- DIGIFOX NEO TECHNOLOGIES - H2 INITIALIZATION SCRIPT
-- ==============================================================================

-- 1. Insert Initial Administrative and Evaluator Accounts
-- Default access password: Digifox@2026
INSERT INTO users (id, name, email, password_hash, role, status, phone, organization_or_college, enrollment_number, created_at, updated_at)
VALUES
(1, 'Digifox Director & Admin', 'admin@digifoxneo.com', '$2a$12$R9h/cIPz0gi.URNNWB32.O6r6c7hBvyu0XGvI85i4E2U2zWjR0kma', 'ROLE_ADMIN', 'ACTIVE', '+91 9876543210', 'DIGIFOX NEO TECHNOLOGIES', 'EMP-DFX-001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'Dr. R. K. Sharma (Institutional Evaluator)', 'evaluator@digifoxneo.com', '$2a$12$R9h/cIPz0gi.URNNWB32.O6r6c7hBvyu0XGvI85i4E2U2zWjR0kma', 'ROLE_EVALUATOR', 'ACTIVE', '+91 9123456789', 'Academic Evaluation Cell', 'EVAL-DFX-784', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 2. Insert Technical Internship Tracks
INSERT INTO internships (id, title, technology, duration, description, prerequisites, syllabus_summary, max_seats, aicte_curriculum_code, is_active, created_at, updated_at)
VALUES
(1, 'Enterprise Full Stack Java & Cloud Development', 'Java / Spring Boot / React', '16 Weeks', 'Comprehensive industry immersion covering microservices architecture, Spring Security, JWT, JPA/Hibernate, React.js frontend, Docker, and CI/CD pipelines.', 'Core Java, OOPs, Basic Web Concepts', 'Module 1: Advanced Java; Module 2: Spring Boot Microservices; Module 3: React SPA; Module 4: Cloud DevOps', 60, 'DFX-CSE-INT-2026-01', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'Python Development & Applied AI/ML', 'Python / Django / TensorFlow', '12 Weeks', 'Industry-led practical training in Python backend programming, data pipelines, RESTful APIs, and practical AI/Machine Learning models.', 'Python Fundamentals, Basic Statistics', 'Module 1: Python Core; Module 2: Django REST; Module 3: Pandas & NumPy; Module 4: Deep Learning', 50, 'DFX-CSE-INT-2026-02', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 'Modern Web Engineering & React Ecosystem', 'React.js / Node.js / Tailwind CSS', '12 Weeks', 'Hands-on enterprise frontend engineering with modern React 18+, Tailwind CSS styling, state machines, REST integrations, and high-performance WCAG accessibility.', 'HTML5, CSS3, JavaScript ES6+', 'Module 1: Modern JavaScript; Module 2: React Functional Components; Module 3: Context API; Module 4: Tailwind UI Systems', 50, 'DFX-CSE-INT-2026-03', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 'Enterprise Automation & Cloud DevOps', 'Docker / Kubernetes / Jenkins / AWS', '16 Weeks', 'Real-world infrastructure automation, cloud orchestration, containerization, and production release strategies.', 'Linux CLI, Networking fundamentals', 'Module 1: Linux & Shell Scripting; Module 2: Docker Containers; Module 3: CI/CD Pipelines; Module 4: Kubernetes Cluster Operations', 40, 'DFX-CSE-INT-2026-04', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
