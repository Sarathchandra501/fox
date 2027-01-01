const ORIGIN_KEY = 'dfx_layout_origin';

/**
 * Per-tab layout origin tracking via sessionStorage so a student browsing
 * Academy in one tab and corporate pages in another tab never overwrite each other.
 */
export function setLayoutOrigin(origin) {
  try {
    if (typeof window === 'undefined') return;
    if (origin === 'academy' || origin === 'corporate') {
      window.sessionStorage.setItem(ORIGIN_KEY, origin);
    }
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

export function getLayoutOrigin() {
  try {
    if (typeof window === 'undefined') return 'corporate';
    const val = window.sessionStorage.getItem(ORIGIN_KEY);
    return val === 'academy' ? 'academy' : 'corporate';
  } catch {
    return 'corporate';
  }
}

export function isAcademyPrimaryRoute(pathname) {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
  return (
    clean === '/academy' ||
    clean.startsWith('/academy/') ||
    clean === '/internships' ||
    clean.startsWith('/internships/') ||
    clean === '/mous'
  );
}

export function isCorporatePrimaryRoute(pathname) {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
  return (
    clean === '/' ||
    clean === '/about' ||
    clean === '/services' ||
    clean.startsWith('/services/') ||
    clean === '/careers' ||
    clean.startsWith('/careers/') ||
    clean === '/portfolio'
  );
}

export function shouldUseAcademyLayout(location) {
  const pathname = location?.pathname || '/';
  if (isAcademyPrimaryRoute(pathname)) return true;
  if (isCorporatePrimaryRoute(pathname)) return false;

  const params = new URLSearchParams(location?.search || '');
  const fromParam = params.get('from');
  if (fromParam === 'academy') return true;
  if (fromParam === 'corporate') return false;

  if (location?.state?.fromAcademy === true) return true;
  if (location?.state?.fromAcademy === false) return false;

  return getLayoutOrigin() === 'academy';
}
