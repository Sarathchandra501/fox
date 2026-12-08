import React, { useState, useEffect } from 'react';
import {
  Code2,
  TrendingUp,
  Search,
  Share2,
  Palette,
  Workflow,
  CheckCircle2,
  ShieldCheck,
  Server,
  Layers,
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import api from '../../services/api';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import Reveal3DSection from '../../components/common/Reveal3DSection';

const DEFAULT_SERVICES = [
  {
    id: 'web-software-dev',
    title: 'Website & Software Development',
    category: 'Software Engineering',
    tagline: 'Full-lifecycle enterprise software architecture, custom SaaS platforms, and secure APIs.',
    technologies: ['React', 'Spring Boot', 'Node.js', 'MySQL', 'Docker', 'AWS'],
    features: [
      'Custom enterprise web portals & responsive web applications',
      'RESTful microservices with Spring Boot & Java 17+',
      'Database modeling, ORM tuning & high-concurrency caching',
      'Stateless JWT authentication & OWASP Top 10 security standards',
      'Cloud-native deployment, CI/CD pipelines & Docker containerization'
    ]
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing & Growth Campaigns',
    category: 'Digital Growth',
    tagline: 'ROI-driven performance marketing campaigns, conversion rate optimization, and multichannel reach.',
    technologies: ['Google Ads', 'Meta Business Suite', 'LinkedIn Ads', 'HubSpot CRM', 'Google Analytics 4'],
    features: [
      'Data-driven B2B & B2C acquisition strategies',
      'Pay-Per-Click (PPC) bid management & continuous A/B testing',
      'Omnichannel attribution modeling and CAC reduction',
      'Marketing automation, email sequences & drip nurturing',
      'Weekly transparent executive reporting and KPI audits'
    ]
  },
  {
    id: 'seo-visibility',
    title: 'SEO & Online Visibility Engineering',
    category: 'Search Engineering',
    tagline: 'Technical SEO audits, semantic keywords, page speed performance, and organic domination.',
    technologies: ['Ahrefs', 'Semrush', 'Google Search Console', 'Schema.org', 'Lighthouse'],
    features: [
      'Deep technical crawl diagnostics and indexation troubleshooting',
      'Core Web Vitals optimization for sub-second rendering',
      'Entity-based SEO and structured data schema markup',
      'High-authority organic backlink acquisition strategies',
      'Keyword intent mapping and competitive gap analysis'
    ]
  },
  {
    id: 'social-media',
    title: 'Social Media Management & Reputation',
    category: 'Brand Presence',
    tagline: 'Strategic content planning, community moderation, and enterprise corporate brand narrative.',
    technologies: ['Hootsuite', 'Buffer', 'Figma', 'Canva Enterprise', 'Sprout Social'],
    features: [
      'Comprehensive corporate social strategy across LinkedIn, X, and Meta',
      'Thought leadership content creation for C-suite executives',
      'Community engagement, real-time query moderation & sentiment tracking',
      'Crisis communication blueprints and brand protection',
      'High-engagement visual collateral and video shorts'
    ]
  },
  {
    id: 'branding-identity',
    title: 'Branding, UI/UX & Corporate Identity',
    category: 'Creative Direction',
    tagline: 'End-to-end design language systems, logo identities, brand guidelines, and design thinking workshops.',
    technologies: ['Figma', 'Adobe Creative Cloud', 'Tailwind CSS', 'Design Tokens'],
    features: [
      'Design System architecture and reusable component libraries',
      'Human-centered UI/UX design with WCAG 2.1 AA accessibility compliance',
      'Corporate typography, color theory, and vector logo design',
      'User journey wireframing, high-fidelity prototypes & usability testing',
      'Comprehensive corporate brand governance manuals'
    ]
  },
  {
    id: 'automation-integration',
    title: 'Automation & Enterprise Integration',
    category: 'Process Optimization',
    tagline: 'Workflow automation, ERP/CRM cross-platform integrations, and AI workflow accelerators.',
    technologies: ['Python', 'Apache Kafka', 'REST Webhooks', 'Docker', 'Zapier Enterprise'],
    features: [
      'Custom ETL data pipelines and legacy system bridging',
      'Robotic Process Automation (RPA) for repetitive administrative duties',
      'Webhook event dispatchers and real-time streaming architectures',
      'Internal developer tooling and automated QA testing harnesses',
      'Zero-data-loss synchronization between cloud databases and CRM'
    ]
  }
];

const ServicesPage = () => {
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedService, setSelectedService] = useState('');

  useEffect(() => {
    api.get('/company/services')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setServices(res.data.data);
        }
      })
      .catch(() => {
        // Keep default corporate services
      });
  }, []);

  const openEnquiry = (serviceTitle) => {
    setSelectedService(serviceTitle);
    setEnquiryOpen(true);
  };

  const getServiceIcon = (id) => {
    switch (id) {
      case 'web-software-dev': return <Code2 className="w-8 h-8 text-[#C68A2B]" />;
      case 'digital-marketing': return <TrendingUp className="w-8 h-8 text-[#C68A2B]" />;
      case 'seo-visibility': return <Search className="w-8 h-8 text-[#C68A2B]" />;
      case 'social-media': return <Share2 className="w-8 h-8 text-[#C68A2B]" />;
      case 'branding-identity': return <Palette className="w-8 h-8 text-[#C68A2B]" />;
      case 'automation-integration': return <Workflow className="w-8 h-8 text-[#C68A2B]" />;
      default: return <Server className="w-8 h-8 text-[#C68A2B]" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/84 backdrop-blur-md py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/30 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Corporate Legitimacy &amp; Technical Capabilities
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            Our Services
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            DIGIFOX NEO TECHNOLOGIES delivers high-impact commercial solutions across software engineering, digital marketing, SEO, branding, and automation.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => openEnquiry(services[0]?.title || '')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-sm tracking-wide transition shadow-md"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Services Detailed Grid */}
        <div className="space-y-10">
          {services.map((service) => (
            <Reveal3DSection key={service.id}>
            <div
              id={service.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-md hover:shadow-xl transition-all p-6 sm:p-8 lg:p-10 scroll-mt-28"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                {/* Left 5 cols: Service Header & Tech */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-[#0a3d62] flex items-center justify-center shadow shrink-0">
                      {getServiceIcon(service.id)}
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-[#C68A2B] uppercase tracking-wider block">
                        {service.category || 'Our Services'}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-bold text-[#0a3d62]">
                        {service.title}
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {service.tagline}
                  </p>

                  <div className="pt-2">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                      Core Technology Stack
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {service.technologies?.map((tech, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded bg-[#0a3d62]/5 border border-[#3c6382]/20 text-xs font-semibold text-[#0a3d62]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right 7 cols: Features & Enquire Now CTA */}
                <div className="lg:col-span-7 bg-slate-50/80 rounded-xl p-6 border border-slate-200/80 space-y-4">
                  <h4 className="text-xs font-bold text-[#1F4E5F] uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#C68A2B]" /> Production Capabilities &amp; Standards
                  </h4>

                  <ul className="space-y-2.5">
                    {service.features?.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-500">
                      Training Track: <strong className="text-slate-800">{service.category}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEnquiry(service.title)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a3d62] hover:bg-[#1F4E5F] text-white text-xs font-bold transition shadow-sm"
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