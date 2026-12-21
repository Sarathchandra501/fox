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
                <Scale className="w-3.5 h-3.5 text-[#C68A2B]" /> Client &amp; Portal Terms
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Terms of Service</h1>
              <p className="text-xs sm:text-sm text-slate-300">
                DIGIFOX NEO TECHNOLOGIES (UDYAM-AP-10-0153227) • Last Updated: December 2026
              </p>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed pt-1">
                These Terms of Service form a clear, binding agreement under the Indian Contract Act, 1872 and the Information Technology Act, 2000 between you and DIGIFOX NEO TECHNOLOGIES whenever you browse our website, enquire about commercial engineering services, or access our training and institutional portals.
              </p>
            </div>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">1. Acceptance of These Terms</h2>
              <p>
                By using our website, submitting an enquiry or enrollment request, or signing in to any DigiFox workspace, you confirm that you have read and agreed to these Terms alongside our{' '}
                <Link to="/privacy" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/cookies" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Cookie Policy
                </Link>. If you are accepting on behalf of a company or educational institution, you represent that you are authorized to bind that organization.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">2. Commercial Software &amp; Digital Services</h2>
              <p>
                Submitting a project brief through <em>Enquire Now</em> or <em>Contact Us</em> initiates an exploratory consultation with our engineering, automation, SEO, digital growth, or branding specialists and does not by itself create a commercial delivery obligation. All paid client projects (including timelines, technical specifications, service-level targets, milestones, and payment schedules) are governed by an independently executed Master Services Agreement (MSA) or Statement of Work (SOW).
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">3. Technical Training, Attendance &amp; Certification</h2>
              <p>
                Our training programs emphasize hands-on implementation, code reviews, and mentorship. Enrolled learners agree to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                <li>Submit authentic daily work logs, original code, and real repository or pull-request links reflecting their own engineering effort.</li>
                <li>Maintain minimum attendance benchmarks (75% standard threshold unless adjusted in an institutional agreement) and participate honestly in scheduled exams, labs, and reviews.</li>
                <li>Understand that completion certificates are earned upon meeting curriculum, attendance, and mentor-evaluation criteria, and do not constitute an automatic employment guarantee unless expressly agreed in writing.</li>
              </ul>
              <p>
                DigiFox reserves the right to withhold or revoke a completion certificate if plagiarism, fabricated logs, or assessment misconduct is verified.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">4. Intellectual Property Rights</h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-300">
                <li><strong className="text-white">DigiFox Platform &amp; Curriculum IP:</strong> All portal software, brand assets, pre-built engineering accelerators, lecture videos, slide decks, lab manuals, and study notes are the intellectual property of DIGIFOX NEO TECHNOLOGIES (or its licensors).</li>
                <li><strong className="text-white">Personal Learning License:</strong> Enrolled students receive a limited, non-exclusive, non-transferable license to view lectures and download shared notes solely for personal study. Re-uploading, scraping, sharing login access, or commercially redistributing training materials is prohibited.</li>
                <li><strong className="text-white">Client Proprietary IP:</strong> Commercial clients retain full ownership of their pre-existing codebases, trade secrets, and proprietary materials shared with us under consulting contracts, with deliverable ownership defined in the applicable SOW.</li>
              </ul>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">5. Accounts, Security &amp; Acceptable Use</h2>
              <p>
                You are responsible for keeping your portal credentials secure and using only features authorized for your assigned role. You agree not to probe, scan, overload, reverse-engineer, upload malicious files, impersonate another person, or attempt unauthorized access to another user&apos;s workspace or institutional records. We may suspend accounts that violate security rules or harm platform integrity.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">6. Confidentiality, Fees &amp; Cancellations</h2>
              <p>
                Both DigiFox and our commercial clients agree to treat non-public business architectures, source code, and operational data shared during consultations as confidential. Where paid training cohorts or consulting retainers apply, fee schedules, rescheduling windows, and refund eligibility are communicated transparently prior to confirmation and honored without hidden conditions.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">7. Support &amp; Grievance Redressal</h2>
              <p>
                If you encounter a billing question, mentorship concern, technical defect, or workplace issue, signed-in users can file a tracked ticket through our{' '}
                <Link to="/grievance" className="text-[#e0a648] underline hover:text-amber-300 font-semibold">
                  Grievance Cell
                </Link>{' '}
                or write directly to <strong className="text-[#e0a648]">digifoxneotech@gmail.com</strong> for prompt review.
              </p>
            </section>

            <section className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              <h2 className="text-base font-bold text-[#e0a648]">8. Limitation of Liability &amp; Governing Law</h2>
              <p>
                Our website and portals are provided on an &ldquo;as available&rdquo; basis. While we maintain high engineering reliability, DigiFox is not liable for indirect, incidental, or consequential losses resulting from third-party network outages or scheduled maintenance; to the extent permitted by law, aggregate liability for any portal claim is limited to fees paid to DigiFox for the specific service in the preceding three months.
              </p>
              <p>
                These Terms are governed by the laws of India, with exclusive jurisdiction in the courts of Visakhapatnam, Andhra Pradesh. We may update these Terms periodically, and the revised date at the top of this page reflects the latest version in effect.
              </p>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
