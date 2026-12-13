import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, SlidersHorizontal, Check, X } from 'lucide-react';
import { MOTION_EASE } from './MotionPrimitives';

const CONSENT_STORAGE_KEY = 'digifox_cookie_consent';

const DEFAULT_PREFERENCES = {
  necessary: true,
  preferences: true,
  analytics: false
};

const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setPrefs({
            necessary: true,
            preferences: Boolean(parsed.preferences),
            analytics: Boolean(parsed.analytics)
          });
        }
      }
    } catch (e) {
      setVisible(true);
    }

    const openPrefsHandler = () => {
      setVisible(true);
      setShowPrefs(true);
    };
    window.addEventListener('digifox:open-cookie-preferences', openPrefsHandler);
    return () => window.removeEventListener('digifox:open-cookie-preferences', openPrefsHandler);
  }, []);

  const persistConsent = (nextPrefs) => {
    try {
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({
          ...nextPrefs,
          necessary: true,
          updatedAt: new Date().toISOString()
        })
      );
    } catch (e) {
      // Ignore storage quota errors
    }
    setPrefs({ ...nextPrefs, necessary: true });
    setShowPrefs(false);
    setVisible(false);
  };

  const handleAcceptAll = () => {
    persistConsent({ necessary: true, preferences: true, analytics: true });
  };

  const handleRejectNonEssential = () => {
    persistConsent({ necessary: true, preferences: false, analytics: false });
  };

  const handleSavePrefs = () => {
    persistConsent(prefs);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 32, opacity: 0 }}
          transition={{ duration: 0.28, ease: MOTION_EASE }}
          role="dialog"
          aria-label="Cookie and Storage Consent"
          className="fixed bottom-4 left-4 right-4 z-[80] max-w-4xl mx-auto bg-[#071c30]/95 backdrop-blur-xl border border-[#C68A2B]/40 rounded-2xl shadow-2xl shadow-black/60 p-5 sm:p-6 text-slate-100 print:hidden"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                <Cookie className="w-4 h-4 text-[#C68A2B]" />
                <span>Cookie &amp; Browser Storage Notice</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                We use strictly necessary browser storage to keep your portal session secure and remember your privacy choices, alongside optional preference and diagnostic storage only with your permission. Review our{' '}
                <Link to="/cookies" className="text-[#e0a648] hover:underline font-semibold">
                  Cookie Policy
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-[#e0a648] hover:underline font-semibold">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPrefs((prev) => !prev)}
                className="h-9 px-3.5 rounded-xl bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#e0a648]" />
                <span>Preferences</span>
              </button>
              <button
                type="button"
                onClick={handleRejectNonEssential}
                className="h-9 px-3.5 rounded-xl bg-[#041221] hover:bg-[#0d2740] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="btn-sheen h-9 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept</span>
              </button>
            </div>
          </div>

          {showPrefs && (
            <div className="mt-4 pt-4 border-t border-white/10 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#041221]/80 p-3 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>Strictly Necessary</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Always On</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Essential sign-in session security, role authorization, and saved privacy choices.
                  </p>
                </div>

                <label className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 cursor-pointer flex flex-col justify-between">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>UI &amp; Portal Preferences</span>
                    <input
                      type="checkbox"
                      checked={prefs.preferences}
                      onChange={(e) => setPrefs({ ...prefs, preferences: e.target.checked })}
                      className="accent-[#C68A2B] w-4 h-4"
                    />
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Remembers dashboard tab filters and visual interaction settings.
                  </p>
                </label>

                <label className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 cursor-pointer flex flex-col justify-between">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>Analytics &amp; Diagnostics</span>
                    <input
                      type="checkbox"
                      checked={prefs.analytics}
                      onChange={(e) => setPrefs({ ...prefs, analytics: e.target.checked })}
                      className="accent-[#C68A2B] w-4 h-4"
                    />
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Helps us improve portal responsiveness and course catalog usability.
                  </p>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSavePrefs}
                  className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs transition"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CookieConsentBanner;
