import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  ClipboardCheck,
  School,
  Briefcase,
  Lock,
  Activity,
  FileCheck2,
  Database,
  CheckCircle2,
  MessageSquare
} from 'lucide-react';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import { DEFAULT_SERVICES } from '../../data/catalogData';

const PLATFORM_MODULES = [
  {
    id: 'lms',
    category: 'LEARNING',
    code: 'MODULE 01',
    icon: GraduationCap,
    title: 'Learning & Training Management Module',
    subtitle: 'Cohort Delivery, Course Content & Daily Engineering Logs',
    summary:
      'A centralised operational workspace for delivering structured technical programmes, organising recorded lectures and documents, tracking daily student Git commit logs, and monitoring live module progress across cohorts.',
    capabilities: [
      'Course catalog CRUD with prerequisites, syllabi, and linked modules',
      'Video lecture streaming and multi-format study notes (PDF, PPTX, DOCX)',
      'Daily student work logs linked directly to Git commits and PRs',
      'Role-scoped visibility for Students, Assigned Faculty, and Admins'
    ],
    stack: ['React 18', 'Node.js', 'SQLite', 'REST APIs', 'RBAC'],
    ctaLabel: 'Explore Training Tracks',
    ctaTo: '/internships'
  },
  {
    id: 'assessments',
    category: 'ASSESSMENT',
    code: 'MODULE 02',
    icon: ClipboardCheck,
    title: 'Examination & Assessment Module',
    subtitle: 'Scheduled Exams, Syllabus Delivery & Submission Review',
    summary:
      'A structured digital assessment environment enabling faculty to schedule exams, attach verified syllabus documents, manage student submissions, and maintain consolidated evaluation histories for every cohort.',
    capabilities: [
      'Exam scheduling linked directly to assigned technical tracks',
      'Safe multipart document uploads with binary signature validation',
      'Structured attendance tracking with automated <75% alert flagging',
      'Centralised faculty review and grading status workflows'
    ],
    stack: ['Multipart Uploads', 'MIME & Magic-Byte Guard', 'SQLite', 'React'],
    ctaLabel: 'Open Portal Sign In',
    ctaTo: '/login'
  },
  {
    id: 'oversight',
    category: 'OVERSIGHT',
    code: 'MODULE 03',
    icon: School,
    title: 'Institutional Evaluation & Reporting Module',
    subtitle: 'Academic Oversight, Attendance Audits & Verifiable Records',
    summary:
      'A dedicated governance console designed for college evaluators and academic coordinators to verify student participation, live attendance percentages, mentor-approved hours, and certificate authenticity in real time.',
    capabilities: [
      'College-scoped evaluator console with live cohort filtering',
      'Mentor-approved work log hours and attendance compliance summaries',
      'SHA-256 verifiable digital completion certificates with PDF generation',
      'Print-ready institutional audit views for academic review cycles'
    ],
    stack: ['SHA-256 Hashing', 'PDF Generation', 'Role Isolation', 'ETag Caching'],
    ctaLabel: 'Explore Partnerships',
    ctaTo: '/mous'
  },
  {
    id: 'recruitment',
    category: 'RECRUITMENT',
    code: 'MODULE 04',
    icon: Briefcase,
    title: 'Internship & Recruitment Management Module',
    subtitle: 'Opportunity Publishing, Resume Parsing & Applicant Tracking',
    summary:
      'An end-to-end hiring workflow supporting live job and remote internship publishing, automatic deadline closing, zero-dependency resume auto-fill parsing, and structured shortlisting inside the Admin Console.',
    capabilities: [
      'Create, edit, publish, and close openings with automatic deadline expiry',
      'Dedicated application portal with Resume Auto-Fill (PDF/DOCX/TXT) & Manual modes',
      'Tailored data capture for student internships vs experienced job roles',
      'Admin applicant tracking (Applied → Shortlisted → Selected / Rejected) + secure downloads'
    ],
    stack: ['zlib Resume Parser', 'Rate Limiting', 'SMTP Alerts', 'Admin Console'],
    ctaLabel: 'Visit Careers Portal',
    ctaTo: '/careers'
  }
];

const FILTERS = [
  { id: 'ALL', label: 'All Modules (4)' },
  { id: 'LEARNING', label: 'Learning & LMS' },
  { id: 'ASSESSMENT', label: 'Assessments' },
  { id: 'OVERSIGHT', label: 'Academic Oversight' },
  { id: 'RECRUITMENT', label: 'Recruitment' }
];

const ENGINEERING_STANDARDS = [
  {
    icon: Lock,
    title: 'Defense-in-Depth Security',
    desc: 'HttpOnly session cookies, double-submit CSRF validation, scrypt password hashing, OTP device verification, and strict RBAC.'
  },
  {
    icon: Activity,
    title: 'Traceable Auditability',
    desc: 'Structured audit logs record authentication events, role escalations, academic approvals, and administrative updates.'
  },
  {
    icon: FileCheck2,
    title: 'Validated Data Integrity',
    desc: 'Server-side schema validation, magic-byte file upload checks, rate limiting, and atomic SQLite persistence.'
  },
  {
    icon: Database,
    title: 'DPDP Act 2023 Readiness',
    desc: 'Explicit consent timestamps, personal data export endpoints, and audited erasure request ticket workflows.'
  }
];

const PortfolioPage = () => {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const visibleModules =
    activeFilter === 'ALL'
      ? PLATFORM_MODULES
      : PLATFORM_MODULES.filter((m) => m.category === activeFilter);

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      {/* Executive Hero */}
      <section className="relative bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
          >
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.08] border border-white/15 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-[#C68A2B]" />
                <span>Engineering Portfolio</span>
              </div>
              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Our Engineering Capabilities{' '}
                <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                  in Practice
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                Explore the architecture behind our integrated in-house platform — engineered to demonstrate maintainable full-stack systems, role-based access governance, automated workflows, and verifiable digital operations.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Discuss a Project</span>
              </button>
              <Link
                to="/services"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition"
              >
                <span>Our Services</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>

          {/* Verified Architecture Metrics Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { value: '04', label: 'Integrated Platform Modules', sub: 'Unified single-platform design' },
              { value: '04', label: 'Dedicated Role Portals', sub: 'Student · Faculty · Evaluator · Admin' },
              { value: '05', label: 'Technical Training Tracks', sub: 'Structured 12–16 week curricula' },
              { value: 'SHA-256', label: 'Verifiable Certificates', sub: 'Tamper-evident hash records' }
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-[#071c30]/80 backdrop-blur-md border border-white/10 p-4 sm:p-5"
              >
                <div className="font-heading text-2xl sm:text-3xl font-extrabold text-[#e0a648] tracking-tight">
                  {stat.value}
                </div>
                <div className="text-xs font-bold text-white mt-1">{stat.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Showcase */}
      <section className="bg-[#041323]/60 backdrop-blur-[2px] border-t border-white/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">
                In-House Platform Architecture
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Filter modules by operational domain to inspect technical capabilities and stack.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter portfolio modules">
              {FILTERS.map((f) => {
                const active = activeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFilter(f.id)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'text-slate-950 border-[#C68A2B] bg-[#C68A2B]'
                        : 'text-slate-300 border-white/15 bg-[#071c30]/70 hover:border-[#C68A2B]/50 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOTION_EASE }}
              className={activeFilter === 'ALL' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6' : 'grid grid-cols-1 lg:grid-cols-2 gap-6'}
            >
              {visibleModules.map((mod, idx) => {
                const Icon = mod.icon;
                const bentoSpan =
                  activeFilter === 'ALL'
                    ? idx === 0 || idx === 3
                      ? 'lg:col-span-7'
                      : 'lg:col-span-5'
                    : '';
                return (
                  <DepthSurface3D
                    key={mod.id}
                    tiltStrength={2.5}
                    spotlightColor="rgba(198,138,43,0.10)"
                    className={`${bentoSpan} rounded-2xl bg-[#071c30]/90 border border-white/10 hover:border-[#C68A2B]/45 transition-colors p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-xl shadow-black/30`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5 text-[#e0a648]" />
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold text-[#e0a648] tracking-widest uppercase block">
                              {mod.code}
                            </span>
                            <h3 className="text-lg font-bold text-white leading-snug">
                              {mod.title}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs font-semibold text-sky-300/90 uppercase tracking-wide">
                        {mod.subtitle}
                      </p>

                      <p className="text-sm text-slate-300 leading-relaxed">{mod.summary}</p>

                      <ul className="space-y-2 pt-1">
                        {mod.capabilities.map((cap) => (
                          <li key={cap} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                            <CheckCircle2 className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-white/10">
                      <div className="flex flex-wrap gap-1.5">
                        {mod.stack.map((tech) => (
                          <span
                            key={tech}
                            className="px-2.5 py-1 rounded-md bg-[#041221] border border-white/10 text-[11px] font-medium text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <Link
                        to={mod.ctaTo}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#e0a648] hover:text-[#f5d08a] uppercase tracking-wider transition-colors"
                      >
                        <span>{mod.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </DepthSurface3D>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* Engineering Standards Band */}
          <div className="pt-8 space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#e0a648] uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B]" />
                <span>Engineering Standards</span>
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                Built for Security, Reliability &amp; Auditability
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ENGINEERING_STANDARDS.map((std) => {
                const Icon = std.icon;
                return (
                  <div
                    key={std.title}
                    className="rounded-xl bg-[#081e34]/85 border border-white/10 p-5 space-y-2.5"
                  >
                    <Icon className="w-5 h-5 text-[#e0a648]" />
                    <h3 className="text-sm font-bold text-white">{std.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{std.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Closing CTA */}
          <div className="rounded-2xl bg-gradient-to-r from-[#071c30] via-[#0b2742] to-[#071c30] border border-[#C68A2B]/30 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">
                Need a custom portal, internal system or workflow automation?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Share your operational requirements and our engineering team will review the scope, architecture and implementation approach with you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-md transition"
              >
                <span>Enquire Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/about"
                className="h-11 px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition"
              >
                <span>About DIGIFOX</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialService={DEFAULT_SERVICES[0]?.title || ''}
        servicesList={DEFAULT_SERVICES}
      />
    </div>
  );
};

export default PortfolioPage;
