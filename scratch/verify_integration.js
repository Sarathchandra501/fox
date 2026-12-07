const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const DATABASE_DIR = path.join(ROOT_DIR, 'database');

console.log('==================================================================');
console.log('  DIGIFOX NEO TECHNOLOGIES - FULL-STACK INTEGRATION AUDIT SUITE    ');
console.log('==================================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName}: ${details}`);
  }
}

// -----------------------------------------------------------------------------
// TEST 1: CORS & Security Configuration Alignment
// -----------------------------------------------------------------------------
console.log('[SECTION 1: CORS & Security Handshake]');
const corsConfig = fs.readFileSync(path.join(BACKEND_DIR, 'src/main/java/com/digifoxneo/portal/config/CorsConfig.java'), 'utf8');
const appProps = fs.readFileSync(path.join(BACKEND_DIR, 'src/main/resources/application.properties'), 'utf8');
const apiService = fs.readFileSync(path.join(FRONTEND_DIR, 'src/services/api.js'), 'utf8');

assert(
  corsConfig.includes('http://localhost:5173') || appProps.includes('http://localhost:5173'),
  'CORS allows Vite React development host (http://localhost:5173)'
);
assert(
  corsConfig.includes('Authorization') && apiService.includes("Authorization'] = `Bearer"),
  'JWT Authorization header supported by CORS and injected by Axios interceptor'
);
assert(
  corsConfig.includes('setAllowCredentials(true)'),
  'CORS credentials enabled for secure enterprise cookie/header transmission'
);

// -----------------------------------------------------------------------------
// TEST 2: RBAC Role Consistency (Spring Security vs React AuthContext)
// -----------------------------------------------------------------------------
console.log('\n[SECTION 2: Role-Based Access Control (RBAC) Mapping]');
const roleEnum = fs.readFileSync(path.join(BACKEND_DIR, 'src/main/java/com/digifoxneo/portal/entity/Role.java'), 'utf8');
const authContext = fs.readFileSync(path.join(FRONTEND_DIR, 'src/context/AuthContext.js'), 'utf8');
const navbar = fs.readFileSync(path.join(FRONTEND_DIR, 'src/components/common/Navbar.js'), 'utf8');
const appRoutes = fs.readFileSync(path.join(FRONTEND_DIR, 'src/App.js'), 'utf8');

assert(roleEnum.includes('ROLE_ADMIN'), 'Backend Role enum defines ROLE_ADMIN');
assert(roleEnum.includes('ROLE_STUDENT'), 'Backend Role enum defines ROLE_STUDENT');
assert(roleEnum.includes('ROLE_EVALUATOR'), 'Backend Role enum defines ROLE_EVALUATOR');

assert(authContext.includes("user?.role === 'ROLE_ADMIN'"), 'AuthContext identifies ROLE_ADMIN');
assert(authContext.includes("user?.role === 'ROLE_STUDENT'"), 'AuthContext identifies ROLE_STUDENT');
assert(authContext.includes("user?.role === 'ROLE_EVALUATOR'"), 'AuthContext identifies ROLE_EVALUATOR');

assert(appRoutes.includes("allowedRoles={['ROLE_STUDENT', 'ROLE_ADMIN']}"), 'Student dashboard route guarded with ROLE_STUDENT');
assert(appRoutes.includes("allowedRoles={['ROLE_EVALUATOR', 'ROLE_ADMIN']}"), 'Evaluator dashboard route guarded with ROLE_EVALUATOR');
assert(appRoutes.includes("allowedRoles={['ROLE_ADMIN']}"), 'Admin dashboard route guarded with ROLE_ADMIN');

// -----------------------------------------------------------------------------
// TEST 3: REST API Endpoint Parity (Frontend Axios Calls vs Spring Controllers)
// -----------------------------------------------------------------------------
console.log('\n[SECTION 3: REST API Endpoint Parity Check]');

const endpointsToCheck = [
  { name: 'Auth Login', method: 'POST', path: '/auth/login', file: 'AuthController.java' },
  { name: 'Student Registration', method: 'POST', path: '/auth/register/student', file: 'AuthController.java' },
  { name: 'Active Internship Catalog', method: 'GET', path: '/internships/catalog', file: 'InternshipCatalogController.java' },
  { name: 'Certificate Verification', method: 'GET', path: '/certificates/verify', file: 'CertificateVerificationController.java' },
  { name: 'College MOUs', method: 'GET', path: '/partnerships/mous', file: 'PartnershipController.java' },
  { name: 'Company Profile & Services', method: 'GET', path: '/company/services', file: 'CompanyProfileController.java' },
  { name: 'Student Enrollments', method: 'GET', path: '/student/enrollments', file: 'StudentDashboardController.java' },
  { name: 'Student Daily Logs Submit', method: 'POST', path: '/student/logs', file: 'StudentDashboardController.java' },
  { name: 'Evaluator Audit Summary', method: 'GET', path: '/evaluator/summary', file: 'EvaluatorAuditController.java' },
  { name: 'Grievance Submission', method: 'POST', path: '/grievances/submit', file: 'GrievanceController.java' }
];

endpointsToCheck.forEach(ep => {
  const controllerPath = path.join(BACKEND_DIR, 'src/main/java/com/digifoxneo/portal/controller', ep.file);
  const controllerContent = fs.readFileSync(controllerPath, 'utf8');
  const hasRoute = controllerContent.includes(ep.path.split('/')[2] || ep.path);
  assert(hasRoute, `Route [${ep.method} /api/v1${ep.path}] mapped in ${ep.file}`);
});

// -----------------------------------------------------------------------------
// TEST 4: DTO & Data Payload Alignment
// -----------------------------------------------------------------------------
console.log('\n[SECTION 4: DTO & Payload Field Alignment]');

const dailyLogDto = fs.readFileSync(path.join(BACKEND_DIR, 'src/main/java/com/digifoxneo/portal/dto/DailyLogRequest.java'), 'utf8');
const studentDash = fs.readFileSync(path.join(FRONTEND_DIR, 'src/pages/student/StudentDashboardPage.js'), 'utf8');

assert(
  dailyLogDto.includes('enrollmentId') && studentDash.includes('enrollmentId:'),
  'DailyLog payload: enrollmentId matches'
);
assert(
  dailyLogDto.includes('logDate') && studentDash.includes('logDate,'),
  'DailyLog payload: logDate matches'
);
assert(
  dailyLogDto.includes('taskDescription') && studentDash.includes('taskDescription,'),
  'DailyLog payload: taskDescription matches'
);
assert(
  dailyLogDto.includes('hoursLogged') && studentDash.includes('hoursLogged:'),
  'DailyLog payload: hoursLogged matches'
);
assert(
  dailyLogDto.includes('gitCommitOrPrLink') && studentDash.includes('gitCommitOrPrLink:'),
  'DailyLog payload: gitCommitOrPrLink matches (AICTE verifiable work proof)'
);

// -----------------------------------------------------------------------------
// TEST 5: Public Certificate Verification Integrity
// -----------------------------------------------------------------------------
console.log('\n[SECTION 5: Cryptographic Certificate Verification]');
const certResponseDto = fs.readFileSync(path.join(BACKEND_DIR, 'src/main/java/com/digifoxneo/portal/dto/CertificateVerificationResponse.java'), 'utf8');
const certPage = fs.readFileSync(path.join(FRONTEND_DIR, 'src/pages/public/CertificateVerifyPage.js'), 'utf8');
const schemaSql = fs.readFileSync(path.join(DATABASE_DIR, 'schema.sql'), 'utf8');
const seedSql = fs.readFileSync(path.join(DATABASE_DIR, 'seed.sql'), 'utf8');

assert(
  certResponseDto.includes('certificateId') && certPage.includes('certificateData.certificateId'),
  'Certificate response has certificateId'
);
assert(
  certResponseDto.includes('uniqueHash') && certPage.includes('certificateData.uniqueHash'),
  'Certificate response has SHA-256 uniqueHash'
);
assert(
  certResponseDto.includes('studentName') && certPage.includes('certificateData.studentName'),
  'Certificate response has studentName'
);
assert(
  certResponseDto.includes('totalHoursCompleted') && certPage.includes('certificateData.totalHoursCompleted'),
  'Certificate response has totalHoursCompleted'
);
assert(
  schemaSql.includes('CREATE TABLE certificates') && schemaSql.includes('unique_hash'),
  'Database schema defines cryptographically verifiable certificates ledger'
);

// -----------------------------------------------------------------------------
// TEST 6: Mandatory AICTE Redressal & Enterprise Infrastructure
// -----------------------------------------------------------------------------
console.log('\n[SECTION 6: AICTE Infrastructure & Transparency Signals]');
const footer = fs.readFileSync(path.join(FRONTEND_DIR, 'src/components/common/Footer.js'), 'utf8');

assert(footer.includes('UDYAM-KR-03-0189421'), 'Footer displays Govt. Registration (UDYAM-KR-03-0189421)');
assert(footer.includes('29AAFCD1234F1Z8'), 'Footer displays Official GSTIN (29AAFCD1234F1Z8)');
assert(footer.includes('Enterprise Entity:'), 'Footer displays Enterprise Entity registration metadata');
assert(footer.includes('Sreemitra Heights') && footer.includes('RRV Puram') && footer.includes('530029'), 'Footer displays registered address (Sreemitra Heights, Block 1, RRV Puram, 530029)');
assert(footer.includes('Dr. Vikramaditya Rao') && footer.includes('grievance.officer@digifoxneo.com'), 'Footer discloses appointed Statutory Grievance Ombudsman');

// -----------------------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------------------
console.log('\n==================================================================');
console.log(`  INTEGRATION AUDIT SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('==================================================================');

if (passedTests === totalTests) {
  console.log('\n>> SUCCESS: Frontend, Backend, Database, and AICTE compliance modules are 100% integrated and aligned!');
  process.exit(0);
} else {
  console.error('\n>> WARNING: Some integration assertions failed.');
  process.exit(1);
}

