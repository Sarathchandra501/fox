import React, { useState, useEffect } from 'react';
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
  Activity,
  School
} from 'lucide-react';
import api from '../../services/api';
import Digifox3DStage from '../../components/common/Digifox3DStage';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import CourseOverviewModal from '../../components/common/CourseOverviewModal';
import { getCourseOverview } from '../../data/courseOverviews';
import {
  DEFAULT_SERVICES,
  DEFAULT_COURSES,
  dedupeCourses,
  getServiceIcon
} from '../../data/catalogData';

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
    title: 'Clear UI/UX & Workflow Automation',
    summary: 'Consistent brand systems paired with automated WhatsApp, booking, and CRM integrations that save your team hours.',
    highlights: ['Brand & UI Design', 'WhatsApp & CRM Sync', 'Workflow Tools'],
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
  const [apiStatus, setApiStatus] = useState('checking');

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
      let online = false;

      if (infoRes.status === 'fulfilled' && infoRes.value?.data?.data) {
        setCompanyInfo(infoRes.value.data.data);
        online = true;
      }
      if (
        intRes.status === 'fulfilled' &&
        Array.isArray(intRes.value?.data?.data) &&
        intRes.value.data.data.length > 0
      ) {
        setInternships(dedupeCourses(intRes.value.data.data).slice(0, 5));
        online = true;
      }

      setApiStatus(online ? 'live' : 'standby');
    });

    return () => {
      active = false;
    };
  }, []);

  const activeField = FIELD_PROFILES[activeFieldIdx] || FIELD_PROFILES[0];

  const handleFieldChange = (nextIdx) => {
    setFieldDir(nextIdx >= activeFieldIdx ? 'forward' : 'backward');
    setActiveFieldIdx(nextIdx);
  };

  const currentRole = PORTAL_ROLES.find((r) => r.id === activeRoleTab) || PORTAL_ROLES[0];

  return (
    <div className="min-h-screen bg-transparent text-slate-800 overflow-x-hidden">

      {/* 1. TRANSPARENT 3D HERO */}
      <section className="relative bg-transparent text-white pt-10 sm:pt-14 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">

            {/* Left 7 cols */}
            <motion.div
              className="lg:col-span-7 space-y-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#e0a648]">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <span>{companyInfo?.companyName || 'DIGIFOX NEO TECHNOLOGIES'}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold font-heading tracking-tight leading-[1.1] drop-shadow-sm">
                Software built to last.{' '}
                <span className="text-[#e0a648]">Engineers</span> trained for{' '}
                <span className="text-sky-300">production.</span>
              </h1>

              <div className="space-y-3 text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
                <p>
                  DIGIFOX NEO TECHNOLOGIES offers a range of services in technology training, software development, and digital solutions in line with modern technological advancements and business needs.
                </p>
                <p>
                  These include services in software engineering, website development, cloud technologies, digital marketing, and business automation. We focus on technical expertise, process management, and practical application in our services.
                </p>
              </div>

              {/* Concise Snapshot Strip (No seat counts) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl pt-1">
                <div className="rounded-xl bg-[#061e33]/60 backdrop-blur-md border border-white/15 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                    <Activity className="w-3.5 h-3.5" />
                    <span>{apiStatus === 'live' ? 'Systems Live' : 'Active Studio'}</span>
                  </div>
                  <div className="text-lg font-bold font-heading text-white mt-0.5">
                    {services.length} Services
                  </div>
                </div>

                <div className="rounded-xl bg-[#061e33]/60 backdrop-blur-md border border-white/15 px-4 py-3">
                  <div className="text-xs font-medium text-[#e0a648]">Training Centre</div>
                  <div className="text-lg font-bold font-heading text-white mt-0.5">
                    {internships.length} Core Tracks
                  </div>
                </div>

                <div className="rounded-xl bg-[#061e33]/60 backdrop-blur-md border border-white/15 px-4 py-3">
                  <div className="text-xs font-medium text-emerald-300">UDYAM Registered</div>
                  <div className="text-sm font-semibold font-mono text-white mt-1 truncate">
                    {companyInfo?.registrationId || 'UDYAM-KR-03-0189421'}
                  </div>
                </div>
              </div>

              {/* Hero CTA Buttons */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/services"
                  className="h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm transition shadow-lg inline-flex items-center justify-center gap-2"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/internships"
                  className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition inline-flex items-center justify-center gap-2"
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
                  className="h-11 px-5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 border border-sky-400/30 font-semibold text-sm transition inline-flex items-center justify-center"
                >
                  Enquire Now
                </button>
              </div>
            </motion.div>

            {/* Right 5 cols: Transparent 3D Stage */}
            <motion.div
              className="lg:col-span-5 space-y-4"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="relative bg-transparent">
                <div className="h-[250px] sm:h-[310px] w-full bg-transparent">
                  <Digifox3DStage activeField={activeField.id} />
                </div>

                {/* 4-Field Switcher Tabs */}
                <div className="pt-2">
                  <div className="grid grid-cols-4 gap-1.5 bg-[#061e33]/65 backdrop-blur-md p-1.5 rounded-xl border border-white/15">
                    {FIELD_PROFILES.map((field, idx) => {
                      const selected = idx === activeFieldIdx;
                      return (
                        <button
                          key={field.id}
                          type="button"
                          onClick={() => handleFieldChange(idx)}
                          className={`h-9 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#C68A2B] text-slate-950 shadow'
                              : 'text-slate-200 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {field.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Active Division Card */}
              <div className="rounded-2xl border border-white/15 bg-[#061e33]/70 backdrop-blur-md p-5 overflow-hidden">
                <div
                  key={activeField.id}
                  className={
                    fieldDir === 'forward' ? 'field-transition-forward' : 'field-transition-backward'
                  }
                >
                  <span className="text-xs font-medium text-[#e0a648] block">
                    {activeField.eyebrow}
                  </span>
                  <h2 className="text-lg font-bold text-white mt-1">{activeField.title}</h2>
                  <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">
                    {activeField.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeField.highlights.map((item) => (
                      <span
                        key={item}
                        className="text-xs px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-slate-100"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between gap-3">
                    <Link
                      to={activeField.ctaTo}
                      className="text-xs font-semibold text-sky-300 hover:text-white inline-flex items-center gap-1.5 transition"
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
                      className="text-xs font-semibold text-[#e0a648] hover:underline"
                    >
                      Enquire Now →
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* 2. HOW WE WORK */}
      <section className="py-14 sm:py-16 bg-white/92 backdrop-blur-md border-b border-slate-200/80 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider">
              How We Work
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62] mt-1.5">
              Built on clear execution and real accountability
            </h2>
          </div>

          <Reveal3DSection>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-sm">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                    <Terminal className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0a3d62]">SOFTWARE DEVELOPMENT</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Design and development of websites, web applications and software solutions through the use of modern technologies and methodologies of software development.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-[#3c6382]">
                  <span>{services.length} Service Practices</span>
                  <Link to="/services#web-software-dev" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                    Explore Services <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </PerspectiveCard3D>

              <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-sm">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                    <GitCommit className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0a3d62]">TECHNOLOGY TRAINING</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Technical training programs in software engineering, programming, cloud technologies, DevOps and applied artificial intelligence.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-[#3c6382]">
                  <span>{internships.length} Engineering Tracks</span>
                  <Link to="/internships" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                    Training Centre <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </PerspectiveCard3D>

              <PerspectiveCard3D className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-sm">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center mb-4">
                    <School className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0a3d62]">DIGITAL SOLUTIONS</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Digital solutions for branding, user experience, marketing, and business automation.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-[#3c6382]">
                  <span>Branding &amp; Automation</span>
                  <Link to="/services#branding-identity" className="hover:text-[#0a3d62] inline-flex items-center gap-1">
                    Explore Solutions <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </PerspectiveCard3D>
            </div>
          </Reveal3DSection>
        </div>
      </section>

      {/* 3. OUR SERVICES SHOWCASE */}
      <section className="py-16 sm:py-20 bg-slate-50/92 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-3xl mx-auto mb-12 space-y-3"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-wider bg-[#fdf8ee] px-3.5 py-1 rounded-full border border-[#C68A2B]/30 inline-block">
              Our Services
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62]">
              SOFTWARE, TECHNOLOGY AND DIGITAL SERVICES
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Development and digital services to fulfill the technological and operational needs of business clients. Services provided include all aspects of digital presence, application development and process integration.
            </p>
          </motion.div>

          <Reveal3DSection>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {services.map((service) => (
                <PerspectiveCard3D
                  key={service.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-[#3c6382] shadow-sm hover:shadow-lg group transition-colors duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-[#0a3d62]/5 group-hover:bg-[#0a3d62] flex items-center justify-center transition-colors shrink-0">
                        {getServiceIcon(service.id)}
                      </div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-slate-100 text-[#1F4E5F]">
                        {service.number ? `${service.number} • ` : ''}{service.category || 'Services'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0a3d62] transition-colors mb-2">
                      {service.number ? `${service.number}. ` : ''}{service.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-slate-600 mb-4">
                      {service.tagline}
                    </p>

                    {service.features && service.features.length > 0 && (
                      <div className="mb-4 pt-3 border-t border-slate-100">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#0a3d62] mb-2">
                          {service.featureHeading || 'Key Services'}
                        </div>
                        <ul className="space-y-1.5">
                          {service.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {service.technologiesSummary && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100 mb-4 leading-relaxed">
                        <strong className="text-[#0a3d62]">{service.techLabel || 'Technologies'}:</strong>{' '}
                        {service.technologiesSummary}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                    <Link
                      to={`/services#${service.id}`}
                      className="text-xs font-semibold text-[#3c6382] group-hover:text-[#0a3d62] inline-flex items-center gap-1 transition-colors"
                    >
                      <span>Learn More</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEnquiryService(service.title);
                        setEnquiryOpen(true);
                      }}
                      className="h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-xs transition shadow-sm"
                    >
                      Enquire Now
                    </button>
                  </div>
                </PerspectiveCard3D>
              ))}
            </div>
          </Reveal3DSection>

          <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEnquiryService(services[0]?.title || '');
                setEnquiryOpen(true);
              }}
              className="h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/services"
              className="h-11 px-6 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>View All Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TRAINING CENTRE TRACKS PREVIEW */}
      <section className="py-16 sm:py-20 bg-white/92 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <div className="max-w-2xl space-y-2.5">
              <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider bg-[#1F4E5F]/10 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                Training Centre
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62]">
                Engineering Tracks Built for Real Work
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                12-to-16 week programs focused on clean architecture, daily Git collaboration, and shipping working capstone projects.
              </p>
            </div>

            <Link
              to="/internships"
              className="h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm transition shadow-sm inline-flex items-center justify-center gap-2 self-start md:self-auto shrink-0"
            >
              <span>View All Courses</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {internships.map((track, idx) => {
              const overview = getCourseOverview(track);
              const moduleCount = overview?.curriculum?.length || 6;

              return (
                <PerspectiveCard3D
                  key={track.id}
                  className={`bg-slate-50/80 hover:bg-white rounded-2xl border border-slate-200 hover:border-[#3c6382] p-6 shadow-sm hover:shadow-md transition-colors space-y-5 ${
                    idx === 4 && internships.length === 5 ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#1F4E5F]/10 text-[#1F4E5F]">
                        {track.technology}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[#C68A2B]">
                        {track.curriculumCode || overview?.curriculumCode || `DFX-INT-0${track.id}`}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-[#0a3d62]">{track.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{track.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-4 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <strong>{track.duration}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-[#3c6382]" />
                        <strong>{moduleCount} Curriculum Modules</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setOverviewCourse(track)}
                        className="h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Course Overview</span>
                      </button>
                      <Link
                        to="/internships"
                        className="h-9 px-4 rounded-lg border border-slate-300 hover:border-[#0a3d62] text-[#0a3d62] font-semibold text-xs inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>Enroll Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </PerspectiveCard3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. HOW TRAINING WORKS (5 STEPS) */}
      <section className="py-16 sm:py-20 bg-slate-50/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center max-w-2xl mx-auto mb-12 space-y-2.5"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-xs font-bold text-[#C68A2B] uppercase tracking-wider bg-[#fdf8ee] px-3.5 py-1 rounded-full border border-[#C68A2B]/30 inline-block">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62]">
              From day one to capstone delivery
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every student follows a straightforward path backed by daily commits and mentor feedback.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {LIFECYCLE_STEPS.map((item, idx) => (
              <PerspectiveCard3D
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md hover:border-[#C68A2B]/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl font-extrabold font-heading text-[#C68A2B]">
                      {item.step}
                    </span>
                    <span className="text-xs font-semibold text-[#1F4E5F] bg-[#1F4E5F]/10 px-2.5 py-0.5 rounded">
                      Step {idx + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0a3d62] mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 text-xs font-semibold text-[#3c6382]">
                  {item.meta}
                </div>
              </PerspectiveCard3D>
            ))}
          </div>
        </div>
      </section>

      {/* 6. ROLE-BASED WORKSPACE PREVIEW */}
      <section className="py-16 sm:py-20 bg-slate-100/92 backdrop-blur-md border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-2.5">
            <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider bg-white px-3.5 py-1 rounded-full border border-slate-200 inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#C68A2B]" />
              Dedicated Portals
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0a3d62]">
              One platform for every role
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Clear views for students, college evaluators, and engineering mentors.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8">
            {PORTAL_ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveRoleTab(role.id)}
                className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold transition border ${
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#fdf8ee] text-[#C68A2B] border border-[#C68A2B]/30">
                  {currentRole.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0a3d62]">{currentRole.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{currentRole.summary}</p>
                <div className="pt-2">
                  <Link
                    to={currentRole.ctaLink}
                    className="h-11 px-5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white text-sm font-semibold inline-flex items-center gap-2 transition shadow-sm"
                  >
                    <span>{currentRole.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200/80 space-y-3">
                <div className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider mb-1">
                  Key Features
                </div>
                {currentRole.highlights.map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 7. COMPANY SNAPSHOT & ACADEMIC PARTNERSHIPS */}
      <section className="bg-gradient-to-br from-[#041221]/88 via-[#072740]/85 to-[#11394d]/88 backdrop-blur-md text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <motion.div
              className="space-y-5"
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
            >
              <span className="text-xs font-semibold text-[#e0a648] uppercase tracking-wider bg-white/10 px-3 py-1 rounded-full border border-white/15 inline-block">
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
                  className="h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-md"
                >
                  Explore Training
                </Link>
                <Link
                  to="/mous"
                  className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm inline-flex items-center justify-center transition border border-white/20"
                >
                  College MOUs
                </Link>
              </div>
            </motion.div>

            <motion.div
              className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-[#C68A2B]/40"
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 mb-5">
                <div>
                  <h3 className="font-bold text-[#0a3d62] text-lg">Company Details</h3>
                  <span className="text-xs text-slate-500">Registered Office &amp; Operations</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                  Verified Entity
                </span>
              </div>

              <div className="space-y-3.5 text-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Company Name</span>
                  <span className="font-bold text-[#0a3d62] sm:text-right">DIGIFOX NEO TECHNOLOGIES</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Focus Areas</span>
                  <span className="font-semibold text-[#0a3d62] sm:text-right">Software, Growth &amp; Training</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">UDYAM Registration</span>
                  <span className="font-semibold font-mono text-slate-900 sm:text-right">UDYAM-KR-03-0189421</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1 py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Office Address</span>
                  <span className="font-semibold text-slate-900 sm:text-right">Sreemitra Heights, Block 1, RRV Puram, 530029</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 pt-1">
                  <span className="text-slate-500 font-medium">College Oversight</span>
                  <Link to="/evaluator/dashboard" className="text-[#3c6382] font-semibold hover:underline inline-flex items-center gap-1">
                    <span>Evaluator Console</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section className="py-16 sm:py-20 bg-white/92 backdrop-blur-md border-t border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2.5 mb-10">
            <span className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider bg-[#1F4E5F]/10 px-3.5 py-1 rounded-full inline-block">
              Common Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62]">
              Frequently Asked Questions
            </h2>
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
                    className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#0a3d62]">{faq.q}</span>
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
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 pt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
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
      <section className="py-14 sm:py-16 bg-slate-50/92 backdrop-blur-md border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62]">
            Ready to start a project or join a cohort?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Reach out for client software delivery, set up a college partnership, or apply for our next engineering cohort.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/mous"
              className="h-11 px-5 rounded-xl bg-[#1F4E5F] hover:bg-[#163743] text-white font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
            >
              Partner With Us
            </Link>
            <Link
              to="/register"
              className="h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
            >
              Apply Now
            </Link>
            <button
              type="button"
              onClick={() => {
                setEnquiryService(services[0]?.title || '');
                setEnquiryOpen(true);
              }}
              className="h-11 px-5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold text-sm inline-flex items-center justify-center transition"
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
