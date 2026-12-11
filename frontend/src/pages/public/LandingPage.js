import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  GitCommit,
  Clock,
  BookOpen,
  GraduationCap,
  ChevronDown,
  Terminal,
  UserCheck,
  School
} from 'lucide-react';
import api from '../../services/api';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import ServiceRolodexWheel from '../../components/common/ServiceRolodexWheel';
import CourseOverviewModal from '../../components/common/CourseOverviewModal';
import { getCourseOverview } from '../../data/courseOverviews';
import {
  DEFAULT_SERVICES,
  DEFAULT_COURSES,
  dedupeCourses
} from '../../data/catalogData';
import {
  StaggerGrid,
  StaggerItem,
  DepthSurface3D,
  MOTION_EASE
} from '../../components/common/MotionPrimitives';

const Digifox3DStage = lazy(() => import('../../components/common/Digifox3DStage'));

const FIELD_PROFILES = [
  {
    id: 'software',
    label: 'Software',
    eyebrow: 'Engineering',
    title: 'Web Platforms, APIs & Cloud Systems',
    summary: 'We design and ship dependable websites, internal tools, and backend APIs using React, Spring Boot, Node.js, and AWS.',
    highlights: ['Websites & SaaS Apps', 'Custom Admin Portals', 'Cloud APIs'],
    ctaText: 'Explore Services',
    ctaTo: '/services#web-software-dev'
  },
  {
    id: 'growth',
    label: 'Growth',
    eyebrow: 'Marketing & SEO',
    title: 'Search Visibility & Paid Acquisition',
    summary: 'Reach the right buyers through technical SEO fixes, fast landing pages, and well-measured Google and Meta campaigns.',
    highlights: ['Google & Meta Ads', 'Technical SEO', 'Lead Tracking'],
    ctaText: 'Explore Growth',
    ctaTo: '/services#digital-marketing'
  },
  {
    id: 'creative',
    label: 'Brand',
    eyebrow: 'Design & Automation',
    title: 'Branding & Workflow Automation',
    summary: 'Consistent brand systems paired with automated WhatsApp, booking, and CRM integrations that save your team hours.',
    highlights: ['Branding & Graphic Design', 'WhatsApp & CRM Sync', 'Workflow Tools'],
    ctaText: 'Explore Design',
    ctaTo: '/services#branding-identity'
  },
  {
    id: 'training',
    label: 'Training',
    eyebrow: 'Training Centre',
    title: 'Practical Engineering Internships',
    summary: 'Engineering students train alongside working developers—writing real code, logging daily Git commits, and earning college credit.',
    highlights: ['Code Reviews', '75%+ Attendance', 'Daily Git Logs'],
    ctaText: 'Explore Training',
    ctaTo: '/internships'
  }
];

const LIFECYCLE_STEPS = [
  {
    step: '01',
    title: 'Register',
    desc: 'Create your student profile with your college USN and select an engineering track that fits your semester.',
    meta: 'Onboarding'
  },
  {
    step: '02',
    title: 'Set Up',
    desc: 'Join your cohort workspace, set up Git repositories, and review module milestones with your mentor.',
    meta: 'Lab Access'
  },
  {
    step: '03',
    title: 'Build Daily',
    desc: 'Write code, ship features, and submit short daily logs linking your commits or pull requests.',
    meta: 'Real Commits'
  },
  {
    step: '04',
    title: 'Review',
    desc: 'Mentors check your work and approve hours while college coordinators monitor live attendance.',
    meta: 'Mentor Feedback'
  },
  {
    step: '05',
    title: 'Complete',
    desc: 'Present your final project and receive verified hours and evaluation records for university credit.',
    meta: 'Credit Ready'
  }
];

const PORTAL_ROLES = [
  {
    id: 'student',
    label: 'Students',
    badge: 'Student Workspace',
    title: 'Daily Work Logs, Attendance & Mentor Feedback',
    summary: 'A focused workspace where interns track modules, log daily commits, and see attendance clearly.',
    highlights: [
      'Live attendance indicator aligned with the 75% college standard',
      'Fast daily log form for hours, tasks, and Git commit links',
      'Clear status updates from mentors (Approved or Needs Revision)',
      'Direct support access through the Grievance Cell'
    ],
    ctaText: 'Apply Now',
    ctaLink: '/register'
  },
  {
    id: 'teacher',
    label: 'Teachers & Faculty',
    badge: 'Faculty Workspace',
    title: 'Assigned Courses, Attendance & Student Mentorship',
    summary: 'A dedicated teaching console to manage assigned courses, upload lecture videos, mark attendance, and inspect student progress.',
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
    title: 'Direct Visibility for Deans & Faculty Coordinators',
    summary: 'Built for partner colleges to check student attendance, approved technical hours, and evaluation remarks anytime.',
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
    title: 'Log Approvals, Cohort Management & Student Support',
    summary: 'One clean console for technical leads to review student logs, manage MOUs, and resolve support tickets.',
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

const FAQS = [
  {
    q: '01. Who qualifies to join the training programs?',
    a: 'There are varied criteria that determine whether a participant qualifies for a particular program. It is important for the applicant to review the course criteria and required technical background before joining.'
  },
  {
    q: '02. Can the programs cater to beginners?',
    a: 'There are different technical backgrounds that are needed for each program. Programs that address basic concepts can be good for beginners, while others might need previous experience in programming or related technologies.'
  },
  {
    q: '03. What technologies are offered in the programs?',
    a: 'Every program involves a set technical curriculum. Programming languages, frameworks and other tools used in the program are stated in detail in the courses.'
  },
  {
    q: '04. What is the training methodology?',
    a: 'This may involve various training sessions such as instructor-led training, technical demonstration, exercises, assignments and assessments. The training method and schedule will be outlined during the registration process.'
  },
  {
    q: '05. Is there a certification?',
    a: 'Participation in any of the courses is expected to yield a certificate from DIGIFOX NEO TECHNOLOGIES provided the participant meets the relevant criteria.'
  },
  {
    q: '06. Does DIGIFOX offer placement support?',
    a: 'Career preparation may involve technical interview preparation, resume help, and mock interviews, among others. Placement support is not to be seen as a promise of employment.'
  },
  {
    q: '07. How can educational institutions initiate a partnership?',
    a: 'Authorized representatives from the institution can make an inquiry from the College Partnerships page. The suggested training services and cooperation conditions may be further discussed using the official channels of communication.'
  },
  {
    q: '08. How can students raise program-related issues?',
    a: 'Students are advised to contact the official Student Support channel or file a complaint using the official submission facility. Information on the enrollment will be useful for the consideration.'
  },
  {
    q: '09. How can businesses make inquiries about software development services?',
    a: 'The requirements of businesses may be submitted using the Services inquiry page. The requirements will be considered to determine the scope of the service offered.'
  }
];

const LandingPage = () => {
  const [services] = useState(DEFAULT_SERVICES);
  const [internships, setInternships] = useState(DEFAULT_COURSES);
  const [companyInfo, setCompanyInfo] = useState(null);

  const [activeFieldIdx, setActiveFieldIdx] = useState(0);
  const [fieldDir, setFieldDir] = useState('forward');
  const [activeRoleTab, setActiveRoleTab] = useState('student');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryService, setEnquiryService] = useState('');
  const [overviewCourse, setOverviewCourse] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.get('/company/info'),
      api.get('/internships/catalog')
    ]).then(([infoRes, intRes]) => {
      if (!active) return;

      if (infoRes.status === 'fulfilled' && infoRes.value?.data?.data) {
        setCompanyInfo(infoRes.value.data.data);
      }
      if (
        intRes.status === 'fulfilled' &&
        Array.isArray(intRes.value?.data?.data) &&
        intRes.value.data.data.length > 0
      ) {
        setInternships(dedupeCourses(intRes.value.data.data).slice(0, 5));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const activeField = FIELD_PROFILES[activeFieldIdx] || FIELD_PROFILES[0];

  const handleFieldChange = (nextIdx) => {
    const bounded = (nextIdx + FIELD_PROFILES.length) % FIELD_PROFILES.length;
    setFieldDir(bounded >= activeFieldIdx ? 'forward' : 'backward');
    setActiveFieldIdx(bounded);
  };

  const handleDivisionSwipe = (_, info) => {
    if (Math.abs(info.offset.x) > 48 && Math.abs(info.offset.x) > Math.abs(info.offset.y)) {
      if (info.offset.x < 0) {
        handleFieldChange((activeFieldIdx + 1) % FIELD_PROFILES.length);
      } else {
        handleFieldChange((activeFieldIdx - 1 + FIELD_PROFILES.length) % FIELD_PROFILES.length);
      }
    }
  };

  const handleRoleSwipe = (_, info) => {
    if (Math.abs(info.offset.x) > 48 && Math.abs(info.offset.x) > Math.abs(info.offset.y)) {
      const idx = PORTAL_ROLES.findIndex((r) => r.id === activeRoleTab);
      const nextIdx =
        info.offset.x < 0
          ? (idx + 1) % PORTAL_ROLES.length
          : (idx - 1 + PORTAL_ROLES.length) % PORTAL_ROLES.length;
      setActiveRoleTab(PORTAL_ROLES[nextIdx].id);
    }
  };

  const currentRole = PORTAL_ROLES.find((r) => r.id === activeRoleTab) || PORTAL_ROLES[0];

  return (
    <div className="min-h-screen bg-transparent text-slate-100 overflow-x-hidden">

      {/* 1. TRANSPARENT 3D HERO */}
      <section className="relative z-10 isolate bg-transparent text-white pt-10 sm:pt-14 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">

            {/* Left 7 cols: Smooth Staggered Text Animations */}
            <motion.div
              className="lg:col-span-7 space-y-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05, ease: MOTION_EASE }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs font-semibold text-[#e0a648]"
              >
                <ShieldCheck className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <span>{companyInfo?.companyName || 'DIGIFOX NEO TECHNOLOGIES'}</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: MOTION_EASE }}
                className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold font-heading tracking-tight leading-[1.1] drop-shadow-sm"
              >
                Software built to last.{' '}
                <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                  Engineers
                </span>{' '}
                trained for production.
              </motion.h1>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: MOTION_EASE }}
                className="space-y-3 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed"
              >
                <p>
                  DIGIFOX NEO TECHNOLOGIES offers a range of services in technology training, software development, and digital solutions in line with modern technological advancements and business needs.
                </p>
                <p>
                  These include services in software engineering, website development, cloud technologies, digital marketing, and business automation. We focus on technical expertise, process management, and practical application in our services.
                </p>
              </motion.div>

              {/* Hero CTA Buttons */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/services"
                  className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-lg inline-flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/internships"
                  className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] text-white border border-slate-500/45 font-semibold text-sm transition inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
                >
                  <GraduationCap className="w-4 h-4 text-[#e0a648]" />
                  <span>Training Centre</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEnquiryService(services[0]?.title || '');
                    setEnquiryOpen(true);
                  }}
                  className="h-11 px-5 rounded-xl bg-[#07192b]/90 hover:bg-[#102b44] text-slate-100 border border-slate-400/50 font-semibold text-sm transition inline-flex items-center justify-center shadow-sm active:scale-[0.98]"
                >
                  Enquire Now
                </button>
              </div>
            </motion.div>

            {/* Right 5 cols: Unobstructed Transparent 3D Stage */}
            <motion.div
              className="lg:col-span-5 space-y-4 relative"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: MOTION_EASE }}
            >
              <div className="relative bg-transparent">
                <div className="relative z-10 h-[260px] sm:h-[320px] w-full bg-transparent">
                  <Suspense fallback={<div className="h-full w-full rounded-2xl bg-[#071c30]/50 border border-white/10 animate-pulse" />}>
                    <Digifox3DStage activeField={activeField.id} />
                  </Suspense>
                </div>

                {/* 4-Field Switcher Tabs with Sliding Pill */}
                <div className="pt-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#06182b] p-2 rounded-xl border border-white/10 shadow-md">
                    {FIELD_PROFILES.map((field, idx) => {
                      const selected = idx === activeFieldIdx;
                      return (
                        <motion.button
                          key={field.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleFieldChange(idx)}
                          className={`relative h-10 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer touch-manipulation ${
                            selected
                              ? 'text-slate-950'
                              : 'text-slate-200 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="hero-field-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-lg bg-[#C68A2B] shadow"
                            />
                          )}
                          <span className="relative z-10">{field.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Active Division 3D Depth Card (Supports horizontal swipe on touch) */}
              <DepthSurface3D
                tiltStrength={3}
                spotlightColor="rgba(255, 255, 255, 0.04)"
                className="rounded-2xl border border-white/10 hover:border-[#C68A2B]/45 bg-[#081e34] p-6 sm:p-7 shadow-xl shadow-black/30 transition-colors"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeField.id}
                    onPanEnd={handleDivisionSwipe}
                    initial={{ opacity: 0, x: fieldDir === 'forward' ? 18 : -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: fieldDir === 'forward' ? -18 : 18 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className="touch-pan-y"
                  >
                    <span className="text-xs font-semibold tracking-wide text-[#e0a648] block">
                      {activeField.eyebrow}
                    </span>
                    <h2 className="text-lg sm:text-xl font-bold text-white mt-1.5">{activeField.title}</h2>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {activeField.summary}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {activeField.highlights.map((item) => (
                        <span
                          key={item}
                          className="text-xs px-3 py-1.5 rounded-lg bg-[#0f2942] border border-white/10 text-slate-200"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                    <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                      <Link
                        to={activeField.ctaTo}
                        className="text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 transition active:scale-95"
                      >
                        <span>{activeField.ctaText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEnquiryService(services[0]?.title || '');
                          setEnquiryOpen(true);
                        }}
                        className="text-xs font-semibold text-[#e0a648] hover:underline active:scale-95 transition-transform"
                      >
                        Enquire Now →
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </DepthSurface3D>
            </motion.div>

          </div>
        </div>
      </section>

      {/* 2. HOW WE WORK */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041323]/80 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-3xl mx-auto mb-12 space-y-3"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.3, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-block">
              How We Work
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              Built on clear execution and real accountability
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Every engagement follows transparent milestones across engineering delivery, mentorship, and brand growth.
            </p>
          </motion.div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
            {[
              {
                number: '01',
                tag: 'Delivery',
                title: '01. SOFTWARE DEVELOPMENT',
                description:
                  'Custom websites, internal portals, and cloud APIs engineered for clean performance and long-term reliability.',
                points: [
                  'Full-stack web apps & portals',
                  'API integrations & cloud hosting',
                  'Clean documentation & handover',
                ],
                footerLabel: `${services.length} Service Practices`,
                to: '/services#web-software-dev',
                cta: 'Explore Services',
                icon: <Terminal className="w-5 h-5 text-[#C68A2B]" />,
              },
              {
                number: '02',
                tag: 'Training',
                title: '02. TECHNOLOGY TRAINING',
                description:
                  'Structured programs in software engineering, cloud DevOps, and applied AI backed by daily Git reviews.',
                points: [
                  'Daily mentor code & PR reviews',
                  'Verified attendance & hour logs',
                  'Live production project tracks',
                ],
                footerLabel: `${internships.length} Engineering Tracks`,
                to: '/internships',
                cta: 'Training Centre',
                icon: <GitCommit className="w-5 h-5 text-[#C68A2B]" />,
              },
              {
                number: '03',
                tag: 'Growth',
                title: '03. DIGITAL SOLUTIONS',
                description:
                  'Branding, graphic design, search visibility, and practical business workflow automation.',
                points: [
                  'Visual identity & graphic systems',
                  'SEO, paid growth & analytics',
                  'CRM & repetitive task automation',
                ],
                footerLabel: 'Branding & Automation',
                to: '/services#branding-identity',
                cta: 'Explore Solutions',
                icon: <School className="w-5 h-5 text-[#C68A2B]" />,
              },
            ].map((pillar) => (
              <StaggerItem key={pillar.number} className="h-full">
                <PerspectiveCard3D
                  className="h-full bg-[#081e34] hover:bg-[#0b253f] rounded-2xl p-6 border border-white/10 hover:border-[#C68A2B]/45 shadow-xl shadow-black/30 group transition-colors duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#0f2942] border border-white/10 group-hover:bg-[#133352] flex items-center justify-center transition-colors shrink-0">
                        {pillar.icon}
                      </div>
                      <span className="text-[11px] font-mono font-medium text-slate-400 tracking-wide">
                        {pillar.number} · {pillar.tag}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#e0a648] transition-colors mb-2">
                      {pillar.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-slate-300 line-clamp-2 mb-4">
                      {pillar.description}
                    </p>

                    <ul className="space-y-1.5 pt-3 border-t border-white/[0.08] mb-5">
                      {pillar.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2 text-xs text-slate-300 leading-snug">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3.5 flex items-center justify-between gap-3 border-t border-white/[0.08] mt-auto">
                    <span className="text-xs font-medium text-slate-400">
                      {pillar.footerLabel}
                    </span>
                    <Link
                      to={pillar.to}
                      className="btn-sheen h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#C68A2B] border border-slate-500/45 hover:border-[#C68A2B] text-white hover:text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
                    >
                      <span>{pillar.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </PerspectiveCard3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 3. OUR SERVICES SHOWCASE */}
      <section className="relative z-10 isolate overflow-x-clip py-16 sm:py-24 bg-[#06182c]/60 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="relative z-20 text-center max-w-3xl mx-auto mb-8 space-y-3"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-block">
              Our Services
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              SOFTWARE, TECHNOLOGY AND DIGITAL SERVICES
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Practical development, growth, and integration services tailored for modern businesses.
            </p>
          </motion.div>

          <ServiceRolodexWheel
            services={services}
            onEnquire={(title) => {
              setEnquiryService(title || services[0]?.title || '');
              setEnquiryOpen(true);
            }}
          />

          <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEnquiryService(services[0]?.title || '');
                setEnquiryOpen(true);
              }}
              className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/services"
              className="h-11 px-6 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <span>View All Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TRAINING CENTRE TRACKS PREVIEW */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041323]/80 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.3, ease: MOTION_EASE }}
          >
            <div className="max-w-2xl space-y-2.5">
              <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] border border-white/10 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                Training Centre
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
                Engineering Tracks Built for Real Work
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                12-to-16 week programs focused on clean architecture, daily Git collaboration, and shipping working capstone projects.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto shrink-0">
              <Link
                to="/internships"
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-sm inline-flex items-center justify-center gap-2"
              >
                <span>Enroll Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/internships"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm transition shadow-sm inline-flex items-center justify-center gap-2"
              >
                <span>View All Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {internships.map((track, idx) => {
              const overview = getCourseOverview(track);
              const moduleCount = overview?.curriculum?.length || 6;

              return (
                <StaggerItem
                  key={track.id}
                  className={idx === 4 && internships.length === 5 ? 'md:col-span-2 h-full' : 'h-full'}
                >
                <PerspectiveCard3D
                  className="h-full bg-[#081e34] hover:bg-[#0b253f] rounded-2xl border border-white/10 hover:border-[#C68A2B]/45 p-6 shadow-xl shadow-black/30 transition-colors space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#0f2942] border border-white/10 text-slate-200">
                        {track.technology}
                      </span>
                      <span className="text-xs font-mono font-medium text-slate-400">
                        {track.curriculumCode || overview?.curriculumCode || `DFX-INT-0${track.id}`}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-white">{track.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">{track.description}</p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs mt-auto">
                    <div className="flex items-center gap-4 text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <strong>{track.duration}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        <strong>{moduleCount} Modules</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setOverviewCourse(track)}
                        className="h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#e0a648]" />
                        <span>Course Overview</span>
                      </button>
                      <Link
                        to="/internships"
                        className="btn-sheen h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1 transition shadow-sm"
                      >
                        <span>Enroll Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </PerspectiveCard3D>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* 5. HOW TRAINING WORKS */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#06182c]/70 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-3xl mx-auto mb-12 space-y-3"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-block">
              How It Works
            </span>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.08, ease: MOTION_EASE }}
              className="text-2xl sm:text-4xl font-extrabold text-white"
            >
              From day one to capstone delivery
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
              className="text-sm sm:text-base text-slate-300 leading-relaxed"
            >
              Every student follows a straightforward path backed by daily commits and mentor feedback.
            </motion.p>
          </motion.div>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {LIFECYCLE_STEPS.map((item, idx) => (
              <StaggerItem key={item.step} className="h-full">
                <PerspectiveCard3D
                  className="h-full bg-[#081e34] hover:bg-[#0b253f] rounded-2xl p-6 border border-white/10 hover:border-[#C68A2B]/45 shadow-xl shadow-black/30 group transition-colors duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#0f2942] border border-white/10 group-hover:bg-[#133352] flex items-center justify-center transition-colors shrink-0">
                        <span className="text-base font-extrabold font-heading text-[#e0a648]">
                          {item.step}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono font-medium text-slate-400 tracking-wide">
                        Step {idx + 1}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#e0a648] transition-colors mb-2">
                      {item.step}. {item.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-slate-300 mb-4">
                      {item.desc}
                    </p>
                  </div>

                  <div className="pt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.08] mt-auto">
                    <span className="text-xs font-medium text-slate-400">
                      {item.meta}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#e0a648] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </PerspectiveCard3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 6. ROLE-BASED WORKSPACE PREVIEW */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041323]/80 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-2xl mx-auto mb-8 space-y-2.5"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#C68A2B]" />
              Dedicated Portals
            </span>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.08, ease: MOTION_EASE }}
              className="text-2xl sm:text-4xl font-extrabold text-white"
            >
              One platform for every role
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
              className="text-sm sm:text-base text-slate-300"
            >
              Clear views for students, teachers &amp; faculty, college evaluators, and engineering admins.
            </motion.p>
          </motion.div>

          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8">
            {PORTAL_ROLES.map((role) => {
              const selected = activeRoleTab === role.id;
              return (
                <motion.button
                  key={role.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setActiveRoleTab(role.id)}
                  className={`relative h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition border touch-manipulation ${
                    selected
                      ? 'text-slate-950 border-[#C68A2B] shadow-md'
                      : 'bg-[#0b2136]/90 text-slate-200 border-white/10 hover:border-white/25'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="portal-role-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#C68A2B]"
                    />
                  )}
                  <span className="relative z-10">{role.label}</span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRole.id}
              onPanEnd={handleRoleSwipe}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="touch-pan-y bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/30">
                  {currentRole.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white">{currentRole.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{currentRole.summary}</p>
                <div className="pt-2">
                  <Link
                    to={currentRole.ctaLink}
                    className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition shadow-sm"
                  >
                    <span>{currentRole.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 pt-6 border-t border-white/[0.08] lg:pt-0 lg:border-t-0 lg:border-l lg:border-white/[0.08] lg:pl-8 space-y-3">
                <div className="text-xs font-bold text-[#e0a648] uppercase tracking-wider mb-1">
                  Key Features
                </div>
                {currentRole.highlights.map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 7. COMPANY SNAPSHOT & ACADEMIC PARTNERSHIPS */}
      <section className="relative z-10 isolate bg-[#06182c]/70 text-white py-16 sm:py-24 border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <motion.div
              className="space-y-5"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.35, ease: MOTION_EASE }}
            >
              <span className="text-xs font-semibold text-[#e0a648] uppercase tracking-wider">
                Why Partner With Us
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-heading leading-tight">
                Consistent mentorship backed by honest records
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Students build real engineering habits under experienced developers—while colleges see verified attendance and genuine project output.
              </p>

              <div className="space-y-3.5 pt-1">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Daily Git &amp; Work Logs</strong>
                    <span className="text-sm text-slate-300">Every logged hour links to real commits reviewed by technical leads.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">College Evaluator Access</strong>
                    <span className="text-sm text-slate-300">Faculty coordinators check student attendance and approved hours anytime.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Clear College MOUs</strong>
                    <span className="text-sm text-slate-300">Direct partnership agreements built around semester credit calendars.</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/internships"
                  className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center transition shadow-md"
                >
                  Explore Training
                </Link>
                <Link
                  to="/mous"
                  className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] text-white font-semibold text-sm inline-flex items-center justify-center transition border border-slate-500/45 shadow-sm"
                >
                  College MOUs
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.35, delay: 0.05, ease: MOTION_EASE }}
            >
              <DepthSurface3D
                tiltStrength={3}
                spotlightColor="rgba(255, 255, 255, 0.04)"
                className="bg-[#081e34] text-white rounded-2xl p-6 sm:p-8 shadow-xl shadow-black/30 border border-white/10 hover:border-[#C68A2B]/45 transition-colors"
              >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 mb-5">
                <div>
                  <h3 className="font-bold text-white text-lg">Company Details</h3>
                  <span className="text-xs text-slate-400">Registered Office &amp; Operations</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold border border-emerald-400/25">
                  Verified Entity
                </span>
              </div>

              <div className="space-y-3.5 text-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07]">
                  <span className="text-slate-400 font-medium">Company Name</span>
                  <span className="font-bold text-white sm:text-right">DIGIFOX NEO TECHNOLOGIES</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07]">
                  <span className="text-slate-400 font-medium">Focus Areas</span>
                  <span className="font-semibold text-slate-200 sm:text-right">Software, Growth &amp; Training</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07]">
                  <span className="text-slate-400 font-medium">UDYAM Registration</span>
                  <span className="font-semibold font-mono text-[#e0a648] sm:text-right">UDYAM-KR-03-0189421</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07]">
                  <span className="text-slate-400 font-medium">Office Address</span>
                  <span className="font-semibold text-slate-200 sm:text-right">Sreemitra Heights, Block 1, RRV Puram, 530029</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 pt-1">
                  <span className="text-slate-400 font-medium">College Oversight</span>
                  <Link to="/evaluator/dashboard" className="text-[#e0a648] font-semibold hover:underline inline-flex items-center gap-1">
                    <span>Evaluator Console</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
              </DepthSurface3D>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION — OPEN EDITORIAL DIVIDER ROWS */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041323]/80 border-t border-white/[0.08]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2.5 mb-12">
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider">
              Common Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className={`transition-colors duration-200 ${
                    isOpen ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-3 sm:px-4 py-5 text-left flex items-center justify-between gap-4 touch-manipulation"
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
                        <div className="px-3 sm:px-4 pb-5 pt-1 text-sm text-slate-300 leading-relaxed">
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

      {/* 9. FINAL CALL TO ACTION */}
      <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041221]/90 border-t border-white/[0.08] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Ready to start a project or join a cohort?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Reach out for client software delivery, set up a college partnership, or apply for our next engineering cohort.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/mous"
              className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/50 text-white font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
            >
              Partner With Us
            </Link>
            <Link
              to="/register"
              className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center transition shadow-md"
            >
              Apply Now
            </Link>
            <button
              type="button"
              onClick={() => {
                setEnquiryService(services[0]?.title || '');
                setEnquiryOpen(true);
              }}
              className="h-11 px-5 rounded-xl bg-[#07192b]/90 hover:bg-[#102b44] border border-slate-400/50 text-slate-100 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
            >
              Enquire Now
            </button>
          </div>
        </div>
      </section>

      <CourseOverviewModal
        isOpen={Boolean(overviewCourse)}
        onClose={() => setOverviewCourse(null)}
        program={overviewCourse}
      />
      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialService={enquiryService}
        servicesList={services}
      />
    </div>
  );
};

export default LandingPage;
