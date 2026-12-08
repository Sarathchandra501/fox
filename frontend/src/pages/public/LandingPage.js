import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Search,
  Sparkles,
  Code2,
  TrendingUp,
  Share2,
  Palette,
  Workflow,
  GitCommit,
  Clock,
  BookOpen,
  Building2,
  GraduationCap,
  Lock,
  ChevronDown,
  Layers,
  FileCheck,
  Terminal,
  UserCheck,
  Users,
  Activity
} from 'lucide-react';
import api from '../../services/api';
import Digifox3DStage from '../../components/common/Digifox3DStage';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import CourseOverviewModal from '../../components/common/CourseOverviewModal';

const DEFAULT_SERVICES = [
  {
    id: 'web-software-dev',
    title: 'Website & Software Development',
    category: 'Software Engineering',
    tagline: 'Enterprise-grade full-stack architectures, custom cloud platforms, and secure RESTful microservices.',
    technologies: ['React', 'Spring Boot', 'Node.js', 'MySQL', 'Docker', 'AWS'],
    features: [
      'Custom enterprise web portals & responsive SaaS platforms',
      'Microservices with Spring Boot, Java 17+ & Node.js',
      'Stateless JWT auth, RBAC & OWASP security hardening'
    ]
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing & Growth Campaigns',
    category: 'Digital Growth',
    tagline: 'Data-driven performance marketing, high-converting funnel campaigns, and multichannel brand acceleration.',
    technologies: ['Google Ads', 'Meta Business', 'LinkedIn B2B', 'HubSpot CRM'],
    features: [
      'B2B & B2C acquisition funnels and attribution analytics',
      'PPC bid optimization & structured A/B experimentation',
      'Automated CRM lead nurturing and weekly KPI audits'
    ]
  },
  {
    id: 'seo-visibility',
    title: 'SEO & Online Visibility Engineering',
    category: 'Search Engineering',
    tagline: 'Technical crawl optimization, structured schema semantics, and Core Web Vitals engineering.',
    technologies: ['Ahrefs', 'Semrush', 'Google Search Console', 'Core Web Vitals'],
    features: [
      'Deep technical crawl & indexation diagnostics',
      'Core Web Vitals sub-second rendering optimization',
      'Schema.org entity markup & search intent architecture'
    ]
  },
  {
    id: 'social-media',
    title: 'Social Media Management & Reputation',
    category: 'Brand Presence',
    tagline: 'Strategic corporate brand voice, proactive engagement, and executive thought leadership.',
    technologies: ['Hootsuite', 'Buffer', 'Figma', 'Canva Enterprise'],
    features: [
      'Multi-platform corporate strategy (LinkedIn, X, Meta)',
      'Executive brand positioning & content calendars',
      'Real-time community moderation & sentiment monitoring'
    ]
  },
  {
    id: 'branding-identity',
    title: 'Branding, UI/UX & Corporate Identity',
    category: 'Creative Direction',
    tagline: 'Comprehensive visual design systems, design tokens, human-centered UI/UX, and brand manuals.',
    technologies: ['Figma Design Systems', 'Adobe CC', 'Tailwind CSS', 'WCAG 2.1'],
    features: [
      'Reusable component libraries & enterprise design tokens',
      'WCAG 2.1 AA accessible interface workflows',
      'Corporate identity kits, wireframes & clickable prototypes'
    ]
  },
  {
    id: 'automation-integration',
    title: 'Automation & Enterprise Integration',
    category: 'Process Optimization',
    tagline: 'Workflow automation, ERP/CRM cross-platform middleware, and event-driven API integration.',
    technologies: ['Python', 'Apache Kafka', 'Docker', 'REST Webhooks'],
    features: [
      'Custom ETL data pipelines & legacy system bridging',
      'Robotic Process Automation for operational efficiency',
      'Zero-data-loss webhook dispatchers & cloud sync'
    ]
  }
];

const DEFAULT_INTERNSHIPS = [
  {
    id: 1,
    title: 'Enterprise Full Stack Java & Cloud Development',
    technology: 'Java / Spring Boot / React',
    duration: '16 Weeks',
    maxSeats: 60,
    curriculumCode: 'DFX-CSE-INT-2026-01',
    description: 'Microservices architecture, Spring Security 6, JWT auth, JPA/Hibernate, React.js frontend, Docker, and cloud CI/CD pipelines.',
    syllabusSummary: 'Advanced Java & Concurrency • Spring Boot Microservices • Modern React & Context • Docker & Cloud Deployment'
  },
  {
    id: 2,
    title: 'Python Development & Applied AI/ML',
    technology: 'Python / Django / TensorFlow',
    duration: '12 Weeks',
    maxSeats: 50,
    curriculumCode: 'DFX-CSE-INT-2026-02',
    description: 'Practical training in Python backend APIs, automated data pipelines, analytics, and supervised/deep learning deployment.',
    syllabusSummary: 'Async Python Architecture • Django REST APIs • Pandas & NumPy Analytics • TensorFlow Applied ML'
  },
  {
    id: 3,
    title: 'Modern Web Engineering & React Ecosystem',
    technology: 'React.js / Node.js / Tailwind CSS',
    duration: '12 Weeks',
    maxSeats: 50,
    curriculumCode: 'DFX-CSE-INT-2026-03',
    description: 'Production frontend engineering with React 18+, Tailwind CSS design tokens, state management, REST integrations, and WCAG accessibility.',
    syllabusSummary: 'Modern ES6+ & DOM Tuning • Hooks & Component Patterns • State Architecture • Accessible UI Engineering'
  },
  {
    id: 4,
    title: 'Enterprise Automation & Cloud DevOps',
    technology: 'Docker / Kubernetes / Jenkins / AWS',
    duration: '16 Weeks',
    maxSeats: 40,
    curriculumCode: 'DFX-CSE-INT-2026-04',
    description: 'Infrastructure automation, multi-stage containerization, automated CI/CD pipelines, and resilient cloud release management.',
    syllabusSummary: 'Linux & Shell Scripting • Docker Multi-Stage Builds • GitHub Actions & Jenkins • Kubernetes Orchestration'
  },
  {
    id: 5,
    title: 'Forward Deployed Engineering (FDE) & Applied AI Solutions',
    technology: 'Python / FastAPI / React / LangGraph / AWS',
    duration: '16 Weeks',
    maxSeats: 45,
    curriculumCode: 'DFX-CSE-INT-2026-05',
    description: 'Translating real-world business requirements into production full-stack software, RAG & Agentic AI workflows, enterprise CRM/ERP integrations, and cloud deployments.',
    syllabusSummary: 'FDE Solution Architecture • Full Stack (FastAPI / Next.js) • Enterprise APIs (Salesforce/SAP) • RAG, LangGraph & OpenTelemetry'
  }
];

const FIELD_PROFILES = [
  {
    id: 'software',
    label: 'Software & Cloud',
    eyebrow: 'Division 01 • Engineering Practice',
    title: 'Full-Stack Web, Mobile & Enterprise Systems',
    summary: 'We architect production portals, SaaS platforms, admin dashboards, and REST/microservices built with React, Spring Boot, Node.js, and AWS.',
    highlights: ['Business & Custom Websites', 'Admin Panels & ERP Modules', 'Secure JWT & Cloud APIs'],
    ctaText: 'Explore Software Services',
    ctaTo: '/services#web-software-dev'
  },
  {
    id: 'growth',
    label: 'Growth & SEO',
    eyebrow: 'Division 02 • Digital Acquisition',
    title: 'Performance Marketing, Google Ads & Technical SEO',
    summary: 'Measurable lead generation through Google Search, Meta campaigns, Local SEO, Google Business Profile optimization, and Core Web Vitals tuning.',
    highlights: ['Google & Meta Ad Funnels', 'Local & Technical SEO Audits', 'Conversion & Keyword Strategy'],
    ctaText: 'Explore Growth Services',
    ctaTo: '/services#digital-marketing'
  },
  {
    id: 'creative',
    label: 'Brand & Automation',
    eyebrow: 'Division 03 • Identity & Workflows',
    title: 'Branding, Social Creatives & Business Automation',
    summary: 'Cohesive brand identities, social reels, promotional collateral, and zero-drop WhatsApp Business, booking, and CRM API integrations.',
    highlights: ['Brand Identity, Logos & Reels', 'WhatsApp Business & Booking', 'Workflow & API Integration'],
    ctaText: 'Explore Brand & Automation',
    ctaTo: '/services#automation-integration'
  },
  {
    id: 'training',
    label: 'Training Centre',
    eyebrow: 'Division 04 • Accredited Academy',
    title: 'Mentor-Audited Technical Training & Internships',
    summary: 'Engineering students train inside real cloud software labs with daily Git commit logging, evaluator oversight, and SHA-256 verifiable credentials.',
    highlights: ['Live Cohort Labs & Code Reviews', '75%+ Attendance Audit Standard', 'SHA-256 Public Ledger Certs'],
    ctaText: 'Open Training Centre',
    ctaTo: '/internships'
  }
];

const LIFECYCLE_STEPS = [
  {
    step: '01',
    title: 'Institutional Enrollment',
    desc: 'Students register with college USN/Roll Number and select a domain-aligned technical cohort mapped to academic credit timelines.',
    meta: 'Identity & Track Mapping'
  },
  {
    step: '02',
    title: 'Sprint Onboarding',
    desc: 'Interns are assigned to structured cloud software labs and mentored by technical leads using real-world Git workflows.',
    meta: 'Cloud Lab Environment'
  },
  {
    step: '03',
    title: 'Daily Git & Task Logging',
    desc: 'Mandatory daily logs capture work descriptions, learning outcomes, hours spent, and direct Git commit / PR links.',
    meta: 'Cryptographic Audit Trail'
  },
  {
    step: '04',
    title: 'Evaluator & Mentor Audit',
    desc: 'Company mentors approve/revise logs while college evaluators monitor real-time attendance percentages and verified hours.',
    meta: 'Bilateral Oversight'
  },
  {
    step: '05',
    title: 'SHA-256 Certification',
    desc: 'Upon capstone evaluation, a unique Certificate ID and SHA-256 hash fingerprint are published to the public verification ledger.',
    meta: 'Tamper-Proof Ledger'
  }
];

const PORTAL_ROLES = [
  {
    id: 'student',
    label: 'Student Intern Portal',
    badge: 'ROLE_STUDENT',
    title: 'Daily Work Logbook, Attendance Tracking & Career Credentials',
    summary: 'Built to give engineering students a structured, portfolio-grade training workflow with full transparency toward university credit evaluation.',
    highlights: [
      'Real-time attendance percentage compliance indicator (75%+ institutional benchmark)',
      'Structured daily logging modal capturing hours, outcomes, and Git commit / PR URLs',
      'Direct visibility into mentor feedback and log approval status (Pending / Approved / Revision)',
      'Instant one-click link to publicly verifiable SHA-256 completion certificates'
    ],
    ctaText: 'Register as Student Intern',
    ctaLink: '/register'
  },
  {
    id: 'evaluator',
    label: 'Evaluator Audit Console',
    badge: 'ROLE_EVALUATOR',
    title: 'Institutional Oversight & Printable Academic Inspection Reports',
    summary: 'Designed specifically for university deans, placement officers, and external academic evaluators to audit student progress independently.',
    highlights: [
      'Live aggregate counters: registered students, active interns, completion rate, MOUs & grievances',
      'Searchable student roster filtered by college, student name, or technical domain',
      'Verified attendance percentage, approved log count, and approved technical hours per intern',
      'Print-ready audit report export and direct link to public cryptographic certificate check'
    ],
    ctaText: 'Open Evaluator Console',
    ctaLink: '/evaluator/dashboard'
  },
  {
    id: 'admin',
    label: 'Mentor & Admin Console',
    badge: 'ROLE_ADMIN',
    title: 'Technical Log Sign-Off, Certificate Publishing & Ombudsman Queue',
    summary: 'Centralized operations desk empowering engineering leads and compliance officers to govern quality and student welfare.',
    highlights: [
      'Review pending intern work logs with Git commit links before crediting official hours',
      'Generate immutable Certificate IDs (`DFX-2026-CERT-XXXX`) with computed SHA-256 hashes',
      'Track and resolve student grievance tickets with documented Ombudsman response notes',
      'Live synchronization across student, evaluator, and public verification endpoints'
    ],
    ctaText: 'Portal Sign In',
    ctaLink: '/login'
  },
  {
    id: 'verifier',
    label: 'Public Ledger Gateway',
    badge: 'PUBLIC_ACCESS',
    title: 'Zero-Login Cryptographic Certificate Authentication',
    summary: 'Open-access verification gateway allowing any employer, HR team, or university registrar to confirm credential authenticity in seconds.',
    highlights: [
      'Query by official Certificate ID (`DFX-CERT-XXXX`) or complete 64-char SHA-256 digest',
      'Displays verified student name, college affiliation, capstone project title, and grade',
      'Shows authenticated approved hours, authorized signatory, and UDYAM corporate registration',
      'Print-optimized certificate sheet removing browser search chrome automatically'
    ],
    ctaText: 'Verify a Certificate',
    ctaLink: '/verify'
  }
];

const FAQS = [
  {
    q: 'How does DIGIFOX NEO TECHNOLOGIES verify daily student training & internship work?',
    a: 'Every enrolled student submits daily logs through the Intern Portal specifying the date, hours worked, technical modules completed, learning outcomes, and a verifiable Git commit or Pull Request link. Senior technical mentors review each entry before crediting hours to the student’s attendance and completion record.'
  },
  {
    q: 'How are certificates protected against forgery or tampering?',
    a: 'Upon training and capstone completion, the Admin console generates a unique Certificate ID paired with a SHA-256 cryptographic hash derived from the credential metadata. Anyone—universities, evaluators, or recruiters—can validate both the ID and hash anytime via our Public Verification Ledger.'
  },
  {
    q: 'What is DIGIFOX NEO TECHNOLOGIES’s operational model and registered address?',
    a: 'We operate cloud-native software engineering labs and enterprise digital delivery workflows, allowing distributed collaboration without physical seat bottlenecks. Our registered corporate address is Sreemitra Heights, Block 1, RRV Puram, 530029, Andhra Pradesh, India (UDYAM: UDYAM-KR-03-0189421, GSTIN: 29AAFCD1234F1Z8).'
  },
  {
    q: 'How can engineering colleges or universities partner through an Institutional MOU?',
    a: 'Principals, Deans, and Placement Officers can visit the Institutional MOUs page to initiate a bilateral collaboration agreement. Partner institutions gain dedicated access via the Evaluator Console to audit attendance, approved logs, and completion rates for their enrolled students.'
  },
  {
    q: 'How does the Student Grievance & Redressal Cell protect interns?',
    a: 'We maintain a dedicated Grievance & Redressal Portal overseen by our designated Statutory Grievance Officer (Dr. Vikramaditya Rao). Students can lodge concerns regarding mentorship, log approvals, certification, or ethics, with documented committee review and resolution tracking.'
  }
];

const getServiceIcon = (id) => {
  switch (id) {
    case 'web-software-dev':
      return <Code2 className="w-6 h-6 text-[#C68A2B]" />;
    case 'digital-marketing':
      return <TrendingUp className="w-6 h-6 text-[#C68A2B]" />;
    case 'seo-visibility':
      return <Search className="w-6 h-6 text-[#C68A2B]" />;
    case 'social-media':
      return <Share2 className="w-6 h-6 text-[#C68A2B]" />;
    case 'branding-identity':
      return <Palette className="w-6 h-6 text-[#C68A2B]" />;
    case 'automation-integration':
      return <Workflow className="w-6 h-6 text-[#C68A2B]" />;
    default:
      return <Layers className="w-6 h-6 text-[#C68A2B]" />;
  }
};

const LandingPage = () => {
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [internships, setInternships] = useState(DEFAULT_INTERNSHIPS);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  const [activeFieldIdx, setActiveFieldIdx] = useState(0);
  const [fieldDir, setFieldDir] = useState('forward');
  const [certQuery, setCertQuery] = useState('');
  const [activeRoleTab, setActiveRoleTab] = useState('student');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryService, setEnquiryService] = useState('');
  const [overviewCourse, setOverviewCourse] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.get('/company/info'),
      api.get('/company/services'),
      api.get('/internships/catalog')
    ]).then(([infoRes, srvRes, intRes]) => {
      if (!active) return;
      let online = false;

      if (infoRes.status === 'fulfilled' && infoRes.value?.data?.data) {
        setCompanyInfo(infoRes.value.data.data);
        online = true;
      }
      if (
        srvRes.status === 'fulfilled' &&
        Array.isArray(srvRes.value?.data?.data) &&
        srvRes.value.data.data.length > 0
      ) {
        setServices(srvRes.value.data.data);
        online = true;
      }
      if (
        intRes.status === 'fulfilled' &&
        Array.isArray(intRes.value?.data?.data) &&
        intRes.value.data.data.length > 0
      ) {
        setInternships(intRes.value.data.data.slice(0, 5));
        online = true;
      }

      setApiStatus(online ? 'live' : 'standby');
      setLastSyncedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    });

    return () => {
      active = false;
    };
  }, []);

  const totalTrainingSeats = useMemo(
    () => internships.reduce((sum, item) => sum + (Number(item.maxSeats) || 50), 0),
    [internships]
  );

  const activeField = FIELD_PROFILES[activeFieldIdx] || FIELD_PROFILES[0];

  const handleFieldChange = (nextIdx) => {
    setFieldDir(nextIdx >= activeFieldIdx ? 'forward' : 'backward');
    setActiveFieldIdx(nextIdx);
  };

  const handleCertSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = certQuery.trim();
    navigate(trimmed ? `/verify?id=${encodeURIComponent(trimmed)}` : '/verify');
  };

  const currentRole = PORTAL_ROLES.find((r) => r.id === activeRoleTab) || PORTAL_ROLES[0];

  return (
    <div className="min-h-screen bg-transparent text-slate-800 overflow-x-hidden">

      {/* 1. HOME HERO — WHO WE ARE + INTERACTIVE 3D STAGE */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#041221]/55 via-[#072740]/50 to-[#0a3d62]/45 backdrop-blur-[1px] text-white pt-10 sm:pt-14 pb-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:26px_26px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#38bdf8]/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#C68A2B]/15 blur-3xl pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">

            {/* Left 7 cols: Who We Are Editorial & Real-Time Summary */}
            <motion.div
              className="lg:col-span-7 space-y-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold tracking-wide">
                <span className="inline-flex items-center gap-1.5 text-[#e0a648] uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-[#C68A2B] shrink-0" />
                  Who We Are
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-200">
                  {companyInfo?.companyName || 'DIGIFOX NEO TECHNOLOGIES'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold font-heading tracking-tight leading-[1.08]">
                Engineers who ship{' '}
                <span className="text-[#C68A2B]">production software.</span>
                <br />
                Mentors who train{' '}
                <span className="text-sky-300">verified talent.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                We are a dual-division technology enterprise combining commercial software
                engineering, digital growth, and branding with an accredited{' '}
                <strong className="text-white">Training Centre</strong>. Students learn inside real
                engineering workflows backed by Git audit trails and SHA-256 public credential
                verification.
              </p>

              {/* Real-Time Production Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                    <Activity className="w-3.5 h-3.5" />
                    <span>{apiStatus === 'live' ? 'Gateway Live' : 'Portal Ready'}</span>
                  </div>
                  <div className="text-xl font-extrabold font-heading text-white mt-1">
                    {services.length} Practices
                  </div>
                  <div className="text-[10px] text-slate-300">
                    {lastSyncedAt ? `Synced ${lastSyncedAt}` : 'Real-time catalog'}
                  </div>
                </div>

                <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                  <div className="text-[11px] font-semibold text-[#e0a648]">Training Centre</div>
                  <div className="text-xl font-extrabold font-heading text-white mt-1">
                    {totalTrainingSeats} Seats
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Across {internships.length} active tracks
                  </div>
                </div>

                <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                  <div className="text-[11px] font-semibold text-emerald-300">Audit Standard</div>
                  <div className="text-xl font-extrabold font-heading text-white mt-1">
                    SHA-256
                  </div>
                  <div className="text-[10px] text-slate-300">Public verification ledger</div>
                </div>

                <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                  <div className="text-[11px] font-semibold text-slate-300">UDYAM Reg.</div>
                  <div className="text-sm font-bold font-mono text-white mt-2 truncate">
                    {companyInfo?.registrationId || 'UDYAM-KR-03-0189421'}
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-0.5">Active Enterprise</div>
                </div>
              </div>

              {/* Primary Hero Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/services"
                  className="px-6 py-3 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-sm transition shadow-lg inline-flex items-center gap-2"
                >
                  <span>Our Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/internships"
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition inline-flex items-center gap-2"
                >
                  <GraduationCap className="w-4 h-4 text-sky-300" />
                  <span>Training Centre</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEnquiryService(services[0]?.title || '');
                    setEnquiryOpen(true);
                  }}
                  className="px-5 py-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 font-semibold text-sm transition"
                >
                  Enquire Now
                </button>
              </div>
            </motion.div>

            {/* Right 5 cols: Interactive 3D WebGL Stage + Smooth 3D Field Switcher */}
            <motion.div
              className="lg:col-span-5 space-y-4"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.12 }}
            >
              <div className="relative bg-transparent">
                {/* Transparent Integrated 3D Canvas */}
                <div className="h-[280px] sm:h-[330px] w-full">
                  <Digifox3DStage activeField={activeField.id} />
                </div>

                {/* 4-Field Smooth 3D Switcher Tabs */}
                <div className="px-3 pb-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-white/5 p-1.5 rounded-2xl border border-white/10">
                    {FIELD_PROFILES.map((field, idx) => {
                      const selected = idx === activeFieldIdx;
                      return (
                        <button
                          key={field.id}
                          type="button"
                          onClick={() => handleFieldChange(idx)}
                          className={`px-2 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#C68A2B] text-slate-950 shadow'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {field.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3D Transitioning Field Brief Card */}
              <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-5 overflow-hidden">
                <div
                  key={activeField.id}
                  className={
                    fieldDir === 'forward' ? 'field-transition-forward' : 'field-transition-backward'
                  }
                >
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#e0a648] block">
                    {activeField.eyebrow}
                  </span>
                  <h2 className="text-lg font-bold text-white mt-1">{activeField.title}</h2>
                  <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
                    {activeField.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeField.highlights.map((item) => (
                      <span
                        key={item}
                        className="text-[10px] px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-slate-100"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between">
                    <Link
                      to={activeField.ctaTo}
                      className="text-xs font-bold text-sky-300 hover:text-white inline-flex items-center gap-1.5 transition"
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
                      className="text-xs font-bold text-[#e0a648] hover:underline"
                    >
                      Enquire Now →
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>

          </div>

          {/* Quick Certificate Search Bar inside Hero Footer */}
          <div className="mt-10 max-w-3xl mx-auto">
            <form
              onSubmit={handleCertSearchSubmit}
              className="bg-white/10 backdrop-blur-md p-2 rounded-xl border border-white/25 shadow-2xl flex items-center gap-2 focus-within:border-[#C68A2B] transition-colors"
            >
              <Search className="w-5 h-5 text-[#C68A2B] ml-2 sm:ml-3 shrink-0" />
              <input
                type="text"
                aria-label="Certificate ID or SHA-256 Hash"
                placeholder="Instant Credential Check: Enter Certificate ID (e.g., DFX-2026-CERT-1001) or SHA-256 Hash..."
                value={certQuery}
                onChange={(e) => setCertQuery(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-sm text-white placeholder-slate-300 w-full min-w-0 px-2"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold shrink-0 transition"
              >
                Verify Ledger
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 2. WHO WE ARE — REAL-TIME ENTERPRISE PILLARS (3D CARDS) */}
      <section className="py-16 bg-white/88 backdrop-blur-md border-b border-slate-200/80 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-widest">
                Who We Are • Production Summary
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62] mt-1.5">
                Built by Practitioners for Real-World Delivery &amp; Talent
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                100% Git-Evidenced Logs
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#0a3d62] border border-slate-200 font-semibold">
                72 Hr Ombudsman SLA
              </span>
            </div>
          </div>

          <Reveal3DSection><div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                  <Terminal className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0a3d62]">Commercial Engineering Studio</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  We deliver websites, mobile applications, business automation, SEO, and growth campaigns using strict TypeScript, Java, and cloud DevOps pipelines.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-[#3c6382]">
                <span>{services.length} Active Divisions</span>
                <Link to="/services" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                  Our Services <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </PerspectiveCard3D>

            <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                  <GitCommit className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0a3d62]">Accredited Training Centre</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Our Training Centre embeds students directly into structured software tracks with 75%+ attendance auditing, daily Git logs, and mentor sign-offs.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-[#3c6382]">
                <span>{totalTrainingSeats} Cohort Seats</span>
                <Link to="/internships" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                  Training Centre <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </PerspectiveCard3D>

            <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 shadow-sm">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0a3d62]">Verifiable Academic Governance</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Universities, evaluators, and recruiters audit live attendance and verify completion certificates anytime via our public SHA-256 ledger.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-[#3c6382]">
                <span>Zero-Login Audit</span>
                <Link to="/verify" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                  Verify Ledger <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </PerspectiveCard3D>
          </div></Reveal3DSection>
        </div>
      </section>

      {/* 3. OUR SERVICES SHOWCASE (3D PERSPECTIVE CARDS + ENQUIRE NOW) */}
      <section className="py-20 bg-slate-50/86 backdrop-blur-md border-b border-slate-200/70"
        ><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center max-w-3xl mx-auto mb-14 space-y-3"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
        >
          <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-widest bg-[#fdf8ee] px-3.5 py-1 rounded-full border border-[#C68A2B]/30 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C68A2B]" />
            Core Commercial Divisions
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
            Our Services
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            DIGIFOX NEO TECHNOLOGIES operates specialized digital engineering and growth practices—delivering production client systems while mentoring interns on authentic workflows.
          </p>
        </motion.div>

        <Reveal3DSection><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service) => (
            <PerspectiveCard3D
              key={service.id}
              className="bg-white rounded-2xl p-7 border border-slate-200/90 hover:border-[#3c6382] shadow-sm hover:shadow-xl group transition-colors duration-300"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="w-12 h-12 rounded-xl bg-[#0a3d62]/5 group-hover:bg-[#0a3d62] flex items-center justify-center transition-colors shrink-0">
                    {getServiceIcon(service.id)}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-[#1F4E5F] border border-slate-200">
                    {service.category || 'Our Services'}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0a3d62] transition-colors mb-2">
                  {service.title}
                </h3>

                <p className="text-xs leading-relaxed text-slate-600 mb-4">
                  {service.tagline}
                </p>

                {service.features && service.features.length > 0 && (
                  <ul className="space-y-1.5 mb-5 pt-3 border-t border-slate-100">
                    {service.features.slice(0, 3).map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-600">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {service.technologies?.map((tech, i) => (
                    <span
                      key={i}
                      className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#0a3d62]/5 text-[#0a3d62] border border-[#0a3d62]/10"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Link
                    to={`/services#${service.id}`}
                    className="text-xs font-bold text-[#3c6382] group-hover:text-[#0a3d62] inline-flex items-center gap-1 transition-colors"
                  >
                    Explore Stack <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEnquiryService(service.title);
                      setEnquiryOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs transition shadow-sm"
                  >
                    Enquire Now
                  </button>
                </div>
              </div>
            </PerspectiveCard3D>
          ))}
        </div></Reveal3DSection>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              setEnquiryService(services[0]?.title || '');
              setEnquiryOpen(true);
            }}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-md"
          >
            Enquire Now <ArrowRight className="w-4 h-4" />
          </button>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold text-xs uppercase tracking-wider transition shadow-md"
          >
            View All Our Services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        </div>
      </section>

      {/* 4. TRAINING CENTRE TRACKS PREVIEW */}
      <section className="py-20 bg-white/88 backdrop-blur-md border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
          >
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-widest bg-[#1F4E5F]/10 px-3 py-1 rounded-full border border-[#1F4E5F]/20 inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                Training Centre
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
                Training Centre Programs
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Specialized 12-to-16 week industry cohorts tailored for engineering undergraduates—combining foundational architecture with supervised capstone builds.
              </p>
            </div>

            <Link
              to="/internships"
              className="px-5 py-3 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-sm inline-flex items-center gap-2 self-start md:self-auto shrink-0"
            >
              Open Training Centre <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {internships.map((track, idx) => (
              <PerspectiveCard3D
                key={track.id}
                className={`bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200 hover:border-[#3c6382] p-7 shadow-sm hover:shadow-lg transition-colors space-y-5 ${
                  idx === 4 && internships.length === 5 ? 'md:col-span-2' : ''
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-[#1F4E5F]/10 text-[#1F4E5F] border border-[#1F4E5F]/20">
                      {track.technology}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#C68A2B] bg-[#fdf8ee] px-2.5 py-0.5 rounded border border-[#C68A2B]/30">
                      {track.curriculumCode || `DFX-INT-0${track.id}`}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-[#0a3d62]">{track.title}</h3>

                  <p className="text-xs text-slate-600 leading-relaxed">{track.description}</p>

                  {track.syllabusSummary && (
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 text-[11px] text-slate-600">
                      <strong className="text-[#0a3d62] uppercase tracking-wider text-[10px] block mb-1">
                        Core Modules
                      </strong>
                      {track.syllabusSummary}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4 text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#C68A2B]" />
                      <strong>{track.duration}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#3c6382]" />
                      <strong>{track.maxSeats || 50} Cohort Seats</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setOverviewCourse(track)}
                      className="px-3.5 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Course Overview</span>
                    </button>
                    <Link
                      to="/internships"
                      className="text-xs font-bold text-[#0a3d62] hover:text-[#C68A2B] inline-flex items-center gap-1 transition-colors"
                    >
                      Enroll <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </PerspectiveCard3D>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 5-STAGE EXECUTION & VERIFICATION LIFECYCLE */}
      <section className="py-20 bg-slate-50/86 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center max-w-3xl mx-auto mb-14 space-y-3"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
        >
          <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-widest bg-[#fdf8ee] px-3.5 py-1 rounded-full border border-[#C68A2B]/30 inline-block">
            Transparent Operational Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
            5-Stage Execution &amp; Verification Lifecycle
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            From initial enrollment through daily Git verification to tamper-proof credential issuance, every step is logged and auditable.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {LIFECYCLE_STEPS.map((item, idx) => (
            <PerspectiveCard3D
              key={item.step}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-[#C68A2B]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-extrabold font-heading text-[#C68A2B]">
                    {item.step}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1F4E5F] bg-[#1F4E5F]/10 px-2 py-0.5 rounded">
                    Stage {idx + 1}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0a3d62] mb-2">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-[#3c6382]">
                {item.meta}
              </div>
            </PerspectiveCard3D>
          ))}
        </div>
        </div>
      </section>

      {/* 6. INTERACTIVE PORTAL ARCHITECTURE PREVIEW (ROLE SWITCHER) */}
      <section className="py-20 bg-slate-100/86 backdrop-blur-md border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
            <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-widest bg-white px-3.5 py-1 rounded-full border border-slate-200 inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#C68A2B]" />
              Role-Based Enterprise Ecosystem
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
              Dedicated Consoles for Every Stakeholder
            </h2>
            <p className="text-sm text-slate-600">
              Explore how Students, University Evaluators, Company Mentors, and Public Recruiters interact on a single unified platform.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8">
            {PORTAL_ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveRoleTab(role.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition border ${
                  activeRoleTab === role.id
                    ? 'bg-[#0a3d62] text-white border-[#0a3d62] shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#3c6382]'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRole.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block font-mono text-[11px] font-bold px-2.5 py-1 rounded bg-[#fdf8ee] text-[#C68A2B] border border-[#C68A2B]/30">
                  {currentRole.badge}
                </span>
                <h3 className="text-2xl font-extrabold text-[#0a3d62]">{currentRole.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{currentRole.summary}</p>
                <div className="pt-2">
                  <Link
                    to={currentRole.ctaLink}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold uppercase tracking-wider transition shadow-sm"
                  >
                    {currentRole.ctaText} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-50 rounded-xl p-6 border border-slate-200/80 space-y-3">
                <div className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-[#C68A2B]" /> Included Capabilities
                </div>
                {currentRole.highlights.map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 7. GOVERNANCE & ENTERPRISE PROFILE */}
      <section className="bg-gradient-to-br from-[#041221]/78 via-[#072740]/75 to-[#11394d]/78 backdrop-blur-md text-white py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65 }}
            >
              <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full border border-white/20 inline-block">
                Institutional Readiness &amp; Rigor
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-heading leading-tight">
                Authentic, Monitored Training &amp; Internships Built for Auditability
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                DIGIFOX NEO TECHNOLOGIES replaces informal certificates with verifiable engineering proof. Every trainee works inside structured curricula under senior architectural supervision.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Daily Technical &amp; Git Logging</strong>
                    <span className="text-xs text-slate-300">Trainees submit daily engineering hours, learning notes, and Git commit / PR links approved by Technical Leads.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Institutional Evaluator Portal</strong>
                    <span className="text-xs text-slate-300">College faculty coordinators audit live attendance ratios, approved log counts, and completion rates anytime.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Bilateral College MOU Framework</strong>
                    <span className="text-xs text-slate-300">Formal collaboration agreements with colleges enabling structured academic credit mapping and student onboarding.</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap gap-4">
                <Link
                  to="/internships"
                  className="px-6 py-3 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-md inline-block"
                >
                  Open Training Centre
                </Link>
                <Link
                  to="/mous"
                  className="px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition border border-white/20 inline-block"
                >
                  Institutional MOUs
                </Link>
              </div>
            </motion.div>

            <motion.div
              className="bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border-2 border-[#C68A2B]/40 relative"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 mb-6">
                <div>
                  <h3 className="font-bold text-[#0a3d62] text-lg">Enterprise Profile</h3>
                  <span className="text-xs text-slate-500">Corporate &amp; Operational Disclosures</span>
                </div>
                <span className="px-3 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                  ACTIVE ENTERPRISE
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Legal Entity Name:</span>
                  <span className="font-bold text-[#0a3d62] text-right">DIGIFOX NEO TECHNOLOGIES</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Enterprise Focus:</span>
                  <span className="font-bold text-[#0a3d62] text-right">Software &amp; Digital Services</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Govt. Registration (UDYAM):</span>
                  <span className="font-bold text-slate-900 text-right font-mono">UDYAM-KR-03-0189421</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Registered Address:</span>
                  <span className="font-bold text-slate-900 text-right">Sreemitra Heights, Block 1, RRV Puram, 530029</span>
                </div>
                <div className="flex justify-between items-center gap-4 py-2">
                  <span className="text-slate-600 font-medium shrink-0">Institutional Audit:</span>
                  <Link to="/evaluator/dashboard" className="text-[#3c6382] font-bold hover:underline flex items-center gap-1 text-right">
                    Evaluator Console <ExternalLink className="w-3 h-3 shrink-0" />
                  </Link>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-200 bg-slate-50 -mx-8 -mb-8 p-6 rounded-b-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#1F4E5F] text-[#C68A2B] flex items-center justify-center font-bold shadow-sm shrink-0">
                    ✓
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Public Verifiable Ledger Active</div>
                    <div className="text-[11px] text-slate-500">Every issued certificate embeds an auditable SHA-256 cryptographic proof.</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section className="py-20 bg-white/88 backdrop-blur-md border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-widest bg-[#1F4E5F]/10 px-3.5 py-1 rounded-full border border-[#1F4E5F]/20 inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" />
            Portal Governance &amp; FAQ
          </span>
          <h2 className="text-3xl font-extrabold text-[#0a3d62]">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-colors hover:border-[#3c6382]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="text-sm font-bold text-[#0a3d62]">{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#C68A2B] shrink-0 transition-transform duration-200 ${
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
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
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

      {/* 9. DUAL CALL TO ACTION */}
      <section className="py-16 bg-slate-50/90 backdrop-blur-md border-t border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62]">
            Ready to Partner with DIGIFOX NEO TECHNOLOGIES?
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
            Whether you represent an engineering college seeking bilateral MOUs, a student ready for hands-on training, or a business needing software and digital growth—start directly below.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link
              to="/mous"
              className="px-6 py-3 rounded-lg bg-[#1F4E5F] hover:bg-[#163743] text-white font-bold text-xs uppercase tracking-wider transition shadow-sm inline-block"
            >
              Initiate College Partnership
            </Link>
            <Link
              to="/register"
              className="px-6 py-3 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-sm inline-block"
            >
              Student Self-Registration
            </Link>
            <button
              type="button"
              onClick={() => {
                setEnquiryService(services[0]?.title || '');
                setEnquiryOpen(true);
              }}
              className="px-6 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold text-xs transition inline-block"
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
