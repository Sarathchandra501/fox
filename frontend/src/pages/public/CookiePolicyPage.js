import React from 'react';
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
            <div className="border-b border-white/15 pb-6 space-y-2 flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Cookie className="w-3.5 h-3.5 text-[#C68A2B]" /> Cookies &amp; Local Storage
                </div>
                <h1 className="text-3xl font-extrabold text-white">Cookie Policy</h1>
                <p className="text-xs sm:text-sm text-slate-300">
                  DIGIFOX NEO TECHNOLOGIES • Updated December 2026
                </p>
              </div>
              <button
                type="button"
                onClick={openPreferences}
                className="h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Manage Cookie Preferences</span>
              </button>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. Overview of Browser Storage</h2>
              <p>
                The DIGIFOX NEO TECHNOLOGIES portal uses essential browser storage (<code className="text-[#e0a648]">localStorage</code>) and minimal cookie/storage keys to authenticate role-based sessions, protect against unauthorized access, and remember your consent choices.
              </p>
            </section>

            <section className="space-y-3 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Categories We Use</h2>
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/85 text-slate-200 uppercase border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4">Key / Category</th>
                      <th className="py-3 px-4">Purpose</th>
                      <th className="py-3 px-4">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-3 px-4 font-mono text-[#e0a648]">digifox_token</td>
                      <td className="py-3 px-4">Stores signed HS256 JWT Bearer token for Student, Teacher, Evaluator, and Admin sessions.</td>
                      <td className="py-3 px-4">Strictly Necessary</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono text-[#e0a648]">digifox_user</td>
                      <td className="py-3 px-4">Caches non-sensitive profile metadata (name, role, institution) for role routing.</td>
                      <td className="py-3 px-4">Strictly Necessary</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono text-[#e0a648]">digifox_cookie_consent</td>
                      <td className="py-3 px-4">Records your Accept, Reject, or custom Preferences selection.</td>
                      <td className="py-3 px-4">Strictly Necessary</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono text-sky-300">UI &amp; Analytics</td>
                      <td className="py-3 px-4">Optional preferences and aggregate performance diagnostics when enabled.</td>
                      <td className="py-3 px-4">Optional (Consent-Gated)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. Managing or Revoking Consent</h2>
              <p>
                You can update or withdraw non-essential consent at any time using the <strong>Manage Cookie Preferences</strong> button above or via <strong>Cookie Preferences</strong> in the footer. Clearing your browser storage will also sign you out and reset consent prompts.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. Contact</h2>
              <p>
                Questions about cookies or data storage can be directed to{' '}
                <strong className="text-[#e0a648]">digifoxneotech@gmail.com</strong>.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default CookiePolicyPage;
