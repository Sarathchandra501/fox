import React from 'react';
import { Lock } from 'lucide-react';

const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-md space-y-8">

          <div className="border-b border-slate-200 pb-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-[#C68A2B]" /> Data Protection &amp; Privacy
            </div>
            <h1 className="text-3xl font-extrabold text-[#0a3d62]">Privacy Policy</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              DIGIFOX NEO TECHNOLOGIES • Aligned with the Digital Personal Data Protection (DPDP) Act, 2023
            </p>
          </div>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">1. Information We Collect</h2>
            <p>
              We collect basic profile details (name, email, phone number, USN/roll number, and college name) strictly to manage student internship enrollments, attendance records, mentor feedback, and academic credit reporting.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">2. Academic &amp; Institutional Sharing</h2>
            <p>
              Attendance percentages, approved technical hours, and evaluation remarks may be shared with authorized evaluators from your affiliated college or university for academic credit verification.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">3. Security Practices</h2>
            <p>
              Account passwords are encrypted with BCrypt hashing, all portal communication runs over HTTPS/TLS, and role-based access controls protect student and institutional data.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">4. Contact</h2>
            <p>
              For privacy questions or requests to update or review your records, contact us at:
              <strong className="block text-slate-900 mt-1">digifoxneotech@gmail.com</strong>
            </p>
          </section>

        </div>

      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
