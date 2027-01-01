import React, { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  BookOpen,
  ShieldAlert,
  ArrowRight,
  ClipboardCheck,
  UserPlus,
  CheckCircle2,
  GitCommit,
  Clock,
  ShieldCheck,
  ChevronDown
} from 'lucide-react';
import DedicatedPortalsShowcase from '../../components/common/DedicatedPortalsShowcase';
import { WhipAndSnapText, DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const HowWeWork3DCarousel = lazy(() => import('../../components/common/HowWeWork3DCarousel'));

const ACADEMY_HIGHLIGHTS = [
  { icon: BookOpen, value: 'Specialized Engineering Tracks', label: 'Focused full-stack, AI & cloud paths' },
  { icon: GitCommit, value: 'Hands-On Projects', label: 'Build features in structured stages' },
  { icon: Clock, value: 'Mentor Code Reviews', label: 'Actionable feedback on your work' },
  { icon: ShieldCheck, value: 'Documented Progress', label: 'Hours, logs & evaluation records' }
];

const LIFECYCLE_STEPS = [
  {
    step: '01',
    title: 'Register',
    desc: 'Create your student profile with your college ID and select the engineering track aligned with your semester.',
    meta: 'Onboarding'
  },
  {
    step: '02',
    title: 'Set Up',
    desc: 'Join your cohort workspace, configure your Git repository, and review module milestones with your assigned mentor.',
    meta: 'Lab Access'
  },
  {
    step: '03',
    title: 'Build Daily',
    desc: 'Write production-style code, ship features incrementally, and submit daily logs linked to your commits or pull requests.',
    meta: 'Real Commits'
  },
  {
    step: '04',
    title: 'Review',
    desc: 'Mentors evaluate your code and approve logged hours while college coordinators monitor live attendance.',
    meta: 'Mentor Feedback'
  },
  {
    step: '05',
    title: 'Complete',
    desc: 'Present your final project and receive a record of completed internship hours and evaluations for submission to your institution. Your institution determines whether to award academic credit.',
    meta: 'Completion'
  }
];

const PORTAL_ROLES = [
  {
    id: 'student',
    label: 'Students',
    badge: 'Student Workspace',
    title: 'Daily Work Logs, Attendance & Mentor Feedback',
    summary: 'Access program resources, manage assignments, submit development logs and monitor individual academic progress.',
    highlights: [
      'Track your attendance against the requirement set for your program.',
      'Fast daily log form for hours, tasks, and Git commit links',
      'Clear status updates from mentors (Approved or Needs Revision)',
      'Direct support access through the Grievance Cell'
    ],
    ctaText: 'Apply for Internship',
    ctaLink: '/register'
  },
  {
    id: 'teacher',
    label: 'Teachers & Faculty',
    badge: 'Faculty Workspace',
    title: 'Assigned Courses, Lectures & Student Progress',
    summary: 'Mentors and faculty use Teacher accounts to manage learning materials, coordinate technical assignments, maintain attendance records and review student performance.',
    highlights: [
      'Edit assigned courses and add/update/remove course videos',
      'Track student enrollments, module progress, and student profiles',
      'Mark daily student attendance and review Git work logs',
      'Direct support access through the Grievance Cell'
    ],
    ctaText: 'Open Teacher Console',
    ctaLink: '/teacher/dashboard'
  },
  {
    id: 'evaluator',
    label: 'College Evaluators',
    badge: 'Evaluator Console',
    title: 'Live Oversight for Deans & Faculty Coordinators',
    summary: 'College evaluators can review records for their own students, including participation, approved internship hours and evaluation summaries.',
    highlights: [
      'Live summary of enrolled students and active tracks',
      'Quick search by college, student name, or technology',
      'Attendance percentages and mentor-approved hours',
      'Print-ready audit reports for institutional review'
    ],
    ctaText: 'Open Evaluator Console',
    ctaLink: '/evaluator/dashboard'
  },
  {
    id: 'admin',
    label: 'Mentors & Admins',
    badge: 'Operations Console',
    title: 'Log Approvals, Cohort Management & Support',
    summary: 'Coordinate program operations, user administration, enrollments, assessments and institutional reporting.',
    highlights: [
      'Inspect daily student logs and Git links before approving hours',
      'Update course tracks, rosters, and college partnerships',
      'Track and resolve student support tickets within 72 hours',
      'Instant sync across student and evaluator dashboards'
    ],
    ctaText: 'Sign In',
    ctaLink: '/login'
  }
];

const ACADEMY_RESOURCES = [
  {
    icon: BookOpen,
    eyebrow: 'Explore Tracks',
    title: 'Training Programs & Syllabi',
    description: 'Compare available engineering tracks, review module outlines, check prerequisites, and see estimated durations before you apply.',
    to: '/internships',
    cta: 'Browse Programs',
    accent: 'border-t-[#38bdf8]/70'
  },
  {
    icon: ClipboardCheck,
    eyebrow: 'Interactive Demo',
    title: 'See How Student Work Is Reviewed',
    description: 'Walk through an illustrative student work log from daily submission and code review feedback to final evaluation.',
    to: '/portfolio',
    cta: 'Explore Workflow',
    accent: 'border-t-[#C68A2B]/80'
  },
  {
    icon: ShieldAlert,
    eyebrow: 'Member Support',
    title: 'Student Support & Grievance Cell',
    description: 'Submit and track support requests securely through the authenticated portal for enrolled students and faculty.',
    to: '/grievance',
    cta: 'Open Grievance Cell',
    accent: 'border-t-emerald-400/70'
  }
];

const ACADEMY_FAQS = [
  {
    q: '01. Who is eligible for DIGIFOX training programs and can beginners join?',
    a: 'Engineering, BCA, MCA, and B.Sc. (CS/IT) students as well as recent graduates are eligible. Beginners can start with the 12-week Foundation MERN Stack & Modern Web Engineering track, while intermediate and advanced tracks publish exact prerequisites directly on each course card.'
  },
  {
    q: '02. What technologies, durations, and evaluations are included in training?',
    a: 'Our five tracks span 12 to 16 weeks across Java, Spring Boot, React.js, Node.js, Python, Django, TensorFlow, FastAPI, Docker, Kubernetes, Jenkins, and AWS. Delivery combines mentor-led sessions, recorded lectures, study materials, daily Git-evidenced work logs, PR reviews, and a 75% attendance requirement.'
  },
  {
    q: '03. Are completion certificates verifiable, and do you guarantee job placement?',
    a: 'Participants who meet the 75% attendance standard and complete a mentor-approved capstone receive a digital certificate carrying a unique SHA-256 hash record for authenticity verification. We do not guarantee job placement; instead, we focus on reviewed repositories, capstone proof, resume reviews, and interview preparation.'
  },
  {
    q: '04. How can colleges initiate an academic partnership or MOU?',
    a: 'Deans, HoDs, or placement representatives can visit the College MOUs page to review our proposed collaboration framework and initiate a discussion. Partner institutions gain access to the dedicated Evaluator Console to monitor live attendance percentages, approved hours, and evaluation remarks.'
  },
  {
    q: '05. How does combined course and internship registration work?',
    a: 'Create your student account, verify your email with the six-digit code, and sign in to access your program and internship enrollment in one workflow. If you select a track before registering, your choice carries forward automatically through sign-in.'
  },
  {
    q: '06. Are program durations fixed, and how is my cohort schedule confirmed?',
    a: 'Published durations are estimates. Final cohort start dates, weekly pacing, and milestone schedules are confirmed during onboarding based on your selected program and any institutional calendar requirements.'
  },
  {
    q: '07. How are daily work logs, attendance, and academic credit handled?',
    a: 'Students submit daily tasks, hours, and repository links through their portal for mentor review, and track attendance against the requirement set for their program (typically 75% unless an institutional agreement specifies otherwise). DIGIFOX provides records of completed hours and evaluations; your institution determines whether to award academic credit.'
  },
  {
    q: '08. Can teachers, evaluators, or administrators self-register for accounts?',
    a: 'No. Only students can self-register through the public registration page. Teacher, college evaluator, and administrator accounts are created and managed exclusively by authorized DIGIFOX administrators to protect institutional data isolation.'
  }
];

const AcademyPage = () => {
  const [activeRoleTab, setActiveRoleTab] = useState('student');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const handleRoleSwipe = (_event, info) => {
    const idx = Math.max(0, PORTAL_ROLES.findIndex((r) => r.id === activeRoleTab));
    if (info.offset.x < -50 && idx < PORTAL_ROLES.length - 1) {
      setActiveRoleTab(PORTAL_ROLES[idx + 1].id);
    } else if (info.offset.x > 50 && idx > 0) {
      setActiveRoleTab(PORTAL_ROLES[idx - 1].id);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      {/* Executive Academy Hero */}
      <section className="relative bg-transparent text-white pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: MOTION_EASE }}
              className="lg:col-span-7 space-y-5"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#e0a648] text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                <span>DIGIFOX Academy · Practical Engineering Education</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
                Learn Engineering by{' '}
                <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                  Building Real Software
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                Develop practical programming skills through guided engineering projects, daily development logs, and technical mentor feedback. Finish with documented project work, approved hours, and evaluation records you can share with your college or future employers.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  state={{ fromAcademy: true }}
                  className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition shadow-lg shadow-[#C68A2B]/20"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Apply for Internship</span>
                </Link>
                <Link
                  to="/internships"
                  className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center gap-2 transition shadow-sm"
                >
                  <BookOpen className="w-4 h-4 text-[#e0a648]" />
                  <span>View Programs</span>
                </Link>
              </div>
            </motion.div>

            {/* Right Executive Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: MOTION_EASE }}
              className="lg:col-span-5"
            >
              <DepthSurface3D
                tiltStrength={2.5}
                spotlightColor="rgba(198, 138, 43, 0.08)"
                className="rounded-2xl bg-[#071c30]/95 border border-white/15 p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/40"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">What You&apos;ll Experience</h2>
                    <span className="text-[11px] text-slate-400">Hands-On Engineering Tracks</span>
                  </div>
                </div>

                <ul className="space-y-3 text-xs sm:text-sm text-slate-200">
                  {[
                    'Apply for both course training and internship in one step',
                    'Build software incrementally with Git-linked daily work logs',
                    'Receive structured code reviews and practical mentor guidance',
                    'Track attendance, project milestones, and completed hours'
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">For colleges &amp; coordinators</span>
                  <Link to="/mous" className="font-bold text-[#e0a648] hover:text-[#f5d08a] inline-flex items-center gap-1">
                    <span>Institutional Partnerships</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </DepthSurface3D>
            </motion.div>
          </div>

          {/* 4-Column Structural Highlights Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {ACADEMY_HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              const accent = idx % 2 === 0 ? 'border-t-[#C68A2B]/80' : 'border-t-[#38bdf8]/70';
              return (
                <div
                  key={item.label}
                  className={`rounded-xl bg-[#071c30]/95 border border-white/10 border-t-2 ${accent} p-4 sm:p-5 flex items-start gap-3 shadow-xl shadow-black/30 hover:border-[#C68A2B]/45 transition-colors`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/35 flex items-center justify-center text-[#e0a648] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading text-lg sm:text-xl font-extrabold text-white leading-tight">
                      {item.value}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works (copied from Home page) */}
      <section className="relative z-10 isolate py-12 sm:py-16 bg-[#06182c]/70 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-3xl mx-auto mb-8 space-y-2.5"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-block">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              <WhipAndSnapText trigger="scroll">
                From onboarding to verified completion
              </WhipAndSnapText>
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
              className="text-sm sm:text-base text-slate-300 leading-relaxed"
            >
              A structured, step-by-step training workflow backed by daily commits, attendance tracking, and practical mentor feedback.
            </motion.p>
          </motion.div>

          <Suspense fallback={<div className="h-[340px] rounded-2xl bg-[#071c30]/50 border border-white/10 animate-pulse" />}>
            <HowWeWork3DCarousel
              layoutGroupId="academy-how-it-works-pill"
              autoPlayMs={5000}
              pillars={LIFECYCLE_STEPS.map((item) => ({
                number: item.step,
                tag: item.title,
                title: `${item.step}. ${item.title}`,
                description: item.desc,
                points: [],
                footerLabel: item.meta,
                to: '/internships',
                cta: 'Explore Training',
                icon: (
                  <span className="text-base font-extrabold font-heading text-[#e0a648]">
                    {item.step}
                  </span>
                )
              }))}
            />
          </Suspense>
        </div>
      </section>

      {/* Academy Resources (swapped above Dedicated Portals) */}
      <section className="bg-[#041323]/80 border-t border-white/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
              Academy Resources
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Programs, Project Previews &amp; Student Support
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ACADEMY_RESOURCES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 ${item.accent} hover:border-[#C68A2B]/50 transition-colors p-6 flex flex-col justify-between gap-5 shadow-xl shadow-black/25`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 flex items-center justify-center text-[#e0a648]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.eyebrow}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <Link
                    to={item.to}
                    className="text-xs font-bold uppercase tracking-wider text-[#e0a648] hover:text-[#f5d08a] inline-flex items-center gap-1.5"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dedicated Portals (copied from Home page) */}
      <DedicatedPortalsShowcase
        roles={PORTAL_ROLES}
        activeRoleTab={activeRoleTab}
        onSelectRole={setActiveRoleTab}
        onSwipeRole={handleRoleSwipe}
      />

      {/* Academy Frequently Asked Questions */}
      <section className="relative z-10 isolate py-14 sm:py-20 bg-[#041323]/80 border-t border-white/[0.08]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2.5 mb-10">
            <span className="inline-flex items-center text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10">
              Common Questions
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-heading text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 shadow-2xl shadow-black/35 overflow-hidden divide-y divide-white/[0.08]">
            {ACADEMY_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  className={`transition-colors duration-200 ${
                    isOpen ? 'bg-white/[0.04]' : 'hover:bg-white/[0.025]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-5 text-left flex items-center justify-between gap-4 touch-manipulation"
                  >
                    <span className="text-sm sm:text-base font-bold text-white">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#C68A2B] shrink-0 transition-transform duration-300 ease-out ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: MOTION_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-0.5 text-sm text-slate-300 leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA Band */}
      <section className="bg-[#041323]/80 border-t border-white/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-gradient-to-r from-[#071c30] via-[#0b2742] to-[#071c30] border border-[#C68A2B]/35 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl shadow-black/30">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white">
                Ready to build real projects with mentor feedback?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore the engineering tracks to find the right fit, or apply for an upcoming cohort to start writing, reviewing, and documenting production-style code.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/register"
                state={{ fromAcademy: true }}
                className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
              >
                <span>Apply for Internship</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/internships"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center justify-center transition"
              >
                Browse Programs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AcademyPage;
