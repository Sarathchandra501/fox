import React from 'react';
import { Lock } from 'lucide-react';

const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-slate-200 shadow-md space-y-8">
          
          <div className="border-b border-slate-200 pb-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-[#C68A2B]" /> Data Protection & Privacy
            </div>
            <h1 className="text-3xl font-extrabold text-[#0a3d62]">Privacy Policy</h1>
            <p className="text-xs text-slate-500">
              DIGIFOX NEO TECHNOLOGIES • Compliant with Digital Personal Data Protection (DPDP) Act, 2023
            </p>
          </div>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">1. Information We Collect</h2>
            <p>
              We collect personal identifying information (Name, College Email, Phone Number, USN/Roll Number, Institutional Affiliation) solely for the purpose of maintaining legitimate student internship rosters, attendance logs, and verifiable certificate issuance.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">2. Public Verification Data Disclosure</h2>
            <p>
              To maintain academic credential transparency, certificates issued by DIGIFOX NEO TECHNOLOGIES expose non-sensitive credential data (Student Name, Program Title, College Name, Issue Date, and Project Title) on our public verification portal when queried using the unique Certificate ID.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">3. Security Measures</h2>
            <p>
              Passwords are cryptographically hashed using BCrypt (cost factor 12). All API endpoints transmit data over TLS encryption. Stateless JSON Web Tokens (JWT) are signed using 256-bit cryptographic keys.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">4. Data Protection Officer (DPO) Contact</h2>
            <p>
              For privacy queries or requests to review personal records, contact our Privacy Compliance Officer at:
              <strong className="block text-slate-900 mt-1">compliance@digifoxneo.com</strong>
            </p>
          </section>

        </div>

      </div>
    </div>
  );
};

export default PrivacyPolicyPage;

