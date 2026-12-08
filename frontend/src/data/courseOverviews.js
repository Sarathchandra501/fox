export const COMMON_PROGRAM_HIGHLIGHTS = {
  title: 'Training Methodology & Program Highlights',
  sections: [
    {
      id: 'learning-approach',
      title: 'Learning Approach',
      items: [
        'Structured theory sessions and concept-based learning',
        'Instructor-led practical demonstrations',
        'Hands-on labs using industry-standard technologies',
        'Real-world assignments and coding exercises',
        'Collaborative development and problem-solving activities'
      ]
    },
    {
      id: 'technical-development',
      title: 'Technical Development',
      items: [
        'Module-wise practical exercises',
        'Individual and team-based assignments',
        'Technology-focused lab sessions',
        'Real-world technical scenarios',
        'Regular assessments and performance evaluations'
      ]
    },
    {
      id: 'career-preparation',
      title: 'Career Preparation',
      items: [
        'Technical interview preparation',
        'Resume development and career guidance',
        'GitHub and professional profile guidance',
        'Coding assessments and mock interviews',
        'Technical presentation and communication skills'
      ]
    },
    {
      id: 'program-deliverables',
      title: 'Program Deliverables',
      items: [
        'Structured learning materials and course resources',
        'Practical exercises and technical assignments',
        'Exposure to industry-standard development tools',
        'Assessment and performance feedback',
        'Course completion certificate based on program requirements'
      ]
    }
  ]
};

export const COURSE_OVERVIEWS = {
  1: {
    codeNumber: '01',
    curriculumCode: 'DFX-CSE-INT-2026-01',
    title: 'Enterprise Full Stack Java & Cloud Development',
    overview:
      'A comprehensive software development program covering Java programming, enterprise backend engineering, frontend development, database management, microservices, and cloud deployment. Learners develop the skills required to design, develop, test, and deploy scalable enterprise applications.',
    technologies: [
      { category: 'Programming', items: 'Java 17/21, JavaScript' },
      { category: 'Frontend', items: 'HTML5, CSS3, JavaScript, React.js' },
      { category: 'Backend', items: 'Spring Framework, Spring Boot, Spring MVC, Spring Security' },
      { category: 'Database', items: 'MySQL, PostgreSQL, JDBC, Hibernate, JPA' },
      { category: 'APIs & Architecture', items: 'REST APIs, Microservices, JSON' },
      { category: 'Testing', items: 'JUnit, Mockito, Postman' },
      { category: 'Development & Cloud', items: 'Git, GitHub, Maven, Docker, Jenkins, AWS' }
    ],
    curriculum: [
      {
        module: 'Module 1: Core Java Programming',
        topics: [
          'Java fundamentals, syntax, data types and operators',
          'Object-Oriented Programming (OOP) concepts',
          'Classes, Objects, Inheritance, Polymorphism and Abstraction',
          'Exception Handling, Collections Framework and Generics',
          'Multithreading, File Handling and Java Streams',
          'Lambda Expressions and Functional Programming'
        ]
      },
      {
        module: 'Module 2: Database Management & Persistence',
        topics: [
          'Database concepts and relational database design',
          'SQL queries, Joins, Subqueries and Stored Procedures',
          'MySQL/PostgreSQL database integration',
          'JDBC connectivity and transaction management',
          'Hibernate ORM and JPA',
          'Database relationships and query optimization'
        ]
      },
      {
        module: 'Module 3: Backend Development with Spring',
        topics: [
          'Spring Framework fundamentals and Dependency Injection',
          'Spring Boot application development',
          'Spring MVC and application architecture',
          'RESTful API development and integration',
          'Spring Data JPA and Hibernate',
          'Spring Security, Authentication and Authorization',
          'Microservices architecture and inter-service communication'
        ]
      },
      {
        module: 'Module 4: Frontend Development',
        topics: [
          'HTML5, CSS3 and responsive web design',
          'JavaScript fundamentals and ES6+',
          'React.js fundamentals and component architecture',
          'Props, State, Hooks and React Router',
          'Frontend and backend API integration',
          'Form validation and authentication workflows'
        ]
      },
      {
        module: 'Module 5: Software Testing & Application Security',
        topics: [
          'Unit Testing with JUnit and Mockito',
          'API Testing using Postman',
          'Debugging and error handling',
          'Authentication, authorization and application security',
          'Secure coding practices'
        ]
      },
      {
        module: 'Module 6: Cloud & Application Deployment',
        topics: [
          'Git and GitHub version control',
          'Maven project management and build automation',
          'Docker containerization fundamentals',
          'CI/CD fundamentals using Jenkins',
          'AWS fundamentals and cloud deployment',
          'Application configuration and deployment practices'
        ]
      }
    ],
    outcomes: [
      'Build enterprise-grade Java applications.',
      'Develop secure REST APIs and microservices.',
      'Integrate frontend applications with backend services.',
      'Manage relational databases and application persistence.',
      'Test, containerize and deploy applications using cloud technologies.'
    ]
  },

  2: {
    codeNumber: '02',
    curriculumCode: 'DFX-CSE-INT-2026-02',
    title: 'Python Development & Applied AI/ML',
    overview:
      'A practical development program combining Python programming, data analytics, machine learning, deep learning, natural language processing, and generative AI. Learners develop the ability to work with datasets, build intelligent models, integrate AI capabilities, and deploy AI-powered applications.',
    technologies: [
      { category: 'Programming', items: 'Python 3, SQL' },
      { category: 'Development', items: 'Jupyter Notebook, Google Colab, VS Code' },
      { category: 'Data Analysis', items: 'NumPy, Pandas, Matplotlib, Seaborn' },
      { category: 'Machine Learning', items: 'Scikit-learn, XGBoost' },
      { category: 'Deep Learning', items: 'TensorFlow, Keras, PyTorch' },
      { category: 'AI & NLP', items: 'NLTK, spaCy, Hugging Face Transformers' },
      { category: 'Generative AI', items: 'LLM APIs, OpenAI API Integration, Prompt Engineering' },
      { category: 'Deployment', items: 'Flask, FastAPI, Streamlit, Docker, MLflow' }
    ],
    curriculum: [
      {
        module: 'Module 1: Python Programming Fundamentals',
        topics: [
          'Python syntax, variables, data types and operators',
          'Conditional statements, loops and functions',
          'Lists, Tuples, Dictionaries and Sets',
          'Object-Oriented Programming',
          'File Handling, Modules and Packages',
          'Exception Handling and Debugging',
          'Libraries, Virtual Environments and Package Management'
        ]
      },
      {
        module: 'Module 2: Database Management & Data Analysis',
        topics: [
          'SQL fundamentals and database connectivity',
          'NumPy arrays and numerical computing',
          'Pandas for data manipulation and analysis',
          'Data cleaning and preprocessing',
          'Handling missing and duplicate values',
          'Exploratory Data Analysis (EDA)',
          'Data visualization using Matplotlib and Seaborn'
        ]
      },
      {
        module: 'Module 3: Mathematics & Statistics for Machine Learning',
        topics: [
          'Descriptive and Inferential Statistics',
          'Probability and Distributions',
          'Linear Algebra Fundamentals',
          'Correlation and Regression',
          'Data interpretation and statistical analysis'
        ]
      },
      {
        module: 'Module 4: Machine Learning',
        topics: [
          'Introduction to Artificial Intelligence and Machine Learning',
          'Supervised and Unsupervised Learning',
          'Linear and Logistic Regression',
          'Decision Trees, Random Forest and XGBoost',
          'K-Nearest Neighbors and Support Vector Machines',
          'Clustering and Dimensionality Reduction',
          'Feature Engineering and Model Selection',
          'Model Training, Evaluation and Performance Metrics'
        ]
      },
      {
        module: 'Module 5: Deep Learning & Natural Language Processing',
        topics: [
          'Introduction to Neural Networks',
          'Artificial Neural Networks and Deep Learning Fundamentals',
          'Introduction to TensorFlow, Keras and PyTorch',
          'Natural Language Processing (NLP)',
          'Text Processing and Tokenization',
          'Sentiment Analysis and Text Classification',
          'Transformer Architecture and Pre-trained Models'
        ]
      },
      {
        module: 'Module 6: Generative AI & LLM Application Development',
        topics: [
          'Introduction to Generative AI and Large Language Models',
          'Prompt Engineering and Context Management',
          'LLM API Integration',
          'Retrieval-Augmented Generation (RAG) Fundamentals',
          'Embeddings and Vector Database Fundamentals',
          'Building AI Chatbots and Intelligent Assistants',
          'AI Application Integration and Evaluation'
        ]
      },
      {
        module: 'Module 7: Model Deployment & AI Application Development',
        topics: [
          'Python web application development using Flask/FastAPI',
          'Interactive applications using Streamlit',
          'Deploying machine learning models',
          'API integration and model serving',
          'MLflow fundamentals and experiment tracking',
          'Docker fundamentals and application deployment'
        ]
      }
    ],
    outcomes: [
      'Develop Python applications and automation scripts.',
      'Analyze, clean and visualize datasets.',
      'Build and evaluate machine learning models.',
      'Understand deep learning, NLP and generative AI.',
      'Integrate LLMs into practical applications.',
      'Deploy AI-powered applications through APIs and web frameworks.'
    ]
  },

  3: {
    codeNumber: '03',
    curriculumCode: 'DFX-CSE-INT-2026-03',
    title: 'Modern Web Engineering & React Ecosystem',
    overview:
      'A modern web development program focused on building responsive, interactive, scalable, and high-performance web applications. The curriculum covers frontend engineering, advanced JavaScript, TypeScript, React.js, modern React frameworks, API integration, application testing, and deployment.',
    technologies: [
      { category: 'Web Fundamentals', items: 'HTML5, CSS3, JavaScript ES6+' },
      { category: 'Programming', items: 'TypeScript' },
      { category: 'Frontend Framework', items: 'React.js' },
      { category: 'Frameworks', items: 'Next.js, Vite' },
      { category: 'State Management', items: 'Redux Toolkit, Context API, TanStack Query' },
      { category: 'Styling', items: 'Tailwind CSS, Bootstrap, CSS Modules' },
      { category: 'API Integration', items: 'REST APIs, Axios, Fetch API' },
      { category: 'Backend Fundamentals', items: 'Node.js, Express.js' },
      { category: 'Testing', items: 'Vitest, Jest, React Testing Library, Playwright' },
      { category: 'Tools & Deployment', items: 'Git, GitHub, npm, Vercel, Netlify' }
    ],
    curriculum: [
      {
        module: 'Module 1: Web Development Fundamentals',
        topics: [
          'Internet and web application architecture',
          'HTML5 structure, semantic elements and forms',
          'CSS3 styling, selectors and box model',
          'Flexbox, CSS Grid and responsive layouts',
          'Media queries and mobile-first development',
          'Bootstrap and Tailwind CSS fundamentals'
        ]
      },
      {
        module: 'Module 2: Advanced JavaScript Programming',
        topics: [
          'JavaScript syntax, variables, functions and objects',
          'Arrays, Objects and ES6+ features',
          'DOM manipulation and event handling',
          'Scope, Closures and Hoisting',
          'Promises, Async/Await and Fetch API',
          'JSON handling and asynchronous programming',
          'Error handling and debugging'
        ]
      },
      {
        module: 'Module 3: TypeScript & Modern Development',
        topics: [
          'TypeScript fundamentals and configuration',
          'Types, Interfaces and Classes',
          'Generics and Type Safety',
          'JavaScript and TypeScript integration',
          'Modern build tools and package management',
          'Vite and npm ecosystem'
        ]
      },
      {
        module: 'Module 4: React.js Development',
        topics: [
          'React architecture and component-based development',
          'JSX, Components and Props',
          'State Management and React Hooks',
          'useState, useEffect, useContext and custom Hooks',
          'Event Handling and Conditional Rendering',
          'Forms, Validation and Controlled Components',
          'Component Lifecycle and Reusability',
          'React Router and Navigation'
        ]
      },
      {
        module: 'Module 5: Advanced React Ecosystem',
        topics: [
          'Context API and Redux Toolkit',
          'Server State Management with TanStack Query',
          'API Integration using Axios and Fetch',
          'Authentication and Protected Routes',
          'Component Optimization and Performance',
          'Reusable Components and Custom Hooks',
          'Error Boundaries and Application Architecture'
        ]
      },
      {
        module: 'Module 6: Next.js & Full-Stack Web Concepts',
        topics: [
          'Introduction to Next.js',
          'App Router and Routing Architecture',
          'Server and Client Components',
          'Server-Side Rendering and Static Site Generation',
          'Data Fetching and API Integration',
          'Introduction to Node.js and Express.js',
          'Full-stack application integration fundamentals'
        ]
      },
      {
        module: 'Module 7: Testing, Optimization & Deployment',
        topics: [
          'Unit and component testing',
          'React Testing Library and Vitest',
          'End-to-end testing fundamentals with Playwright',
          'Web performance optimization',
          'SEO and accessibility fundamentals',
          'Git and GitHub version control',
          'Production builds and environment configuration',
          'Deployment using Vercel and Netlify'
        ]
      }
    ],
    outcomes: [
      'Develop responsive and interactive websites.',
      'Build scalable applications using React.js and TypeScript.',
      'Manage complex application state and API integrations.',
      'Develop modern web applications using Next.js.',
      'Implement testing, performance optimization and deployment practices.'
    ]
  },

  4: {
    codeNumber: '04',
    curriculumCode: 'DFX-CSE-INT-2026-04',
    title: 'Enterprise Automation & Cloud DevOps',
    overview:
      'An infrastructure and automation-focused program designed to develop practical skills in Linux administration, scripting, version control, CI/CD automation, containerization, cloud infrastructure, Infrastructure as Code, monitoring, and DevOps security. Learners gain the knowledge required to automate software delivery and manage cloud-native application environments.',
    technologies: [
      { category: 'Operating Systems', items: 'Linux, Ubuntu' },
      { category: 'Scripting', items: 'Bash, Python' },
      { category: 'Version Control', items: 'Git, GitHub' },
      { category: 'CI/CD', items: 'Jenkins, GitHub Actions' },
      { category: 'Build & Code Quality', items: 'Maven, SonarQube' },
      { category: 'Containers', items: 'Docker, Docker Compose' },
      { category: 'Orchestration', items: 'Kubernetes, Helm' },
      { category: 'Cloud Platforms', items: 'AWS, Microsoft Azure' },
      { category: 'Infrastructure as Code', items: 'Terraform, Ansible' },
      { category: 'Monitoring', items: 'Prometheus, Grafana, ELK Stack' },
      { category: 'Security', items: 'DevSecOps, Trivy, IAM' },
      { category: 'Deployment', items: 'AWS EC2, S3, EKS' }
    ],
    curriculum: [
      {
        module: 'Module 1: Linux Administration & System Fundamentals',
        topics: [
          'Linux architecture and command-line fundamentals',
          'File systems, directories and file permissions',
          'User and group management',
          'Process and service management',
          'Package management and system monitoring',
          'Networking fundamentals and SSH',
          'Shell scripting and task automation'
        ]
      },
      {
        module: 'Module 2: Programming & Automation Scripting',
        topics: [
          'Python fundamentals for automation',
          'Bash scripting and command automation',
          'Variables, loops, functions and conditional execution',
          'File and directory automation',
          'Log processing and system tasks',
          'Scheduling jobs using Cron',
          'Automation scripts for operational workflows'
        ]
      },
      {
        module: 'Module 3: Version Control & Build Management',
        topics: [
          'Git fundamentals and repository management',
          'GitHub workflows and collaboration',
          'Branching, Merging and Conflict Resolution',
          'Pull Requests and code review',
          'Maven build lifecycle and dependency management',
          'Application build and artifact management'
        ]
      },
      {
        module: 'Module 4: CI/CD Pipeline Automation',
        topics: [
          'Introduction to DevOps and CI/CD practices',
          'Continuous Integration and Continuous Delivery',
          'Jenkins installation and configuration',
          'Jenkins pipelines and Jenkinsfile',
          'GitHub Actions workflows',
          'Automated build, test and deployment pipelines',
          'Integration with Git, Maven and testing tools'
        ]
      },
      {
        module: 'Module 5: Containerization & Orchestration',
        topics: [
          'Introduction to containers and virtualization',
          'Docker architecture and installation',
          'Docker Images, Containers and Registries',
          'Dockerfile creation and image management',
          'Docker Compose and multi-container applications',
          'Kubernetes architecture and components',
          'Pods, Deployments, Services and ConfigMaps',
          'Helm fundamentals and application deployment'
        ]
      },
      {
        module: 'Module 6: Cloud Computing & Infrastructure Management',
        topics: [
          'Cloud computing concepts and service models',
          'AWS architecture and core services',
          'EC2, S3, IAM, VPC and cloud networking',
          'Load Balancing and Auto Scaling fundamentals',
          'Cloud application deployment',
          'Introduction to Azure services and cloud infrastructure',
          'Cloud security and access management'
        ]
      },
      {
        module: 'Module 7: Infrastructure as Code & Configuration Management',
        topics: [
          'Introduction to Infrastructure as Code (IaC)',
          'Terraform fundamentals and configuration',
          'Providers, Resources, Variables and State Management',
          'Provisioning cloud infrastructure',
          'Ansible architecture and playbooks',
          'Configuration management and automation',
          'Infrastructure deployment workflows'
        ]
      },
      {
        module: 'Module 8: Monitoring, Security & DevSecOps',
        topics: [
          'Monitoring and observability fundamentals',
          'Prometheus and Grafana dashboards',
          'Centralized logging using ELK Stack',
          'Application and infrastructure monitoring',
          'DevSecOps principles and security integration',
          'SonarQube code quality analysis',
          'Trivy vulnerability scanning',
          'Secrets management and cloud security practices'
        ]
      }
    ],
    outcomes: [
      'Administer Linux systems and automate operational tasks.',
      'Build CI/CD pipelines using industry-standard tools.',
      'Containerize and orchestrate applications.',
      'Provision and manage cloud infrastructure.',
      'Automate infrastructure using Terraform and Ansible.',
      'Implement monitoring, logging and DevSecOps practices.'
    ]
  },

  5: {
    codeNumber: '05',
    curriculumCode: 'DFX-CSE-INT-2026-05',
    title: 'Forward Deployed Engineering (FDE) & Applied AI Solutions',
    overview:
      'A comprehensive engineering program combining software development, artificial intelligence, enterprise system integration and cloud technologies. The curriculum focuses on translating real-world business requirements into customized technology solutions through application development, AI integration, workflow automation and cloud deployment.',
    technologies: [
      { category: 'Programming', items: 'Python, JavaScript, TypeScript, SQL' },
      { category: 'Frontend', items: 'React.js, Next.js, HTML5, CSS3, Tailwind CSS' },
      { category: 'Backend', items: 'FastAPI, Flask, Node.js, Express.js' },
      { category: 'Database', items: 'PostgreSQL, MySQL, MongoDB, Redis' },
      { category: 'API & Integration', items: 'REST APIs, GraphQL, Webhooks, Postman' },
      { category: 'AI & LLMs', items: 'OpenAI API, Claude, Gemini, Azure OpenAI' },
      { category: 'AI Frameworks', items: 'LangChain, LangGraph, LlamaIndex, Hugging Face' },
      { category: 'RAG & Vector Databases', items: 'FAISS, ChromaDB, Pinecone, pgvector' },
      { category: 'Enterprise Integration', items: 'Salesforce, ServiceNow, SAP' },
      { category: 'Cloud & DevOps', items: 'AWS, Azure, Docker, Kubernetes, GitHub Actions, Terraform' },
      { category: 'Monitoring', items: 'Prometheus, Grafana, OpenTelemetry, Langfuse' }
    ],
    curriculum: [
      {
        module: 'Module 1: FDE Fundamentals & Solution Engineering',
        topics: [
          'Understanding the Forward Deployed Engineer role',
          'Business requirement analysis and problem identification',
          'Translating business challenges into technical solutions',
          'Technical documentation and solution architecture',
          'Client communication and stakeholder management'
        ]
      },
      {
        module: 'Module 2: Programming & Full Stack Development',
        topics: [
          'Python programming, OOP and data structures',
          'JavaScript, TypeScript and asynchronous programming',
          'React.js, Next.js and frontend development',
          'Backend development using FastAPI and Node.js',
          'Database integration, Git and software engineering practices'
        ]
      },
      {
        module: 'Module 3: APIs & Enterprise System Integration',
        topics: [
          'REST APIs, GraphQL and Webhooks',
          'API authentication using JWT and OAuth 2.0',
          'Third-party application and service integrations',
          'CRM, ERP and enterprise platform integrations',
          'Database connectivity and data processing',
          'Salesforce, ServiceNow and SAP fundamentals'
        ]
      },
      {
        module: 'Module 4: Applied AI & Generative AI Engineering',
        topics: [
          'Large Language Models and Prompt Engineering',
          'OpenAI, Claude and Gemini API integration',
          'Embeddings and Semantic Search',
          'Retrieval-Augmented Generation (RAG)',
          'Vector Databases and Knowledge Retrieval',
          'AI Chatbots and intelligent application development',
          'LangChain and LlamaIndex'
        ]
      },
      {
        module: 'Module 5: Agentic AI & Workflow Automation',
        topics: [
          'AI Agent architecture and development',
          'Tool Calling and Function Calling',
          'LangGraph and Agent Orchestration',
          'Multi-Agent Systems and task automation',
          'Enterprise workflow integration',
          'Human-in-the-Loop systems and AI evaluation'
        ]
      },
      {
        module: 'Module 6: Cloud, DevOps & Deployment',
        topics: [
          'AWS, Azure and Google Cloud fundamentals',
          'Cloud infrastructure and application deployment',
          'Docker and Kubernetes fundamentals',
          'CI/CD using GitHub Actions and Jenkins',
          'Infrastructure as Code using Terraform',
          'Environment configuration and cloud security'
        ]
      },
      {
        module: 'Module 7: Enterprise Architecture & Production Engineering',
        topics: [
          'System Design and Microservices Architecture',
          'Enterprise security and access management',
          'Logging, Monitoring and Distributed Tracing',
          'Prometheus, Grafana and OpenTelemetry',
          'AI application monitoring using Langfuse',
          'Performance optimization and troubleshooting',
          'Production deployment and incident management'
        ]
      },
      {
        module: 'Module 8: Client Delivery & Professional Engineering',
        topics: [
          'Requirement gathering and solution discovery',
          'Proof of Concept (PoC) development',
          'Technical presentations and solution demonstrations',
          'Agile development and project collaboration',
          'Client feedback and solution improvement',
          'Technical documentation and knowledge transfer'
        ]
      }
    ],
    outcomes: [
      'Translate business requirements into technical solutions.',
      'Develop full-stack applications and backend APIs.',
      'Integrate AI models and intelligent agents into business workflows.',
      'Connect enterprise platforms, databases and third-party services.',
      'Deploy applications using cloud and DevOps technologies.',
      'Manage production systems, monitoring and troubleshooting.',
      'Communicate technical solutions effectively with clients.'
    ],
    prerequisites: [
      'Basic programming knowledge and computer fundamentals.',
      'Familiarity with Python or any programming language is beneficial.',
      'Basic understanding of databases and web technologies.'
    ]
  }
};

export function getCourseOverview(program) {
  if (!program) return COURSE_OVERVIEWS[1];
  if (program.id && COURSE_OVERVIEWS[program.id]) {
    return COURSE_OVERVIEWS[program.id];
  }
  const byCode = Object.values(COURSE_OVERVIEWS).find(
    (c) => c.curriculumCode === program.curriculumCode
  );
  if (byCode) return byCode;

  const titleLower = (program.title || '').toLowerCase();
  if (titleLower.includes('java')) return COURSE_OVERVIEWS[1];
  if (titleLower.includes('python') || titleLower.includes('ai')) return COURSE_OVERVIEWS[2];
  if (titleLower.includes('react') || titleLower.includes('web')) return COURSE_OVERVIEWS[3];
  if (titleLower.includes('forward deployed') || titleLower.includes('fde')) return COURSE_OVERVIEWS[5];
  if (titleLower.includes('devops') || titleLower.includes('cloud')) return COURSE_OVERVIEWS[4];
  return COURSE_OVERVIEWS[1];
}
