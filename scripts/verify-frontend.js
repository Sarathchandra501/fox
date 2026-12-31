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

// 7. Automated SEO, Trailing-Slash & Indexing Regression Checks
const wranglerCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'frontend', 'wrangler.jsonc'), 'utf8'));
check(
  wranglerCfg?.assets?.html_handling === 'drop-trailing-slash',
  'wrangler.jsonc uses html_handling: "drop-trailing-slash" to match canonicals & sitemap'
);
check(
  appSrc.includes("pathname.replace(/\\/+$/, '')"),
  'App.js ScrollManager normalizes trailing slashes before ROUTE_SEO_META lookup'
);

const robotsTxt = fs.readFileSync(path.join(ROOT, 'frontend', 'public', 'robots.txt'), 'utf8');
check(
  !/^Disallow:\s*\/\s*$/m.test(robotsTxt),
  'robots.txt does not globally disallow /'
);

const sitemapXml = fs.readFileSync(path.join(ROOT, 'frontend', 'public', 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(sitemapUrls.length >= 19, `sitemap.xml contains ${sitemapUrls.length} public URLs`);

const seenCanonicals = new Set();
for (const urlStr of sitemapUrls) {
  const u = new URL(urlStr);
  const routePath = u.pathname;
  const relFile =
    routePath === '/'
      ? path.join(DIST, 'index.html')
      : path.join(DIST, ...routePath.split('/').filter(Boolean), 'index.html');
  assert(fs.existsSync(relFile), `Missing pre-rendered HTML for sitemap route ${routePath}: ${relFile}`);
  const html = fs.readFileSync(relFile, 'utf8');

  const robotsMatches = html.match(/<meta\s+name="robots"\s+content="([^"]*)"\s*\/?>/gi) || [];
  assert.strictEqual(robotsMatches.length, 1, `Expected exactly 1 robots meta tag on ${routePath}, got ${robotsMatches.length}`);
  assert(
    /content="index,\s*follow"/i.test(robotsMatches[0]) && !/noindex/i.test(robotsMatches[0]),
    `Public route ${routePath} must allow indexing (got ${robotsMatches[0]})`
  );

  const canonMatches = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?>/gi) || [];
  assert.strictEqual(canonMatches.length, 1, `Expected exactly 1 canonical tag on ${routePath}, got ${canonMatches.length}`);
  assert(
    canonMatches[0].includes(`href="${urlStr}"`),
    `Canonical mismatch on ${routePath}: expected ${urlStr}, got ${canonMatches[0]}`
  );
  assert(!seenCanonicals.has(urlStr), `Duplicate canonical URL in sitemap: ${urlStr}`);
  seenCanonicals.add(urlStr);

  assert(/<title>[^<]+<\/title>/i.test(html), `Missing <title> on ${routePath}`);
  assert(/<meta\s+name="description"\s+content="[^"]+"/i.test(html), `Missing meta description on ${routePath}`);
  assert(/<h1[^>]*>[\s\S]*?<\/h1>/i.test(html), `Missing <h1> content on ${routePath}`);
}
check(true, `All ${sitemapUrls.length} public sitemap HTML files are indexable, canonical-consistent, and non-duplicate`);

const privateRoutes = [
  '/login',
  '/register',
  '/student/dashboard',
  '/teacher/dashboard',
  '/evaluator/dashboard',
  '/admin/dashboard'
];
for (const routePath of privateRoutes) {
  const relFile = path.join(DIST, ...routePath.split('/').filter(Boolean), 'index.html');
  assert(fs.existsSync(relFile), `Missing pre-rendered shell for private route ${routePath}`);
  const html = fs.readFileSync(relFile, 'utf8');
  const robotsMatches = html.match(/<meta\s+name="robots"\s+content="([^"]*)"\s*\/?>/gi) || [];
  assert.strictEqual(robotsMatches.length, 1, `Expected exactly 1 robots meta tag on ${routePath}`);
  assert(/content="noindex,\s*nofollow"/i.test(robotsMatches[0]), `Private route ${routePath} must remain noindex, nofollow`);
}
const notFoundHtml = fs.readFileSync(path.join(DIST, '404.html'), 'utf8');
assert(/<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i.test(notFoundHtml), 'dist/404.html must remain noindex, nofollow');
check(true, `All ${privateRoutes.length} private/auth routes + 404.html retain noindex, nofollow`);

// Automated internal broken-link check across pre-rendered public HTML files
const brokenLinks = [];
for (const urlStr of sitemapUrls) {
  const u = new URL(urlStr);
  const routePath = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
  const htmlFile = routePath === '/' ? path.join(DIST, 'index.html') : path.join(DIST, ...routePath.split('/').filter(Boolean), 'index.html');
  const html = fs.readFileSync(htmlFile, 'utf8');
  const hrefMatches = html.matchAll(/<a\s+[^>]*href="(\/[^"#?]*)"/gi);
  for (const m of hrefMatches) {
    const target = m[1].replace(/\/+$/, '') || '/';
    const asFile = target === '/' ? path.join(DIST, 'index.html') : path.join(DIST, ...target.split('/').filter(Boolean));
    const asRoute = target === '/' ? path.join(DIST, 'index.html') : path.join(DIST, ...target.split('/').filter(Boolean), 'index.html');
    if (!fs.existsSync(asFile) && !fs.existsSync(asRoute)) {
      brokenLinks.push(`${routePath} -> ${m[1]}`);
    }
  }
}
check(brokenLinks.length === 0, `Zero broken internal links across ${sitemapUrls.length} public pages${brokenLinks.length ? `: ${brokenLinks.slice(0, 5).join(', ')}` : ''}`);

console.log(`\nALL ${passed} FRONTEND SMOKE CHECKS PASSED.`);
