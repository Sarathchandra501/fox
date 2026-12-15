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
                <Lock className="w-3.5 h-3.5 text-[#C68A2B]" /> Trust &amp; Data Privacy
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Privacy Policy</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                DIGIFOX NEO TECHNOLOGIES (UDYAM-KR-03-0189421) • Last Updated: December 2026
              </p>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed pt-1">
                We build digital products and train engineering talent. Protecting the trust placed in us by clients, learners, faculty, and partner institutions is foundational to how we operate. This notice is written in plain language and aligns with India&apos;s Digital Personal Data Protection (DPDP) Act, 2023 and the Information Technology Act, 2000.
              </p>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. Who We Are &amp; Scope of This Policy</h2>
              <p>
                This Privacy Policy is issued by <strong className="text-white">DIGIFOX NEO TECHNOLOGIES</strong> (&ldquo;DigiFox&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), headquartered in Visakhapatnam, Andhra Pradesh, India. It explains how we collect, use, store, share, and safeguard personal information across our public website, project consultation and enquiry channels, technical training and internship portals, faculty and evaluator workspaces, and grievance desk.
              </p>
              <p>
                When you browse our site, apply for a training cohort, or submit an enquiry directly to us, DigiFox acts as the <strong className="text-white">Data Fiduciary</strong>. When we engineer software, cloud infrastructure, or automation systems under a commercial client contract, we process any client-owned datasets strictly on the client&apos;s documented instructions as a <strong className="text-white">Data Processor</strong>.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Information You Share With Us &amp; What We Collect</h2>
              <p>We follow data minimization: we ask only for information needed to deliver the service or program you choose.</p>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                <li>
                  <strong className="text-white">Consulting &amp; Service Leads:</strong> When you use <em>Enquire Now</em> or <em>Contact Us</em>, we collect your name, business or personal email, phone number, company or organization name, service area of interest, and project brief so an engineering or strategy lead can respond.
                </li>
                <li>
                  <strong className="text-white">Learner &amp; Portal Account Details:</strong> When you register or are onboarded into a training cohort, faculty workspace, or institutional evaluator portal, we collect your name, email address, phone number, college or organization affiliation, roll or enrollment identifier, and assigned workspace role.
                </li>
                <li>
                  <strong className="text-white">Training, Attendance &amp; Assessment Records:</strong> While participating in our technical cohorts, the portal records enrolled tracks, module completion, daily engineering logs and repository links, attendance marks, scheduled assessments, shared lecture notes, mentor feedback, and verifiable completion certificates.
                </li>
                <li>
                  <strong className="text-white">Support Correspondence &amp; Essential Security Logs:</strong> If you raise a grievance ticket or sign in to a workspace, we retain ticket details along with basic security logs (timestamps, action records, and network IP addresses) to detect abuse and maintain audit integrity.
                </li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. How We Use Your Information</h2>
              <p>We process your personal information for clear, distinct purposes rather than bundling everything together:</p>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                <li><strong className="text-white">Delivering Client Projects &amp; Responding to Enquiries:</strong> Reviewing project specifications, preparing proposals, and managing ongoing engineering or marketing deliverables.</li>
                <li><strong className="text-white">Operating Technical Training &amp; Mentorship:</strong> Enrolling students, managing course videos and study materials, scheduling exams, tracking attendance, reviewing engineering logs, and issuing tamper-evident completion certificates.</li>
                <li><strong className="text-white">Account Security &amp; Identity Verification:</strong> Sending short-lived one-time passcodes (OTPs) for signup verification and password resets, enforcing role permissions, and protecting portals from unauthorized access.</li>
                <li><strong className="text-white">Service Updates &amp; Optional Communications:</strong> Sending transactional alerts related to your active enquiries or cohort activity. We do not send unrelated promotional blasts without your affirmative opt-in.</li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. When Information Is Shared</h2>
              <p>
                We <strong className="text-white">never sell, rent, or trade</strong> your personal data to third-party advertisers or data brokers. We share data only in limited, purposeful situations:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                <li><strong className="text-white">Assigned Faculty &amp; Institutional Evaluators:</strong> For learners in partnered college or corporate cohorts, your instructors and authorized institutional evaluators can view relevant attendance records, progress metrics, evaluation remarks, and certificate verification status.</li>
                <li><strong className="text-white">Trusted Infrastructure Providers:</strong> Encrypted email delivery relays, cloud hosting, and database infrastructure bound by confidentiality and security safeguards solely to run our platform.</li>
                <li><strong className="text-white">Legal Compliance:</strong> Where disclosure is required under applicable Indian law, court order, or lawful regulatory request.</li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">5. Security Safeguards &amp; Data Retention</h2>
              <p>
                We protect data in transit and at rest using HTTPS/TLS encryption, salted cryptographic password hashing, expiring verification passcodes, and strict role-based authorization boundaries. Personal data is kept only for as long as needed to fulfill the service you requested (such as the duration of a consulting engagement, active training mentorship, credential verification, or statutory compliance), after which it is securely deleted or anonymized.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">6. Cookies &amp; Browser Preferences</h2>
              <p>
                We use strictly necessary browser storage to keep your signed-in session active and honor your privacy choices, while optional preference or diagnostic storage is controlled by your explicit consent. Please review our{' '}
                <Link to="/cookies" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Cookie Policy
                </Link>{' '}
                to learn more or adjust your settings at any time.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">7. Your Rights Under the DPDP Act, 2023</h2>
              <p>You stay in control of your personal information and may exercise the following rights at any time:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                <li><strong className="text-white">Right to Access &amp; Summary:</strong> Request a clear summary of the personal data we hold about you and how it has been used.</li>
                <li><strong className="text-white">Right to Correction &amp; Erasure:</strong> Update inaccurate profile details or ask us to delete data that is no longer required for active programs, issued certificate verification, or legal obligations.</li>
                <li><strong className="text-white">Right to Withdraw Consent:</strong> Opt out of optional communications or withdraw consent for optional browser storage without affecting strictly necessary platform functionality.</li>
                <li><strong className="text-white">Right to Grievance Redressal &amp; Nomination:</strong> Escalate any privacy concern to our Grievance Officer or nominate another individual to exercise your rights in the event of incapacity.</li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed border-t border-white/10 pt-6">
              <h2 className="text-base font-bold text-[#e0a648]">8. Grievance Officer &amp; Privacy Contact</h2>
              <p>
                If you have questions about this policy, wish to exercise any privacy right, or want to report a concern, please reach out to our Privacy &amp; Grievance Desk:
              </p>
              <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-1 text-xs sm:text-sm">
                <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES: Privacy &amp; Grievance Office</div>
                <div className="text-slate-300">Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam - 530029, Andhra Pradesh, India</div>
                <div className="text-[#e0a648] font-semibold">Email: digifoxneotech@gmail.com</div>
                <div className="text-slate-400">Phone: +91 7780376984 / +91 8919254335</div>
              </div>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
