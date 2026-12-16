const GA_ID_PATTERN = /^G-[A-Z0-9]{6,14}$/i;
const GSC_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

let gaLoaded = false;

function hasAnalyticsConsent() {
  try {
    const raw = localStorage.getItem('digifox_cookie_consent');
    if (!raw) return true; // Default non-blocking unless user explicitly opted out to essential-only
    const parsed = JSON.parse(raw);
    return parsed?.analytics !== false;
  } catch {
    return true;
  }
}

export function initSearchConsoleMeta() {
  if (typeof document === 'undefined') return;
  const rawToken = typeof import.meta !== 'undefined' ? String(import.meta.env?.VITE_GSC_VERIFICATION || '').trim() : '';
  if (!rawToken || !GSC_TOKEN_PATTERN.test(rawToken)) return;

  let meta = document.querySelector('meta[name="google-site-verification"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'google-site-verification');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', rawToken);
}

export function initGoogleAnalytics() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || gaLoaded) return;
  const gaId = typeof import.meta !== 'undefined' ? String(import.meta.env?.VITE_GA_MEASUREMENT_ID || '').trim() : '';
  if (!gaId || !GA_ID_PATTERN.test(gaId) || !hasAnalyticsConsent()) return;

  gaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId, { send_page_view: false, anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(script);
}

export function trackPageView(pathname, title) {
  if (typeof window === 'undefined') return;
  const gaId = typeof import.meta !== 'undefined' ? String(import.meta.env?.VITE_GA_MEASUREMENT_ID || '').trim() : '';
  if (!gaId || !GA_ID_PATTERN.test(gaId) || !hasAnalyticsConsent()) return;
  if (!gaLoaded) initGoogleAnalytics();
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pathname,
      page_title: title
    });
  }
}
