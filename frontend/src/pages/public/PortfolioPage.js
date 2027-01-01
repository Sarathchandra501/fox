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
      'A centralized operational workspace for delivering structured technical programs, organizing recorded lectures and documents, tracking daily student Git commit logs, and monitoring live module progress across cohorts.',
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
      'Centralized faculty review and grading status workflows'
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
    subtitle: 'Academic Monitoring, Attendance Audits & Verifiable Records',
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
  { id: 'OVERSIGHT', label: 'Academic Monitoring' },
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
    title: 'Data Governance & Privacy Controls',
    desc: 'Recorded consent preferences, role-scoped access controls and audited data-request workflows.'
  }
];

const WORKFLOW_STAGES = [
  {
    id: 'student',
    step: '01',
    role: 'Student',
    title: 'Submit Daily Work Log',
    badge: 'Status: Submitted',
    badgeTone: 'bg-sky-500/15 border-sky-400/35 text-sky-200',
    summary: 'Students log daily engineering tasks, hours spent and commit or pull-request links inside their cohort workspace.',
    recordTitle: 'Sample Log · #LOG-402 (Fictional)',
    timestamp: 'Day 18 · 18:40 IST',
    fields: [
      { label: 'Track', value: 'Python Development & Applied AI/ML' },
      { label: 'Task Summary', value: 'Implemented input validation & unit checks for REST API' },
      { label: 'Reference Link', value: 'github.com/sample-cohort/api-demo/commit/9f2a1c' },
      { label: 'Hours Claimed', value: '2.0 hrs · Pending mentor sign-off' }
    ],
    footnote: 'Locked from silent overwriting once submitted; revision requests retain full comment history.'
  },
  {
    id: 'mentor',
    step: '02',
    role: 'Mentor',
    title: 'Review & Verify Hours',
    badge: 'Status: Approved',
    badgeTone: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
    summary: 'Assigned mentors inspect the linked code reference, record constructive review notes and approve hours or request revision.',
    recordTitle: 'Sample Review · #REV-118 (Fictional)',
    timestamp: 'Day 19 · 10:15 IST',
    fields: [
      { label: 'Reviewer Role', value: 'Assigned Technical Mentor' },
      { label: 'Decision', value: 'Approved (2.0 hrs verified)' },
      { label: 'Mentor Feedback', value: 'Validation edge cases covered. Add boundary check for empty payload next.' },
      { label: 'Revision Flow', value: 'One-click return to student if commit link is missing or incomplete' }
    ],
    footnote: 'Every approval or revision records actor role, timestamp and feedback inside the audit trail.'
  },
  {
    id: 'evaluator',
    step: '03',
    role: 'College Evaluator',
    title: 'Institutional Oversight & Credit Audit',
    badge: 'Status: Audit Ready',
    badgeTone: 'bg-amber-500/15 border-amber-400/35 text-[#f0d090]',
    summary: 'Authorized institutional evaluators view read-only attendance compliance, mentor-approved hours and progress for their assigned cohort only.',
    recordTitle: 'Sample Audit Row · Cohort A (Fictional)',
    timestamp: 'Week 04 Summary',
    fields: [
      { label: 'Access Scope', value: 'Assigned institution only (cross-college data isolated)' },
      { label: 'Attendance Standing', value: '90% (36 attended / 40 scheduled)' },
      { label: 'Cumulative Verified Hrs', value: '64.0 hrs mentor-approved' },
      { label: 'Assessment Status', value: 'Mid-cohort review completed · Ready for sign-off' }
    ],
    footnote: 'No personal passwords, phone numbers or unapproved draft entries are exposed in evaluator views.'
  }
];

const PortfolioPage = () => {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [activeWorkflow, setActiveWorkflow] = useState('student');
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const selectedStage =
    WORKFLOW_STAGES.find((s) => s.id === activeWorkflow) || WORKFLOW_STAGES[0];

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
                Explore the DIGIFOX platform for training, assessments, recruitment and academic administration. Follow a student&apos;s work log from submission through mentor review to the college evaluator&apos;s attendance and credit check.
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
              <Link
                to="/academy"
                className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#e0a648] font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition"
              >
                <span>Return to Academy</span>
              </Link>
            </div>
          </motion.div>

          {/* Verified Architecture Metrics Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { value: 'Unified', label: 'Integrated Platform Modules', sub: 'Single-platform engineering design' },
              { value: 'Dedicated', label: 'Role-Based Portals', sub: 'Student · Faculty · Evaluator · Admin' },
              { value: 'Specialized', label: 'Technical Training Tracks', sub: 'Structured, mentor-guided curricula' },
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
                    className={`liquid-swap-item relative px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'text-[#fef3c7] border-transparent'
                        : 'text-slate-300 border-white/15 bg-[#071c30]/70 hover:border-[#38bdf8]/45 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="portfolio-filter-pill"
                        transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                        className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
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

          {/* In-House Workflow Demonstration (Sample Data) */}
          <div className="pt-4 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#e0a648] uppercase tracking-wider">
                  <Activity className="w-4 h-4 text-[#C68A2B]" />
                  <span>In-House Project · Interactive Workflow Demo</span>
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                  From Daily Work Log to Institutional Audit
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Select a stage below to inspect how one fictional work log moves across role-scoped workspaces with full traceability.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-[#f0d090]">
                Sample Data · No Login Required
              </span>
            </div>

            <div className="rounded-2xl bg-[#06182c]/92 border border-white/10 shadow-2xl shadow-black/30 overflow-hidden">
              {/* Interactive Stage Selector Bar */}
              <div
                role="tablist"
                aria-label="Workflow demonstration stages"
                className="grid grid-cols-1 sm:grid-cols-3 border-b border-white/10 bg-[#041221]/80"
              >
                {WORKFLOW_STAGES.map((stage) => {
                  const isActive = stage.id === activeWorkflow;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveWorkflow(stage.id)}
                      className={`liquid-swap-item relative px-5 py-4 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-[#0a233d]/85 text-[#fef3c7]' : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isActive ? 'text-[#38bdf8]' : 'text-slate-500'}`}>
                          Step {stage.step} · {stage.role}
                        </span>
                        <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#38bdf8] shadow-[0_0_8px_rgba(56,189,248,0.85)]' : 'bg-white/15'}`} />
                      </div>
                      <div className="text-sm font-bold mt-1">{stage.title}</div>
                      {isActive && (
                        <motion.span
                          layoutId="portfolio-workflow-underline"
                          transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                          className="liquid-tab-underline absolute bottom-0 left-0 right-0 h-[3px] rounded-full pointer-events-none"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Stage Detail Panel */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedStage.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                  className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <div className="lg:col-span-5 space-y-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold border ${selectedStage.badgeTone}`}>
                      {selectedStage.badge}
                    </span>
                    <h3 className="text-xl font-bold text-white leading-snug">
                      {selectedStage.step}. {selectedStage.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {selectedStage.summary}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-[#C68A2B]/60 pl-3">
                      {selectedStage.footnote}
                    </p>
                  </div>

                  <div className="lg:col-span-7 rounded-xl bg-[#041221]/90 border border-white/10 overflow-hidden shadow-inner">
                    <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.02]">
                      <span className="text-xs font-mono font-semibold text-[#e0a648]">
                        {selectedStage.recordTitle}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {selectedStage.timestamp}
                      </span>
                    </div>
                    <dl className="divide-y divide-white/[0.06] text-xs sm:text-[13px]">
                      {selectedStage.fields.map((f) => (
                        <div key={f.label} className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                          <dt className="text-slate-400 font-medium">{f.label}</dt>
                          <dd className="sm:col-span-2 text-slate-100 font-medium break-words">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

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
