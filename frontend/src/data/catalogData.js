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
    title: 'WEB & SOFTWARE DEVELOPMENT',
    category: 'Software Development',
    tagline: 'Development of responsive websites, web applications and software solutions, focusing on functionality, performance and maintenance.',
    featureHeading: 'Key Services',
    features: [
      'Development of corporate and business websites',
      'Development of frontend and backend applications',
      "Development of databases and integration of API's",
      'Customized software development'
    ],
    techLabel: 'Technologies',
    technologiesSummary: 'React.js, Java, Spring Boot, Python, Node.js, MySQL and cloud platforms.',
    technologies: ['React.js', 'Java', 'Spring Boot', 'Python', 'Node.js', 'MySQL', 'Cloud Platforms']
  },
  {
    id: 'digital-marketing',
    number: '02',
    title: 'DIGITAL MARKETING',
    category: 'Digital Solutions',
    tagline: 'Implementation of digital marketing campaigns to increase online visibility, engagement and performance.',
    featureHeading: 'Key Services',
    features: [
      'Search and social media advertising',
      'Planning and managing digital marketing campaigns',
      'Targeting and analyzing audiences',
      'Marketing analytics and reporting'
    ],
    techLabel: 'Platforms',
    technologiesSummary: 'Google Ads, Meta Ads, LinkedIn and Google Analytics.',
    technologies: ['Google Ads', 'Meta Ads', 'LinkedIn', 'Google Analytics']
  },
  {
    id: 'seo-visibility',
    number: '03',
    title: 'SEO & SEARCH VISIBILITY',
    category: 'Search Visibility',
    tagline: 'Technical and content optimization to increase website accessibility, indexing by search engines and visibility on organic searches.',
    featureHeading: 'Key Services',
    features: [
      'Technical SEO audit',
      'On-page optimization',
      'Keyword and content optimization',
      'Monitoring search performance'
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
    tagline: 'Social media channel management using a systematic approach to content creation, publishing and monitoring of performance.',
    featureHeading: 'Core Services',
    features: [
      'Social media strategies and content planning',
      'Content creation and publishing',
      'Channel management',
      'Performance reporting'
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
    tagline: 'Design of coherent brands and visual interfaces that help ensure consistent communication across digital touchpoints.',
    featureHeading: 'Core Services',
    features: [
      'Branding and logo design',
      'Graphic systems and visual identity',
      'Website and app interface layouts',
      'Digital graphics and branding guidelines'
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
    tagline: 'Connecting of business systems and automation of processes to increase efficiency of operations and process flow.',
    featureHeading: 'Core Services',
    features: [
      'APIs development and system integration',
      'Process automation',
      'Integration of third-party applications',
      'Data and process automation'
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
    description: 'Build production Java backends with Spring Boot, Spring Security, JWT auth, React interfaces, and Docker cloud deployments.',
    curriculumCode: 'DFX-CSE-INT-2026-01',
    isActive: true,
    interconnections: {
      prerequisites: [{ id: 3, title: 'MERN Stack & Modern Web Engineering', curriculumCode: 'DFX-CSE-INT-2026-03' }],
      nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
      linkedService: { id: 'web-software-dev', title: 'WEB & SOFTWARE DEVELOPMENT' }
    }
  },
  {
    id: 2,
    slug: 'python-development-applied-ai-ml',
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
    description: 'Build fast, accessible web apps with React 18, TypeScript, Next.js, Tailwind CSS, and clean API state management.',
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
    description: 'Learn Linux systems, multi-stage Docker containers, automated CI/CD pipelines, Terraform, and Kubernetes deployments.',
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
    description: 'Ship real client solutions combining full-stack engineering, RAG and agentic AI workflows, enterprise APIs, and cloud observability.',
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
