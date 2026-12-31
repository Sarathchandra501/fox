export const COMMON_SCOPE_STATEMENT =
  'The specific deliverables, implementation schedule, revision limits and third-party requirements are confirmed in the project proposal before work begins.';

export const SERVICE_DETAILS = {
  'web-software-dev': {
    receiveIntro:
      'You receive a working application, documented test results and a clear handover. We verify each agreed workflow against your acceptance criteria before launch.',
    deliverables: [
      { item: 'Project specifications', detail: 'User roles, business rules and acceptance criteria for each feature.' },
      { item: 'Interface design', detail: 'Responsive layouts for key screens, forms and navigation.' },
      { item: 'Application development', detail: 'Working features with access controls for each user role.' },
      { item: 'Data integration', detail: 'Database design and tested connections to your existing systems.' },
      { item: 'Test report', detail: 'Results for critical workflows, browser compatibility and verified fixes.' },
      { item: 'Launch and handover', detail: 'Deployment settings, technical documentation and a walkthrough.' }
    ],
    clarification:
      'We confirm domain, hosting and third-party subscription costs separately unless your proposal includes them.',
    ownershipCard: {
      title: 'Project Ownership & Handover',
      body: 'Project ownership, source code rights, infrastructure responsibilities and licensing requirements are established in the approved project agreement. Upon completion of the agreed contractual and payment requirements, DIGIFOX provides the applicable source files, technical documentation, deployment information and administrative access necessary to manage the delivered solution.'
    },
    supportCard: {
      title: 'Post-Deployment Support & Maintenance',
      body: 'Following deployment, we provide technical assistance for defects covered under the agreed project scope and support period. Ongoing maintenance, security updates, performance improvements, infrastructure monitoring and feature enhancements can be arranged through a separate support agreement.'
    },
    inquiryHeading: 'Discuss Your Website or Application',
    inquiryPrompt: 'What should users be able to do, and which existing systems should the application connect to?'
  },
  'digital-marketing': {
    receiveIntro:
      'We track what happens after someone clicks your ad. You can see how much each campaign costs, which actions it generates and where we recommend adjusting your budget.',
    deliverables: [
      { item: 'Campaign strategy', detail: 'Target audiences, offers and measurable campaign objectives.' },
      { item: 'Media plan', detail: 'Recommended channels and budget allocations for each audience.' },
      { item: 'Campaign management', detail: 'Account setup, targeting and bid adjustments on Google or Meta.' },
      { item: 'Ad creative', detail: 'Copy, visuals and recommendations for the campaign landing page.' },
      { item: 'Conversion tracking', detail: 'Tracking for agreed actions such as inquiries, bookings or sales.' },
      { item: 'Performance report', detail: 'Spend, conversions, cost per result and recommended changes.' }
    ],
    clarification:
      'Your proposal lists advertising spend separately from DIGIFOX management fees.',
    ownershipCard: {
      title: 'Account Ownership & Campaign Transparency',
      body: 'Marketing campaigns are managed through agreed advertising accounts with clearly defined access permissions and spending responsibilities. Clients retain ownership of their existing advertising accounts and business assets. Campaign expenditure, performance metrics and management activities are communicated through agreed reporting schedules.'
    },
    supportCard: {
      title: 'Campaign Management & Continuity',
      body: 'Campaign monitoring, optimization and performance reviews are conducted throughout the agreed engagement period. At the conclusion of the engagement, applicable campaign records, approved creative assets and performance reports are provided, with account permissions reviewed accordingly.'
    },
    inquiryHeading: 'Discuss Your Campaign',
    inquiryPrompt: 'Which product or service are you promoting, who should the campaign reach and what result matters most to you?'
  },
  'seo-visibility': {
    receiveIntro:
      'We identify which searches bring customers to your site and where technical issues limit visibility. Our recommendations distinguish priority fixes from longer-term improvements.',
    deliverables: [
      { item: 'Technical audit', detail: 'Crawling, indexing and site structure issues ranked by likely impact.' },
      { item: 'Keyword mapping', detail: 'Search terms matched to the pages that best address each query.' },
      { item: 'On-page updates', detail: 'Revised titles, descriptions, headings and copy for selected pages.' },
      { item: 'Indexing controls', detail: 'Sitemap and indexing settings for pages intended for search.' },
      { item: 'Internal linking', detail: 'Clear paths from related content to relevant products or services.' },
      { item: 'Search reporting', detail: 'Search Console setup, visibility trends and organic traffic analysis.' }
    ],
    clarification:
      "We agree on the pages to review, the changes we'll implement and how we'll report progress. Search rankings and traffic can vary.",
    ownershipCard: {
      title: 'Website Access & Reporting',
      body: 'Clients retain ownership of their websites, domains and existing analytics properties. DIGIFOX operates through authorized access to implement agreed technical improvements, content updates and search optimization activities. Performance reports document completed work, search visibility and relevant traffic metrics.'
    },
    supportCard: {
      title: 'Ongoing SEO & Technical Support',
      body: 'Continued optimization may include technical reviews, content improvements, indexing assessments and search performance monitoring. Ongoing activities are determined by the agreed service scope, website requirements and changes in search engine behavior.'
    },
    inquiryHeading: 'Discuss Your Search Visibility',
    inquiryPrompt: 'What is your website address, and which services or locations would you like customers to find?'
  },
  'branding-identity': {
    receiveIntro:
      'We deliver a visual identity your team can use across digital and print materials. The brand guide shows how to apply the approved designs consistently, from a social profile to a printed sign.',
    deliverables: [
      { item: 'Creative direction', detail: 'A design brief defining your audience, positioning and visual style.' },
      { item: 'Logo suite', detail: 'Logo variations for small formats and light or dark backgrounds.' },
      { item: 'Color and typography', detail: 'Color codes, typefaces and sizing rules for headings and body text.' },
      { item: 'Brand guidelines', detail: 'Examples of correct logo placement, spacing and use of color.' },
      { item: 'Branded materials', detail: 'Templates for the agreed social posts, stationery or campaign assets.' },
      { item: 'Artwork delivery', detail: 'Final files organized by application, format and intended use.' }
    ],
    clarification:
      'We confirm revision rounds, editable files, export formats and any third-party licenses before design work begins.',
    ownershipCard: {
      title: 'Creative Ownership & File Handover',
      body: 'Usage rights, ownership arrangements and delivery formats are established before creative development begins. Upon project completion and fulfillment of the agreed payment requirements, approved design assets are delivered in the specified formats. Editable source files and third-party resources are included according to the agreed scope and applicable licensing conditions.'
    },
    supportCard: {
      title: 'Revisions & Design Support',
      body: 'Design revisions are managed within the approved creative brief and agreed revision allowance. Additional concepts, changes to approved designs, adaptations for new platforms and future creative requirements are evaluated and quoted separately.'
    },
    inquiryHeading: 'Discuss Your Design Project',
    inquiryPrompt: 'Which materials do you need, where will they appear and do you have existing brand guidelines?'
  },
  'social-media': {
    receiveIntro:
      'You review the content calendar before publication. Each month, we report which posts reached your audience, how people responded and what we recommend changing.',
    deliverables: [
      { item: 'Channel review', detail: 'An assessment of audience activity, existing content and gaps by platform.' },
      { item: 'Publishing calendar', detail: 'A monthly plan with topics, formats, channels and publication dates.' },
      { item: 'Creative production', detail: 'Platform-specific captions, post designs and campaign graphics.' },
      { item: 'Publishing', detail: 'Scheduling and publication of approved content across selected accounts.' },
      { item: 'Community management', detail: 'Replies and escalation of inquiries during agreed service hours.' },
      { item: 'Monthly analysis', detail: 'Reach and engagement by post, with priorities for next month.' }
    ],
    clarification:
      'We agree on channels, posting frequency, approval steps and response coverage before publishing begins.',
    ownershipCard: {
      title: 'Account Ownership & Content Handover',
      body: 'Clients retain ownership and administrative control of their existing social media accounts. DIGIFOX manages authorized publishing, content planning and engagement activities through designated access permissions. Approved creative assets, content calendars and performance reports are shared according to the agreed scope.'
    },
    supportCard: {
      title: 'Account Management & Continuity',
      body: 'Content scheduling, audience engagement and performance monitoring are provided throughout the engagement period. Upon completion, scheduled activities, outstanding content, reporting records and account permissions are reviewed to support an orderly transition.'
    },
    inquiryHeading: 'Discuss Your Social Channels',
    inquiryPrompt: 'Which platforms do you use, how often do you publish and what would you like us to manage?'
  },
  'automation-integration': {
    receiveIntro:
      'We connect your systems so routine updates move between applications without repeated data entry. Your team can see what triggers each workflow and how to handle exceptions.',
    deliverables: [
      { item: 'Process assessment', detail: 'A record of manual steps, duplicate entries and avoidable delays.' },
      { item: 'Workflow design', detail: 'A diagram of triggers, decision rules and responsibilities at each step.' },
      { item: 'System integration', detail: 'API connections and field mappings between approved applications.' },
      { item: 'Automation', detail: 'Rule-based notifications, record updates and data synchronization.' },
      { item: 'Validation', detail: 'Test results for normal runs, missing data and failed transfers.' },
      { item: 'Operating guide', detail: 'Steps to monitor activity, investigate errors and retry failed transfers.' }
    ],
    clarification:
      'We confirm system access, third-party requirements and any recurring platform costs before implementation.',
    ownershipCard: {
      title: 'Workflow Ownership & Handover',
      body: 'We document the implemented workflows, system dependencies, integration configurations and operational requirements. Upon completion, the agreed automation assets, access permissions and supporting documentation are provided to enable effective management of the implemented processes.'
    },
    supportCard: {
      title: 'Integration Support & Maintenance',
      body: 'Post-implementation support covers eligible issues within the delivered workflows and integrations. Changes arising from third-party platform updates, API modifications, additional automation requirements or expanded business processes are assessed separately.'
    },
    inquiryHeading: 'Discuss Your Workflow',
    inquiryPrompt: 'Which task takes the most manual effort, what triggers it and which applications are involved?'
  }
};
