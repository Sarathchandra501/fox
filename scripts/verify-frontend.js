// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - FRONTEND SECURITY, ROUTE & BUILD SMOKE SUITE
// Verifies routes, security invariants, and Vite dist bundle integrity.
// ==============================================================================

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'frontend', 'src');
const DIST = path.join(ROOT, 'frontend', 'dist');

function walkJs(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkJs(full));
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) out.push(full);
  }
  return out;
}

let passed = 0;
const check = (cond, msg) => {
  assert(cond, `FAILED: ${msg}`);
  passed += 1;
  console.log(`  [PASS] ${msg}`);
};

console.log('==================================================================');
console.log('  DIGIFOX FRONTEND SECURITY, ROUTE & BUNDLE SMOKE TESTS');
console.log('==================================================================');

// 1. Scan all frontend JS files for unsafe XSS/eval sinks
const jsFiles = walkJs(SRC);
check(jsFiles.length >= 25, `Scanned ${jsFiles.length} frontend source files`);
for (const file of jsFiles) {
  const content = fs.readFileSync(file, 'utf8');
  assert(!content.includes('dangerouslySetInnerHTML'), `Unsafe dangerouslySetInnerHTML in ${file}`);
  assert(!/\beval\s*\(/.test(content), `Unsafe eval() in ${file}`);
  assert(!/\bnew\s+Function\s*\(/.test(content), `Unsafe new Function() in ${file}`);
}
check(true, 'Zero XSS/eval sinks (dangerouslySetInnerHTML / eval / new Function)');

// 2. Verify App.js routes and lazy-loaded chunks
const appSrc = fs.readFileSync(path.join(SRC, 'App.js'), 'utf8');
for (const route of [
  '/',
  '/services',
  '/internships',
  '/mous',
  '/grievance',
  '/login',
  '/register',
  '/student/dashboard',
  '/teacher/dashboard',
  '/evaluator/dashboard',
  '/admin/dashboard'
]) {
  check(appSrc.includes(`path="${route}"`), `Route registered in App.js: ${route}`);
}
check(appSrc.includes('lazy(() => import('), 'App.js uses React.lazy code-splitting');
check(
  appSrc.includes('PublicOnlyRoute') &&
    appSrc.includes('path="/" element={<PublicOnlyRoute><LandingPage /></PublicOnlyRoute>}'),
  'App.js blocks landing page access while authenticated via PublicOnlyRoute'
);

const navSrc = fs.readFileSync(path.join(SRC, 'components', 'common', 'Navbar.js'), 'utf8');
check(
  navSrc.includes('visibleNavItems') && navSrc.includes('isAuthenticated ? dashboardPath :'),
  'Navbar.js hides Home/landing links and redirects brand logo to role dashboard when signed in'
);

// 3. Verify RegisterPage.js restricts self-registration to ROLE_STUDENT
const regSrc = fs.readFileSync(path.join(SRC, 'pages', 'public', 'RegisterPage.js'), 'utf8');
const rolesBlockMatch = regSrc.match(/const REGISTRATION_ROLES\s*=\s*\[([\s\S]*?)\];/);
assert(rolesBlockMatch, 'REGISTRATION_ROLES block missing in RegisterPage.js');
const rolesBlock = rolesBlockMatch[1];
check(
  rolesBlock.includes('ROLE_STUDENT') &&
    !rolesBlock.includes('ROLE_ADMIN') &&
    !rolesBlock.includes('ROLE_TEACHER') &&
    !rolesBlock.includes('ROLE_EVALUATOR'),
  'RegisterPage.js restricts public self-registration strictly to ROLE_STUDENT'
);

// 4. Verify ServiceEnquiryModal.js does not expose internal alert copy
const enqModalSrc = fs.readFileSync(path.join(SRC, 'components', 'common', 'ServiceEnquiryModal.js'), 'utf8');
check(
  !enqModalSrc.includes('email alert has been triggered'),
  'ServiceEnquiryModal.js does not leak internal email alert text'
);

// 5. Verify GrievanceRedressalPage.js enforces sign-in gate
const grievSrc = fs.readFileSync(path.join(SRC, 'pages', 'public', 'GrievanceRedressalPage.js'), 'utf8');
check(
  grievSrc.includes('isAuthenticated') && grievSrc.includes('/login'),
  'GrievanceRedressalPage.js enforces sign-in gate'
);

// 6. Verify Vite production build output
const distHtmlPath = path.join(DIST, 'index.html');
check(fs.existsSync(distHtmlPath), 'frontend/dist/index.html generated');
const distAssets = fs.readdirSync(path.join(DIST, 'assets'));
check(distAssets.some((f) => f.endsWith('.js')) && distAssets.some((f) => f.endsWith('.css')), 'frontend/dist/assets contains JS and CSS bundles');

console.log(`\nALL ${passed} FRONTEND SMOKE CHECKS PASSED.`);
