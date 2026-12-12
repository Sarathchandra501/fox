import React from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const TermsOfServicePage = () => {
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
                <Scale className="w-3.5 h-3.5 text-[#C68A2B]" /> Legal &amp; Portal Guidelines
              </div>
              <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                DIGIFOX NEO TECHNOLOGIES (UDYAM Registration: UDYAM-KR-03-0189421) • Updated 2026
              </p>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. Acceptance &amp; Scope</h2>
              <p>
                By accessing the website, commercial service enquiry channels, or role-based portals operated by <strong className="text-white">DIGIFOX NEO TECHNOLOGIES</strong>, you agree to these Terms of Service and our{' '}
                <Link to="/privacy" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Privacy Policy
                </Link>. These terms apply to visitors, commercial clients, enrolled students, faculty/mentors, institutional evaluators, and administrators.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Commercial Services &amp; Project Enquiries</h2>
              <p>
                Submitting a project or training enquiry via <em>Enquire Now</em> or <em>Enroll Now</em> initiates a consultation request and does not by itself constitute a binding commercial contract. Project deliverables, timelines, intellectual property ownership, and payment schedules for web engineering, AI/automation, cloud/DevOps, or branding engagements are governed by separate mutually executed Statements of Work (SOW) or Master Service Agreements.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. Portal Accounts &amp; Role Responsibilities</h2>
              <p>
                Users must provide accurate registration details, verify their email via OTP when required, and safeguard their login credentials. Role-based privileges (<code className="text-amber-300">ROLE_STUDENT</code>, <code className="text-amber-300">ROLE_TEACHER</code>, <code className="text-amber-300">ROLE_EVALUATOR</code>, <code className="text-amber-300">ROLE_ADMIN</code>) are strictly scoped; attempting to bypass access controls, scrape portal endpoints, or impersonate another user will result in immediate account suspension.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. Training Conduct, Authentic Logs &amp; Course Content IP</h2>
              <p>
                Students enrolled in technical tracks (including MERN Stack &amp; Modern Web Engineering and allied cohorts) must submit authentic daily engineering logs reflecting genuine hours, commits, and pull requests. Course video lectures, architecture templates, and curriculum materials provided inside the portal remain the intellectual property of DigiFox Neo Technologies and may not be redistributed, re-uploaded, or resold without written authorization.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">5. Attendance, Evaluation &amp; SHA-256 Certificates</h2>
              <p>
                Completion certificates and institutional credit reports are issued only after satisfying minimum attendance requirements (75% standard threshold unless specified otherwise by an institutional MOU), approved engineering logs, and mentor evaluation criteria. DigiFox Neo Technologies reserves the right to revoke any issued credential or SHA-256 verification hash if plagiarism, falsified logs, or academic dishonesty is discovered.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">6. Grievance Redressal</h2>
              <p>
                Authenticated portal users who encounter academic, mentorship, attendance, or technical issues may submit a formal ticket (<code className="text-amber-300">DFX-TKT-YYYY-xxxx</code>) through the{' '}
                <Link to="/grievance" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Grievance Cell
                </Link>{' '}
                for tracked administrative review.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">7. Limitation of Liability &amp; Governing Law</h2>
              <p>
                To the extent permitted by applicable law, DigiFox Neo Technologies provides the portal on an &ldquo;as available&rdquo; basis and is not liable for indirect or consequential damages arising from temporary service interruptions. These Terms are governed by the laws of India, with exclusive jurisdiction in Visakhapatnam, Andhra Pradesh.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
