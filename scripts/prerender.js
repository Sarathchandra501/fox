#!/usr/bin/env node
// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - ZERO-DEPENDENCY STATIC PRE-RENDERER FOR CLOUDFLARE
// Runs after `vite build` to emit per-route static HTML inside frontend/dist/
// so non-JS crawlers (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, GPTBot,
// ClaudeBot) receive HTTP 200 + full semantic HTML, unique meta, canonicals,
// Open Graph, and JSON-LD, while unknown URLs serve dist/404.html with HTTP 404.
// ==============================================================================

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'frontend', 'dist');
const SITE_ORIGIN = 'https://www.digifoxneotech.online';
const OG_IMAGE = `${SITE_ORIGIN}/og-banner.jpg`;

const SERVICES = [
  {
    id: 'web-software-dev',
    number: '01',
    title: 'Web & Software Development',
    category: 'Software Development',
    tagline: 'Development of responsive websites, web applications and software solutions, focusing on functionality, performance and maintenance.',
    features: [
      'Development of corporate and business websites',
      'Development of frontend and backend applications',
      'Development of databases and integration of APIs',
      'Customized software development'
    ],
    technologies: ['React.js', 'Java', 'Spring Boot', 'Python', 'Node.js', 'MySQL', 'Cloud Platforms']
  },
  {
    id: 'digital-marketing',
    number: '02',
    title: 'Digital Marketing',
    category: 'Digital Solutions',
    tagline: 'Implementation of digital marketing campaigns to increase online visibility, engagement and performance.',
    features: [
      'Search and social media advertising',
      'Planning and managing digital marketing campaigns',
      'Targeting and analyzing audiences',
      'Marketing analytics and reporting'
    ],
    technologies: ['Google Ads', 'Meta Ads', 'LinkedIn', 'Google Analytics']
  },
  {
    id: 'seo-visibility',
    number: '03',
    title: 'SEO & Search Visibility',
    category: 'Search Visibility',
    tagline: 'Technical and content optimization to increase website accessibility, indexing by search engines and visibility on organic searches.',
    features: [
      'Technical SEO audit',
      'On-page optimization',
      'Keyword and content optimization',
      'Monitoring search performance'
    ],
    technologies: ['Google Search Console', 'Ahrefs', 'Semrush']
  },
  {
    id: 'social-media',
    number: '04',
    title: 'Social Media Management',
    category: 'Digital Solutions',
    tagline: 'Social media channel management using a systematic approach to content creation, publishing and monitoring of performance.',
    features: [
      'Social media strategies and content planning',
      'Content creation and publishing',
      'Channel management',
      'Performance reporting'
    ],
    technologies: ['Instagram', 'Facebook', 'LinkedIn']
  },
  {
    id: 'branding-identity',
    number: '05',
    title: 'Branding & Graphic Design',
    category: 'Graphic Design',
    tagline: 'Design of coherent brands and visual interfaces that help ensure consistent communication across digital touchpoints.',
    features: [
      'Branding and logo design',
      'Graphic systems and visual identity',
      'Website and app interface layouts',
      'Digital graphics and branding guidelines'
    ],
    technologies: ['Figma', 'Adobe Creative Cloud']
  },
  {
    id: 'automation-integration',
    number: '06',
    title: 'Business Automation & Integration',
    category: 'Automation',
    tagline: 'Connecting of business systems and automation of processes to increase efficiency of operations and process flow.',
    features: [
      'APIs development and system integration',
      'Process automation',
      'Integration of third-party applications',
      'Data and process automation'
    ],
    technologies: ['Python', 'REST APIs', 'Apache Kafka', 'Docker', 'Automation Platforms']
  }
];

const COURSES = [
  {
    id: 1,
    slug: 'enterprise-full-stack-java-cloud',
    title: 'Enterprise Full Stack Java & Cloud Development',
    technology: 'Java / Spring Boot / React',
    duration: '16 Weeks',
    level: 'Intermediate',
    curriculumCode: 'DFX-CSE-INT-2026-01',
    description: 'Build production Java backends with Spring Boot, Spring Security, JWT auth, React interfaces, and Docker cloud deployments.'
  },
  {
    id: 2,
    slug: 'python-development-applied-ai-ml',
    title: 'Python Development & Applied AI/ML',
    technology: 'Python / Django / TensorFlow',
    duration: '12 Weeks',
    level: 'Intermediate',
    curriculumCode: 'DFX-CSE-INT-2026-02',
    description: 'Work directly with Python APIs, structured data pipelines, machine learning models, and practical LLM integrations.'
  },
  {
    id: 3,
    slug: 'mern-stack-modern-web-engineering',
    title: 'MERN Stack & Modern Web Engineering',
    technology: 'React.js / Node.js / Tailwind CSS',
    duration: '12 Weeks',
    level: 'Foundation',
    curriculumCode: 'DFX-CSE-INT-2026-03',
    description: 'Build fast, accessible web apps with React 18, TypeScript, Next.js, Tailwind CSS, and clean API state management.'
  },
  {
    id: 4,
    slug: 'enterprise-automation-cloud-devops',
    title: 'Enterprise Automation & Cloud DevOps',
    technology: 'Docker / Kubernetes / Jenkins / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    curriculumCode: 'DFX-CSE-INT-2026-04',
    description: 'Learn Linux systems, multi-stage Docker containers, automated CI/CD pipelines, Terraform, and Kubernetes deployments.'
  },
  {
    id: 5,
    slug: 'forward-deployed-engineering-applied-ai',
    title: 'Forward Deployed Engineering & Applied AI',
    technology: 'Python / FastAPI / React / LangGraph / AWS',
    duration: '16 Weeks',
    level: 'Advanced',
    curriculumCode: 'DFX-CSE-INT-2026-05',
    description: 'Ship real client solutions combining full-stack engineering, RAG and agentic AI workflows, enterprise APIs, and cloud observability.'
  }
];

const FAQS = [
  {
    q: 'Who is eligible to join the training programs?',
    a: 'Eligibility varies by track. Review the prerequisites listed on each course card before registering to ensure the curriculum matches your current background.'
  },
  {
    q: 'Are the programs suitable for beginners?',
    a: 'Foundational tracks start from core programming principles, while specialized tracks such as Cloud DevOps or Applied AI require prior coding familiarity.'
  },
  {
    q: 'Which technologies are covered in the curriculum?',
    a: 'Each track lists its complete stack upfront, spanning Java, Spring Boot, Python, React, Node.js, Docker, Kubernetes, and AWS.'
  },
  {
    q: 'How is the training delivered?',
    a: 'Sessions combine instructor-led walkthroughs, live technical demonstrations, hands-on assignments, and daily Git reviews. Schedules are shared during onboarding.'
  },
  {
    q: 'Do participants receive a certificate?',
    a: 'Yes. Participants who meet the 75% attendance requirement and complete their mentor-reviewed capstone receive a verifiable certificate from DIGIFOX NEO TECHNOLOGIES.'
  },
  {
    q: 'Does DIGIFOX provide placement support?',
    a: 'We provide resume reviews, technical interview preparation, and mock interviews. While we do not guarantee job placement, graduates leave with documented project work.'
  },
  {
    q: 'How can colleges initiate an academic partnership?',
    a: 'Authorized faculty or placement representatives can submit a request on the College MOUs page to discuss cohort schedules and partnership terms.'
  },
  {
    q: 'How can students raise program or portal issues?',
    a: 'Enrolled students can submit a ticket directly through the Grievance Cell in their workspace; tickets are tracked and addressed within 72 hours.'
  },
  {
    q: 'How can businesses enquire about software development services?',
    a: 'Use the Enquire Now button or visit the Services page to share your project requirements, and our engineering team will follow up to scope the engagement.'
  }
];

const ORG_NODE = {
  '@type': 'EducationalOrganization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: 'DIGIFOX NEO TECHNOLOGIES',
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/digifox-icon.jpg`,
  image: OG_IMAGE,
  email: 'digifoxneotech@gmail.com',
  telephone: '+91-7780376984',
  areaServed: 'IN',
  description: 'Enterprise Technology Solutions, Software Engineering, Digital Growth, Automation, and Applied Technical Training Center.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Sreemitra Heights, Block 1, RRV Puram',
    addressLocality: 'Visakhapatnam',
    addressRegion: 'Andhra Pradesh',
    postalCode: '530029',
    addressCountry: 'IN'
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91-7780376984',
    contactType: 'customer support',
    email: 'digifoxneotech@gmail.com',
    areaServed: 'IN',
    availableLanguage: ['English', 'Telugu', 'Hindi']
  }
};

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeBreadcrumb(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: `${SITE_ORIGIN}${it.path}`
    }))
  };
}

function shellHtml(mainInner) {
  return `
<div style="max-width:1120px;margin:0 auto;padding:24px 16px;font-family:Inter,system-ui,sans-serif;color:#f1f5f9;">
  <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.12);">
    <a href="/" style="font-weight:800;font-size:18px;color:#ffffff;text-decoration:none;">DIGIFOX NEO TECHNOLOGIES</a>
    <nav aria-label="Primary Navigation" style="display:flex;flex-wrap:wrap;gap:14px;font-size:14px;">
      <a href="/" style="color:#e2e8f0;">Home</a>
      <a href="/about" style="color:#e2e8f0;">About Us</a>
      <a href="/services" style="color:#e2e8f0;">Services</a>
      <a href="/internships" style="color:#e2e8f0;">Training</a>
      <a href="/careers" style="color:#e2e8f0;">Careers</a>
      <a href="/portfolio" style="color:#e2e8f0;">Portfolio</a>
      <a href="/mous" style="color:#e2e8f0;">College MOUs</a>
      <a href="/login" style="color:#e0a648;">Sign In</a>
      <a href="/register" style="color:#e0a648;">Apply for Internship</a>
    </nav>
  </header>
  <main style="padding:28px 0;">
    ${mainInner}
  </main>
  <footer style="padding-top:20px;border-top:1px solid rgba(255,255,255,0.12);font-size:13px;color:#cbd5e1;">
    <p><strong>DIGIFOX NEO TECHNOLOGIES</strong> (UDYAM-AP-10-0153227) — Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam, Andhra Pradesh 530029, India</p>
    <p>Phone: <a href="tel:+917780376984" style="color:#e0a648;">+91 7780376984</a> / <a href="tel:+918919254335" style="color:#e0a648;">+91 8919254335</a> | Email: <a href="mailto:himaswaroop@digifoxneotech.online" style="color:#e0a648;">himaswaroop@digifoxneotech.online</a>, <a href="mailto:sarath@digifoxneotech.online" style="color:#e0a648;">sarath@digifoxneotech.online</a></p>
    <nav aria-label="Footer Links" style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;">
      <a href="/about" style="color:#e0a648;">About Us</a>
      <a href="/portfolio" style="color:#e0a648;">Portfolio</a>
      <a href="/careers" style="color:#e0a648;">Careers</a>
      <a href="/mous" style="color:#e0a648;">College MOUs</a>
      <a href="/privacy" style="color:#cbd5e1;">Privacy Policy</a>
      <a href="/terms" style="color:#cbd5e1;">Terms of Service</a>
      <a href="/cookies" style="color:#cbd5e1;">Cookie Policy</a>
      <a href="/grievance" style="color:#cbd5e1;">Grievance Cell</a>
    </nav>
  </footer>
</div>`;
}

function buildHomeBody() {
  return shellHtml(`
    <section>
      <h1>Software built to last. Engineers trained for production.</h1>
      <p>We at DIGIFOX NEO TECHNOLOGIES partner with businesses to build reliable web platforms, cloud APIs, and workflow automation systems. Alongside client delivery, our training center mentors engineering students through production-grade codebases, daily Git reviews, and semester-aligned capstone projects.</p>
      <p><a href="/services">Explore Services</a> | <a href="/internships">Training Center</a> | <a href="/register">Apply Now</a></p>
    </section>
    <section>
      <h2>How We Work</h2>
      <ul>
        <li><strong>01. Software Development:</strong> Custom web applications, internal portals, and cloud APIs engineered for security, maintainability, and long-term scale.</li>
        <li><strong>02. Technology Training:</strong> Structured cohorts in full-stack engineering, cloud DevOps, and applied AI supported by daily Git and pull-request reviews.</li>
        <li><strong>03. Digital Solutions:</strong> Brand identity, technical SEO, and practical workflow automation tailored to day-to-day business operations.</li>
      </ul>
    </section>
    <section>
      <h2>Our Services</h2>
      <ul>
        ${SERVICES.map(s => `<li><h3><a href="/services/${s.id}">${esc(s.title)}</a></h3><p>${esc(s.tagline)}</p></li>`).join('')}
      </ul>
    </section>
    <section>
      <h2>Training Center Engineering Tracks</h2>
      <ul>
        ${COURSES.map(c => `<li><h3><a href="/internships/${c.slug}">${esc(c.title)}</a> (${esc(c.duration)} • ${esc(c.curriculumCode)})</h3><p>${esc(c.description)} Stack: ${esc(c.technology)}.</p></li>`).join('')}
      </ul>
    </section>
    <section>
      <h2>Dedicated Role Portals</h2>
      <ul>
        <li><strong>Students:</strong> Track module completion, submit daily Git commit logs, and monitor 75% attendance standing.</li>
        <li><strong>Teachers &amp; Faculty:</strong> Manage assigned tracks, lecture videos, sanitized exam syllabi, shared notes, and daily attendance.</li>
        <li><strong>College Evaluators:</strong> Verify student attendance, mentor-approved hours, and evaluation remarks with print-ready audit records.</li>
        <li><strong>Mentors &amp; Admins:</strong> Inspect commits, manage College MOUs, issue SHA-256 certificates, and resolve support tickets within 72 hours.</li>
      </ul>
    </section>
    <section>
      <h2>Frequently Asked Questions</h2>
      <dl>
        ${FAQS.map(f => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('')}
      </dl>
    </section>
  `);
}

function buildRoutes() {
  const routes = [];

  // 1. Home
  routes.push({
    route: '/',
    title: 'DIGIFOX NEO TECHNOLOGIES | Enterprise Engineering & Training Center',
    description: 'Enterprise software engineering, digital growth, automation solutions, and mentor-led technical training cohorts in Visakhapatnam, India.',
    robots: 'index, follow',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        ORG_NODE,
        {
          '@type': 'WebSite',
          '@id': `${SITE_ORIGIN}/#website`,
          url: `${SITE_ORIGIN}/`,
          name: 'DIGIFOX NEO TECHNOLOGIES',
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
          inLanguage: 'en-IN'
        },
        {
          '@type': 'FAQPage',
          '@id': `${SITE_ORIGIN}/#faq`,
          mainEntity: FAQS.map(f => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a }
          }))
        }
      ]
    },
    html: buildHomeBody()
  });

  // 2. Services overview
  routes.push({
    route: '/services',
    title: 'Our Services | DIGIFOX NEO TECHNOLOGIES',
    description: 'Web & software engineering, digital marketing, SEO, social media management, branding, and business automation solutions.',
    robots: 'index, follow',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        ORG_NODE,
        makeBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }]),
        {
          '@type': 'ItemList',
          name: 'DIGIFOX Enterprise & Digital Services',
          itemListElement: SERVICES.map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: s.title,
            url: `${SITE_ORIGIN}/services/${s.id}`
          }))
        }
      ]
    },
    html: shellHtml(`
      <h1>SOFTWARE, TECHNOLOGY AND DIGITAL SERVICES</h1>
      <p>Development and digital services to fulfill the technological and operational needs of business clients.</p>
      ${SERVICES.map(s => `
        <article>
          <h2><a href="/services/${s.id}">${esc(s.number)}. ${esc(s.title)}</a></h2>
          <p>${esc(s.tagline)}</p>
          <ul>${s.features.map(ft => `<li>${esc(ft)}</li>`).join('')}</ul>
          <p><strong>Technologies:</strong> ${esc(s.technologies.join(', '))}</p>
        </article>
      `).join('')}
    `)
  });

  // 3. Individual service pages (/services/:slug)
  for (const s of SERVICES) {
    routes.push({
      route: `/services/${s.id}`,
      title: `${s.title} | DIGIFOX NEO TECHNOLOGIES`,
      description: s.tagline,
      robots: 'index, follow',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_NODE,
          makeBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
            { name: s.title, path: `/services/${s.id}` }
          ]),
          {
            '@type': 'Service',
            name: s.title,
            serviceType: s.category,
            description: s.tagline,
            provider: { '@id': `${SITE_ORIGIN}/#organization` },
            areaServed: 'IN',
            url: `${SITE_ORIGIN}/services/${s.id}`
          }
        ]
      },
      html: shellHtml(`
        <h1>${esc(s.title)}</h1>
        <p><strong>Category:</strong> ${esc(s.category)}</p>
        <p>${esc(s.tagline)}</p>
        <h2>Key Deliverables</h2>
        <ul>${s.features.map(ft => `<li>${esc(ft)}</li>`).join('')}</ul>
        <p><strong>Technologies &amp; Platforms:</strong> ${esc(s.technologies.join(', '))}</p>
        <p><a href="/services">View All Services</a> | <a href="/internships">Explore Training Center</a></p>
      `)
    });
  }

  // 4. Internships overview
  routes.push({
    route: '/internships',
    title: 'Technical Training & Cohort Catalog | DIGIFOX NEO TECHNOLOGIES',
    description: 'Hands-on 12-to-16 week engineering cohorts across Full Stack Java, Python AI/ML, MERN Stack, Cloud DevOps, and Forward Deployed Engineering.',
    robots: 'index, follow',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        ORG_NODE,
        makeBreadcrumb([{ name: 'Home', path: '/' }, { name: 'Training Center', path: '/internships' }]),
        {
          '@type': 'ItemList',
          name: 'DIGIFOX Technical Training Tracks',
          itemListElement: COURSES.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.title,
            url: `${SITE_ORIGIN}/internships/${c.slug}`
          }))
        }
      ]
    },
    html: shellHtml(`
      <h1>Training Center</h1>
      <p>12-to-16 week engineering cohorts centered on clean system architecture, daily Git collaboration, 75%+ attendance, and mentor-reviewed capstone projects.</p>
      ${COURSES.map(c => `
        <article>
          <h2><a href="/internships/${c.slug}">${esc(c.title)}</a></h2>
          <p>${esc(c.duration)} • ${esc(c.level)} • Code: ${esc(c.curriculumCode)} • Stack: ${esc(c.technology)}</p>
          <p>${esc(c.description)}</p>
        </article>
      `).join('')}
    `)
  });

  // 5. Individual course pages (/internships/:slug)
  for (const c of COURSES) {
    routes.push({
      route: `/internships/${c.slug}`,
      title: `${c.title} (${c.duration}) | DIGIFOX NEO TECHNOLOGIES`,
      description: c.description,
      robots: 'index, follow',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_NODE,
          makeBreadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Training Center', path: '/internships' },
            { name: c.title, path: `/internships/${c.slug}` }
          ]),
          {
            '@type': 'Course',
            name: c.title,
            courseCode: c.curriculumCode,
            description: c.description,
            educationalLevel: c.level,
            provider: { '@id': `${SITE_ORIGIN}/#organization` },
            url: `${SITE_ORIGIN}/internships/${c.slug}`
          }
        ]
      },
      html: shellHtml(`
        <h1>${esc(c.title)}</h1>
        <p><strong>Duration:</strong> ${esc(c.duration)} | <strong>Level:</strong> ${esc(c.level)} | <strong>Code:</strong> ${esc(c.curriculumCode)}</p>
        <p><strong>Technology Stack:</strong> ${esc(c.technology)}</p>
        <p>${esc(c.description)}</p>
        <p><a href="/register">Apply for Cohort</a> | <a href="/internships">All Training Tracks</a></p>
      `)
    });
  }

  // 6. Other public indexable pages
  const staticPages = [
    {
      route: '/academy',
      title: 'DIGIFOX Academy | Technical Training, Internships & Institutions',
      description: 'Centralized access to DIGIFOX Academy training programs, internship enrollment, college MOUs, academic monitoring, and portal sign-in.',
      h1: 'DIGIFOX Academy',
      body: '<p>Centralized access to DIGIFOX training programs, internship enrollment, institutional partnerships, academic monitoring, and portal sign-in.</p><p>Only students can self-register. Teacher, evaluator, and administrator accounts are created and managed exclusively by authorized DIGIFOX administrators.</p>'
    },
    {
      route: '/about',
      title: 'About Us | DIGIFOX NEO TECHNOLOGIES',
      description: 'Learn about DIGIFOX NEO TECHNOLOGIES — software engineering, application development, business automation, and technical education in Visakhapatnam.',
      h1: 'Engineering Expertise. Business-Focused Solutions.',
      body: '<p>DIGIFOX NEO TECHNOLOGIES is an information technology and digital services company specializing in software engineering, application development, business automation and professional technical education.</p><p>We work with businesses to understand their operational challenges and translate them into practical, maintainable technology solutions. Through our technical education division, we extend professional engineering practices into structured learning environments.</p>'
    },
    {
      route: '/portfolio',
      title: 'Engineering Portfolio | DIGIFOX NEO TECHNOLOGIES',
      description: 'Explore the in-house platform modules engineered by DIGIFOX NEO TECHNOLOGIES across LMS, assessments, academic monitoring, and recruitment.',
      h1: 'Featured Engineering Projects',
      body: '<p>Explore the integrated in-house platform modules engineered by DIGIFOX NEO TECHNOLOGIES: Learning & Training Management, Examination & Assessment, Institutional Evaluation & Reporting, and Internship & Recruitment Management.</p><p>Built with role-based access control, HttpOnly session and CSRF security, SHA-256 certificate verification, structured audit logging, and data protection controls aligned with applicable Indian privacy laws.</p>'
    },
    {
      route: '/careers',
      title: 'Careers & Internships | DIGIFOX NEO TECHNOLOGIES',
      description: 'Open job roles and remote internship opportunities at DIGIFOX NEO TECHNOLOGIES with clear eligibility, duration, stipend, and deadlines.',
      h1: 'Careers & Internships at DIGIFOX NEO TECHNOLOGIES',
      body: '<p>Explore open job roles (Remote, Hybrid, and On-Site) and remote internship opportunities at DIGIFOX NEO TECHNOLOGIES in Visakhapatnam, Andhra Pradesh, India. Every listing publishes eligibility, duration, stipend or compensation, work mode, available positions, and application deadlines that automatically close past deadline.</p><p><a href="/careers/apply" style="color:#e0a648;">Apply for a Position</a> — upload your resume (PDF, DOC, DOCX, or TXT) to auto-fill details or complete the application manually.</p>'
    },
    {
      route: '/careers/apply',
      title: 'Apply for a Position | DIGIFOX NEO TECHNOLOGIES',
      description: 'Submit a job or remote internship application to DIGIFOX NEO TECHNOLOGIES. Auto-fill with your resume or enter details manually.',
      h1: 'Apply for a Position',
      body: '<p>Apply for open job roles or remote student internships at DIGIFOX NEO TECHNOLOGIES. Candidates and students can choose to auto-fill their details by uploading a resume (PDF, DOC, DOCX, or TXT up to 5 MB) or fill in the application form manually.</p><p>Tailored sections capture academic details (college, degree/branch, graduation year, CGPA, duration, NOC) for internships and experience details (total experience, company, notice period, expected CTC) for job roles.</p>'
    },
    {
      route: '/mous',
      title: 'College MOUs & Institutional Partnerships | DIGIFOX NEO TECHNOLOGIES',
      description: 'Academic partnerships, college MOUs, and dedicated College Evaluator Console oversight with DIGIFOX NEO TECHNOLOGIES.',
      h1: 'College Partnerships & MOUs',
      body: '<p>We partner with engineering colleges and universities to provide structured, mentor-guided technical internships with clear faculty oversight, live attendance percentages, and verifiable completion records.</p>'
    },
    {
      route: '/grievance',
      title: 'Grievance Redressal Desk | DIGIFOX NEO TECHNOLOGIES',
      description: 'Authenticated grievance redressal and support ticket tracking (72-hour resolution SLA) for DIGIFOX NEO portal members.',
      h1: 'Grievance Redressal Cell',
      body: '<p>Enrolled students and portal members can submit support tickets and track resolution updates within 72 hours. Sign in to file or view a ticket.</p>'
    },
    {
      route: '/privacy',
      title: 'Privacy Policy | DIGIFOX NEO TECHNOLOGIES',
      description: 'DPDP Act 2023 aligned privacy notice for DIGIFOX NEO TECHNOLOGIES consulting and training portals.',
      h1: 'Privacy Policy',
      body: '<p>DIGIFOX NEO TECHNOLOGIES processes personal and academic records in alignment with India\'s Digital Personal Data Protection (DPDP) Act, 2023, with explicit registration consent, data export, and erasure request workflows.</p>'
    },
    {
      route: '/terms',
      title: 'Terms of Service | DIGIFOX NEO TECHNOLOGIES',
      description: 'Commercial and portal terms of service for DIGIFOX NEO TECHNOLOGIES.',
      h1: 'Terms of Service',
      body: '<p>Terms governing use of the DIGIFOX NEO TECHNOLOGIES public website, commercial service engagements, and 4-role training portals.</p>'
    },
    {
      route: '/cookies',
      title: 'Cookie Policy | DIGIFOX NEO TECHNOLOGIES',
      description: 'Cookie and browser storage policy for DIGIFOX NEO TECHNOLOGIES.',
      h1: 'Cookie Policy',
      body: '<p>Details on strictly necessary HttpOnly session cookies, CSRF protection cookies, trusted-device cookies, and optional analytics storage preferences.</p>'
    }
  ];

  for (const p of staticPages) {
    routes.push({
      route: p.route,
      title: p.title,
      description: p.description,
      robots: 'index, follow',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_NODE,
          makeBreadcrumb([{ name: 'Home', path: '/' }, { name: p.h1, path: p.route }])
        ]
      },
      html: shellHtml(`<h1>${esc(p.h1)}</h1>${p.body}`)
    });
  }

  // 7. Noindex routes (auth & protected dashboards so SPA reloads work with HTTP 200 but never index)
  const noindexRoutes = [
    ['/login', 'Portal Sign In | DIGIFOX NEO TECHNOLOGIES', 'Secure role-based sign-in for Student, Teacher, Evaluator, and Admin portals.'],
    ['/register', 'Student Registration | DIGIFOX NEO TECHNOLOGIES', 'Register for a DIGIFOX NEO TECHNOLOGIES student training account.'],
    ['/student/dashboard', 'Student Portal | DIGIFOX NEO TECHNOLOGIES', 'Authenticated Student Intern workspace.'],
    ['/teacher/dashboard', 'Teacher & Faculty Console | DIGIFOX NEO TECHNOLOGIES', 'Authenticated Teacher and Faculty workspace.'],
    ['/evaluator/dashboard', 'Evaluator Audit Console | DIGIFOX NEO TECHNOLOGIES', 'Authenticated College Evaluator oversight console.'],
    ['/admin/dashboard', 'Admin Operations Console | DIGIFOX NEO TECHNOLOGIES', 'Authenticated Corporate Admin console.']
  ];
  for (const [route, title, description] of noindexRoutes) {
    routes.push({
      route,
      title,
      description,
      robots: 'noindex, nofollow',
      schema: null,
      html: shellHtml(`<h1>${esc(title.split(' | ')[0])}</h1><p>${esc(description)}</p>`)
    });
  }

  return routes;
}

function renderTemplate(templateHtml, page) {
  const canonicalUrl = `${SITE_ORIGIN}${page.route === '/' ? '/' : page.route}`;
  let out = templateHtml;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(page.title)}</title>`);
  out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${esc(page.description)}" />`);
  out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${esc(page.robots)}" />`);
  out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${esc(canonicalUrl)}" />`);
  out = out.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${esc(page.title)}" />`);
  out = out.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${esc(page.description)}" />`);
  out = out.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${esc(canonicalUrl)}" />`);
  out = out.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${esc(page.title)}" />`);
  out = out.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${esc(page.description)}" />`);

  if (page.schema) {
    out = out.replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${JSON.stringify(page.schema)}</script>`
    );
  } else {
    out = out.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, '');
  }

  out = out.replace(
    /<div\s+id="root">\s*<\/div>/i,
    `<div id="root">${page.html}</div>`
  );
  return out;
}

function main() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Built index.html not found at ${indexPath}. Run vite build first.`);
  }
  const templateHtml = fs.readFileSync(indexPath, 'utf8');
  const routes = buildRoutes();

  for (const page of routes) {
    const html = renderTemplate(templateHtml, page);
    if (page.route === '/') {
      fs.writeFileSync(indexPath, html, 'utf8');
    } else {
      const targetDir = path.join(DIST_DIR, ...page.route.split('/').filter(Boolean));
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    }
  }

  // Generate dist/404.html for real HTTP 404 responses on Cloudflare Workers Static Assets
  const notFoundHtml = renderTemplate(templateHtml, {
    route: '/404',
    title: '404 Page Not Found | DIGIFOX NEO TECHNOLOGIES',
    description: 'The requested page could not be found on DIGIFOX NEO TECHNOLOGIES.',
    robots: 'noindex, nofollow',
    schema: null,
    html: shellHtml(`
      <h1>404 — Page Not Found</h1>
      <p>The page you requested does not exist or has moved.</p>
      <p><a href="/">Return Home</a> | <a href="/services">Explore Services</a> | <a href="/internships">Training Center</a></p>
    `)
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  console.log(`[PRERENDER] Generated ${routes.length} static route HTML files + dist/404.html`);
}

main();
