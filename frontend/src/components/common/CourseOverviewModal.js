import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MOTION_EASE } from './MotionPrimitives';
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
  Sparkles
} from 'lucide-react';
import { COMMON_PROGRAM_HIGHLIGHTS, getCourseOverview } from '../../data/courseOverviews';
import { useModalLock } from './useModalLock';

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

  useModalLock(isOpen, onClose);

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

  return createPortal(
    <AnimatePresence>
      {isOpen && program && (
        <motion.div
          key="course-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-overview-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-5 overscroll-contain"
          onClick={onClose}
        >
          <motion.div
            key="course-modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18, rotateX: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12, rotateX: -2 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            style={{ transformPerspective: 1200 }}
            className="modal-panel-fullscreen bg-[#071c30]/95 backdrop-blur-xl sm:rounded-3xl border-0 sm:border sm:border-white/15 shadow-2xl w-full sm:max-w-4xl overscroll-contain text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Top Modal Header */}
        <div className="bg-[#041221]/85 border-b border-white/10 text-white px-6 py-5 sm:px-8 sm:py-6 relative shrink-0">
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
            <span className="px-2.5 py-0.5 rounded bg-white/[0.06] border border-white/10 font-mono text-[11px] text-slate-200">
              {program.curriculumCode || overview.curriculumCode}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-200 ml-1">
              <Clock className="w-3.5 h-3.5 text-[#C68A2B]" /> {program.duration || '12–16 Weeks'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-200">
              <Layers className="w-3.5 h-3.5 text-slate-400" /> {overview.curriculum.length} Modules
            </span>
          </div>

          <h2 id="course-overview-modal-title" className="text-xl sm:text-2xl font-extrabold font-heading pr-8">
            {overview.codeNumber}. {overview.title}
          </h2>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
            The duration shown is an estimate. We will confirm the schedule during onboarding based on your selected program and institutional requirements.
          </p>

          {/* Interactive Tab Switcher */}
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'Course Overview & Tools', icon: BookOpen },
              { id: 'curriculum', label: `Course Curriculum (${overview.curriculum.length} Modules)`, icon: Layers },
              { id: 'methodology', label: 'Training Methodology & Highlights', icon: Sparkles }
            ].map(({ id, label, icon: Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`liquid-swap-item relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'text-[#fef3c7]'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="course-modal-tab"
                      transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                      className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <Icon className={`relative z-10 w-3.5 h-3.5 ${selected ? 'text-[#e0a648]' : ''}`} />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-[#071c30]/40">
          {activeTab === 'overview' && (
            <div key="overview" className="space-y-6 field-transition-forward">
              {/* Course Overview */}
              <div className="bg-[#041221]/75 rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0a648] flex items-center gap-2 mb-2.5">
                  <BookOpen className="w-4 h-4 text-[#C68A2B]" /> Course Overview
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">{overview.overview}</p>
              </div>

              {/* Technologies & Tools */}
              <div className="bg-[#041221]/75 rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 mb-4">
                  <Cpu className="w-4 h-4 text-[#C68A2B]" /> Technologies &amp; Tools
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {overview.technologies.map((tech) => (
                    <div
                      key={tech.category}
                      className="rounded-xl border border-white/10 bg-white/5 p-3.5"
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#e0a648]">
                        {tech.category}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-white mt-1">
                        {tech.items}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Learning Outcomes */}
              <div className="bg-white/[0.04] rounded-2xl border border-white/[0.08] p-5 sm:p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 mb-3">
                  <Award className="w-4 h-4 text-[#C68A2B]" /> Learning Outcomes
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {overview.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {overview.prerequisites && overview.prerequisites.length > 0 && (
                <div className="bg-[#041221]/75 rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0a648] flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-[#C68A2B]" /> Recommended Prerequisites
                  </h3>
                  <ul className="space-y-2">
                    {overview.prerequisites.map((req) => (
                      <li key={req} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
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
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0a648] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#C68A2B]" /> Course Curriculum ({overview.curriculum.length} Modules)
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={expandAllModules}
                    className="px-2.5 py-1 rounded-lg bg-[#102b44] border border-slate-500/45 hover:border-[#C68A2B] font-semibold text-white"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={collapseAllModules}
                    className="px-2.5 py-1 rounded-lg bg-[#102b44] border border-slate-500/45 hover:border-slate-400 font-semibold text-slate-200"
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
                      className="bg-[#041221]/75 rounded-2xl border border-white/10 shadow-sm overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleModule(idx)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-white/5 transition"
                      >
                        <span className="text-sm font-bold text-white">{mod.module}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#C68A2B] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-4 pt-1 border-t border-white/10 bg-white/[0.03]">
                          <ul className="space-y-2 pt-2">
                            {mod.topics.map((topic, idx) => (
                              <li
                                key={topic}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                              >
                                <span className="text-[11px] font-mono text-[#e0a648] shrink-0 mt-0.5">{String(idx + 1).padStart(2, '0')}</span>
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
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#e0a648] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C68A2B]" /> {COMMON_PROGRAM_HIGHLIGHTS.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Standardized across all Training Center cohorts to support real-world execution, mentorship, and career readiness.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COMMON_PROGRAM_HIGHLIGHTS.sections.map((section) => (
                  <div
                    key={section.id}
                    className="bg-[#041221]/75 rounded-2xl border border-white/10 p-5 shadow-sm"
                  >
                    <h4 className="text-sm font-extrabold text-white border-l-4 border-[#C68A2B] pl-2.5 mb-3">
                      {section.title}
                    </h4>
                    <ul className="space-y-2">
                      {section.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs text-slate-300">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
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
        <div className="bg-[#041221]/90 border-t border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-300">
            Includes <strong className="text-white">{overview.curriculum.length} Modules</strong> &amp; Training Methodology Deliverables
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-500/45 bg-[#102b44] hover:bg-[#163858] text-xs font-semibold text-white transition"
            >
              Close
            </button>

            {onEnroll ? (
              <button
                type="button"
                disabled={enrolling}
                onClick={() => onEnroll(program)}
                className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm disabled:bg-slate-700 disabled:text-slate-300"
              >
                <span>{enrolling ? 'Registering...' : 'Enroll Now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                to="/register"
                onClick={onClose}
                className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <span>Create Account to Enroll</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CourseOverviewModal;
