import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Layers,
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DEFAULT_SERVICES, getServiceIcon } from '../../data/catalogData';
import { SERVICE_DETAILS } from '../../data/serviceDetails';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const ServicesPage = () => {
  const { slug } = useParams();
  const [services] = useState(DEFAULT_SERVICES);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const [selectedPrompt, setSelectedPrompt] = useState('');

  useEffect(() => {
    if (!slug) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(slug);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
    return () => clearTimeout(timer);
  }, [slug]);

  const openEnquiry = (serviceTitle, promptText = '') => {
    setSelectedService(serviceTitle);
    setSelectedPrompt(promptText);
    setEnquiryOpen(true);
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100">

      {/* 1. TRANSPARENT 3D HERO OVERLAY */}
      <section className="relative bg-transparent text-white pt-10 sm:pt-14 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="text-center max-w-3xl mx-auto space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#e0a648] text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#C68A2B]" />
              <span>Our Services</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold font-heading tracking-tight leading-tight drop-shadow-sm">
              Software Development &amp; Digital Services
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl mx-auto">
              We build custom applications, connect business systems and automate routine work. Our marketing and design services help businesses reach customers through search, advertising and social media.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openEnquiry(services[0]?.title || '')}
                className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-lg active:scale-[0.98]"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Enquire Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Translucent Quick-Jump Service Anchor Strip */}
            <div className="pt-5 flex flex-wrap items-center justify-center gap-2">
              {services.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="min-h-[2.25rem] py-1.5 px-3.5 rounded-lg bg-[#071c30]/75 backdrop-blur-md border border-white/[0.08] hover:border-[#C68A2B]/45 hover:bg-[#0a2742]/85 text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 shadow-sm transition max-w-full text-left"
                >
                  <span className="font-mono text-[#e0a648] shrink-0">{s.number}</span>
                  <span className="break-words">{s.title}</span>
                </a>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. SERVICES DETAILED SHOWCASE */}
      <section className="bg-[#041323]/65 backdrop-blur-[2px] py-12 sm:py-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {services.map((service) => {
            const details = SERVICE_DETAILS[service.id];
            return (
            <Reveal3DSection key={service.id}>
              <DepthSurface3D
                tiltStrength={2}
                spotlightColor="rgba(255, 255, 255, 0.04)"
                className={`bg-[#071c30]/95 backdrop-blur-md rounded-2xl border border-white/10 border-t-2 ${
                  service.number === '01' || service.number === '03' || service.number === '05'
                    ? 'border-t-[#C68A2B]/80'
                    : 'border-t-[#38bdf8]/70'
                } hover:border-[#C68A2B]/50 shadow-xl shadow-black/35 transition-colors p-5 sm:p-8 scroll-mt-24 overflow-hidden`}
              >
                <div id={service.id} className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">

                  {/* Left 5 cols: Identity, Description & Stack */}
                  <div className="lg:col-span-5 space-y-4 min-w-0">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shadow-sm shrink-0">
                        {getServiceIcon(service.id, 'w-7 h-7')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider block break-words">
                          {service.number ? `${service.number} · ` : ''}{service.category || 'Services'}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-white break-words">
                          {service.number ? `${service.number}. ` : ''}{service.title}
                        </h2>
                      </div>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {service.tagline}
                    </p>

                    <div className="pt-1 space-y-2.5">
                      <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                        {service.techLabel || 'Technologies'}
                      </h3>
                      {service.technologiesSummary && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {service.technologiesSummary}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {service.technologies?.map((tech, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-slate-200"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right 7 cols: Key/Core Services & Action */}
                  <div className="lg:col-span-7 bg-[#041221]/90 rounded-xl p-5 sm:p-6 border border-white/10 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#C68A2B]" />
                      <span>{service.featureHeading || 'Key Services'}</span>
                    </h3>

                    <ul className="space-y-2.5">
                      {service.features?.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-slate-400">
                        Category: <strong className="text-slate-200">{service.category}</strong>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/services/${service.id}/deliverables`}
                          className="h-10 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                        >
                          <span>View Deliverables</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#e0a648]" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEnquiry(service.title, details?.inquiryPrompt || '')}
                          className="btn-sheen h-10 px-5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 transition shadow-sm"
                        >
                          <span>Enquire Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </DepthSurface3D>
            </Reveal3DSection>
            );
          })}
        </div>
      </section>

      {/* 3. TRANSLUCENT CONSULTATION CTA BAND */}
      <section className="bg-[#041221]/85 text-white py-14 sm:py-18 border-t border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-gradient-to-r from-[#071c30] via-[#0b2742] to-[#071c30] border border-[#C68A2B]/35 p-8 sm:p-12 text-center space-y-5 shadow-2xl shadow-black/40">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading">
              Need a tailored software, SEO, or automation scope?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
              Share your project requirements and our engineering team will review the scope and respond promptly.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openEnquiry(services[0]?.title || '')}
                className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
              >
                <span>Enquire Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/mous"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] text-white border border-slate-500/45 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                College Partnerships
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialService={selectedService}
        helperPrompt={selectedPrompt}
        servicesList={services}
      />
    </div>
  );
};

export default ServicesPage;
