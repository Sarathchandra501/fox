import React from 'react';
import { Link } from 'react-router-dom';
import { Cookie, SlidersHorizontal } from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const CookiePolicyPage = () => {
  const openPreferences = () => {
    window.dispatchEvent(new CustomEvent('digifox:open-cookie-preferences'));
  };

  return (
    <div className="min-h-screen bg-transparent py-10 sm:py-14 text-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal3DSection>
          <DepthSurface3D
            tiltStrength={1.5}
            spotlightColor="rgba(255, 255, 255, 0.04)"
            className="bg-[#071c30]/85 backdrop-blur-xl p-6 sm:p-10 rounded-2xl border border-white/[0.08] shadow-xl space-y-8"
          >
            <div className="border-b border-white/15 pb-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Cookie className="w-3.5 h-3.5 text-[#C68A2B]" /> Cookies &amp; Browser Storage
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Cookie Policy</h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    DIGIFOX NEO TECHNOLOGIES • Last Updated: December 2026
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition self-start sm:self-auto"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Manage Cookie Preferences
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                This Cookie Policy explains clearly how DIGIFOX NEO TECHNOLOGIES uses cookies and modern browser storage across our public website and role-based learning and consulting portals. We keep storage lean, purposeful, and free of third-party advertising trackers.
              </p>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. What Are Cookies &amp; Browser Storage?</h2>
              <p>
                Cookies and browser local storage are small data entries saved in your browser so a web application can recognize your active sign-in session, protect against security threats, and remember preferences you intentionally select. They do not give us access to your personal files or device outside the portal.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Categories We Use &amp; Why</h2>
              <div className="space-y-3 pt-1">
                <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <strong className="text-white">Strictly Necessary Storage</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Always Active</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Essential to keep the website secure and functional, such as authenticating your portal session, preventing cross-site misuse, routing role dashboards safely, and saving your cookie consent choice so we do not re-prompt you on every page.
                  </p>
                </div>

                <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <strong className="text-white">UI &amp; Portal Preferences</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300">Optional (Consent-Based)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Remembers helpful interface choices, like selected cohort filters, layout views, and display preferences, to make repeat visits smoother. Disabled unless you opt in.
                  </p>
                </div>

                <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <strong className="text-white">Performance &amp; Reliability Diagnostics</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300">Optional (Consent-Based)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Helps our engineering team detect page errors, broken flows, and load bottlenecks across desktop and mobile browsers. We never sell diagnostic data or embed cross-site ad retargeting pixels.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. Your Choices &amp; How to Update Consent</h2>
              <p>
                You can <strong className="text-white">Accept All</strong>, <strong className="text-white">Reject Non-Essential</strong>, or tailor individual categories anytime using our{' '}
                <button type="button" onClick={openPreferences} className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Cookie Preferences
                </button>{' '}
                control or the link in our website footer. You may also clear or block storage directly in your browser settings, though clearing strictly necessary storage will sign you out of active portal sessions.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. Questions &amp; Related Policies</h2>
              <p>
                For full details on how we handle personal data, see our{' '}
                <Link to="/privacy" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Terms of Service
                </Link>, or write to us at <strong className="text-[#e0a648]">digifoxneotech@gmail.com</strong>.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default CookiePolicyPage;
