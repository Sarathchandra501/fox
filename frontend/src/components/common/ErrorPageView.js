import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Home,
  Compass,
  ArrowLeft,
  ShieldAlert,
  Lock,
  AlertTriangle,
  WifiOff,
  RefreshCw,
  LogOut,
  LogIn,
  Clock,
  FileWarning,
  Ban,
  Gauge,
  ServerCrash
} from 'lucide-react';

export const ERROR_PRESETS = {
  '400': {
    code: '400',
    badge: 'Error 400 • Bad Request',
    title: 'Invalid Request',
    description:
      'The request could not be processed because some submitted parameters or formatting were invalid.',
    hint: 'Review your input or return to the previous page and try again.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-amber-500/20 via-sky-500/10 to-transparent',
    Icon: FileWarning
  },
  '401': {
    code: '401',
    badge: 'Error 401 • Session Required',
    title: 'Authentication Required',
    description:
      'Your session has expired or you are not currently signed in to view this resource.',
    hint: 'Sign in again to continue securely in your workspace.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-[#C68A2B]/25 via-sky-500/10 to-transparent',
    Icon: LogIn
  },
  '403': {
    code: '403',
    badge: 'Error 403 • Access Restricted',
    title: 'Permission Required',
    description:
      'Your current session does not have permission to open this workspace or resource.',
    hint: 'Return to your authorized workspace or sign in with an account that has access.',
    accentBg: 'bg-red-500/15 border-red-400/35 text-red-300',
    ringGlow: 'from-red-500/20 via-[#C68A2B]/10 to-transparent',
    Icon: Lock
  },
  '404': {
    code: '404',
    badge: 'Error 404 • Not Found',
    title: 'Page Not Found',
    description:
      'The page or workspace route you requested does not exist, was moved, or is no longer available.',
    hint: 'Check the web address or use one of the verified navigation links below.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-[#C68A2B]/20 via-sky-500/10 to-transparent',
    Icon: ShieldAlert
  },
  '405': {
    code: '405',
    badge: 'Error 405 • Method Not Allowed',
    title: 'Action Not Supported',
    description:
      'The requested operation method is not permitted for this endpoint or resource.',
    hint: 'Use the standard navigation controls or return to the home page.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-amber-500/20 via-slate-500/10 to-transparent',
    Icon: Ban
  },
  '408': {
    code: '408',
    badge: 'Error 408 • Request Timeout',
    title: 'Request Timed Out',
    description:
      'The request took too long to complete due to a slow or interrupted network connection.',
    hint: 'Check your internet connection and retry the request.',
    accentBg: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
    ringGlow: 'from-sky-500/20 via-amber-500/10 to-transparent',
    Icon: Clock
  },
  '413': {
    code: '413',
    badge: 'Error 413 • Payload Too Large',
    title: 'File or Request Too Large',
    description:
      'The uploaded file or request exceeds the maximum allowed size limit.',
    hint: 'Reduce the file size or split the upload and try again.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-amber-500/20 via-rose-500/10 to-transparent',
    Icon: FileWarning
  },
  '429': {
    code: '429',
    badge: 'Error 429 • Too Many Requests',
    title: 'Rate Limit Reached',
    description:
      'Too many requests were sent in a short period. Automated rate protection is active.',
    hint: 'Please wait a moment before retrying.',
    accentBg: 'bg-amber-500/15 border-amber-400/35 text-[#e0a648]',
    ringGlow: 'from-amber-500/25 via-sky-500/10 to-transparent',
    Icon: Gauge
  },
  '500': {
    code: '500',
    badge: 'Error 500 • Application Fault',
    title: 'Something Went Wrong',
    description:
      'An unexpected rendering or application issue interrupted this view. No action is required on your part.',
    hint: 'Reload the workspace or return to the home page. Internal diagnostics are never exposed here.',
    accentBg: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
    ringGlow: 'from-rose-500/20 via-amber-500/10 to-transparent',
    Icon: AlertTriangle
  },
  '502': {
    code: '502',
    badge: 'Error 502 • Bad Gateway',
    title: 'Upstream Service Unavailable',
    description:
      'The application gateway received an invalid or unreachable response from the backend service.',
    hint: 'Please retry in a few seconds. Your stored data remains safe.',
    accentBg: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
    ringGlow: 'from-rose-500/20 via-sky-500/10 to-transparent',
    Icon: ServerCrash
  },
  '503': {
    code: '503',
    badge: 'Error 503 • Service Unavailable',
    title: 'Connection Interrupted',
    description:
      'The server or network connection is temporarily unavailable. Your saved account data remains safe.',
    hint: 'Verify your internet connection and retry in a few moments.',
    accentBg: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
    ringGlow: 'from-sky-500/20 via-[#C68A2B]/10 to-transparent',
    Icon: WifiOff
  },
  '504': {
    code: '504',
    badge: 'Error 504 • Gateway Timeout',
    title: 'Server Response Timed Out',
    description:
      'The upstream server did not respond in time while processing your request.',
    hint: 'Wait a few seconds and try again.',
    accentBg: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
    ringGlow: 'from-sky-500/20 via-rose-500/10 to-transparent',
    Icon: Clock
  }
};

function SafeActionLink({ to, useRouterLinks, className, children }) {
  if (!useRouterLinks) {
    return (
      <a href={to} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

const ErrorPageView = ({
  code = '404',
  homePath = '/',
  homeLabel = 'Back to Home',
  showExplore = false,
  showSignIn = false,
  useRouterLinks = true,
  onRetry = null,
  onSwitchAccount = null
}) => {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const resolvedKey = isOffline && code === '500' ? '503' : String(code);
  const preset = ERROR_PRESETS[resolvedKey] || ERROR_PRESETS['404'];
  const Icon = preset.Icon;

  return (
    <section
      aria-labelledby="digifox-error-title"
      className="relative min-h-[76vh] flex items-center justify-center px-4 py-14 sm:py-20 text-slate-100 overflow-hidden"
    >
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[540px] h-[320px] sm:h-[540px] rounded-full bg-radial bg-gradient-to-tr ${preset.ringGlow} blur-3xl opacity-70`}
      />

      <div className="relative z-10 max-w-xl w-full bg-[#071c30]/90 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-10 text-center shadow-2xl space-y-6">
        {/* Oversized Typographic Status Watermark */}
        <div className="relative flex flex-col items-center">
          <span
            aria-hidden="true"
            className="text-6xl sm:text-8xl font-black font-heading tracking-tighter text-white/[0.06] select-none leading-none"
          >
            {preset.code}
          </span>
          <div className={`-mt-6 sm:-mt-8 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider ${preset.accentBg}`}>
            <Icon className="w-4 h-4 shrink-0" />
            <span>{preset.badge}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <h1 id="digifox-error-title" className="text-2xl sm:text-4xl font-extrabold text-white font-heading">
            {preset.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md mx-auto">
            {preset.description}
          </p>
          <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
            {preset.hint}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {showSignIn && (
            <SafeActionLink
              to="/login"
              useRouterLinks={useRouterLinks}
              className="btn-sheen min-h-[2.75rem] px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition shadow-md"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </SafeActionLink>
          )}

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-sheen min-h-[2.75rem] px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition shadow-md"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          )}

          <SafeActionLink
            to={homePath}
            useRouterLinks={useRouterLinks}
            className={`min-h-[2.75rem] px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${
              onRetry || showSignIn
                ? 'bg-white/10 hover:bg-white/20 border border-white/15 text-white'
                : 'btn-sheen bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 shadow-md'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>{homeLabel}</span>
          </SafeActionLink>

          {showExplore && (
            <SafeActionLink
              to="/internships"
              useRouterLinks={useRouterLinks}
              className="min-h-[2.75rem] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 transition"
            >
              <Compass className="w-4 h-4 text-[#e0a648]" />
              <span>Explore Training</span>
            </SafeActionLink>
          )}

          {onSwitchAccount && (
            <button
              type="button"
              onClick={onSwitchAccount}
              className="min-h-[2.75rem] px-5 py-2.5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Switch Account</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.history.back()}
            className="min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-[#041221] hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
        </div>

        {/* Non-Sensitive Status Footer */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>DIGIFOX NEO TECHNOLOGIES</span>
          <span>REF: DFX-ERR-{preset.code}</span>
        </div>
      </div>
    </section>
  );
};

export default ErrorPageView;
