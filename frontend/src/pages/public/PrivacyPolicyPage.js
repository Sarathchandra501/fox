import React from 'react';
import { Link } from 'react-router-dom';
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
                DIGIFOX NEO TECHNOLOGIES (UDYAM-KR-03-0189421) • Aligned with the Digital Personal Data Protection (DPDP) Act, 2023 • Last Updated: 2026
              </p>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. Data Fiduciary &amp; Scope</h2>
              <p>
                This Privacy Policy explains how <strong className="text-white">DIGIFOX NEO TECHNOLOGIES</strong> (&ldquo;DigiFox&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) collects, uses, stores, and protects personal data across our public website, commercial service enquiry forms, training &amp; internship portals, institutional evaluator console, and grievance redressal system.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Categories of Personal Data Collected</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                <li>
                  <strong className="text-white">Account &amp; Role Profile Data:</strong> Name, email address, phone number, organization or college name, USN/roll number, and assigned role (<code className="text-amber-300">ROLE_STUDENT</code>, <code className="text-amber-300">ROLE_TEACHER</code>, <code className="text-amber-300">ROLE_EVALUATOR</code>, or <code className="text-amber-300">ROLE_ADMIN</code>).
                </li>
                <li>
                  <strong className="text-white">Commercial &amp; Training Enquiries:</strong> Contact details, company/organization name, service category, budget or cohort track, and project or enrollment notes submitted via <em>Enquire Now</em> or <em>Enroll Now</em>.
                </li>
                <li>
                  <strong className="text-white">Academic &amp; Engineering Activity:</strong> Daily engineering logs, Git commit/PR references, module completion status, course lecture engagement, attendance records, mentor feedback, and SHA-256 verifiable completion certificates.
                </li>
                <li>
                  <strong className="text-white">Grievance &amp; Security Audit Data:</strong> Support ticket descriptions (<code className="text-amber-300">DFX-TKT-YYYY-xxxx</code>), status updates, and security audit logs (including request timestamps and IP addresses) used to protect portal integrity.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. Purpose of Processing &amp; Email Notifications</h2>
              <p>
                We process your data strictly to operate the requested services: authenticating portal sessions, dispatching one-time passcodes (OTPs) for email verification and password recovery, forwarding service/training enquiries and grievance alerts via encrypted Gmail STARTTLS SMTP to our operations team, managing cohort attendance and coursework, and issuing verifiable completion credentials.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. Institutional &amp; Faculty Sharing</h2>
              <p>
                For students enrolled under college Memorandum of Understanding (MOU) tracks, attendance percentages, approved project hours, daily log summaries, mentor evaluations, and certificate verification hashes may be accessed by authorized faculty (<code className="text-amber-300">ROLE_TEACHER</code>) and accredited college evaluators (<code className="text-amber-300">ROLE_EVALUATOR</code>) solely for academic credit verification. We do not sell or rent personal data to third parties.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">5. Cookies, Local Storage &amp; Session Tokens</h2>
              <p>
                Our portal uses strictly necessary browser <code className="text-amber-300">localStorage</code> entries (<code className="text-amber-300">digifox_token</code>, <code className="text-amber-300">digifox_user</code>, and <code className="text-amber-300">digifox_cookie_consent</code>) to maintain authenticated HS256 JWT sessions and remember your consent preferences. Optional UI preference or diagnostic storage is enabled only with your explicit consent. Full details are available in our{' '}
                <Link to="/cookies" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Cookie Policy
                </Link>.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">6. Security Safeguards &amp; Data Retention</h2>
              <p>
                Passwords are stored exclusively as salted cryptographic hashes (scrypt/BCrypt), OTP codes are SHA-256 salted with a 10-minute expiration window, and all routes enforce role-based access control (RBAC) over TLS/HTTPS. Account, attendance, and certificate verification records are retained only as long as necessary for active mentorship, statutory compliance, and credential verification.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">7. Your Rights Under the DPDP Act, 2023</h2>
              <p>
                You may request access to, correction of, or deletion of your personal data, or withdraw optional consent at any time via the Cookie Preferences dialog or by contacting our Data Protection contact below. Certain academic or audit records may be retained where required for institutional verification or legal compliance.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">8. Contact &amp; Grievance Officer</h2>
              <p>
                DIGIFOX NEO TECHNOLOGIES, Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam - 530029, Andhra Pradesh, India.
                <strong className="block text-[#e0a648] mt-1">digifoxneotech@gmail.com</strong>
                <span className="block text-slate-400 text-xs mt-1">Phone: +91 7780376984 / +91 8919254335</span>
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
