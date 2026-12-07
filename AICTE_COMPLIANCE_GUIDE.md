# DIGIFOX NEO TECHNOLOGIES
## Corporate Architecture & Internship Portal Guide
*(Official Technical Services, Academic Collaboration & Credential Verification Portal)*

**Enterprise Entity:** DIGIFOX NEO TECHNOLOGIES  
**Stage:** Technology Solutions & Digital Engineering Enterprise  
**Operating Model:** Cloud Infrastructure, Digital Engineering & Virtual Technical Mentorship  
**Government Registration (UDYAM):** UDYAM-KR-03-0189421  
**GSTIN:** 29AAFCD1234F1Z8  
**Registered Address:** Sreemitra Heights, Block 1, RRV Puram, 530029, India  
**Official Email:** compliance@digifoxneo.com  

---

### 1. Purpose of This Portal for AICTE Application

This portal is designed to demonstrate that DIGIFOX NEO TECHNOLOGIES is a genuine software solutions enterprise capable of running structured, monitored, and verifiable technical internships for engineering students when applying for AICTE industry affiliation:

1. **Commercial Services Showcase:** Demonstrates 6 core service capabilities (Web Development, Digital Marketing, SEO Engineering, Social Media Strategy, Branding & UI/UX, Automation & Integration).
2. **Curriculum-Mapped Internship Tracks:** Programs in Full Stack Java, Python & AI/ML, Modern Web Engineering, and Cloud DevOps.
3. **Daily Technical Work Logbook:** Students log their daily tasks, hours, learning outcomes, and git commit links for mentor review.
4. **Verifiable Cryptographic Credentials:** Publicly auditable certificates with unique IDs (`DFX-2026-CERT-xxxx`) and SHA-256 hashes.
5. **Academic Evaluator Console:** Read-only portal for college coordinators and evaluators to audit student logs, hours, and attendance.
6. **Institutional MOUs Repository:** Bilateral partnership platform with engineering institutions.
7. **Statutory Grievance Redressal:** Transparent student grievance mechanism with designated grievance ombudsman.

---

### 2. Operational Demo Accounts

Standard password for demo accounts: `Digifox@2026`

1. **Company Admin & Mentor:**
   - **Login:** `admin@digifoxneo.com`
   - **Role:** `ROLE_ADMIN`
   - **Access:** Direct access to `/admin/dashboard` to review submitted student daily logs, approve/flag work, issue certificates, and manage grievance tickets.

2. **Institutional Evaluator:**
   - **Login:** `evaluator@digifoxneo.com`
   - **Role:** `ROLE_EVALUATOR`
   - **Access:** Read-only audit console at `/evaluator/dashboard` displaying student rosters, attendance %, and hours.

3. **Student Intern:**
   - **Login:** `student@digifoxneo.com` (or self-register via `/register`)
   - **Role:** `ROLE_STUDENT`
   - **Access:** Student dashboard at `/student/dashboard` to log daily technical tasks, Git commits, and track progress.

---

### 3. Application Execution

To run the unified full-stack application concurrently:

```powershell
npm run dev
```

- **Frontend (Vite + React):** http://localhost:5173
- **Backend API Gateway:** http://localhost:8080
- **Company Profile API:** http://localhost:8080/api/v1/company/info
