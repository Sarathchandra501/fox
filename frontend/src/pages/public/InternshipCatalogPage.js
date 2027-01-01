import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
import CourseRegistrationModal, { clearPendingEnrollCourse } from '../../components/common/CourseRegistrationModal';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import Reveal3DSection from '../../components/common/Reveal3DSection';
import { COMMON_PROGRAM_HIGHLIGHTS, getCourseOverview } from '../../data/courseOverviews';
import { DEFAULT_COURSES, dedupeCourses } from '../../data/catalogData';
import { MOTION_EASE } from '../../components/common/MotionPrimitives';

const InternshipCatalogPage = () => {
  const { slug } = useParams();
  const [internships, setInternships] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState('ALL');
  const [enrollingId, setEnrollingId] = useState(null);
  const [enrollError, setEnrollError] = useState('');
  const [overviewProgram, setOverviewProgram] = useState(null);
  const [registrationCourse, setRegistrationCourse] = useState(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const { isAuthenticated, isStudent, user, updateUserProfile } = useAuth();
  const navigate = useNavigate();

  const openEnrollFlow = (program) => {
    setEnrollError('');
    setOverviewProgram(null);
    setRegistrationCourse(program);
  };

  const handleCompleteCourseRegistration = async (internshipId, registrationDetails) => {
    setEnrollingId(internshipId);
    setEnrollError('');
    try {
      const res = await api.post('/student/enroll', { internshipId, registrationDetails });
      if (res.data?.data?.user && updateUserProfile) {
        updateUserProfile(res.data.data.user);
      }
      clearPendingEnrollCourse();
      setRegistrationCourse(null);
      navigate('/student/dashboard', {
        state: { enrolledCourseId: internshipId }
      });
    } catch (err) {
      setEnrollError(err.response?.data?.message || 'Unable to complete course registration right now. Please try again.');
    } finally {
      setEnrollingId(null);
    }
  };

  useEffect(() => {
    api.get('/internships/catalog')
      .then((res) => {
        const list = dedupeCourses(res.data?.data);
        const resolved = list.length > 0 ? list : DEFAULT_COURSES;
        setInternships(resolved);
        if (slug) {
          const match = resolved.find((c) => c.slug === slug);
          if (match) setOverviewProgram(match);
        }
      })
      .catch(() => {
        setInternships(DEFAULT_COURSES);
        if (slug) {
          const match = DEFAULT_COURSES.find((c) => c.slug === slug);
          if (match) setOverviewProgram(match);
        }
      });
  }, [slug]);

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
    <div className="min-h-screen bg-transparent text-slate-100">

      {/* Translucent 3D Hero Band */}
      <section className="bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Practical Engineering Tracks
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Training Center
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Five hands-on engineering tracks guided by working developers, with clear weekly milestones and code reviews.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(true)}
                  className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition shadow-md"
                >
                  Enquire Now <ArrowRight className="w-4 h-4" />
                </button>
              ) : isStudent ? (
                <Link
                  to="/student/dashboard"
                  className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition shadow-md"
                >
                  Open Student Portal <ArrowRight className="w-4 h-4" />
                </Link>
              ) : null}
              <Link
                to="/mous"
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center transition shadow-sm"
              >
                College MOUs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Translucent Catalog Content Band */}
      <section className="bg-[#041323]/35 backdrop-blur-[2px] border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Search & Filter Toolbar */}
        <div className="bg-[#071c30]/85 backdrop-blur-xl p-4 rounded-2xl border border-white/15 shadow-lg mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search courses or technologies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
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
            ].map((tab) => {
              const selected = selectedTech === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTech(tab.id)}
                  className={`liquid-swap-item relative h-9 px-3.5 rounded-full text-xs font-semibold transition-colors ${
                    selected
                      ? 'text-[#fef3c7]'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="catalog-filter-pill"
                      transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                      className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {enrollError && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-sm flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{enrollError}</span>
            </div>
            <button
              type="button"
              onClick={() => setEnrollError('')}
              className="text-red-200 font-semibold hover:underline shrink-0 text-xs"
            >
              Undo
            </button>
          </div>
        )}

        {/* Courses Grid */}
        <AnimatePresence mode="wait">
          {filteredInternships.length > 0 ? (
            <motion.div
              key={selectedTech}
              initial={{ opacity: 0, y: 12, rotateX: 3 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -8, rotateX: -2 }}
              transition={{ duration: 0.25, ease: MOTION_EASE }}
              style={{ transformPerspective: 1200 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
            >
              {filteredInternships.map((program) => {
              const overview = getCourseOverview(program);
              const curriculumModules = overview?.curriculum || [];
              const prereqCourses = program.interconnections?.prerequisites || [];
              const nextCourses = program.interconnections?.nextTracks || [];
              const linkedSvc = program.interconnections?.linkedService;

              return (
                <PerspectiveCard3D
                  key={`${program.id}-${program.curriculumCode}`}
                  className="bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 hover:border-[#C68A2B]/45 overflow-hidden transition-colors duration-200"
                >
                  <div className="p-5 sm:p-7 space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/[0.08] text-slate-200 max-w-full break-words">
                        {program.technology}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        {program.level && (
                          <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-white/[0.05] text-slate-300 max-w-full break-words">
                            {program.level}
                          </span>
                        )}
                        <span className="text-xs font-mono text-slate-400 font-medium break-all">
                          {program.curriculumCode || program.code || overview?.curriculumCode || 'DFX-TRACK'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-white break-words">
                      {program.title}
                    </h3>

                    <p className="text-sm text-slate-300 leading-relaxed break-words">
                      {program.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-white/[0.08] text-xs sm:text-sm">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Clock className="w-4 h-4 text-[#C68A2B]" />
                        <span>Est. Duration: <strong className="text-white">{program.duration}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        <span><strong className="text-white">{curriculumModules.length} Core Modules</strong></span>
                      </div>
                    </div>

                    {/* Course Curriculum */}
                    {curriculumModules.length > 0 && (
                      <div className="bg-[#041221]/70 p-4 rounded-xl border border-white/[0.07] space-y-2.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" />
                          <span>Course Curriculum ({curriculumModules.length} Modules)</span>
                        </h4>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-300">
                          {curriculumModules.map((mod) => (
                            <li key={mod.module} className="flex items-start gap-2 leading-relaxed">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0 mt-1.5" />
                              <span className="font-medium text-slate-200">{mod.module}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Pathway Connections */}
                    {(prereqCourses.length > 0 || nextCourses.length > 0 || linkedSvc) && (
                      <div className="bg-white/[0.04] p-3.5 rounded-xl border border-white/[0.08] space-y-2 text-xs">
                        <div className="font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                          <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Learning Pathway
                        </div>

                        {prereqCourses.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-400 font-medium">Recommended first:</span>
                            {prereqCourses.map((p) => (
                              <span key={p.id} className="px-2 py-0.5 rounded bg-[#0d2236] border border-white/10 text-slate-100 font-semibold max-w-full break-words">
                                {p.title}
                              </span>
                            ))}
                          </div>
                        )}

                        {nextCourses.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-400 font-medium">Next track:</span>
                            {nextCourses.map((n) => (
                              <span key={n.id} className="px-2 py-0.5 rounded bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648] font-semibold max-w-full break-words">
                                {n.title}
                              </span>
                            ))}
                          </div>
                        )}

                        {linkedSvc && (
                          <div className="pt-0.5 flex flex-wrap items-center gap-1.5 text-slate-300">
                            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Practice link:</span>
                            <Link to={`/services#${linkedSvc.id}`} className="font-semibold text-[#e0a648] hover:underline">
                              {linkedSvc.title}
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="bg-[#041221]/65 px-5 sm:px-7 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={() => setOverviewProgram(program)}
                        className="h-10 sm:h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-sm shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#e0a648]" />
                        <span>Course Overview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEnrollFlow(program)}
                        className="btn-sheen h-10 sm:h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition shadow-sm shrink-0"
                      >
                        <span>Enroll Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                  </div>
                </PerspectiveCard3D>
              );
            })}
            </motion.div>
          ) : (
            <motion.div
              key="empty-courses"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-10 text-center space-y-3"
            >
              <h3 className="text-lg font-bold text-white">No matching courses found</h3>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Clear your search or pick another track filter to view all courses.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedTech('ALL');
                }}
                className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold transition"
              >
                Reset Filters
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Standardized Training Highlights */}
        <Reveal3DSection delayMs={60}>
          <div className="mt-14 bg-[#071c30]/75 backdrop-blur-xl rounded-3xl border border-white/15 shadow-xl p-6 sm:p-8 lg:p-10">
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                Included In Every Track
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                {COMMON_PROGRAM_HIGHLIGHTS.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {COMMON_PROGRAM_HIGHLIGHTS.sections.map((section) => (
                <div
                  key={section.id}
                  className="rounded-2xl border border-white/10 bg-[#041221]/70 p-5"
                >
                  <h3 className="text-sm font-extrabold text-white border-l-4 border-[#C68A2B] pl-2.5 mb-3">
                    {section.title}
                  </h3>
                  <ul className="space-y-2">
                    {section.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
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
      </section>

      {/* Bottom 3D CTA Band */}
      <section className="bg-[#041221]/55 backdrop-blur-md border-t border-white/10 text-white py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Start Your Cohort
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Ready to join an upcoming engineering track?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Create your student account to enroll, track daily engineering logs, and earn mentor-reviewed project milestones.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to={isAuthenticated && isStudent ? '/student/dashboard' : '/register'}
              className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition shadow-md"
            >
              {isAuthenticated && isStudent ? 'Go to Dashboard' : 'Apply Now'} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center transition shadow-sm"
            >
              IT Services
            </Link>
          </div>
        </div>
      </section>

      <CourseOverviewModal
        isOpen={Boolean(overviewProgram)}
        onClose={() => setOverviewProgram(null)}
        program={overviewProgram}
        isStudentAuthenticated={isAuthenticated && isStudent}
        enrolling={overviewProgram ? enrollingId === overviewProgram.id : false}
        onEnroll={openEnrollFlow}
      />

      <CourseRegistrationModal
        isOpen={Boolean(registrationCourse)}
        onClose={() => setRegistrationCourse(null)}
        course={registrationCourse}
        user={user}
        isStudentAuthenticated={isAuthenticated && isStudent}
        onSubmitRegistration={handleCompleteCourseRegistration}
        submitting={registrationCourse ? enrollingId === registrationCourse.id : false}
        serverError={enrollError}
      />

      <ServiceEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        mode="TRAINING"
        initialService={internships[0]?.title || DEFAULT_COURSES[0].title}
        servicesList={internships.length > 0 ? internships : DEFAULT_COURSES}
      />
    </div>
  );
};

export default InternshipCatalogPage;
