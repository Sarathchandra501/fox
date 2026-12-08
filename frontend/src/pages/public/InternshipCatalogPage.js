import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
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
import { COMMON_PROGRAM_HIGHLIGHTS, getCourseOverview } from '../../data/courseOverviews';
import { DEFAULT_COURSES, dedupeCourses } from '../../data/catalogData';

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
      .then((res) => {
        const list = dedupeCourses(res.data?.data);
        setInternships(list.length > 0 ? list : DEFAULT_COURSES);
      })
      .catch(() => {
        setInternships(DEFAULT_COURSES);
      });
  }, []);

  const filteredInternships = internships.filter((item) => {
    const matchesSearch =
      (item.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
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
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0a3d62]/10 border border-[#0a3d62]/20 text-[#0a3d62] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Practical Engineering Tracks
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            Training Centre
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Five hands-on engineering tracks guided by working developers, with clear weekly milestones and code reviews.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search courses or technologies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10 pl-10 pr-4 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-[#0a3d62]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Courses' },
              { id: 'JAVA', label: 'Full Stack Java' },
              { id: 'PYTHON', label: 'Python & AI' },
              { id: 'WEB', label: 'Web Engineering' },
              { id: 'DEVOPS', label: 'Cloud DevOps' },
              { id: 'FDE', label: 'Applied AI (FDE)' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTech(tab.id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold transition ${
                  selectedTech === tab.id
                    ? 'bg-[#0a3d62] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {enrollError && (
          <div className="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{enrollError}</span>
            </div>
            <button
              type="button"
              onClick={() => setEnrollError('')}
              className="text-red-700 font-semibold hover:underline shrink-0 text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Courses Grid */}
        {filteredInternships.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {filteredInternships.map((program) => {
              const overview = getCourseOverview(program);
              const curriculumModules = overview?.curriculum || [];
              const prereqCourses = program.interconnections?.prerequisites || [];
              const nextCourses = program.interconnections?.nextTracks || [];
              const linkedSvc = program.interconnections?.linkedService;

              return (
                <div
                  key={`${program.id}-${program.curriculumCode}`}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-5 sm:p-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#1F4E5F]/10 text-[#1F4E5F]">
                        {program.technology}
                      </span>
                      <div className="flex items-center gap-2">
                        {program.level && (
                          <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {program.level}
                          </span>
                        )}
                        <span className="text-xs font-mono text-[#C68A2B] font-semibold">
                          {program.curriculumCode || program.code || overview?.curriculumCode || 'DFX-TRACK'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-[#0a3d62]">
                      {program.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {program.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-100 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <span>Duration: <strong>{program.duration}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <BookOpen className="w-4 h-4 text-[#3c6382]" />
                        <span><strong>{curriculumModules.length} Core Modules</strong></span>
                      </div>
                    </div>

                    {/* Course Curriculum (replaces Syllabus hours breakdown) */}
                    {curriculumModules.length > 0 && (
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" />
                          <span>Course Curriculum ({curriculumModules.length} Modules)</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {curriculumModules.map((mod) => (
                            <li key={mod.module} className="flex items-start gap-2 leading-relaxed">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0 mt-1.5" />
                              <span className="font-medium text-slate-800">{mod.module}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Pathway Connections */}
                    {(prereqCourses.length > 0 || nextCourses.length > 0 || linkedSvc) && (
                      <div className="bg-[#0a3d62]/[0.03] p-3.5 rounded-xl border border-[#3c6382]/20 space-y-2 text-xs">
                        <div className="font-bold text-[#0a3d62] uppercase tracking-wider flex items-center gap-1.5">
                          <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Learning Pathway
                        </div>

                        {prereqCourses.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 font-medium">Recommended first:</span>
                            {prereqCourses.map((p) => (
                              <span key={p.id} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[#0a3d62] font-semibold">
                                {p.title}
                              </span>
                            ))}
                          </div>
                        )}

                        {nextCourses.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 font-medium">Next track:</span>
                            {nextCourses.map((n) => (
                              <span key={n.id} className="px-2 py-0.5 rounded bg-[#fdf8ee] border border-[#C68A2B]/30 text-[#0a3d62] font-semibold">
                                {n.title}
                              </span>
                            ))}
                          </div>
                        )}

                        {linkedSvc && (
                          <div className="pt-0.5 flex flex-wrap items-center gap-1.5 text-slate-600">
                            <Layers className="w-3.5 h-3.5 text-[#3c6382] shrink-0" />
                            <span>Practice link:</span>
                            <Link to={`/services#${linkedSvc.id}`} className="font-semibold text-[#3c6382] hover:underline">
                              {linkedSvc.title}
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="bg-slate-50 px-5 sm:px-7 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 shrink-0" /> Academic Credit Eligible
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setOverviewProgram(program)}
                        className="h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-sm shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Course Overview</span>
                      </button>

                      {isAuthenticated && isStudent ? (
                        <button
                          type="button"
                          disabled={enrollingId === program.id}
                          onClick={() => handleEnroll(program.id)}
                          className="h-9 px-4 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 shrink-0"
                        >
                          <span>{enrollingId === program.id ? 'Enrolling...' : 'Enroll Now'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <Link
                          to="/register"
                          className="h-9 px-4 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-sm shrink-0"
                        >
                          <span>Apply Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
            <h3 className="text-lg font-bold text-[#0a3d62]">No matching courses found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Clear your search or pick another track filter to view all courses.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedTech('ALL');
              }}
              className="h-10 px-5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold transition"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Standardized Training Highlights */}
        <Reveal3DSection delayMs={60}>
          <div className="mt-14 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 lg:p-10">
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C68A2B]">
                Included In Every Track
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
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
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
