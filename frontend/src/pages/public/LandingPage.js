import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  GitCommit,
  Clock,
  BookOpen,
  GraduationCap,
  ChevronDown,
  Terminal,
  School,
  Code2,
  TrendingUp,
  Layers
} from 'lucide-react';
import api from '../../services/api';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
const HowWeWork3DCarousel = lazy(() => import('../../components/common/HowWeWork3DCarousel'));
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import ServiceRolodexWheel from '../../components/common/ServiceRolodexWheel';
import DedicatedPortalsShowcase from '../../components/common/DedicatedPortalsShowcase';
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
  WhipAndSnapText,
  ElasticText,
  MOTION_EASE,
  SPRING_ELASTIC
} from '../../components/common/MotionPrimitives';

const Digifox3DStage = lazy(() => import('../../components/common/Digifox3DStage'));

const FIELD_PROFILES = [
  {
    id: 'software',
    label: 'Software',
    eyebrow: 'Engineering',
    title: 'Web Applications, APIs & Cloud Systems',
    summary: 'We architect and deliver production web applications, internal portals, and backend APIs using React, Spring Boot, Node.js, and AWS.',
    highlights: ['Websites & SaaS Apps', 'Custom Admin Portals', 'Cloud APIs'],
    ctaText: 'Explore Services',
    ctaTo: '/services#web-software-dev'
  },
  {
    id: 'growth',
    label: 'Growth',
    eyebrow: 'Marketing & SEO',
    title: 'Search Visibility & Measured Growth',
    summary: 'Technical SEO, conversion-focused landing pages, and Google and Meta campaigns backed by transparent lead attribution.',
    highlights: ['Google & Meta Ads', 'Technical SEO', 'Lead Tracking'],
    ctaText: 'Explore Growth',
    ctaTo: '/services#digital-marketing'
  },
  {
    id: 'creative',
    label: 'Brand',
    eyebrow: 'Design & Automation',
    title: 'Brand Systems & Workflow Automation',
    summary: 'Cohesive visual identities paired with automated WhatsApp, booking, and CRM integrations that eliminate manual handoffs.',
    highlights: ['Branding & Graphic Design', 'WhatsApp & CRM Sync', 'Workflow Tools'],
    ctaText: 'Explore Design',
    ctaTo: '/services#branding-identity'
  },
  {
    id: 'training',
    label: 'Training',
    eyebrow: 'Training Centre',
    title: 'Industry-Led Engineering Cohorts',
    summary: 'Engineering students work alongside practicing developers, maintain daily Git commit logs, meet the 75% attendance standard, and earn real-time experience.',
    highlights: ['Code Reviews', '75%+ Attendance', 'Daily Git Logs'],
    ctaText: 'Explore Training',
    ctaTo: '/internships'
  }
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
    summary: 'Access programme resources, manage assignments, submit development logs and monitor individual academic progress.',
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
    summary: 'Review student participation, approved internship hours, academic progress and programme evaluation records.',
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
    summary: 'Coordinate programme operations, user administration, enrolments, assessments and institutional reporting.',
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
    q: '01. What software, technology, and digital services does DIGIFOX provide?',
    a: 'We deliver six core service practices: Web & Software Development (corporate websites, custom portals, REST APIs), Business Automation & System Integration, Digital Marketing (Google, Meta, and LinkedIn campaigns), Technical SEO & Search Visibility, Social Media Management, and Branding & Graphic Design.'
  },
  {
    q: '02. How does a business project engagement work from enquiry to delivery?',
    a: 'Submit your requirements via Enquire Now or the Services page. We follow a structured six-stage delivery process: Business Discovery & Requirements, Strategy & Planning, System Architecture & Design, Development & Integration, Quality Assurance & Validation, and Deployment & Lifecycle Support — with clear milestones agreed before work begins.'
  },
  {
    q: '03. How do you approach application security and post-deployment support?',
    a: 'Our engineering practices emphasise role-based access control, validated data handling, secure session and CSRF protection, and modular, documented codebases. Following validation and production handover, post-deployment maintenance and enhancements are delivered according to the agreed service scope.'
  },
  {
    q: '04. Can DIGIFOX automate workflows or integrate with existing business systems?',
    a: 'Yes. Using Python, REST APIs, Apache Kafka, Docker, and third-party integration platforms, we connect CRMs, ERPs, booking/enquiry pipelines, and internal tools to eliminate repetitive manual handoffs and improve data consistency across your operations.'
  },
  {
    q: '05. Who is eligible for DIGIFOX training programmes and can beginners join?',
    a: 'Engineering, BCA, MCA, and B.Sc. (CS/IT) students as well as recent graduates are eligible. Beginners can start with the 12-week Foundation MERN Stack & Modern Web Engineering track, while intermediate and advanced tracks publish exact prerequisites directly on each course card.'
  },
  {
    q: '06. What technologies, durations, and evaluations are included in training?',
    a: 'Our five tracks span 12 to 16 weeks across Java, Spring Boot, React.js, Node.js, Python, Django, TensorFlow, FastAPI, Docker, Kubernetes, Jenkins, and AWS. Delivery combines mentor-led sessions, recorded lectures, study materials, daily Git-evidenced work logs, PR reviews, and a 75% attendance requirement.'
  },
  {
    q: '07. Are completion certificates verifiable, and do you guarantee job placement?',
    a: 'Participants who meet the 75% attendance standard and complete a mentor-approved capstone receive a digital certificate carrying a unique SHA-256 hash record for authenticity verification. We do not guarantee job placement; instead, we focus on reviewed repositories, capstone proof, resume reviews, and interview preparation.'
  },
  {
    q: '08. How can colleges initiate an academic partnership or MOU?',
    a: 'Deans, HoDs, or placement representatives can visit the College MOUs page to review our proposed collaboration framework and initiate a discussion. Partner institutions gain access to the dedicated Evaluator Console to monitor live attendance percentages, approved hours, and evaluation remarks.'
  },
  {
    q: '09. How are support issues resolved and where are open roles published?',
    a: 'Signed-in portal members can file tracked tickets (DFX-TKT-XXXX) in the Grievance Redressal Cell with a documented 72-hour resolution SLA. Current job openings (Remote, Hybrid, On-Site) and remote-only student internships are published on our Careers page with automatic deadline closing.'
  }
];

const LandingPage = () => {
  const [services] = useState(DEFAULT_SERVICES);
  const [internships, setInternships] = useState(DEFAULT_COURSES);
  const [companyInfo, setCompanyInfo] = useState(null);

  const [activeFieldIdx, setActiveFieldIdx] = useState(0);
  const [fieldDir, setFieldDir] = useState('forward');
  const [fieldAutoPaused, setFieldAutoPaused] = useState(false);
  const [activeRoleTab, setActiveRoleTab] = useState('student');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryService, setEnquiryService] = useState('');
  const [overviewCourse, setOverviewCourse] = useState(null);
  const [heroFoxReady, setHeroFoxReady] = useState(() => !window.__DIGIFOX_INTRO_ACTIVE__);
  const heroTabsRef = useRef(null);
  const [heroTabsInView, setHeroTabsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    // Warm up lazy 3D hero stage chunk early so dock handoff has zero Suspense flash
    import('../../components/common/Digifox3DStage').catch(() => {});
    if (heroFoxReady) return undefined;
    const onDocked = () => setHeroFoxReady(true);
    window.addEventListener('digifox-intro-docked', onDocked);
    const safetyTimer = setTimeout(() => setHeroFoxReady(true), 4500);
    return () => {
      window.removeEventListener('digifox-intro-docked', onDocked);
      clearTimeout(safetyTimer);
    };
  }, [heroFoxReady]);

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

  useEffect(() => {
    const node = heroTabsRef.current;
    let observer = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          setHeroTabsInView(entries[0]?.isIntersecting ?? true);
        },
        { threshold: 0.02 }
      );
      observer.observe(node);
    }
    const onVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (fieldAutoPaused || !heroTabsInView || !isTabVisible || FIELD_PROFILES.length <= 1) return undefined;
    const timer = setInterval(() => {
      setFieldDir('forward');
      setActiveFieldIdx((prev) => (prev + 1) % FIELD_PROFILES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [fieldAutoPaused, heroTabsInView, isTabVisible]);

  const activeField = FIELD_PROFILES[activeFieldIdx] || FIELD_PROFILES[0];

  const handleFieldChange = (nextIdx) => {
    const bounded = (nextIdx + FIELD_PROFILES.length) % FIELD_PROFILES.length;
    setFieldDir(bounded >= activeFieldIdx ? 'forward' : 'backward');
    setActiveFieldIdx(bounded);
    setFieldAutoPaused(true);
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
      <section className="relative z-10 isolate bg-transparent text-white pt-6 sm:pt-8 lg:pt-10 pb-12 sm:pb-16">
        {/* Localised directional scrim (existing #041221 only) for crisp text readability without dimming the 3D fox */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(4,18,33,0.72) 0%, rgba(4,18,33,0.42) 48%, rgba(4,18,33,0.0) 80%)'
          }}
        />
        <div className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-10 relative z-10 space-y-6 lg:space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-[52fr_48fr] gap-6 lg:gap-10 items-center">

            {/* Left Column (~52%): Text & Actions */}
            <motion.div
              className="space-y-5 lg:space-y-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05, ease: MOTION_EASE }}
                className="inline-flex items-center gap-2.5 text-xs font-bold tracking-[0.14em] uppercase text-[#e0a648]"
              >
                <span className="w-7 h-[2px] rounded-full bg-[#C68A2B] shrink-0" aria-hidden="true" />
                <span>{companyInfo?.companyName || 'DIGIFOX NEO TECHNOLOGIES'}</span>
              </motion.div>

              <h1 className="text-[34px] sm:text-[42px] lg:text-[56px] xl:text-[64px] font-extrabold font-heading tracking-tight leading-[1.06] drop-shadow-sm">
                <WhipAndSnapText trigger="load" delay={0.08}>
                  Software built to last.{' '}
                  <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                    Engineers
                  </span>{' '}
                  trained for production.
                </WhipAndSnapText>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_ELASTIC, delay: 0.22 }}
                className="text-sm sm:text-base lg:text-[17px] text-slate-200/95 max-w-xl leading-relaxed"
              >
                We build custom software, cloud applications and workflow integrations for businesses. Our engineering programmes give students practical experience in developing, testing and reviewing software under technical supervision.
              </motion.p>

              {/* Hero CTA Buttons: Mobile 2-up + centered tertiary; Desktop single aligned row */}
              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-center gap-3 sm:gap-4">
                <div className="grid grid-cols-2 sm:flex items-center gap-3 w-full sm:w-auto">
                  <Link
                    to="/services"
                    className="btn-sheen h-11 px-4 sm:px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs sm:text-sm transition shadow-lg inline-flex items-center justify-center gap-1.5 sm:gap-2 active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>Explore Services</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link
                    to="/internships"
                    className="h-11 px-4 sm:px-6 rounded-xl bg-[#07192b]/70 hover:bg-[#102b44] text-white border border-slate-400/40 font-semibold text-xs sm:text-sm transition inline-flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm active:scale-[0.98] whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 text-[#e0a648] shrink-0" />
                    <span>Training Centre</span>
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEnquiryService(services[0]?.title || '');
                    setEnquiryOpen(true);
                  }}
                  className="h-10 sm:h-11 px-3 text-slate-200 hover:text-[#e0a648] font-semibold text-sm transition inline-flex items-center justify-center gap-1.5 active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Enquire Now</span>
                  <ArrowUpRight className="w-4 h-4 text-[#e0a648]" />
                </button>
              </div>
            </motion.div>

            {/* Right Column (~48%): UNTOUCHED Original Interactive 3D Fox Stage */}
            <motion.div
              className="relative flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: MOTION_EASE }}
            >
              <div
                id="hero-digifox-stage"
                className={`relative z-10 h-[280px] sm:h-[340px] lg:h-[420px] xl:h-[460px] w-full bg-transparent transition-opacity duration-200 ${
                  heroFoxReady ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <Suspense fallback={<div className="h-full w-full rounded-2xl bg-[#071c30]/40 border border-white/10 animate-pulse" />}>
                  {heroFoxReady ? <Digifox3DStage /> : null}
                </Suspense>
              </div>
            </motion.div>
          </div>

          {/* Full-Width Horizontal Interactive Service Panel Below Hero */}
          <div ref={heroTabsRef}>
            <DepthSurface3D
              tiltStrength={1.5}
              spotlightColor="rgba(198, 138, 43, 0.06)"
              className="rounded-2xl border border-white/10 hover:border-[#C68A2B]/40 bg-[#071b30]/85 backdrop-blur-md shadow-xl shadow-black/30 transition-colors overflow-hidden"
            >
              {/* Single-row 4-Tab Header with Bottom Gold Underline Indicator */}
              <div
                role="tablist"
                aria-label="Core capability divisions"
                className="grid grid-cols-4 border-b border-white/10 px-2 sm:px-6"
              >
                {FIELD_PROFILES.map((field, idx) => {
                  const selected = idx === activeFieldIdx;
                  const TabIcon =
                    field.id === 'software'
                      ? Code2
                      : field.id === 'growth'
                        ? TrendingUp
                        : field.id === 'creative'
                          ? Layers
                          : GraduationCap;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleFieldChange(idx)}
                      className={`relative h-12 sm:h-14 px-1.5 sm:px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 transition-colors cursor-pointer touch-manipulation ${
                        selected
                          ? 'text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <TabIcon
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden sm:block ${
                          selected ? 'text-[#e0a648]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{field.label}</span>
                      {selected && (
                        <motion.span
                          layoutId="hero-field-underline"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute bottom-0 left-2 right-2 sm:left-0 sm:right-auto sm:w-32 h-[2px] rounded-full bg-[#C68A2B]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Content (Horizontal on Desktop, Clean Stacked on Mobile) */}
              <div className="p-5 sm:p-6 lg:px-8 lg:py-6">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeField.id}
                    onPanEnd={handleDivisionSwipe}
                    initial={{ opacity: 0, x: fieldDir === 'forward' ? 16 : -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: fieldDir === 'forward' ? -16 : 16 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className="touch-pan-y flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 max-w-2xl min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e0a648] block">
                        {activeField.eyebrow}
                      </span>
                      <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-white leading-snug">
                        {activeField.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {activeField.summary}
                      </p>
                      <div className="pt-1.5 flex flex-wrap gap-2">
                        {activeField.highlights.map((item) => (
                          <span
                            key={item}
                            className="text-[11px] px-2.5 py-1 rounded-md bg-[#0d263e] border border-white/10 text-slate-200"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 lg:gap-6 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/10 lg:pl-8">
                      <Link
                        to={activeField.ctaTo}
                        className="text-xs sm:text-sm font-semibold text-white hover:text-[#e0a648] inline-flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
                      >
                        <span>{activeField.ctaText}</span>
                        <ArrowRight className="w-4 h-4 text-[#e0a648]" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEnquiryService(services[0]?.title || '');
                          setEnquiryOpen(true);
                        }}
                        className="text-xs sm:text-sm font-semibold text-[#e0a648] hover:text-[#f5d08a] inline-flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
                      >
                        <span>Enquire Now</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </DepthSurface3D>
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
              <ElasticText trigger="scroll">
                A Structured Approach to Technology Delivery
              </ElasticText>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              <ElasticText trigger="scroll" delay={0.08}>
                Our delivery methodology brings together business analysis, technical planning, engineering, quality assurance and deployment management. Each stage establishes clear deliverables, defined responsibilities and review mechanisms to maintain alignment with business objectives throughout the project lifecycle.
              </ElasticText>
            </p>
          </motion.div>

          <Suspense fallback={<div className="h-[340px] rounded-2xl bg-[#071c30]/50 border border-white/10 animate-pulse" />}>
            {heroFoxReady ? (
              <HowWeWork3DCarousel
                layoutGroupId="how-we-work-pill"
                autoPlayMs={5000}
                pillars={[
                {
                  number: '01',
                  tag: 'Discovery',
                  title: '01. Business Discovery & Requirement Analysis',
                  description:
                    'We evaluate business objectives, operational processes, technical dependencies and stakeholder expectations to establish clear requirements before development begins.',
                  points: [
                    'Business process assessment',
                    'Functional & non-functional requirements',
                    'Technical feasibility & scope definition'
                  ],
                  footerLabel: 'Stage 01 of 06',
                  to: '/services',
                  cta: 'Explore Services',
                  icon: <Terminal className="w-5 h-5 text-[#C68A2B]" />
                },
                {
                  number: '02',
                  tag: 'Strategy',
                  title: '02. Solution Strategy & Project Planning',
                  description:
                    'We establish the implementation strategy, technology stack, delivery milestones and resource requirements while evaluating risks and dependencies.',
                  points: [
                    'Technology stack evaluation',
                    'Project estimation & scheduling',
                    'Risk assessment & mitigation'
                  ],
                  footerLabel: 'Stage 02 of 06',
                  to: '/services',
                  cta: 'Explore Services',
                  icon: <Terminal className="w-5 h-5 text-[#C68A2B]" />
                },
                {
                  number: '03',
                  tag: 'Architecture',
                  title: '03. System Architecture & Experience Design',
                  description:
                    'We translate requirements into application architecture, database structures, integration models and user experiences focused on usability, security and performance.',
                  points: [
                    'Application & system architecture',
                    'UI/UX design & prototyping',
                    'Database, API & security planning'
                  ],
                  footerLabel: 'Stage 03 of 06',
                  to: '/services#web-software-dev',
                  cta: 'Explore Architecture',
                  icon: <School className="w-5 h-5 text-[#C68A2B]" />
                },
                {
                  number: '04',
                  tag: 'Development',
                  title: '04. Software Development & Integration',
                  description:
                    'Development progresses through defined milestones using version-controlled codebases, modular practices and periodic technical reviews with integrations where required.',
                  points: [
                    'Frontend & backend engineering',
                    'API development & integration',
                    'Version control & code reviews'
                  ],
                  footerLabel: 'Stage 04 of 06',
                  to: '/services#automation-integration',
                  cta: 'Explore Integration',
                  icon: <GitCommit className="w-5 h-5 text-[#C68A2B]" />
                },
                {
                  number: '05',
                  tag: 'Validation',
                  title: '05. Quality Assurance & Validation',
                  description:
                    'Application functionality and system behaviour are evaluated against documented requirements; identified defects are tracked, prioritised and resolved before release.',
                  points: [
                    'Functional & regression testing',
                    'Performance & compatibility testing',
                    'Security validation & UAT'
                  ],
                  footerLabel: 'Stage 05 of 06',
                  to: '/services',
                  cta: 'Explore Services',
                  icon: <GitCommit className="w-5 h-5 text-[#C68A2B]" />
                },
                {
                  number: '06',
                  tag: 'Deployment',
                  title: '06. Deployment & Lifecycle Support',
                  description:
                    'Following validation, we coordinate production deployment, environment configuration and technical handover. Post-deployment maintenance follows the agreed service scope.',
                  points: [
                    'Production release management',
                    'Infrastructure & technical handover',
                    'Maintenance & application support'
                  ],
                  footerLabel: 'Stage 06 of 06',
                  to: '/services',
                  cta: 'Explore Services',
                  icon: <Terminal className="w-5 h-5 text-[#C68A2B]" />
                }
              ]}
              />
            ) : (
              <div className="h-[340px] rounded-2xl bg-[#071c30]/50 border border-white/10" />
            )}
          </Suspense>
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
              <WhipAndSnapText trigger="scroll">
                Software Engineering &amp; Digital Business Solutions
              </WhipAndSnapText>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Our services address the technology, operational and digital requirements of businesses through custom application development, integrated business systems, digital marketing and process automation.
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

      {/* 3B. ENGINEERING PORTFOLIO (IN-HOUSE PLATFORM MODULES) */}
      <section
        id="portfolio"
        className="relative z-10 isolate py-16 sm:py-24 bg-[#051627]/75 border-t border-white/[0.08] scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-3xl mx-auto mb-10 space-y-2.5"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.35, ease: MOTION_EASE }}
          >
            <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-block">
              Engineering Portfolio
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-heading text-white">
              Our Engineering Capabilities in Practice
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Explore modules of our integrated in-house platform, demonstrating our approach to software architecture, workflow automation, role-based access management and digital operations.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {[
              {
                code: '01',
                span: 'md:col-span-7',
                title: 'Learning & Training Management Module',
                desc: 'Centralised workspace for managing technical programmes, learning resources, student enrolments, assignments and progress through dedicated role-based access.'
              },
              {
                code: '02',
                span: 'md:col-span-5',
                title: 'Examination & Assessment Module',
                desc: 'Digital assessment workflow supporting examination administration, student submissions, evaluation tracking and consolidated performance reporting.'
              },
              {
                code: '03',
                span: 'md:col-span-5',
                title: 'Institutional Evaluation & Reporting Module',
                desc: 'Dedicated academic oversight interface enabling authorised faculty members to review student participation, attendance, approved work records and progress.'
              },
              {
                code: '04',
                span: 'md:col-span-7',
                title: 'Internship & Recruitment Management Module',
                desc: 'Integrated recruitment module supporting opportunity publishing, candidate applications, applicant information management and administrative review.'
              }
            ].map((item) => (
              <div
                key={item.code}
                className={`${item.span} rounded-2xl bg-[#081e34]/85 border border-white/10 hover:border-[#C68A2B]/40 transition-colors p-5 sm:p-6 space-y-2`}
              >
                <span className="text-[11px] font-mono font-bold text-[#e0a648] tracking-wider">
                  MODULE {item.code}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              to="/portfolio"
              className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>Explore Full Portfolio</span>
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
                <WhipAndSnapText trigger="scroll">
                  Industry-Aligned Technical Education &amp; Professional Development
                </WhipAndSnapText>
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Our technical training programmes are structured around the competencies required in contemporary software engineering environments. Each programme combines conceptual instruction, practical implementation, collaborative development and technical evaluation.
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
                  className="h-full bg-[#081e34] hover:bg-[#0b253f] rounded-2xl border border-white/10 hover:border-[#C68A2B]/45 p-6 shadow-xl shadow-black/30 transition-colors space-y-5 overflow-hidden"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#0f2942] border border-white/10 text-slate-200 break-words max-w-full">
                        {track.technology}
                      </span>
                      <span className="text-xs font-mono font-medium text-slate-400">
                        {track.curriculumCode || overview?.curriculumCode || `DFX-INT-0${track.id}`}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-white break-words">{track.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed line-clamp-2 break-words">{track.description}</p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs mt-auto">
                    <div className="flex flex-wrap items-center gap-4 text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <strong>{track.duration}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        <strong>{moduleCount} Modules</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setOverviewCourse(track)}
                        className="h-10 sm:h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#e0a648]" />
                        <span>Course Overview</span>
                      </button>
                      <Link
                        to="/internships"
                        className="btn-sheen h-10 sm:h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1 transition shadow-sm"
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
            {heroFoxReady ? (
              <HowWeWork3DCarousel
                layoutGroupId="how-it-works-pill"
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
            ) : (
              <div className="h-[340px] rounded-2xl bg-[#071c30]/50 border border-white/10" />
            )}
          </Suspense>
        </div>
      </section>

      {/* 6. ROLE-BASED WORKSPACE PREVIEW */}
      <DedicatedPortalsShowcase
        roles={PORTAL_ROLES}
        activeRoleTab={activeRoleTab}
        onSelectRole={setActiveRoleTab}
        onSwipeRole={handleRoleSwipe}
      />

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
                Why Choose DIGIFOX
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-heading leading-tight">
                <WhipAndSnapText trigger="scroll">
                  Our Commitment to Engineering Quality and Accountability
                </WhipAndSnapText>
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Our approach combines technical expertise, structured delivery practices and transparent communication to support dependable technology implementation and professional development.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                {[
                  { num: '01', title: 'Business-Oriented Engineering', desc: 'Technology decisions guided by operational requirements, feasibility and long-term business objectives.' },
                  { num: '02', title: 'Structured Project Governance', desc: 'Defined responsibilities, delivery milestones and review processes throughout the engagement.' },
                  { num: '03', title: 'Maintainable Architecture', desc: 'Modular application design and documented practices that support future enhancements.' },
                  { num: '04', title: 'Quality & Reliability', desc: 'Systematic testing and validation aligned with functional and operational requirements.' },
                  { num: '05', title: 'Transparent Communication', desc: 'Clear reporting of progress, dependencies, technical considerations and delivery expectations.' },
                  { num: '06', title: 'Professional Skill Development', desc: 'Technical education informed by practical software engineering methodologies and collaborative practices.' }
                ].map((item) => (
                  <div key={item.num} className="flex items-start gap-2.5 rounded-xl bg-[#081e34]/65 border border-white/[0.08] p-3">
                    <span className="text-[11px] font-mono font-bold text-[#e0a648] mt-0.5 shrink-0">{item.num}</span>
                    <div>
                      <strong className="text-white text-xs block">{item.title}</strong>
                      <span className="text-xs text-slate-300 leading-relaxed">{item.desc}</span>
                    </div>
                  </div>
                ))}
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
                className="bg-[#081e34] text-white rounded-2xl p-6 sm:p-8 shadow-xl shadow-black/30 border border-white/10 hover:border-[#C68A2B]/45 transition-colors overflow-hidden"
              >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 mb-5">
                <div className="min-w-0">
                  <h3 className="font-bold text-white text-lg">Company Details</h3>
                  <span className="text-xs text-slate-400">Registered Office &amp; Operations</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-semibold border border-emerald-400/25 shrink-0">
                  Verified Entity
                </span>
              </div>

              <div className="space-y-3.5 text-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07] min-w-0">
                  <span className="text-slate-400 font-medium shrink-0">Company Name</span>
                  <span className="font-bold text-white sm:text-right break-words min-w-0">DIGIFOX NEO TECHNOLOGIES</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07] min-w-0">
                  <span className="text-slate-400 font-medium shrink-0">Focus Areas</span>
                  <span className="font-semibold text-slate-200 sm:text-right break-words min-w-0">Software, Growth &amp; Training</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07] min-w-0">
                  <span className="text-slate-400 font-medium shrink-0">UDYAM Registration</span>
                  <span className="font-semibold font-mono text-[#e0a648] sm:text-right break-all min-w-0">UDYAM-AP-10-0153227</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-white/[0.07] min-w-0">
                  <span className="text-slate-400 font-medium shrink-0">Office Address</span>
                  <span className="font-semibold text-slate-200 sm:text-right break-words min-w-0">Sreemitra Heights, Block 1, RRV Puram, 530029</span>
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

      {/* 8. FAQ ACCORDION: OPEN EDITORIAL DIVIDER ROWS */}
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Let&apos;s Discuss Your Technology Requirements
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Whether you are planning a new software application, modernising existing business operations or exploring an institutional training partnership, our team can work with you to define the requirements and evaluate an appropriate implementation approach.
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
              Apply for Internship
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
