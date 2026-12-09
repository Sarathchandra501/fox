import React from 'react';
import { Lock } from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-transparent py-10 sm:py-14 text-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal3DSection>
        <DepthSurface3D
          tiltStrength={1.5}
          spotlightColor="rgba(255, 255, 255, 0.04)"
          className="bg-[#071c30]/85 backdrop-blur-xl p-6 sm:p-10 rounded-2xl border border-white/[0.08] shadow-xl space-y-8"
        >

          <div className="border-b border-white/15 pb-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-[#C68A2B]" /> Data Protection &amp; Privacy
            </div>
            <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
            <p className="text-xs sm:text-sm text-slate-300">
              DIGIFOX NEO TECHNOLOGIES • Aligned with the Digital Personal Data Protection (DPDP) Act, 2023
            </p>
          </div>

          <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-[#e0a648]">1. Information We Collect</h2>
            <p>
              We collect basic profile details (name, email, phone number, USN/roll number, and college name) strictly to manage student internship enrollments, attendance records, mentor feedback, and academic credit reporting.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-[#e0a648]">2. Academic &amp; Institutional Sharing</h2>
            <p>
              Attendance percentages, approved technical hours, and evaluation remarks may be shared with authorized evaluators from your affiliated college or university for academic credit verification.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-[#e0a648]">3. Security Practices</h2>
            <p>
              Account passwords are encrypted with BCrypt hashing, all portal communication runs over HTTPS/TLS, and role-based access controls protect student and institutional data.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-[#e0a648]">4. Contact</h2>
            <p>
              For privacy questions or requests to update or review your records, contact us at:
              <strong className="block text-[#e0a648] mt-1">digifoxneotech@gmail.com</strong>
            </p>
          </section>

        </DepthSurface3D>
        </Reveal3DSection>

      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
