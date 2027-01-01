import React, { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  BookOpen,
  School,
  ShieldAlert,
  ArrowRight,
  ClipboardCheck,
  UserPlus,
  CheckCircle2,
  GitCommit,
  Clock,
  ShieldCheck
} from 'lucide-react';
import DedicatedPortalsShowcase from '../../components/common/DedicatedPortalsShowcase';
import { WhipAndSnapText, DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const HowWeWork3DCarousel = lazy(() => import('../../components/common/HowWeWork3DCarousel'));

const ACADEMY_HIGHLIGHTS = [
  { icon: BookOpen, value: '5 Tracks', label: 'Structured Engineering Programs' },
  { icon: Clock, value: '75%+', label: 'Attendance Tracking Standard' },
  { icon: GitCommit, value: 'Daily Logs', label: 'Commit-Linked Mentor Reviews' },
  { icon: ShieldCheck, value: '4 Consoles', label: 'Student · Faculty · Evaluator · Admin' }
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
    desc: 'Present your final capstone project and receive verified hours and evaluation records for university credit.',
    meta: 'Credit Ready'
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
      'Live attendance indicator aligned with the 75% college standard',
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
    summary: 'Manage learning materials, coordinate technical assignments, maintain attendance records and review student performance.',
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
    summary: 'Review student participation, approved internship hours, academic progress and program evaluation records.',
    highlights: [
      'Live summary of enrolled students and active tracks',
      'Quick search by college, student name, or technology',
      'Verified attendance percentages and mentor-approved hours',
      'Print-ready audit reports for university credit reviews'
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
    icon: School,
    eyebrow: 'For Institutions',
    title: 'College MOUs & Partnerships',
    description: 'Explore institutional partnerships, the 9-stage program delivery process, and the interactive dashboard preview.',
    to: '/mous',
    cta: 'View Institutions',
    accent: 'border-t-[#38bdf8]/70'
  },
  {
    icon: ClipboardCheck,
    eyebrow: 'Interactive Demo',
    title: 'Academic Workflow Preview',
    description: 'Inspect how a fictional student work log moves through mentor review and institutional monitoring.',
    to: '/portfolio',
    cta: 'Explore Workflow',
    accent: 'border-t-[#C68A2B]/80'
  },
  {
    icon: ShieldAlert,
    eyebrow: 'Member Support',
    title: 'Academic Support & Grievance Cell',
    description: 'Authenticated support ticket tracking for enrolled students, faculty, and institutional portal members.',
    to: '/grievance',
    cta: 'Open Grievance Cell',
    accent: 'border-t-emerald-400/70'
  }
];

const AcademyPage = () => {
  const [activeRoleTab, setActiveRoleTab] = useState(0);

  const handleRoleSwipe = (_event, info) => {
    if (info.offset.x < -50 && activeRoleTab < PORTAL_ROLES.length - 1) {
      setActiveRoleTab((prev) => prev + 1);
    } else if (info.offset.x > 50 && activeRoleTab > 0) {
      setActiveRoleTab((prev) => prev - 1);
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
                <span>DIGIFOX Academy · Technical Education</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
                Structured Engineering Training.{' '}
                <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                  Built for Accountability.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                Centralized access to DIGIFOX training programs, internship enrollment, institutional partnerships, academic monitoring, and role-based portal workspaces.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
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
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">Academy Standard</h2>
                    <span className="text-[11px] text-slate-400">Mentor-Led Technical Execution</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    Verified Flow
                  </span>
                </div>

                <ul className="space-y-3 text-xs sm:text-sm text-slate-200">
                  {[
                    'Combined course and internship enrollment in one workflow',
                    'Daily commit-linked work logs with mentor approvals',
                    'Institution-scoped monitoring for college evaluators',
                    'Only students self-register; staff accounts are admin-managed'
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Partnering as a college?</span>
                  <Link to="/mous" className="font-bold text-[#e0a648] hover:text-[#f5d08a] inline-flex items-center gap-1">
                    <span>Explore MOUs</span>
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
              A five-stage training workflow backed by daily commits, attendance tracking, and structured mentor feedback.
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

      {/* Dedicated Portals (copied from Home page) */}
      <DedicatedPortalsShowcase
        roles={PORTAL_ROLES}
        activeRoleTab={activeRoleTab}
        onSelectRole={setActiveRoleTab}
        onSwipeRole={handleRoleSwipe}
      />

      {/* Institutions, Academic Demo & Support */}
      <section className="bg-[#041323]/80 border-t border-white/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
              Academy Resources
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Institutions, Previews &amp; Member Support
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

          {/* Closing CTA Band */}
          <div className="rounded-2xl bg-gradient-to-r from-[#071c30] via-[#0b2742] to-[#071c30] border border-[#C68A2B]/35 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl shadow-black/30">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white">
                Ready to start a structured engineering track?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore available programs or submit your student registration to join an upcoming mentor-reviewed cohort.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/register"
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
