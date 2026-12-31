import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Headphones,
  Layers,
  CheckCircle2
} from 'lucide-react';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import { DEFAULT_SERVICES, getServiceBySlug, getServiceIcon } from '../../data/catalogData';
import { SERVICE_DETAILS, COMMON_SCOPE_STATEMENT } from '../../data/serviceDetails';
import { MOTION_EASE } from '../../components/common/MotionPrimitives';
import NotFoundPage from './NotFoundPage';

const ServiceDeliverablesPage = () => {
  const { slug } = useParams();
  const service = getServiceBySlug(slug);
  const details = service ? SERVICE_DETAILS[service.id] : null;
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  if (!service || !details) {
    return <NotFoundPage code="404" />;
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      <section className="relative bg-transparent text-white pt-8 sm:pt-12 pb-10 sm:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Link
            to={`/services#${service.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#e0a648] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Services</span>
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: MOTION_EASE }}
            className="flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#071c30]/85 border border-white/10 flex items-center justify-center shrink-0">
              {getServiceIcon(service.id, 'w-7 h-7')}
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-semibold text-[#e0a648] uppercase tracking-wider block">
                Service {service.number} · {service.category} · Deliverables
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold font-heading tracking-tight text-white">
                {service.title}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {service.tagline}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="bg-[#041323]/55 backdrop-blur-[2px] border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* What You Receive */}
          <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 p-5 sm:p-8 space-y-5 shadow-xl shadow-black/35">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                <Layers className="w-4 h-4 text-[#C68A2B]" />
                <span>Scope &amp; Deliverables</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">What You Receive</h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                {details.receiveIntro}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#041221]/90">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody className="divide-y divide-white/[0.06]">
                  {details.deliverables.map((row) => (
                    <tr key={row.item}>
                      <th scope="row" className="py-3.5 px-4 font-semibold text-[#f0d090] whitespace-nowrap align-top w-52">
                        {row.item}
                      </th>
                      <td className="py-3.5 px-4 text-slate-200 leading-relaxed">
                        {row.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {COMMON_SCOPE_STATEMENT}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-[#e0a648] leading-relaxed">
                {details.clarification}
              </p>
            </div>
          </div>

          {/* Core Capabilities Recap */}
          {Array.isArray(service.features) && service.features.length > 0 && (
            <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 p-5 sm:p-7 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                {service.featureHeading || 'Key Services'}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {service.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Two Equal-Width Ownership & Support Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#38bdf8]/60 p-6 space-y-2.5 flex flex-col">
              <div className="flex items-center gap-2">
                <ShieldCheck aria-hidden="true" className="w-4 h-4 text-[#38bdf8] shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-white">{details.ownershipCard.title}</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {details.ownershipCard.body}
              </p>
            </div>

            <div className="rounded-2xl bg-[#071c30]/95 border border-white/10 border-t-2 border-t-[#C68A2B]/80 p-6 space-y-2.5 flex flex-col">
              <div className="flex items-center gap-2">
                <Headphones aria-hidden="true" className="w-4 h-4 text-[#e0a648] shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-white">{details.supportCard.title}</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {details.supportCard.body}
              </p>
            </div>
          </div>

          {/* Service-Specific Inquiry Prompt */}
          <div className="rounded-2xl bg-[#041221]/85 border border-[#C68A2B]/35 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-base sm:text-lg font-bold text-white">{details.inquiryHeading}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {details.inquiryPrompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition shadow-sm shrink-0"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialService={service.title}
        helperPrompt={details.inquiryPrompt}
        servicesList={DEFAULT_SERVICES}
      />
    </div>
  );
};

export default ServiceDeliverablesPage;
