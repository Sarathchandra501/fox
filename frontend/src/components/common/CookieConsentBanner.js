import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, SlidersHorizontal, Check, X, AlertCircle } from 'lucide-react';
import { MOTION_EASE } from './MotionPrimitives';

const CONSENT_STORAGE_KEY = 'digifox_cookie_consent';

const DEFAULT_PREFERENCES = {
  necessary: true,
  preferences: false,
  analytics: false
};

const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [savedPrefs, setSavedPrefs] = useState(DEFAULT_PREFERENCES);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const panelRef = useRef(null);
  const prefsRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const savedPrefsRef = useRef(DEFAULT_PREFERENCES);
  const openedFromFooterRef = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const loaded = {
            necessary: true,
            preferences: Boolean(parsed.preferences),
            analytics: Boolean(parsed.analytics)
          };
          savedPrefsRef.current = loaded;
          setPrefs(loaded);
          setSavedPrefs(loaded);
        }
      }
    } catch {
      setStorageUnavailable(true);
      setVisible(true);
    }

    const openPrefsHandler = () => {
      lastFocusedRef.current = document.activeElement;
      openedFromFooterRef.current = true;
      setStatusMessage('');
      setStatusError('');
      setPrefs(savedPrefsRef.current);
      setVisible(true);
      setShowPrefs(true);
    };
    window.addEventListener('digifox:open-cookie-preferences', openPrefsHandler);
    return () => window.removeEventListener('digifox:open-cookie-preferences', openPrefsHandler);
  }, []);

  useEffect(() => {
    if (!visible || !showPrefs) return undefined;
    const focusTimer = setTimeout(() => {
      if (prefsRef.current && typeof prefsRef.current.focus === 'function') {
        prefsRef.current.focus();
      } else if (panelRef.current && typeof panelRef.current.focus === 'function') {
        panelRef.current.focus();
      }
    }, 30);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPrefs(savedPrefs);
        setShowPrefs(false);
        setStatusError('');
        if (openedFromFooterRef.current) {
          openedFromFooterRef.current = false;
          setVisible(false);
        }
        if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
          lastFocusedRef.current.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, showPrefs, savedPrefs]);

  const persistConsent = (nextPrefs) => {
    setStatusError('');
    setStatusMessage('');
    const clean = {
      necessary: true,
      preferences: Boolean(nextPrefs.preferences),
      analytics: Boolean(nextPrefs.analytics)
    };
    try {
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({
          ...clean,
          updatedAt: new Date().toISOString()
        })
      );
      setStorageUnavailable(false);
      savedPrefsRef.current = clean;
      setPrefs(clean);
      setSavedPrefs(clean);
      setStatusMessage('Your privacy choices have been saved.');
      setShowPrefs(false);
      setVisible(false);
      if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
        lastFocusedRef.current.focus();
      }
    } catch {
      setStorageUnavailable(true);
      setStatusError("We couldn't save your choices. Please try again.");
    }
  };

  const handleAcceptAll = () => {
    persistConsent({ necessary: true, preferences: true, analytics: true });
  };

  const handleRejectOptional = () => {
    persistConsent({ necessary: true, preferences: false, analytics: false });
  };

  const handleSaveChoices = () => {
    persistConsent(prefs);
  };

  const handleCancel = () => {
    setPrefs(savedPrefs);
    setStatusError('');
    setShowPrefs(false);
    if (openedFromFooterRef.current) {
      openedFromFooterRef.current = false;
      setVisible(false);
    }
    if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
      lastFocusedRef.current.focus();
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={panelRef}
          tabIndex={-1}
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 32, opacity: 0 }}
          transition={{ duration: 0.28, ease: MOTION_EASE }}
          role="dialog"
          aria-modal="false"
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-4 right-4 z-[80] max-w-4xl mx-auto bg-[#071c30]/95 backdrop-blur-xl border border-[#C68A2B]/40 rounded-2xl shadow-2xl shadow-black/60 p-5 sm:p-6 text-slate-100 print:hidden"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                <Cookie className="w-4 h-4 text-[#C68A2B]" />
                <span>Cookie preferences</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                We use essential storage to keep you signed in and remember your privacy choices. With your permission, we also remember display settings and collect information about page performance. You can change your choices at any time. Read our{' '}
                <Link to="/cookies" className="text-[#e0a648] hover:underline font-semibold">
                  Cookie Policy
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-[#e0a648] hover:underline font-semibold">
                  Privacy Policy
                </Link>
                .
              </p>
              {storageUnavailable && (
                <p role="alert" className="text-xs text-amber-200 flex items-center gap-1.5 pt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>This browser can&apos;t save your choices. Optional storage remains off.</span>
                </p>
              )}
              {statusError && (
                <p role="alert" className="text-xs text-red-200 flex items-center gap-1.5 pt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{statusError}</span>
                </p>
              )}
              <span className="sr-only" aria-live="polite">{statusMessage}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setStatusError('');
                  setPrefs(savedPrefs);
                  setShowPrefs((prev) => !prev);
                }}
                className="h-9 px-3.5 rounded-xl bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#e0a648]" />
                <span>Manage preferences</span>
              </button>
              <button
                type="button"
                onClick={handleRejectOptional}
                className="h-9 px-3.5 rounded-xl bg-[#041221] hover:bg-[#0d2740] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
                <span>Reject optional</span>
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="btn-sheen h-9 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accept all</span>
              </button>
            </div>
          </div>

          {showPrefs && (
            <div
              ref={prefsRef}
              tabIndex={-1}
              className="mt-4 pt-4 border-t border-white/10 space-y-3 text-xs outline-none"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#041221]/80 p-3 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>Essential storage</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Always active</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Supports sign-in, security and saved privacy choices.
                  </p>
                </div>

                <label className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 cursor-pointer flex flex-col justify-between">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>Display preferences</span>
                    <input
                      type="checkbox"
                      checked={prefs.preferences}
                      onChange={(e) => setPrefs({ ...prefs, preferences: e.target.checked })}
                      className="accent-[#C68A2B] w-4 h-4"
                    />
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Remember my dashboard views and filters on this browser.
                  </p>
                </label>

                <label className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 cursor-pointer flex flex-col justify-between">
                  <div className="flex items-center justify-between font-bold text-white mb-1">
                    <span>Performance and diagnostics</span>
                    <input
                      type="checkbox"
                      checked={prefs.analytics}
                      onChange={(e) => setPrefs({ ...prefs, analytics: e.target.checked })}
                      className="accent-[#C68A2B] w-4 h-4"
                    />
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Allow DIGIFOX to collect page errors and loading times.
                  </p>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveChoices}
                  className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs transition"
                >
                  Save choices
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
