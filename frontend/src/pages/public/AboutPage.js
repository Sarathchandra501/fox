import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  Building2,
  MapPin,
  Mail,
  Phone,
  CheckCircle2,
  Code2,
  GraduationCap,
  Scale,
  Compass,
  Layers,
  MessageSquare
} from 'lucide-react';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import { DEFAULT_SERVICES } from '../../data/catalogData';

const COMMITMENTS = [
  {
    num: '01',
    title: 'Business-Oriented Engineering',
    desc: 'Technology decisions guided by operational requirements, implementation feasibility and long-term business objectives.'
  },
  {
    num: '02',
    title: 'Structured Project Governance',
    desc: 'Defined responsibilities, delivery milestones and review processes throughout every engagement.'
  },
  {
    num: '03',
    title: 'Maintainable Architecture',
    desc: 'Modular application design and documented development practices that support future enhancements.'
  },
  {
    num: '04',
    title: 'Quality & Reliability',
    desc: 'Systematic testing and validation aligned with functional and operational requirements.'
  },
  {
    num: '05',
    title: 'Transparent Communication',
    desc: 'Clear reporting of project progress, dependencies, technical considerations and delivery expectations.'
  },
  {
    num: '06',
    title: 'Professional Skill Development',
    desc: 'Technical education informed by practical software engineering methodologies and collaborative development practices.'
  }
];

const TRUST_FACTS = [
  { value: 'MSME', label: 'Registered Entity', sub: 'Visakhapatnam, Andhra Pradesh' },
  { value: 'PRIVACY', label: 'Data Protection', sub: 'Applicable Indian privacy laws' },
  { value: '72 hrs', label: 'Grievance Response Time', sub: 'Acknowledgment target; track updates in portal' },
  { value: '4 Roles', label: 'Role-Based Access', sub: 'Student · Faculty · Evaluator · Admin' }
];

const AboutPage = () => {
  const [enquiryOpen, setEnquiryOpen] = useState(false);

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
                <Building2 className="w-3.5 h-3.5 text-[#C68A2B]" />
                <span>About DIGIFOX NEO TECHNOLOGIES</span>
              </div>
              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Engineering Expertise.{' '}
                <span className="bg-gradient-to-r from-[#e0a648] via-[#f5d08a] to-[#C68A2B] bg-clip-text text-transparent">
                  Business-Focused Solutions.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                DIGIFOX NEO TECHNOLOGIES is an information technology and digital services company specializing in software engineering, application development, business automation and professional technical education.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 shadow-lg transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Contact Our Team</span>
              </button>
              <Link
                to="/portfolio"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition"
              >
                <Layers className="w-3.5 h-3.5 text-[#e0a648]" />
                <span>View Portfolio</span>
              </Link>
            </div>
          </motion.div>

          {/* Verified Governance Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {TRUST_FACTS.map((fact) => (
              <div
                key={fact.label}
                className="rounded-xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#C68A2B]/70 p-4 sm:p-5 shadow-lg shadow-black/25"
              >
                <div className="font-heading text-2xl sm:text-3xl font-extrabold text-[#e0a648] tracking-tight">
                  {fact.value}
                </div>
                <div className="text-xs font-bold text-white mt-1">{fact.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{fact.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="bg-[#041323]/60 backdrop-blur-[2px] border-t border-white/10 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Narrative + Corporate Profile */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 p-6 sm:p-8 space-y-4 shadow-2xl shadow-black/30">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#e0a648] uppercase tracking-wider">
                  <Compass className="w-4 h-4 text-[#C68A2B]" />
                  <span>Who We Are</span>
                </span>
                <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                  We work with businesses to understand their operational challenges and translate them into practical, maintainable technology solutions. Our engineering approach emphasizes architectural consistency, application security, system performance and long-term maintainability throughout the development lifecycle.
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Through our technical education division, we extend professional engineering practices into structured learning environments, providing students with practical exposure to software development methodologies, collaborative workflows and industry-relevant technologies.
                </p>
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                    Leadership &amp; Engineering
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-lg bg-[#041221]/75 border border-white/10 p-3">
                      <strong className="text-white block">Engineering</strong>
                      <span className="text-slate-300">Builds, integrates and tests applications.</span>
                    </div>
                    <div className="rounded-lg bg-[#041221]/75 border border-white/10 p-3">
                      <strong className="text-white block">Client coordination</strong>
                      <span className="text-slate-300">Confirms scope, coordinates reviews and shares delivery updates.</span>
                    </div>
                    <div className="rounded-lg bg-[#041221]/75 border border-white/10 p-3">
                      <strong className="text-white block">Technical education</strong>
                      <span className="text-slate-300">Plans programs, reviews assignments and tracks student progress.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Two Integrated Divisions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#C68A2B]/80 hover:border-[#C68A2B]/50 transition-colors p-5 space-y-3 shadow-lg shadow-black/25">
                  <div className="w-10 h-10 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 flex items-center justify-center">
                    <Code2 className="w-5 h-5 text-[#e0a648]" />
                  </div>
                  <h2 className="text-base font-bold text-white">Engineering &amp; Digital Services</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Custom web platforms, cloud APIs, workflow automation, SEO, digital growth, and visual branding built for reliable operations.
                  </p>
                  <Link to="/services" className="inline-flex items-center gap-1 text-xs font-bold text-[#e0a648] hover:underline">
                    <span>Explore Services</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#38bdf8]/70 hover:border-[#C68A2B]/50 transition-colors p-5 space-y-3 shadow-lg shadow-black/25">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5 text-sky-300" />
                  </div>
                  <h2 className="text-base font-bold text-white">Technical Education Division</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Structured engineering programs with daily Git reviews, attendance tracking, faculty oversight, and verifiable completion records.
                  </p>
                  <Link to="/internships" className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 hover:underline">
                    <span>Explore Training</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Registered Company Card */}
            <aside className="lg:col-span-5">
              <DepthSurface3D
                tiltStrength={2.5}
                spotlightColor="rgba(198,138,43,0.08)"
                className="rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#C68A2B]/80 p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/35"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#C68A2B]" />
                    <div>
                      <h2 className="text-sm font-bold text-white">Business Registration Details</h2>
                      <span className="text-[11px] text-slate-400">Registration Information</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 font-semibold text-[11px]">
                    Active
                  </span>
                </div>

                <dl className="space-y-3.5 text-xs">
                  <div className="flex justify-between gap-4 pb-2.5 border-b border-white/[0.07]">
                    <dt className="text-slate-400">Legal Entity</dt>
                    <dd className="font-bold text-white text-right">DIGIFOX NEO TECHNOLOGIES</dd>
                  </div>
                  <div className="flex justify-between gap-4 pb-2.5 border-b border-white/[0.07]">
                    <dt className="text-slate-400">UDYAM Registration</dt>
                    <dd className="font-mono font-bold text-[#e0a648] text-right">UDYAM-AP-10-0153227</dd>
                  </div>
                  <div className="flex justify-between gap-4 pb-2.5 border-b border-white/[0.07]">
                    <dt className="text-slate-400">Core Domains</dt>
                    <dd className="text-slate-200 font-medium text-right">IT Services &amp; Technical Education</dd>
                  </div>
                  <div className="flex items-start gap-2.5 pt-1 text-slate-300">
                    <MapPin className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam, Andhra Pradesh 530029, India
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-300">
                    <Phone className="w-4 h-4 text-[#C68A2B] shrink-0" />
                    <span>
                      <a href="tel:+917780376984" className="hover:text-[#e0a648] transition">+91 7780376984</a>
                      {' / '}
                      <a href="tel:+918919254335" className="hover:text-[#e0a648] transition">+91 8919254335</a>
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-slate-300">
                    <Mail className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <a href="mailto:himaswaroop@digifoxneotech.online" className="hover:text-[#e0a648] whitespace-nowrap text-[11px] sm:text-xs transition">himaswaroop@digifoxneotech.online</a>
                      <a href="mailto:sarath@digifoxneotech.online" className="hover:text-[#e0a648] whitespace-nowrap text-[11px] sm:text-xs transition">sarath@digifoxneotech.online</a>
                    </div>
                  </div>
                </dl>

                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2 text-[11px]">
                  <Link to="/privacy" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300">
                    <Scale className="w-3 h-3" /> Privacy Policy
                  </Link>
                  <Link to="/terms" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300">
                    Terms of Service
                  </Link>
                  <Link to="/mous" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[#e0a648]">
                    College MOUs
                  </Link>
                </div>
              </DepthSurface3D>
            </aside>
          </div>

          {/* 6 Engineering Commitments */}
          <div className="space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider">
                Why Choose DIGIFOX
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
                Engineering Standards and Delivery Practices
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Our approach combines technical expertise, structured delivery practices and transparent communication to support dependable technology implementation and professional development.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {COMMITMENTS.map((item) => (
                <div
                  key={item.num}
                  className="rounded-2xl bg-[#071c30]/85 border border-white/10 hover:border-[#C68A2B]/40 transition-colors p-5 sm:p-6 space-y-2.5"
                >
                  <div className="flex items-center gap-2 text-[#e0a648] font-mono text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-[#C68A2B] shrink-0" />
                    <span>{item.num}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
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

export default AboutPage;
