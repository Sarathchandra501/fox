import React from 'react';
import { Scale } from 'lucide-react';

const TermsOfServicePage = () => {
  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="bg-white p-8 sm:p-12 rounded-2xl border border-slate-200 shadow-md space-y-8">
          
          <div className="border-b border-slate-200 pb-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5 text-[#C68A2B]" /> Legal & Statutory Governance
            </div>
            <h1 className="text-3xl font-extrabold text-[#0a3d62]">Terms of Service</h1>
            <p className="text-xs text-slate-500">
              DIGIFOX NEO TECHNOLOGIES • Last Updated: January 2026
            </p>
          </div>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">1. Introduction & Statutory Status</h2>
            <p>
              These Terms of Service govern the access and use of web portals, internship systems, and technical services operated by DIGIFOX NEO TECHNOLOGIES (Registration ID: UDYAM-KR-03-0189421), registered under the Government of India.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">2. Internship Integrity & Code of Conduct</h2>
            <p>
              All student interns enrolled in our technical programs agree to adhere to professional engineering guidelines. Students must submit authentic daily logs detailing their technical activities, git commits, and task outcomes. Submitting fraudulent logs or misrepresenting work hours constitutes grounds for immediate termination without certificate issuance.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">3. Verifiable Certification & Revocation Rights</h2>
            <p>
              Certificates issued by DIGIFOX NEO TECHNOLOGIES carry a unique cryptographic SHA-256 hash published to our verifiable database. The company reserves the right to revoke any certificate if academic dishonesty, intellectual property breach, or code plagiarism is subsequently discovered.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">4. Grievance Redressal Mechanism</h2>
            <p>
              Students who experience academic or administrative grievances are entitled to submit tickets via our designated Grievance Redressal Portal, handled under the supervision of our Academic Ombudsman in accordance with institutional redressal standards.
            </p>
          </section>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">5. Governing Law & Jurisdiction</h2>
            <p>
              These terms are governed by the laws of India. Any legal disputes shall be subject to the exclusive jurisdiction of the competent courts in Visakhapatnam, Andhra Pradesh.
            </p>
          </section>

        </div>

      </div>
    </div>
  );
};

export default TermsOfServicePage;

