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
    number: '01',
    title: 'Web & Software Development',
    category: 'Software Development',
    tagline: 'Responsive websites, web applications and backend systems built for maintainability, security and operational reliability.',
    featureHeading: 'Key Services',
    features: [
      'Corporate websites, marketing pages and responsive web portals',
      'Frontend and backend application engineering with role-based access',
      'Relational database design, REST API development and API integration',
      'Custom software development covering administrative dashboards, customer portals, booking systems and workflow integrations'
    ],
    techLabel: 'Technologies',
    technologiesSummary: 'React.js, Java, Spring Boot, Python, Node.js, MySQL and cloud platforms.',
    technologies: ['React.js', 'Java', 'Spring Boot', 'Python', 'Node.js', 'MySQL', 'Cloud Platforms']
  },
  {
    id: 'digital-marketing',
    number: '02',
    title: 'Digital Marketing',
    category: 'Digital Solutions',
    tagline: 'Planned digital marketing campaigns across search and social platforms, supported by audience targeting and conversion analytics.',
    featureHeading: 'Key Services',
    features: [
      'Search, display and social media ad campaigns with landing-page alignment',
      'Campaign strategy, budget pacing and audience segmentation',
      'Conversion tracking, funnel measurement and A/B creative testing',
      'Periodic campaign analytics dashboards and ROI reporting'
    ],
    techLabel: 'Platforms',
    technologiesSummary: 'Google Ads, Meta Ads, LinkedIn and Google Analytics.',
    technologies: ['Google Ads', 'Meta Ads', 'LinkedIn', 'Google Analytics']
  },
  {
    id: 'seo-visibility',
    number: '03',
    title: 'SEO & Search Visibility',
    category: 'Search Visibility',
    tagline: 'Technical SEO, content strategy and search performance analysis to improve organic discoverability and inbound traffic.',
    featureHeading: 'Key Services',
    features: [
      'Technical SEO audits covering crawlability, indexing, canonicals and Core Web Vitals',
      'On-page optimisation, structured data (JSON-LD) and internal linking',
      'Keyword research, service-page mapping and content briefs',
      'Search Console monitoring, rank tracking and organic traffic reporting'
    ],
    techLabel: 'Tools',
    technologiesSummary: 'Google Search Console, Ahrefs and Semrush.',
    technologies: ['Google Search Console', 'Ahrefs', 'Semrush']
  },
  {
    id: 'social-media',
    number: '04',
    title: 'Social Media Management',
    category: 'Digital Solutions',
    tagline: 'Strategic social media channel management covering content planning, brand communication, publishing and performance reporting.',
    featureHeading: 'Core Services',
    features: [
      'Channel strategy, editorial calendars and campaign planning',
      'Post copy, visual creatives and scheduled publishing across platforms',
      'Community moderation, direct-message routing and brand consistency',
      'Monthly reach, engagement and audience-growth reporting'
    ],
    techLabel: 'Platforms',
    technologiesSummary: 'Instagram, Facebook, LinkedIn and others.',
    technologies: ['Instagram', 'Facebook', 'LinkedIn']
  },
  {
    id: 'branding-identity',
    number: '05',
    title: 'Branding & Graphic Design',
    category: 'Graphic Design',
    tagline: 'Cohesive visual identities, branding systems, digital interfaces and collateral that keep communication consistent across channels.',
    featureHeading: 'Core Services',
    features: [
      'Brand identity systems, logo suites and typography palettes',
      'Design systems, component libraries and brand-usage guidelines',
      'Website and application UI wireframes and interactive Figma prototypes',
      'Presentation decks, social templates and digital campaign graphics'
    ],
    techLabel: 'Tools',
    technologiesSummary: 'Figma and Adobe Creative Cloud.',
    technologies: ['Figma', 'Adobe Creative Cloud']
  },
  {
    id: 'automation-integration',
    number: '06',
    title: 'Business Automation & Integration',
    category: 'Automation',
    tagline: 'Automated workflows and API integrations that connect business applications and reduce repetitive administrative work.',
    featureHeading: 'Core Services',
    features: [
      'REST API development, webhooks and middleware orchestration',
      'Automated approvals, notifications, reporting and lead-routing workflows',
      'Third-party integrations with CRMs, email services, spreadsheets and cloud tools',
      'Scheduled data synchronisation, validation pipelines and error logging'
    ],
    techLabel: 'Technologies',
    technologiesSummary: 'Python, REST APIs, Apache Kafka, Docker and automation platforms.',
    technologies: ['Python', 'REST APIs', 'Apache Kafka', 'Docker', 'Automation Platforms']
  }
];

export const DEFAULT_COURSES = [
  {
    id: 1,
    slug: 'enterprise-full-stack-java-cloud',
    title: 'Enterprise Full Stack Java & Cloud Development',
    technology: 'Java / Spring Boot / React',
    duration: '16 Weeks',
    level: 'Intermediate',
    description: 'Enterprise Java, Spring Boot, relational databases, RESTful services and modern frontend engineering with security and cloud practices.',
    curriculumCode: 'DFX-CSE-INT-2026-01',
    isActive: true,
    interconnections: {
      prerequisites: [{ id: 3, title: 'MERN Stack & Modern Web Engineering', curriculumCode: 'DFX-CSE-INT-2026-03' }],
      nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
      linkedService: { id: 'web-software-dev', title: 'Web & Software Development' }
    }
  },
  {
    id: 2,
    slug: 'python-development-applied-ai-ml',
    title: 'Python Development & Applied AI/ML',
    technology: 'Python / Django / TensorFlow',
    duration: '12 Weeks',
    level: 'Intermediate',
    description: 'Python programming, data processing, machine learning and applied AI covering model evaluation and software integration.',
    curriculumCode: 'DFX-CSE-INT-2026-02',
    isActive: true,
    interconnections: {
      prerequisites: [],
      nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
      linkedService: { id: 'automation-integration', title: 'Business Automation & Integration' }
    }
  },
  {
    id: 3,
    slug: 'mern-stack-modern-web-engineering',
    title: 'MERN Stack & Modern Web Engineering',
    technology: 'React.js / Node.js / Tailwind CSS',
    duration: '12 Weeks',
    level: 'Foundation',
    description: 'Full-stack web applications using modern JavaScript, component-based frontends, backend services and database integration.',
    curriculumCode: 'DFX-CSE-INT-2026-03',
    isActive: true,
    interconnections: {
      prerequisites: [],
      nextTracks: [{ id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' }],
      linkedService: { id: 'branding-identity', title: 'Branding & Graphic Design' }
    }
  },
  {
    id: 4,
    slug: 'enterprise-automation-cloud-devops',
    title: 'Enterprise Automation & Cloud DevOps',
    technology: 'Docker / Kubernetes / Jenkins / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    description: 'Infrastructure management, cloud computing, containerisation, automated deployment pipelines and operational monitoring practices.',
    curriculumCode: 'DFX-CSE-INT-2026-04',
    isActive: true,
    interconnections: {
      prerequisites: [
        { id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' },
        { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' }
      ],
      nextTracks: [],
      linkedService: { id: 'automation-integration', title: 'Business Automation & Integration' }
    }
  },
  {
    id: 5,
    slug: 'forward-deployed-engineering-applied-ai',
    title: 'Forward Deployed Engineering & Applied AI',
    technology: 'Python / FastAPI / React / LangGraph / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    description: 'Translate business requirements into deployable solutions through full-stack engineering, applied AI and enterprise integrations.',
    curriculumCode: 'DFX-CSE-INT-2026-05',
    isActive: true,
    interconnections: {
      prerequisites: [
        { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' },
        { id: 3, title: 'MERN Stack & Modern Web Engineering', curriculumCode: 'DFX-CSE-INT-2026-03' }
      ],
      nextTracks: [],
      linkedService: { id: 'automation-integration', title: 'Business Automation & Integration' }
    }
  }
];

export function getServiceBySlug(slug) {
  if (!slug) return null;
  const clean = String(slug).trim().toLowerCase();
  return DEFAULT_SERVICES.find((s) => s.id.toLowerCase() === clean) || null;
}

export function getCourseBySlug(slug) {
  if (!slug) return null;
  const clean = String(slug).trim().toLowerCase();
  return DEFAULT_COURSES.find((c) => (c.slug || '').toLowerCase() === clean) || null;
}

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
