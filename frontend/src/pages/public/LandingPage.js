import React, { useState, useEffect } from 'react';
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
  Users
} from 'lucide-react';
import api from '../../services/api';
import ParticleBackground from '../../components/common/ParticleBackground';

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
    summary: 'Built to give engineering students a structured, portfolio-grade internship workflow with full transparency toward university credit evaluation.',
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
      'Searchable student internship roster filtered by college, student name, or technical domain',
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
    q: 'How does DIGIFOX NEO TECHNOLOGIES verify daily student internship work?',
    a: 'Every enrolled student submits daily logs through the Intern Portal specifying the date, hours worked, technical modules completed, learning outcomes, and a verifiable Git commit or Pull Request link. Senior technical mentors review each entry before crediting hours to the student’s attendance and completion record.'
  },
  {
    q: 'How are internship certificates protected against forgery or tampering?',
    a: 'Upon internship and capstone completion, the Admin console generates a unique Certificate ID paired with a SHA-256 cryptographic hash derived from the credential metadata. Anyone—universities, evaluators, or recruiters—can validate both the ID and hash anytime via our Public Verification Ledger.'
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

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.08
    }
  }
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  }
};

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
  const [certQuery, setCertQuery] = useState('');
  const [activeRoleTab, setActiveRoleTab] = useState('student');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/company/services')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setServices(res.data.data);
        }
      })
      .catch(() => {});

    api.get('/internships/catalog')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setInternships(res.data.data.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

  const handleCertSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = certQuery.trim();
    navigate(trimmed ? `/verify?id=${encodeURIComponent(trimmed)}` : '/verify');
  };

  const currentRole = PORTAL_ROLES.find((r) => r.id === activeRoleTab) || PORTAL_ROLES[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 overflow-x-hidden">

      {/* 1. EXCLUSIVE HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#072740] via-[#0a3d62] to-[#072740] text-white pt-16 sm:pt-20 pb-24">
        <ParticleBackground />

        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C68A2B_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        <motion.div
          aria-hidden="true"
          className="absolute -top-32 -left-32 w-96 h-96 bg-[#C68A2B]/15 rounded-full blur-3xl pointer-events-none"
          animate={{ scale: [1, 1.2, 1], opacity: [0.12, 0.22, 0.12] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#1F4E5F]/40 rounded-full blur-3xl pointer-events-none"
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.15, 0.28, 0.15] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            className="text-center max-w-4xl mx-auto space-y-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Enterprise Badge */}
            <motion.div
              variants={itemFadeUp}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1F4E5F]/90 border border-[#C68A2B]/50 text-[#e0a648] text-xs font-semibold uppercase tracking-wider shadow-md"
            >
              <ShieldCheck className="w-4 h-4 text-[#C68A2B] animate-pulse shrink-0" />
              <span>DIGIFOX NEO TECHNOLOGIES • UDYAM Registered Software & Internship Enterprise</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              variants={itemFadeUp}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-heading tracking-tight leading-[1.12]"
            >
              Enterprise Technology Solutions &{' '}
              <span className="text-[#C68A2B] relative inline-block">
                Verifiable
                <motion.span
                  className="absolute bottom-1 left-0 w-full h-[3px] bg-[#C68A2B]/50 rounded"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.7, duration: 0.8, ease: 'easeOut' }}
                />
              </span>{' '}
              Industry Internships
            </motion.h1>

            {/* Executive Summary */}
            <motion.p
              variants={itemFadeUp}
              className="text-base sm:text-lg text-slate-200 max-w-3xl mx-auto font-normal leading-relaxed"
            >
              DIGIFOX NEO TECHNOLOGIES engineers full-stack cloud software, automation pipelines, and digital growth ecosystems—while empowering engineering institutions and students with mentor-audited, Git-evidenced technical internships backed by SHA-256 public credential verification.
            </motion.p>

            {/* Quick Action Buttons */}
            <motion.div
              variants={itemFadeUp}
              className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-3"
            >
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/internships"
                  className="px-6 py-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-sm tracking-wide transition shadow-lg inline-flex items-center gap-2 group"
                >
                  Explore Internship Tracks
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/verify"
                  className="px-6 py-3.5 rounded-lg bg-[#3c6382]/50 hover:bg-[#3c6382]/70 text-white border border-slate-300/30 font-semibold text-sm transition inline-flex items-center gap-2"
                >
                  <Award className="w-4 h-4 text-[#C68A2B]" />
                  Verify Student Certificate
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/services"
                  className="px-6 py-3.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-100 border border-white/15 font-semibold text-sm transition inline-flex items-center gap-2"
                >
                  Enterprise Services Portfolio
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/mous"
                  className="px-5 py-3.5 rounded-lg hover:bg-white/10 text-[#e0a648] font-semibold text-sm transition inline-flex items-center gap-1.5"
                >
                  <Building2 className="w-4 h-4" /> College MOUs
                </Link>
              </motion.div>
            </motion.div>

            {/* Quick Certificate Search Bar */}
            <motion.div variants={itemFadeUp} className="pt-6 max-w-2xl mx-auto">
              <form
                onSubmit={handleCertSearchSubmit}
                className="bg-white/10 backdrop-blur-md p-2 rounded-xl border border-white/25 shadow-2xl flex items-center gap-2 focus-within:border-[#C68A2B] transition-colors"
              >
                <Search className="w-5 h-5 text-[#C68A2B] ml-2 sm:ml-3 shrink-0" />
                <input
                  type="text"
                  aria-label="Certificate ID or SHA-256 Hash"
                  placeholder="Verify Credential ID (e.g., DFX-2026-CERT-1001) or 64-char SHA-256 Hash..."
                  value={certQuery}
                  onChange={(e) => setCertQuery(e.target.value)}
                  className="bg-transparent border-none focus:outline-none text-sm text-white placeholder-slate-300 w-full min-w-0 px-2"
                />
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-5 py-2.5 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold shrink-0 transition"
                >
                  Verify Ledger
                </motion.button>
              </form>
              <p className="text-[11px] text-slate-300 mt-2.5 text-center">
                Zero-login cryptographic audit gateway for Universities, Academic Evaluators, and Corporate Recruiters.
              </p>
            </motion.div>
          </motion.div>

          {/* Exclusive Three-Pillar Value Architecture Strip inside Hero */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.65 }}
            className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-5 hover:border-[#C68A2B]/60 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#C68A2B]/20 text-[#e0a648] flex items-center justify-center shrink-0">
                  <Terminal className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-white">Commercial Software Delivery</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Production engineering across React, Spring Boot, Node.js, cloud automation, SEO, and growth marketing—giving interns live architecture context.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-5 hover:border-[#C68A2B]/60 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#C68A2B]/20 text-[#e0a648] flex items-center justify-center shrink-0">
                  <GitCommit className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-white">Evidenced Daily Engineering Logs</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every intern’s attendance percentage and technical hours are backed by daily task descriptions, learning outcomes, and Git commit / PR links.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-5 hover:border-[#C68A2B]/60 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#C68A2B]/20 text-[#e0a648] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-sm text-white">SHA-256 Cryptographic Ledger</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Completed internships generate immutable certificates sealed with SHA-256 fingerprints for instant public verification and credit audit.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. OPERATIONAL & GOVERNANCE VERIFICATION BANNER */}
      <section className="bg-white border-y border-slate-200 shadow-sm py-9 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <motion.div
              className="p-5 rounded-xl border border-slate-100 bg-slate-50/80"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              whileHover={{ y: -3 }}
            >
              <div className="text-3xl font-extrabold text-[#0a3d62] font-heading">100%</div>
              <div className="text-xs font-bold text-slate-700 mt-1 uppercase tracking-wider">Git-Evidenced Logs</div>
              <div className="text-[11px] text-slate-500 mt-1">Daily task & PR tracking reviewed by mentors</div>
            </motion.div>

            <motion.div
              className="p-5 rounded-xl border border-slate-100 bg-slate-50/80"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              whileHover={{ y: -3 }}
            >
              <div className="text-3xl font-extrabold text-[#1F4E5F] font-heading">75%+</div>
              <div className="text-xs font-bold text-slate-700 mt-1 uppercase tracking-wider">Attendance Standard</div>
              <div className="text-[11px] text-slate-500 mt-1">Automated institutional compliance audit bar</div>
            </motion.div>

            <motion.div
              className="p-5 rounded-xl border border-slate-100 bg-slate-50/80"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.19 }}
              whileHover={{ y: -3 }}
            >
              <div className="text-3xl font-extrabold text-[#C68A2B] font-heading">SHA-256</div>
              <div className="text-xs font-bold text-slate-700 mt-1 uppercase tracking-wider">Tamper-Proof Certs</div>
              <div className="text-[11px] text-slate-500 mt-1">Cryptographic digest & public verification URL</div>
            </motion.div>

            <motion.div
              className="p-5 rounded-xl border border-slate-100 bg-slate-50/80"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.26 }}
              whileHover={{ y: -3 }}
            >
              <div className="text-3xl font-extrabold text-[#3c6382] font-heading">72 Hr SLA</div>
              <div className="text-xs font-bold text-slate-700 mt-1 uppercase tracking-wider">Ombudsman Redressal</div>
              <div className="text-[11px] text-slate-500 mt-1">Dedicated statutory student protection cell</div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. COMPREHENSIVE ENTERPRISE SERVICES SHOWCASE */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
            Comprehensive Enterprise Services
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            DIGIFOX NEO TECHNOLOGIES operates six specialized digital engineering and growth practices—exposing student interns to authentic production standards, code reviews, and client-grade workflows.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: index * 0.06, ease: 'easeOut' }}
              whileHover={{ y: -6, transition: { duration: 0.2 } }}
              className="bg-white rounded-2xl p-7 border border-slate-200/90 hover:border-[#3c6382] shadow-sm hover:shadow-xl flex flex-col justify-between group transition-all duration-300"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="w-12 h-12 rounded-xl bg-[#0a3d62]/5 group-hover:bg-[#0a3d62] flex items-center justify-center transition-colors shrink-0">
                    {getServiceIcon(service.id)}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-[#1F4E5F] border border-slate-200">
                    {service.category || 'Enterprise Practice'}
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

                <Link
                  to={`/services#${service.id}`}
                  className="text-xs font-bold text-[#3c6382] group-hover:text-[#0a3d62] inline-flex items-center gap-1.5 transition-colors"
                >
                  Explore Capabilities & Stack <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold text-xs uppercase tracking-wider transition shadow-md"
          >
            View Complete Service Specifications <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 4. EXCLUSIVE INTERNSHIP TRACKS & CURRICULUM PREVIEW */}
      <section className="py-20 bg-white border-y border-slate-200">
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
                Structured Engineering Tracks
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
                Curriculum-Mapped Internship Programs
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Four specialized 12-to-16 week industry cohorts tailored for Computer Science, IT, and allied engineering undergraduates—combining foundational theory with supervised capstone builds.
              </p>
            </div>

            <Link
              to="/internships"
              className="px-5 py-3 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-sm inline-flex items-center gap-2 self-start md:self-auto shrink-0"
            >
              Full Syllabus Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {internships.map((track, idx) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                className="bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200 hover:border-[#3c6382] p-7 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between space-y-5"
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

                  <h3 className="text-xl font-bold text-[#0a3d62]">
                    {track.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {track.description}
                  </p>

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

                  <Link
                    to="/internships"
                    className="text-xs font-bold text-[#0a3d62] hover:text-[#C68A2B] inline-flex items-center gap-1 transition-colors"
                  >
                    Enroll / View Track <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. END-TO-END 5-STAGE LIFECYCLE & AUDIT PIPELINE */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
            5-Stage Execution & Verification Lifecycle
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            From initial enrollment through daily Git verification to tamper-proof credential issuance, every step is logged and auditable.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {LIFECYCLE_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-[#C68A2B]/60 transition-all flex flex-col justify-between"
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
                <h3 className="text-base font-bold text-[#0a3d62] mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] font-semibold text-[#3c6382]">
                {item.meta}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6. INTERACTIVE PORTAL ARCHITECTURE PREVIEW (ROLE SWITCHER) */}
      <section className="py-20 bg-slate-100/80 border-y border-slate-200">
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

          {/* Interactive Role Selector Tabs */}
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
                <h3 className="text-2xl font-extrabold text-[#0a3d62]">
                  {currentRole.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {currentRole.summary}
                </p>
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

      {/* 7. INDUSTRY INTERNSHIP & CORPORATE VERIFICATION SPLIT SECTION */}
      <section className="bg-gradient-to-br from-slate-900 via-[#0a3d62] to-[#1F4E5F] text-white py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

            {/* Left Column: Internship Governance Information */}
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full border border-white/20 inline-block">
                Institutional Readiness & Rigor
              </span>

              <h2 className="text-3xl sm:text-4xl font-extrabold font-heading leading-tight">
                Authentic, Monitored Technical Internships Built for Auditability
              </h2>

              <p className="text-sm text-slate-300 leading-relaxed">
                DIGIFOX NEO TECHNOLOGIES replaces informal internship certificates with verifiable engineering proof. Every intern works inside structured curricula under senior architectural supervision.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Daily Technical & Git Logging</strong>
                    <span className="text-xs text-slate-300">Interns submit daily engineering hours, learning notes, and Git commit / PR links approved by Technical Leads.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Institutional Evaluator Portal</strong>
                    <span className="text-xs text-slate-300">College faculty coordinators and evaluators audit live attendance ratios, approved log counts, and completion rates anytime.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Bilateral College MOU Framework</strong>
                    <span className="text-xs text-slate-300">Formal collaboration agreements with colleges enabling structured academic credit mapping and student onboarding.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C68A2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white text-sm block">Dedicated Statutory Grievance Cell</strong>
                    <span className="text-xs text-slate-300">Independent Academic Ombudsman review (Dr. Vikramaditya Rao) protecting intern conduct, mentorship quality, and fair grading.</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap gap-4">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/internships"
                    className="px-6 py-3 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-md inline-block"
                  >
                    Browse All Programs
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/mous"
                    className="px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition border border-white/20 inline-block"
                  >
                    Institutional MOUs
                  </Link>
                </motion.div>
              </div>
            </motion.div>

            {/* Right Column: Corporate & Operations Card */}
            <motion.div
              className="bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border-2 border-[#C68A2B]/40 relative"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.25 } }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 mb-6">
                <div>
                  <h3 className="font-bold text-[#0a3d62] text-lg">Enterprise Profile</h3>
                  <span className="text-xs text-slate-500">Corporate & Operational Disclosures</span>
                </div>
                <motion.div
                  className="px-3 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200"
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                >
                  ACTIVE ENTERPRISE
                </motion.div>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Legal Entity Name:</span>
                  <span className="font-bold text-[#0a3d62] text-right">DIGIFOX NEO TECHNOLOGIES</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Enterprise Focus:</span>
                  <span className="font-bold text-[#0a3d62] text-right">Software & Digital Services</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Govt. Registration (UDYAM):</span>
                  <span className="font-bold text-slate-900 text-right font-mono">UDYAM-KR-03-0189421</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">GSTIN:</span>
                  <span className="font-bold text-slate-900 text-right font-mono">29AAFCD1234F1Z8</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Operational Model:</span>
                  <span className="font-bold text-slate-900 text-right">Cloud Infrastructure & Software Labs</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Registered Address:</span>
                  <span className="font-bold text-slate-900 text-right">Sreemitra Heights, Block 1, RRV Puram, 530029</span>
                </div>
                <div className="flex justify-between items-baseline gap-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium shrink-0">Grievance Ombudsman:</span>
                  <span className="font-bold text-slate-900 text-right">Dr. Vikramaditya Rao (Active)</span>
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

      {/* 8. TRANSPARENCY & GOVERNANCE FAQ ACCORDION */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-widest bg-[#1F4E5F]/10 px-3.5 py-1 rounded-full border border-[#1F4E5F]/20 inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" />
            Portal Governance & FAQ
          </span>
          <h2 className="text-3xl font-extrabold text-[#0a3d62]">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600">
            Clear operational details for college placement cells, academic evaluators, corporate partners, and student applicants.
          </p>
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
      </section>

      {/* 9. EXCLUSIVE DUAL CALL TO ACTION FOR COLLEGES & STUDENTS */}
      <motion.section
        className="py-16 bg-[#f0dae9]/30 border-t border-slate-200"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55 }}
      >
        <div className="max-w-5xl mx-auto px-4 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62]">
            Ready to Partner with DIGIFOX NEO TECHNOLOGIES?
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
            Whether you represent an engineering college seeking structured bilateral internship MOUs, a student ready to build real-world cloud software, or an enterprise looking for engineering delivery—begin directly through our portal.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/mous"
                className="px-6 py-3 rounded-lg bg-[#1F4E5F] hover:bg-[#163743] text-white font-bold text-xs uppercase tracking-wider transition shadow-sm inline-block"
              >
                Initiate College Partnership
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register"
                className="px-6 py-3 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-sm inline-block"
              >
                Student Self-Registration
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/grievance"
                className="px-6 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold text-xs transition inline-block"
              >
                Contact Grievance & Liaison Office
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.section>

    </div>
  );
};

export default LandingPage;
