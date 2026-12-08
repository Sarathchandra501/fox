import React from 'react';
import { Scale } from 'lucide-react';

const TermsOfServicePage = () => {
  return (
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-md space-y-8">

          <div className="border-b border-slate-200 pb-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5 text-[#C68A2B]" /> Legal &amp; Portal Guidelines
            </div>
            <h1 className="text-3xl font-extrabold text-[#0a3d62]">Terms of Service</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              DIGIFOX NEO TECHNOLOGIES • Updated 2026
            </p>
          </div>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">1. Overview</h2>
            <p>
              These Terms of Service govern use of the web portals, client services, and training programs operated by DIGIFOX NEO TECHNOLOGIES (UDYAM Registration: UDYAM-KR-03-0189421).
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">2. Internship Conduct &amp; Authentic Work</h2>
            <p>
              Students enrolled in our technical cohorts agree to submit genuine daily logs reflecting their real engineering work, hours, and Git commits. Submitting false logs or plagiarized code may result in removal from the program.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">3. Completion Records</h2>
            <p>
              Program completion records are issued only after meeting minimum attendance and mentor evaluation criteria. DigiFox Neo Technologies reserves the right to revoke credentials if academic dishonesty or code plagiarism is found.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">4. Student Support &amp; Grievances</h2>
            <p>
              Students who experience academic or mentorship issues may submit a ticket anytime through the Grievance Cell for prompt review.
            </p>
          </section>

          <section className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-[#0a3d62]">5. Governing Law</h2>
            <p>
              These terms are governed by the laws of India, with jurisdiction in Visakhapatnam, Andhra Pradesh.
            </p>
          </section>

        </div>

      </div>
    </div>
  );
};

export default TermsOfServicePage;
