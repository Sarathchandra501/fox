import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Layers,
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { DEFAULT_SERVICES, getServiceIcon } from '../../data/catalogData';

const ServicesPage = () => {
  const [services] = useState(DEFAULT_SERVICES);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedService, setSelectedService] = useState('');

  const openEnquiry = (serviceTitle) => {
    setSelectedService(serviceTitle);
    setEnquiryOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/20 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Our Services
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            SOFTWARE, TECHNOLOGY AND DIGITAL SERVICES
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Development and digital services to fulfill the technological and operational needs of business clients. Services provided include all aspects of digital presence, application development and process integration.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => openEnquiry(services[0]?.title || '')}
              className="h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Services Detailed Grid */}
        <div className="space-y-8">
          {services.map((service) => (
            <Reveal3DSection key={service.id}>
              <div
                id={service.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all p-5 sm:p-8 scroll-mt-24"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">

                  {/* Left 5 cols: Service Header & Tech/Tools/Platforms */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-[#0a3d62] flex items-center justify-center shadow shrink-0">
                        {getServiceIcon(service.id, 'w-7 h-7')}
                      </div>
                      <div>
                        <span className="text-xs font-mono font-semibold text-[#C68A2B] uppercase tracking-wider block">
                          {service.number ? `${service.number} • ` : ''}{service.category || 'Services'}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-[#0a3d62]">
                          {service.number ? `${service.number}. ` : ''}{service.title}
                        </h2>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.tagline}
                    </p>

                    <div className="pt-1 space-y-2">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        {service.techLabel || 'Technologies'}
                      </h4>
                      {service.technologiesSummary && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {service.technologiesSummary}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {service.technologies?.map((tech, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md bg-[#0a3d62]/5 border border-[#3c6382]/20 text-xs font-medium text-[#0a3d62]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right 7 cols: Key/Core Services & Enquire Now CTA */}
                  <div className="lg:col-span-7 bg-slate-50/80 rounded-xl p-5 sm:p-6 border border-slate-200/80 space-y-4">
                    <h4 className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#C68A2B]" /> {service.featureHeading || 'Key Services'}
                    </h4>

                    <ul className="space-y-2.5">
                      {service.features?.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        Category: <strong className="text-slate-800">{service.category}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEnquiry(service.title)}
                        className="h-10 px-5 rounded-lg bg-[#0a3d62] hover:bg-[#1F4E5F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
                      >
                        <span>Enquire Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            </Reveal3DSection>
          ))}
        </div>

      </div>

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialService={selectedService}
        servicesList={services}
      />
    </div>
  );
};

export default ServicesPage;
