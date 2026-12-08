import React from 'react';
import {
  Code2,
  TrendingUp,
  Search,
  Share2,
  Palette,
  Workflow,
  Layers
} from 'lucide-react';

export const DEFAULT_SERVICES = [
  {
    id: 'web-software-dev',
    title: 'Website & Software Development',
    category: 'Engineering',
    tagline: 'Custom web platforms, internal portals, and cloud backends engineered to hold up under daily traffic.',
    technologies: ['React', 'Spring Boot', 'Node.js', 'MySQL', 'Docker', 'AWS'],
    features: [
      'Fast, responsive websites and custom SaaS dashboards',
      'Clean REST APIs built with Java Spring Boot and Node.js',
      'Database design, caching, and performance tuning',
      'Role-based access control and reliable cloud hosting'
    ]
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing & Growth',
    category: 'Growth',
    tagline: 'Search and social ad campaigns structured around real customer inquiries—not vanity clicks.',
    technologies: ['Google Ads', 'Meta Business Suite', 'LinkedIn Ads', 'HubSpot CRM', 'Analytics 4'],
    features: [
      'Targeted B2B and local lead-generation campaigns',
      'Ongoing bid tuning, landing page alignment, and A/B tests',
      'Email nurturing sequences and CRM tracking',
      'Straightforward weekly reports on leads and ad spend'
    ]
  },
  {
    id: 'seo-visibility',
    title: 'SEO & Search Visibility',
    category: 'Search',
    tagline: 'Clean site architecture, faster page loads, and technical SEO that brings steady organic traffic.',
    technologies: ['Ahrefs', 'Semrush', 'Search Console', 'Schema.org', 'Core Web Vitals'],
    features: [
      'Crawl error fixes, clean URLs, and indexing checks',
      'Page speed and Core Web Vitals optimization',
      'Schema markup and search-intent content structure',
      'Local search and organic visibility improvements'
    ]
  },
  {
    id: 'social-media',
    title: 'Social Media Management',
    category: 'Brand Presence',
    tagline: 'Consistent company updates and clear positioning across LinkedIn, Instagram, and X.',
    technologies: ['LinkedIn', 'Instagram', 'Buffer', 'Figma', 'Canva'],
    features: [
      'Structured monthly calendars aligned to product launches',
      'Clear founder voice and company storytelling',
      'Active comment replies and audience engagement',
      'Short-form graphics and promotional reels'
    ]
  },
  {
    id: 'branding-identity',
    title: 'Branding & UI/UX Design',
    category: 'Design',
    tagline: 'Clean visual identities and straightforward interfaces built for real users on desktop and mobile.',
    technologies: ['Figma', 'Tailwind CSS', 'Adobe Creative Cloud', 'WCAG 2.1'],
    features: [
      'Consistent UI component kits and reusable design tokens',
      'Mobile-first user flows tested for clarity and accessibility',
      'Logos, typography systems, and practical brand manuals',
      'Usability reviews for existing websites and apps'
    ]
  },
  {
    id: 'automation-integration',
    title: 'Automation & Integrations',
    category: 'Automation',
    tagline: 'Connect your website, CRM, and WhatsApp workflows so routine operations run without manual copy-paste.',
    technologies: ['Python', 'REST Webhooks', 'Docker', 'Apache Kafka'],
    features: [
      'Two-way data sync between forms, databases, and CRMs',
      'WhatsApp Business alerts, bookings, and billing hooks',
      'Resilient webhook pipelines with clear failure alerts',
      'Internal tooling and automated QA checks'
    ]
  }
];

export const DEFAULT_COURSES = [
  {
    id: 1,
    title: 'Enterprise Full Stack Java & Cloud Development',
    technology: 'Java / Spring Boot / React',
    duration: '16 Weeks',
    level: 'Intermediate',
    description: 'Build production Java backends with Spring Boot, Spring Security, JWT auth, React interfaces, and Docker cloud deployments.',
    curriculumCode: 'DFX-CSE-INT-2026-01',
    isActive: true,
    interconnections: {
      prerequisites: [{ id: 3, title: 'Modern Web Engineering & React Ecosystem', curriculumCode: 'DFX-CSE-INT-2026-03' }],
      nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
      linkedService: { id: 'web-software-dev', title: 'Website & Software Development' }
    }
  },
  {
    id: 2,
    title: 'Python Development & Applied AI/ML',
    technology: 'Python / Django / TensorFlow',
    duration: '12 Weeks',
    level: 'Intermediate',
    description: 'Work directly with Python APIs, structured data pipelines, machine learning models, and practical LLM integrations.',
    curriculumCode: 'DFX-CSE-INT-2026-02',
    isActive: true,
    interconnections: {
      prerequisites: [],
      nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
      linkedService: { id: 'automation-integration', title: 'Automation & Integrations' }
    }
  },
  {
    id: 3,
    title: 'Modern Web Engineering & React Ecosystem',
    technology: 'React.js / Node.js / Tailwind CSS',
    duration: '12 Weeks',
    level: 'Foundation',
    description: 'Build fast, accessible web apps with React 18, TypeScript, Next.js, Tailwind CSS, and clean API state management.',
    curriculumCode: 'DFX-CSE-INT-2026-03',
    isActive: true,
    interconnections: {
      prerequisites: [],
      nextTracks: [{ id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' }],
      linkedService: { id: 'branding-identity', title: 'Branding & UI/UX Design' }
    }
  },
  {
    id: 4,
    title: 'Enterprise Automation & Cloud DevOps',
    technology: 'Docker / Kubernetes / Jenkins / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    description: 'Learn Linux systems, multi-stage Docker containers, automated CI/CD pipelines, Terraform, and Kubernetes deployments.',
    curriculumCode: 'DFX-CSE-INT-2026-04',
    isActive: true,
    interconnections: {
      prerequisites: [
        { id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' },
        { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' }
      ],
      nextTracks: [],
      linkedService: { id: 'automation-integration', title: 'Automation & Integrations' }
    }
  },
  {
    id: 5,
    title: 'Forward Deployed Engineering & Applied AI',
    technology: 'Python / FastAPI / React / LangGraph / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    description: 'Ship real client solutions combining full-stack engineering, RAG and agentic AI workflows, enterprise APIs, and cloud observability.',
    curriculumCode: 'DFX-CSE-INT-2026-05',
    isActive: true,
    interconnections: {
      prerequisites: [
        { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' },
        { id: 3, title: 'Modern Web Engineering & React Ecosystem', curriculumCode: 'DFX-CSE-INT-2026-03' }
      ],
      nextTracks: [],
      linkedService: { id: 'automation-integration', title: 'Automation & Integrations' }
    }
  }
];

export function dedupeCourses(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter((item) => {
    if (!item) return false;
    const key = String(item.curriculumCode || item.id || item.title || '').toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getServiceIcon(id, sizeClass = 'w-6 h-6') {
  const cls = `${sizeClass} text-[#C68A2B]`;
  switch (id) {
    case 'web-software-dev':
      return <Code2 className={cls} />;
    case 'digital-marketing':
      return <TrendingUp className={cls} />;
    case 'seo-visibility':
      return <Search className={cls} />;
    case 'social-media':
      return <Share2 className={cls} />;
    case 'branding-identity':
      return <Palette className={cls} />;
    case 'automation-integration':
      return <Workflow className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}
