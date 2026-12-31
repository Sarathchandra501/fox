import React from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Briefcase,
  GraduationCap,
  FileCheck2,
  ClipboardList,
  Inbox,
  ShieldCheck
} from 'lucide-react';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DepthSurface3D } from '../../components/common/MotionPrimitives';

const DATA_ACTIVITIES = [
  {
    icon: Inbox,
    title: 'Business and institutional enquiries',
    body: [
      'When you contact us about a project or institutional partnership, we use the details you provide to assess your requirements, respond to your enquiry and discuss next steps. These details may include your name, email address, phone number, organisation and project brief.'
    ]
  },
  {
    icon: GraduationCap,
    title: 'Student registration and account access',
    body: [
      'We use your name, contact details, institution, roll number, degree, branch and year of study to manage your student account and identify the programme you are applying for. We use your email address to send one-time passwords (OTPs) and account notices.',
      'Only DIGIFOX administrators create staff and institutional accounts. The role assigned to each account determines which records and functions the user can access.'
    ]
  },
  {
    icon: FileCheck2,
    title: 'Training, assessment and certification',
    body: [
      'During a programme, we record attendance, activity logs, submitted work, repository links, assessment results and mentor feedback. We use these records to review progress and determine whether you meet the requirements for completion. Completion certificates record a verification hash so authorised parties can confirm authenticity without exposing private coursework.'
    ]
  },
  {
    icon: Briefcase,
    title: 'Recruitment and resume processing',
    body: [
      'When you apply for an internship or job, we use your contact details, resume, qualifications, skills and relevant experience to assess your application and contact you about it. Depending on the role, we may also ask about your availability, location, professional profiles and expected compensation.',
      'If you choose resume auto-fill, your file is uploaded to the DIGIFOX server so details can be extracted to complete parts of the application. Review the extracted information and correct any errors before submitting the form.'
    ]
  },
  {
    icon: ClipboardList,
    title: 'General applications and future opportunities',
    body: [
      'A general application tells us you would like to be considered for future openings. It does not confirm that a vacancy is available or that you have been selected.'
    ]
  },
  {
    icon: ShieldCheck,
    title: 'Support and security records',
    body: [
      'When you submit a grievance, we use your account details, the information you provide and the ticket history to investigate the issue and respond. Include only details relevant to your request. For portal security and auditing, we record login and account events, timestamps, trusted-device tokens and network IP addresses.'
    ]
  }
];

const PrivacyPolicyPage = () => {
  return (
    <div className="min-h-screen bg-transparent py-10 sm:py-14 text-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal3DSection>
          <DepthSurface3D
            tiltStrength={1}
            spotlightColor="rgba(198, 138, 43, 0.05)"
            className="bg-[#051525]/92 backdrop-blur-xl p-6 sm:p-10 rounded-2xl border border-white/[0.08] shadow-2xl space-y-8"
          >
            {/* Header */}
            <header className="border-b border-white/10 pb-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C68A2B]/10 border border-[#C68A2B]/30 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Privacy Notice
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-100">
                Privacy Policy
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                DIGIFOX NEO TECHNOLOGIES (UDYAM-AP-10-0153227)
              </p>
              <p className="text-xs sm:text-sm text-slate-300/85 leading-7 pt-1">
                DIGIFOX NEO TECHNOLOGIES uses personal information to respond to enquiries, manage applications, operate learning programmes and provide access to its portals. This notice explains what we collect, how we use it and how you can contact us about your information, with due regard to applicable Indian data protection and information technology laws.
              </p>
            </header>

            {/* §1 */}
            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">01</span>
                <span>Who handles your information</span>
              </h2>
              <p>
                This Privacy Policy is issued by <strong className="text-slate-100">DIGIFOX NEO TECHNOLOGIES</strong> (DIGIFOX, we, us, our), based in Visakhapatnam, Andhra Pradesh, India.
              </p>
              <p>
                DIGIFOX acts as the <strong className="text-slate-100">Data Fiduciary</strong> when you browse our website, apply for a role or programme, register a student account, or submit an enquiry directly to us. For client-owned data processed under a software or automation contract, DIGIFOX acts on the client&apos;s documented instructions as a <strong className="text-slate-100">Data Processor</strong>.
              </p>
            </section>

            {/* §2 */}
            <section className="space-y-4 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">02</span>
                <span>Information we collect and how we use it</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {DATA_ACTIVITIES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl bg-[#041120]/75 border border-white/[0.08] p-4 sm:p-5 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-[#C68A2B] shrink-0" />
                        <h3 className="text-xs sm:text-[13px] font-bold text-[#f0d090]">
                          {item.title}
                        </h3>
                      </div>
                      {item.body.map((para) => (
                        <p key={para.slice(0, 24)} className="text-xs sm:text-[13px] text-slate-300/80 leading-6">
                          {para}
                        </p>
                      ))}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* §3 */}
            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">03</span>
                <span>Who can access personal information</span>
              </h2>
              <p>
                Assigned mentors use your submissions and assessment records to review your work. If you participate through a partner institution, authorised evaluators may review the attendance, progress and evaluation records relevant to their assigned cohort.
              </p>
              <p>
                We use service providers for hosting, email delivery and file storage solely to operate the website and portals. We do not sell personal information to advertisers or data brokers. We disclose information when required by applicable Indian law or a lawful order.
              </p>
            </section>

            {/* §4 */}
            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">04</span>
                <span>Security, retention and deletion</span>
              </h2>
              <p>
                We use HTTPS/TLS transport, account permissions, role boundaries, salted password hashing, double-submit CSRF tokens and email verification codes to control access to the portal. Keep your password and verification codes private. Do not share passwords or verification codes with anyone handling your request.
              </p>
              <p>
                We retain personal information by category rather than indefinitely:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300/80">
                <li><strong className="text-slate-100">Enquiries and correspondence:</strong> kept while assessing and responding to the request and for follow-up record-keeping.</li>
                <li><strong className="text-slate-100">Student, faculty and institutional accounts:</strong> kept while the account remains active or affiliated with a programme, and removed or anonymised upon verified closure where no retention obligation applies.</li>
                <li><strong className="text-slate-100">Recruitment applications and resumes:</strong> kept during evaluation of the application and, where permitted, for future-role consideration until deletion is requested or the record is no longer needed.</li>
                <li><strong className="text-slate-100">Certificates and verification hashes:</strong> maintained so completed credentials can remain verifiable against tampering.</li>
                <li><strong className="text-slate-100">Security, audit and grievance logs:</strong> retained as needed for portal security, incident review, dispute resolution and applicable legal obligations.</li>
              </ul>
            </section>

            {/* §5 */}
            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">05</span>
                <span>Cookies and stored preferences</span>
              </h2>
              <p>
                Our{' '}
                <Link to="/cookies" className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium">
                  Cookie Policy
                </Link>{' '}
                explains how the website uses cookies and other browser storage. Open{' '}
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('digifox:open-cookie-preferences'))}
                  className="text-[#e0a648] underline underline-offset-2 hover:text-amber-300 font-medium cursor-pointer"
                >
                  Cookie Preferences
                </button>{' '}
                in the footer to review or change your choices at any time.
              </p>
            </section>

            {/* §6 */}
            <section className="space-y-2.5 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">06</span>
                <span>Your rights and choices</span>
              </h2>
              <p>Subject to applicable Indian law, you may contact us to:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-300/80">
                <li>Request access to a summary of personal information we hold about you.</li>
                <li>Request correction of inaccurate or incomplete details.</li>
                <li>Request deletion of information that is no longer required for active services, certificate verification or legal obligations.</li>
                <li>Withdraw consent for optional processing without affecting strictly necessary platform access.</li>
                <li>Raise a grievance or nominate another individual as permitted by law.</li>
              </ul>
            </section>

            {/* §7 */}
            <section className="space-y-3 text-sm text-slate-300/85 leading-7 border-t border-white/[0.07] pt-6">
              <h2 className="text-base font-bold text-[#e0a648] flex items-center gap-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/30">07</span>
                <span>Requests, corrections and privacy contact</span>
              </h2>
              <p>
                To ask about personal information we hold about you, request a correction or ask us to delete a record, contact our privacy office below. Identify the relevant account, application or programme and describe your request. Please do not send passwords, verification codes or unnecessary identity documents.
              </p>
              <div className="bg-[#041120]/80 p-4 sm:p-5 rounded-xl border border-white/[0.08] space-y-1.5 text-xs sm:text-sm">
                <div className="font-bold text-slate-100">DIGIFOX NEO TECHNOLOGIES · Privacy &amp; Grievance Office</div>
                <div className="text-slate-400">Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam 530029, Andhra Pradesh, India</div>
                <div className="flex flex-col gap-0.5 pt-1">
                  <a href="mailto:himaswaroop@digifoxneotech.online" className="text-[#e0a648] font-medium hover:underline whitespace-nowrap text-xs sm:text-sm">
                    himaswaroop@digifoxneotech.online
                  </a>
                  <a href="mailto:sarath@digifoxneotech.online" className="text-[#e0a648] font-medium hover:underline whitespace-nowrap text-xs sm:text-sm">
                    sarath@digifoxneotech.online
                  </a>
                </div>
                <div className="text-slate-400 pt-0.5">Phone: +91 7780376984 / +91 8919254335</div>
              </div>
            </section>
          </DepthSurface3D>
        </Reveal3DSection>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
