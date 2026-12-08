import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  BookOpen,
  CheckCircle2,
  Cpu,
  Layers,
  Award,
  ArrowRight,
  ChevronDown,
  Clock,
  Users,
  Sparkles
} from 'lucide-react';
import { COMMON_PROGRAM_HIGHLIGHTS, getCourseOverview } from '../../data/courseOverviews';

const CourseOverviewModal = ({ isOpen, onClose, program, onEnroll, isStudentAuthenticated, enrolling }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedModules, setExpandedModules] = useState(() => new Set([0, 1]));

  const overview = getCourseOverview(program);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('overview');
      setExpandedModules(new Set(overview.curriculum.map((_, idx) => idx)));
    }
  }, [isOpen, overview]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !program) return null;

  const toggleModule = (idx) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const expandAllModules = () => {
    setExpandedModules(new Set(overview.curriculum.map((_, idx) => idx)));
  };

  const collapseAllModules = () => {
    setExpandedModules(new Set());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-overview-modal-title"
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800 field-transition-forward"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="bg-gradient-to-r from-[#061e33] via-[#0a3d62] to-[#1F4E5F] text-white px-6 py-5 sm:px-8 sm:py-6 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course overview"
            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-wrap items-center gap-2 pr-10 mb-2">
            <span className="px-2.5 py-0.5 rounded bg-[#C68A2B] text-slate-950 font-mono text-[11px] font-bold">
              TRACK {overview.codeNumber}
            </span>
            <span className="px-2.5 py-0.5 rounded bg-white/10 border border-white/20 font-mono text-[11px] text-sky-200">
              {program.curriculumCode || overview.curriculumCode}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-200 ml-1">
              <Clock className="w-3.5 h-3.5 text-[#C68A2B]" /> {program.duration || '12–16 Weeks'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-200">
              <Users className="w-3.5 h-3.5 text-sky-300" /> {program.maxSeats || 50} Seats
            </span>
          </div>

          <h2 id="course-overview-modal-title" className="text-xl sm:text-2xl font-extrabold font-heading pr-8">
            {overview.codeNumber}. {overview.title}
          </h2>

          {/* Interactive Tab Switcher */}
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'Course Overview & Tools', icon: BookOpen },
              { id: 'curriculum', label: `Course Curriculum (${overview.curriculum.length} Modules)`, icon: Layers },
              { id: 'methodology', label: 'Training Methodology & Highlights', icon: Sparkles }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === id
                    ? 'bg-white text-[#0a3d62] shadow-md'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-slate-50/70">
          {activeTab === 'overview' && (
            <div key="overview" className="space-y-6 field-transition-forward">
              {/* Course Overview */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2 mb-2.5">
                  <BookOpen className="w-4 h-4 text-[#C68A2B]" /> Course Overview
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{overview.overview}</p>
              </div>

              {/* Technologies & Tools */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2 mb-4">
                  <Cpu className="w-4 h-4 text-[#C68A2B]" /> Technologies &amp; Tools
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {overview.technologies.map((tech) => (
                    <div
                      key={tech.category}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5"
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#1F4E5F]">
                        {tech.category}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
                        {tech.items}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Learning Outcomes */}
              <div className="bg-[#0a3d62]/[0.04] rounded-2xl border border-[#3c6382]/25 p-5 sm:p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2 mb-3">
                  <Award className="w-4 h-4 text-[#C68A2B]" /> Learning Outcomes
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {overview.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {overview.prerequisites && overview.prerequisites.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-[#C68A2B]" /> Recommended Prerequisites
                  </h3>
                  <ul className="space-y-2">
                    {overview.prerequisites.map((req) => (
                      <li key={req} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-[#3c6382] shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === 'curriculum' && (
            <div key="curriculum" className="space-y-4 field-transition-forward">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#C68A2B]" /> Course Curriculum ({overview.curriculum.length} Modules)
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={expandAllModules}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#0a3d62] font-semibold text-[#0a3d62]"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={collapseAllModules}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#0a3d62] font-semibold text-slate-600"
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {overview.curriculum.map((mod, idx) => {
                  const isOpen = expandedModules.has(idx);
                  return (
                    <div
                      key={mod.module}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleModule(idx)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                      >
                        <span className="text-sm font-bold text-[#0a3d62]">{mod.module}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#C68A2B] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-4 pt-1 border-t border-slate-100 bg-slate-50/50">
                          <ul className="space-y-2 pt-2">
                            {mod.topics.map((topic) => (
                              <li
                                key={topic}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700"
                              >
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{topic}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'methodology' && (
            <div key="methodology" className="space-y-5 field-transition-forward">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0a3d62] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C68A2B]" /> {COMMON_PROGRAM_HIGHLIGHTS.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Standardized across all Training Centre cohorts to guarantee real-world execution, mentorship, and career readiness.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COMMON_PROGRAM_HIGHLIGHTS.sections.map((section) => (
                  <div
                    key={section.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
                  >
                    <h4 className="text-sm font-extrabold text-[#0a3d62] border-l-4 border-[#C68A2B] pl-2.5 mb-3">
                      {section.title}
                    </h4>
                    <ul className="space-y-2">
                      {section.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            Includes <strong className="text-slate-800">{overview.curriculum.length} Modules</strong> &amp; Training Methodology Deliverables
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
            >
              Close
            </button>

            {isStudentAuthenticated && onEnroll ? (
              <button
                type="button"
                disabled={enrolling}
                onClick={() => onEnroll(program.id)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs transition shadow-sm disabled:opacity-60"
              >
                <span>{enrolling ? 'Enrolling...' : 'Enroll in This Course'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                to="/register"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs transition shadow-sm"
              >
                <span>Register to Enroll</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseOverviewModal;
