import React from 'react';
import { Link } from 'react-router-dom';
import { Cookie, SlidersHorizontal } from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const STORAGE_INVENTORY = [
  {
    name: 'digifox_session',
    provider: 'DIGIFOX API',
    type: 'HttpOnly Cookie · Essential storage',
    purpose: 'Keeps your signed-in portal session active. Set after login or OTP verification.',
    removal: 'Cleared on sign-out or session expiry.'
  },
  {
    name: 'digifox_csrf',
    provider: 'DIGIFOX API',
    type: 'Cookie · Essential storage',
    purpose: 'Double-submit CSRF protection token for state-changing requests.',
    removal: 'Cleared on sign-out or session expiry.'
  },
  {
    name: 'digifox_cookie_consent',
    provider: 'DIGIFOX Web',
    type: 'localStorage · Essential storage',
    purpose: 'Saves your privacy choices and timestamp so the notice remembers your selection.',
    removal: 'Remains until cleared by you or your browser.'
  },
  {
    name: 'digifox_user',
    provider: 'DIGIFOX Web',
    type: 'localStorage · Essential storage',
    purpose: 'Caches non-sensitive signed-in display details (name and role) for fast workspace rendering.',
    removal: 'Removed on sign-out or session expiry.'
  },
  {
    name: 'dfx_intro_seen',
    provider: 'DIGIFOX Web',
    type: 'sessionStorage · Essential storage',
    purpose: 'Prevents replaying the opening fox sequence during the same browser tab session.',
    removal: 'Cleared automatically when the browser tab closes.'
  },
  {
    name: 'digifox_enquiry_draft',
    provider: 'DIGIFOX Web',
    type: 'sessionStorage · Essential storage',
    purpose: 'Temporarily preserves unsent enquiry form entries in the current tab while you finish submitting.',
    removal: 'Cleared on submission or when the browser tab closes.'
  },
  {
    name: 'digifox_pending_enroll_course',
    provider: 'DIGIFOX Web',
    type: 'sessionStorage · Essential storage',
    purpose: 'Remembers the selected training track while redirecting a student through registration or sign-in.',
    removal: 'Cleared after enrollment or when the browser tab closes.'
  },
  {
    name: 'dfx_layout_origin',
    provider: 'DIGIFOX Web',
    type: 'sessionStorage · Essential storage',
    purpose: 'Remembers whether the current browser tab started in DIGIFOX Academy or the corporate website so shared pages (registration, sign-in and support) keep the matching navigation and footer.',
    removal: 'Cleared automatically when the browser tab closes.'
  }
];

const CookiePolicyPage = () => {
  const openPreferences = () => {
    window.dispatchEvent(new CustomEvent('digifox:open-cookie-preferences'));
  };

  return (
    <div className="min-h-screen bg-transparent py-10 sm:py-14 text-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal3DSection>
          <DepthSurface3D
            tiltStrength={1}
            spotlightColor="rgba(198, 138, 43, 0.05)"
            className="bg-[#051525]/92 backdrop-blur-xl p-6 sm:p-10 rounded-2xl border border-white/[0.08] shadow-2xl space-y-8"
          >
            <header className="border-b border-white/10 pb-6 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C68A2B]/10 border border-[#C68A2B]/30 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                <Cookie className="w-3.5 h-3.5" /> Cookies &amp; Browser Storage
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-100">
                    Cookie Policy
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    DIGIFOX NEO TECHNOLOGIES
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition self-start sm:self-auto"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Cookie Preferences
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-300/85 leading-7">
                DIGIFOX NEO TECHNOLOGIES uses cookies and other browser storage to maintain sign-in sessions and remember your privacy choices. This policy explains what the website stores, how long it remains on your browser and which settings you can change.
              </p>
            </header>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">01</span>
                <span>What browser storage does</span>
              </h2>
              <p>
                Cookies are small pieces of information that a website can store in your browser. Your browser may send them back to the site with later requests. Websites can also save information directly in the browser, such as a selected view or filter.
              </p>
            </section>

            <section className="space-y-3 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">02</span>
                <span>Categories and purpose</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="bg-[#041120]/75 p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-[#f0d090]">Essential storage</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">Active</span>
                  </div>
                  <p className="text-xs text-slate-300/80 leading-6">
                    Keeps your session active, supports account security and remembers your privacy choices. Always active where needed.
                  </p>
                </div>

                <div className="bg-[#041120]/75 p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-[#f0d090]">Display preferences</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300">Optional</span>
                  </div>
                  <p className="text-xs text-slate-300/80 leading-6">
                    Reserved for optional dashboard views and filters. No optional display-preference keys are currently written until enabled in a future release.
                  </p>
                </div>

                <div className="bg-[#041120]/75 p-4 rounded-xl border border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-[#f0d090]">Diagnostics</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/10 text-slate-300">Optional</span>
                  </div>
                  <p className="text-xs text-slate-300/80 leading-6">
                    Off until you explicitly opt in. Only loads analytics if configured for the deployment and permitted under your saved preference.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-3 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">03</span>
                <span>Verified storage inventory</span>
              </h2>
              <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#041120]/75">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[#e0a648] bg-white/[0.02]">
                      <th className="p-3 font-semibold">Key / Cookie</th>
                      <th className="p-3 font-semibold">Type &amp; Category</th>
                      <th className="p-3 font-semibold">Purpose</th>
                      <th className="p-3 font-semibold">Removal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {STORAGE_INVENTORY.map((row) => (
                      <tr key={row.name}>
                        <td className="p-3 align-top">
                          <code className="text-slate-100 font-mono">{row.name}</code>
                          <span className="block text-[10px] text-slate-400 mt-0.5">{row.provider}</span>
                        </td>
                        <td className="p-3 align-top text-slate-300/85 whitespace-nowrap">{row.type}</td>
                        <td className="p-3 align-top text-slate-300/80">{row.purpose}</td>
                        <td className="p-3 align-top text-slate-400">{row.removal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">04</span>
                <span>Managing your choices</span>
              </h2>
              <p>
                Select <strong className="text-slate-100">Accept all</strong> to allow both optional categories or <strong className="text-slate-100">Reject optional</strong> to keep only essential storage. To choose categories individually, select <strong className="text-slate-100">Manage preferences</strong>, adjust the settings and select <strong className="text-slate-100">Save choices</strong>.
              </p>
              <p>
                You can review your selection at any time through{' '}
                <button type="button" onClick={openPreferences} className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium cursor-pointer">
                  Cookie Preferences
                </button>{' '}
                in the footer. Clearing browser storage may sign you out or remove your saved choices.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">05</span>
                <span>Further information</span>
              </h2>
              <p>
                For details about how DIGIFOX handles personal information, read our{' '}
                <Link to="/privacy" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Terms of Service
                </Link>. You can use the privacy contacts listed in our Privacy Policy to ask about information associated with your browser or account.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default CookiePolicyPage;
