import React from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const TermsOfServicePage = () => {
  return (
    <div className="min-h-screen bg-transparent py-10 sm:py-14 text-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal3DSection>
          <DepthSurface3D
            tiltStrength={1}
            spotlightColor="rgba(198, 138, 43, 0.05)"
            className="bg-[#051525]/92 backdrop-blur-xl p-6 sm:p-10 rounded-2xl border border-white/[0.08] shadow-2xl space-y-8"
          >
            <header className="border-b border-white/10 pb-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C68A2B]/10 border border-[#C68A2B]/30 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                <Scale className="w-3.5 h-3.5" /> Client &amp; Portal Terms
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-100">
                Terms of Service
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                DIGIFOX NEO TECHNOLOGIES (UDYAM-AP-10-0153227)
              </p>
              <p className="text-xs sm:text-sm text-slate-300/85 leading-7 pt-1">
                These Terms govern your use of the DIGIFOX NEO TECHNOLOGIES website, student portal and institutional workspaces, with due regard to applicable Indian data protection and information technology laws. They explain the conditions for accessing our services, participating in programmes and using materials provided by DIGIFOX.
              </p>
            </header>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">01</span>
                <span>Scope and acceptance</span>
              </h2>
              <p>
                These Terms apply when you browse our website, submit an enquiry or application, or sign in to a DIGIFOX workspace. If you accept these Terms on behalf of an organisation, you must have authority to act for it.
              </p>
              <p>
                Our{' '}
                <Link to="/privacy" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Privacy Policy
                </Link>{' '}
                explains how we handle personal information. You can manage optional browser storage in{' '}
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('digifox:open-cookie-preferences'))}
                  className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium cursor-pointer"
                >
                  Cookie Preferences
                </button>{' '}
                or read our{' '}
                <Link to="/cookies" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Cookie Policy
                </Link>.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">02</span>
                <span>Business enquiries and project agreements</span>
              </h2>
              <p>
                We use your enquiry to understand your requirements and assess the proposed work. Submitting a project brief does not authorise us to begin delivery. The written agreement for your project sets out the scope, deliverables, milestones, payment terms and support arrangements.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">03</span>
                <span>Registration, programme schedules and completion</span>
              </h2>
              <p>
                Students can create their own accounts and verify their email addresses using a one-time password (OTP). Only DIGIFOX administrators can create accounts for teachers, evaluators and other administrators.
              </p>
              <p>
                Published programme durations are estimates. We confirm the duration and schedule for each cohort when the programme is finalised or during onboarding.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300/80">
                <li>The standard attendance requirement is 75%, unless an agreement with your institution specifies a different threshold.</li>
                <li>You must submit your own work, keep accurate activity records and complete the assessments required for your programme.</li>
                <li>Completion certificates depend on the applicable attendance, coursework and evaluation requirements. A certificate records programme completion. It does not guarantee employment. Your institution determines whether to award academic credit.</li>
              </ul>
              <p>
                DIGIFOX may withhold or withdraw a completion certificate if plagiarism, fabricated activity logs or assessment misconduct is verified.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">04</span>
                <span>Learning materials and submitted work</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl bg-[#041120]/75 border border-white/[0.08] p-4 space-y-1.5">
                  <strong className="text-xs font-bold text-[#f0d090] block">DIGIFOX platform &amp; content</strong>
                  <p className="text-xs text-slate-300/80 leading-6">
                    DIGIFOX and its licensors retain rights in the platform, brand assets, lecture videos, slide decks, lab manuals and study notes.
                  </p>
                </div>
                <div className="rounded-xl bg-[#041120]/75 border border-white/[0.08] p-4 space-y-1.5">
                  <strong className="text-xs font-bold text-[#f0d090] block">Personal study licence</strong>
                  <p className="text-xs text-slate-300/80 leading-6">
                    Use learning resources for personal study only. You must not share account access, republish restricted materials or redistribute them commercially.
                  </p>
                </div>
                <div className="rounded-xl bg-[#041120]/75 border border-white/[0.08] p-4 space-y-1.5">
                  <strong className="text-xs font-bold text-[#f0d090] block">Client proprietary materials</strong>
                  <p className="text-xs text-slate-300/80 leading-6">
                    Commercial clients retain ownership of their pre-existing codebases and materials. Deliverable ownership is governed by the signed agreement.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">05</span>
                <span>Account security and acceptable use</span>
              </h2>
              <p>
                Keep your password and verification codes private. Use only the functions and records assigned to your account. You must not impersonate another person, access another institution&apos;s records without permission, probe or overload the service, upload harmful files or interfere with platform operations.
              </p>
              <p>
                DIGIFOX may suspend an account that breaches these rules or threatens platform security.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">06</span>
                <span>Confidentiality, Fees &amp; Cancellations</span>
              </h2>
              <p>
                Both DigiFox and our commercial clients agree to treat non-public business architectures, source code, and operational data shared during consultations as confidential. Where paid training cohorts or consulting retainers apply, fee schedules, rescheduling windows, and refund eligibility are communicated transparently prior to confirmation and honored without hidden conditions.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">07</span>
                <span>Grievance Cell</span>
              </h2>
              <p>
                Sign in with the account associated with your concern to submit a grievance. You can use the{' '}
                <Link to="/grievance" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Grievance Cell
                </Link>{' '}
                to track its status and review updates. Only signed-in users can submit or view grievance tickets.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">08</span>
                <span>Limitation of Liability &amp; Governing Law</span>
              </h2>
              <p>
                Our website and portals are provided on an &ldquo;as available&rdquo; basis. While we maintain high engineering reliability, DigiFox is not liable for indirect, incidental, or consequential losses resulting from third-party network outages or scheduled maintenance; to the extent permitted by law, aggregate liability for any portal claim is limited to fees paid to DigiFox for the specific service in the preceding three months.
              </p>
              <p>
                These Terms are governed by the laws of India, with exclusive jurisdiction in the courts of Visakhapatnam, Andhra Pradesh. We may update these Terms periodically as our services evolve.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
