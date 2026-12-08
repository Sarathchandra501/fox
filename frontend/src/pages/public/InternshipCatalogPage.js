import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  Users,
  ShieldCheck,
  Search,
  CheckCircle,
  ArrowRight,
  AlertCircle,
  GitBranch,
  Layers,
  BookOpen
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CourseOverviewModal from '../../components/common/CourseOverviewModal';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { COMMON_PROGRAM_HIGHLIGHTS } from '../../data/courseOverviews';

const InternshipCatalogPage = () => {
  const [internships, setInternships] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState('ALL');
  const [enrollingId, setEnrollingId] = useState(null);
  const [enrollError, setEnrollError] = useState('');
  const [overviewProgram, setOverviewProgram] = useState(null);
  const { isAuthenticated, isStudent } = useAuth();
  const navigate = useNavigate();

  const handleEnroll = async (internshipId) => {
    setEnrollingId(internshipId);
    setEnrollError('');
    try {
      await api.post('/student/enroll', { internshipId });
      navigate('/student/dashboard');
    } catch (err) {
      setEnrollError(err.response?.data?.message || 'Unable to enroll right now. Please try again.');
    } finally {
      setEnrollingId(null);
    }
  };

  useEffect(() => {
    api.get('/internships/catalog')
      .then(res => {
        setInternships(res.data.data || []);
      })
      .catch(() => {
        setInternships([
          {
            id: 1,
            title: 'Enterprise Full Stack Java & Cloud Development',
            technology: 'Java / Spring Boot / React',
            duration: '16 Weeks',
            level: 'Intermediate -> Capstone',
            description: 'Comprehensive industry immersion covering microservices architecture, Spring Security 6, JWT stateless authentication, Spring Data JPA/Hibernate, React.js frontend, Docker containerization, and AWS CI/CD pipelines.',
            prerequisites: 'Core Java, OOPs Concepts, Basic Relational Databases',
            syllabusSummary: 'Module 1: Advanced Java, Streams & Concurrency; Module 2: Spring Boot 3 Microservices & REST APIs; Module 3: Modern React.js & Context API; Module 4: Docker, Kubernetes & Cloud Deployment',
            maxSeats: 60,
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
            description: 'Industry-led practical training in Python backend programming, data pipelines, RESTful APIs, and practical AI/Machine Learning models for enterprise data analytics and predictive modeling.',
            prerequisites: 'Python Fundamentals, Basic Linear Algebra & Statistics',
            syllabusSummary: 'Module 1: Advanced Python & AsyncIO; Module 2: Django REST Framework & SQL; Module 3: Data Analytics with Pandas & NumPy; Module 4: Applied Machine Learning with TensorFlow & Scikit-learn',
            maxSeats: 50,
            curriculumCode: 'DFX-CSE-INT-2026-02',
            isActive: true,
            interconnections: {
              prerequisites: [],
              nextTracks: [{ id: 4, title: 'Enterprise Automation & Cloud DevOps', curriculumCode: 'DFX-CSE-INT-2026-04' }],
              linkedService: { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
            }
          },
          {
            id: 3,
            title: 'Modern Web Engineering & React Ecosystem',
            technology: 'React.js / Node.js / Tailwind CSS',
            duration: '12 Weeks',
            level: 'Foundation -> Applied',
            description: 'Hands-on enterprise frontend engineering with modern React 18+, Tailwind CSS design tokens, state machines, REST integrations, and high-performance WCAG accessibility compliance.',
            prerequisites: 'HTML5, CSS3, Modern JavaScript ES6+',
            syllabusSummary: 'Module 1: Modern JavaScript & DOM Optimization; Module 2: React Functional Components & Custom Hooks; Module 3: Context API, Redux Toolkit & State Flow; Module 4: RESTful API Integration & Tailwind UI',
            maxSeats: 50,
            curriculumCode: 'DFX-CSE-INT-2026-03',
            isActive: true,
            interconnections: {
              prerequisites: [],
              nextTracks: [{ id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' }],
              linkedService: { id: 'branding-identity', title: 'Branding, UI/UX & Corporate Identity' }
            }
          },
          {
            id: 4,
            title: 'Enterprise Automation & Cloud DevOps',
            technology: 'Docker / Kubernetes / Jenkins / AWS',
            duration: '16 Weeks',
            level: 'Advanced Specialization',
            description: 'Real-world infrastructure automation, cloud orchestration, containerization, and continuous delivery production release strategies for scalable web systems.',
            prerequisites: 'Linux CLI, Basic Networking, Git fundamentals',
            syllabusSummary: 'Module 1: Linux Administration & Shell Scripting; Module 2: Docker Multi-Stage Containerization; Module 3: CI/CD Pipelines with GitHub Actions & Jenkins; Module 4: Kubernetes Cluster Management',
            maxSeats: 40,
            curriculumCode: 'DFX-CSE-INT-2026-04',
            isActive: true,
            interconnections: {
              prerequisites: [
                { id: 1, title: 'Enterprise Full Stack Java & Cloud Development', curriculumCode: 'DFX-CSE-INT-2026-01' },
                { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' }
              ],
              nextTracks: [],
              linkedService: { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
            }
          },
          {
            id: 5,
            title: 'Forward Deployed Engineering (FDE) & Applied AI Solutions',
            technology: 'Python / FastAPI / React / LangGraph / AWS',
            duration: '16 Weeks',
            level: 'Advanced Applied Engineering',
            description: 'Comprehensive engineering program combining software development, Generative & Agentic AI, enterprise system integrations (Salesforce, ServiceNow, SAP), workflow automation, and cloud-native observability.',
            prerequisites: 'Basic programming knowledge, familiarity with Python or any language, and web/database basics',
            syllabusSummary: 'Module 1: FDE Fundamentals; Module 2-3: Full Stack & Enterprise APIs; Module 4-5: Applied RAG & Agentic AI (LangGraph); Module 6-8: Cloud, Observability & Client Delivery',
            maxSeats: 45,
            curriculumCode: 'DFX-CSE-INT-2026-05',
            isActive: true,
            interconnections: {
              prerequisites: [
                { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' },
                { id: 3, title: 'Modern Web Engineering & React Ecosystem', curriculumCode: 'DFX-CSE-INT-2026-03' }
              ],
              nextTracks: [],
              linkedService: { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
            }
          },
          {
            id: 5,
            title: 'Forward Deployed Engineering (FDE) & Applied AI Solutions',
            technology: 'Python / FastAPI / React / LangGraph / AWS',
            duration: '16 Weeks',
            level: 'Advanced Applied Engineering',
            description: 'Comprehensive engineering program combining software development, Generative & Agentic AI, enterprise system integrations (Salesforce, ServiceNow, SAP), workflow automation, and cloud-native observability.',
            prerequisites: 'Basic programming knowledge, familiarity with Python or any language, and web/database basics',
            syllabusSummary: 'Module 1: FDE Fundamentals; Module 2-3: Full Stack & Enterprise APIs; Module 4-5: Applied RAG & Agentic AI (LangGraph); Module 6-8: Cloud, Observability & Client Delivery',
            maxSeats: 45,
            curriculumCode: 'DFX-CSE-INT-2026-05',
            isActive: true,
            interconnections: {
              prerequisites: [
                { id: 2, title: 'Python Development & Applied AI/ML', curriculumCode: 'DFX-CSE-INT-2026-02' },
                { id: 3, title: 'Modern Web Engineering & React Ecosystem', curriculumCode: 'DFX-CSE-INT-2026-03' }
              ],
              nextTracks: [],
              linkedService: { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
            }
          }
        ]);
      });
  }, []);

  const filteredInternships = internships.filter(item => {
    const matchesSearch = (item.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.technology || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (selectedTech === 'ALL') return matchesSearch;
    if (selectedTech === 'JAVA') return matchesSearch && (item.technology || '').toLowerCase().includes('java');
    if (selectedTech === 'PYTHON') return matchesSearch && (item.technology || '').toLowerCase().includes('python');
    if (selectedTech === 'WEB') return matchesSearch && (item.technology || '').toLowerCase().includes('react');
    if (selectedTech === 'DEVOPS') return matchesSearch && (item.technology || '').toLowerCase().includes('docker');
    if (selectedTech === 'FDE') return matchesSearch && ((item.title || '').toLowerCase().includes('forward deployed') || (item.technology || '').toLowerCase().includes('langgraph'));
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50/84 backdrop-blur-md py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0a3d62]/10 border border-[#0a3d62]/30 text-[#0a3d62] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Interconnected Courses & Technical Pathways
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            Training Centre — Courses & Programs
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Structured, interconnected engineering tracks linking prerequisite skills, modular deliverables, commercial service practices, and advanced specializations.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search courses by technology or keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#0a3d62]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {[
              { id: 'ALL', label: 'All Courses' },
              { id: 'JAVA', label: 'Full Stack Java' },
              { id: 'PYTHON', label: 'Python & AI' },
              { id: 'WEB', label: 'Web Engineering' },
              { id: 'DEVOPS', label: 'Cloud DevOps' },
              { id: 'FDE', label: 'FDE & Applied AI' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTech(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  selectedTech === tab.id ? 'bg-[#0a3d62] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {enrollError && (
          <div className="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{enrollError}</span>
            </div>
            <button
              type="button"
              onClick={() => setEnrollError('')}
              className="text-red-700 font-bold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Courses Grid */}
        {filteredInternships.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredInternships.map((program) => {
              const prereqCourses = program.interconnections?.prerequisites || [];
              const nextCourses = program.interconnections?.nextTracks || [];
              const linkedSvc = program.interconnections?.linkedService;
              return (
                <div
                  key={program.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded bg-[#1F4E5F]/10 text-[#1F4E5F] border border-[#1F4E5F]/20">
                        {program.technology}
                      </span>
                      <div className="flex items-center gap-2">
                        {program.level && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {program.level}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-[#C68A2B] bg-[#fdf8ee] px-2 py-0.5 rounded border border-[#C68A2B]/30 font-semibold">
                          {program.curriculumCode || program.code || 'DFX-INT-TRACK'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-[#0a3d62]">
                      {program.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {program.description}
                    </p>

                    <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <span>Duration: <strong>{program.duration}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <Users className="w-4 h-4 text-[#3c6382]" />
                        <span>Cohort Size: <strong>{program.maxSeats || 50} Seats</strong></span>
                      </div>
                    </div>

                    {/* Course Modules Breakdown */}
                    {program.modules && program.modules.length > 0 ? (
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" /> Course Syllabus Modules ({program.modules.length})
                        </h4>
                        <ul className="space-y-1 text-[11px] text-slate-700">
                          {program.modules.map((m, idx) => (
                            <li key={m.id || idx} className="flex items-center justify-between gap-2">
                              <span>{idx + 1}. {m.title}</span>
                              <span className="font-mono text-[10px] text-slate-500 shrink-0">{m.hours}h</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-600 bg-[#fbf4f9] p-3 rounded-lg border border-[#f0dae9]">
                        <strong className="text-slate-800 block mb-0.5">Curriculum Modules:</strong>
                        {program.syllabusSummary}
                      </div>
                    )}

                    {/* Course Interconnections Box */}
                    <div className="bg-[#0a3d62]/[0.03] p-3.5 rounded-xl border border-[#3c6382]/20 space-y-2 text-[11px]">
                      <div className="font-bold text-[#0a3d62] uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Course Pathway Interconnections
                      </div>

                      {prereqCourses.length > 0 && (
                        <div>
                          <span className="text-slate-500 font-semibold">Foundation / Prerequisites: </span>
                          {prereqCourses.map(p => (
                            <span key={p.id} className="inline-block mr-1.5 mt-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0a3d62] font-semibold">
                              ← {p.title}
                            </span>
                          ))}
                        </div>
                      )}

                      {nextCourses.length > 0 && (
                        <div>
                          <span className="text-slate-500 font-semibold">Recommended Next Track: </span>
                          {nextCourses.map(n => (
                            <span key={n.id} className="inline-block mr-1.5 mt-1 px-2 py-0.5 rounded bg-[#fdf8ee] border border-[#C68A2B]/30 text-[#0a3d62] font-semibold">
                              → {n.title}
                            </span>
                          ))}
                        </div>
                      )}

                      {linkedSvc && (
                        <div className="pt-1 flex items-center gap-1.5 text-slate-600">
                          <Layers className="w-3.5 h-3.5 text-[#3c6382] shrink-0" />
                          <span>Aligned Enterprise Practice: </span>
                          <Link to={`/services#${linkedSvc.id}`} className="font-bold text-[#3c6382] hover:underline">
                            {linkedSvc.title}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="bg-slate-50 px-6 sm:px-7 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="text-xs text-emerald-700 font-bold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 shrink-0" /> Credit &amp; Certificate Eligible
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOverviewProgram(program)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold transition shadow-sm shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Course Overview</span>
                      </button>

                      {isAuthenticated && isStudent ? (
                        <button
                          type="button"
                          disabled={enrollingId === program.id}
                          onClick={() => handleEnroll(program.id)}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold transition shadow-sm disabled:opacity-50 shrink-0"
                        >
                          {enrollingId === program.id ? 'Enrolling...' : 'Enroll in Course'} <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <Link
                          to="/register"
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold transition shadow-sm shrink-0"
                        >
                          Register to Enroll <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center space-y-3">
            <h3 className="text-lg font-bold text-[#0a3d62]">No matching courses found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try clearing your search keyword or switching the technology filter to view all available engineering cohorts.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedTech('ALL');
              }}
              className="px-4 py-2 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold transition"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Common Training Methodology & Program Highlights across Courses 1-4 */}
        <Reveal3DSection delayMs={80}>
          <div className="mt-14 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 lg:p-10">
            <div className="max-w-3xl mb-8">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C68A2B]">
                Standardized Across All 5 Training Tracks
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62] mt-1">
                {COMMON_PROGRAM_HIGHLIGHTS.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {COMMON_PROGRAM_HIGHLIGHTS.sections.map((section) => (
                <div
                  key={section.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <h3 className="text-sm font-extrabold text-[#0a3d62] border-l-4 border-[#C68A2B] pl-2.5 mb-3">
                    {section.title}
                  </h3>
                  <ul className="space-y-2">
                    {section.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal3DSection>
      </div>

      <CourseOverviewModal
        isOpen={Boolean(overviewProgram)}
        onClose={() => setOverviewProgram(null)}
        program={overviewProgram}
        isStudentAuthenticated={isAuthenticated && isStudent}
        enrolling={overviewProgram ? enrollingId === overviewProgram.id : false}
        onEnroll={handleEnroll}
      />
    </div>
  );
};

export default InternshipCatalogPage;
