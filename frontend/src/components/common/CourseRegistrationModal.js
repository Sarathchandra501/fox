import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  UserPlus,
  LogIn,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  ArrowRight,
  Clock
} from 'lucide-react';
import { useModalLock } from './useModalLock';
import { MOTION_EASE } from './MotionPrimitives';

const PENDING_COURSE_KEY = 'digifox_pending_enroll_course';

export function savePendingEnrollCourse(course) {
  if (!course || !course.id) return;
  try {
    sessionStorage.setItem(
      PENDING_COURSE_KEY,
      JSON.stringify({ id: Number(course.id), title: course.title || '' })
    );
  } catch (e) { }
}

export function readPendingEnrollCourse() {
  try {
    const raw = sessionStorage.getItem(PENDING_COURSE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch (e) {
    return null;
  }
}

export function clearPendingEnrollCourse() {
  try {
    sessionStorage.removeItem(PENDING_COURSE_KEY);
  } catch (e) { }
}

const ACADEMIC_YEAR_OPTIONS = [
  '1st Year (Semester I / II)',
  '2nd Year (Semester III / IV)',
  '3rd Year (Semester V / VI)',
  'Final / 4th Year (Semester VII / VIII)',
  'Recent Graduate / Job Seeker'
];

const SKILL_LEVEL_OPTIONS = [
  'Beginner: Learning core foundations',
  'Intermediate: Built academic or mini projects',
  'Advanced: Looking for production capstone mastery'
];

const SCHEDULE_OPTIONS = [
  'Weekday Evening Cohort (10–15 hrs/week)',
  'Full-Time Internship Track (30–40 hrs/week)',
  'Weekend Intensive Cohort (Sat–Sun Labs)'
];

const CourseRegistrationModal = ({
  isOpen,
  onClose,
  course,
  user,
  isStudentAuthenticated,
  onSubmitRegistration,
  submitting = false,
  serverError = ''
}) => {
  const navigate = useNavigate();
  useModalLock(isOpen, onClose);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    collegeAndDepartment: '',
    enrollmentNumber: '',
    academicYear: ACADEMIC_YEAR_OPTIONS[2],
    priorSkillLevel: SKILL_LEVEL_OPTIONS[0],
    technicalBackground: '',
    preferredSchedule: SCHEDULE_OPTIONS[0],
    whyThisCourse: '',
    confirmedAccuracy: false
  });
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setValidationError('');
      setForm({
        fullName: user?.name || '',
        phone: user?.phone || '',
        collegeAndDepartment: user?.organizationOrCollege || '',
        enrollmentNumber: user?.enrollmentNumber || '',
        academicYear: ACADEMIC_YEAR_OPTIONS[2],
        priorSkillLevel: SKILL_LEVEL_OPTIONS[0],
        technicalBackground: '',
        preferredSchedule: SCHEDULE_OPTIONS[0],
        whyThisCourse: '',
        confirmedAccuracy: false
      });
    }
  }, [isOpen, course?.id, user?.name, user?.phone, user?.organizationOrCollege, user?.enrollmentNumber]);

  const handleGoToCreateAccount = () => {
    savePendingEnrollCourse(course);
    onClose();
    navigate('/register', {
      state: {
        role: 'ROLE_STUDENT',
        enrollCourseId: course.id,
        enrollCourseTitle: course.title
      }
    });
  };

  const handleGoToLogin = () => {
    savePendingEnrollCourse(course);
    onClose();
    navigate('/login', {
      state: {
        role: 'ROLE_STUDENT',
        enrollCourseId: course.id,
        enrollCourseTitle: course.title
      }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (form.fullName.trim().length < 2) {
      setValidationError('Please enter your full legal name.');
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      setValidationError('Please enter a valid 10-digit mobile or WhatsApp number.');
      return;
    }
    if (form.collegeAndDepartment.trim().length < 3) {
      setValidationError('Please enter your College / University and Department.');
      return;
    }
    if (form.enrollmentNumber.trim().length < 3) {
      setValidationError('Please enter your University USN or Roll Number.');
      return;
    }
    if (form.technicalBackground.trim().length < 3) {
      setValidationError('Please list your relevant technical skills or languages known.');
      return;
    }
    if (form.whyThisCourse.trim().length < 20) {
      setValidationError('Please explain why you want to join this course (minimum 20 characters).');
      return;
    }
    if (!form.confirmedAccuracy) {
      setValidationError('Please accept the mandatory attendance and authentic work log declaration.');
      return;
    }

    onSubmitRegistration(course.id, {
      ...form,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      collegeAndDepartment: form.collegeAndDepartment.trim(),
      enrollmentNumber: form.enrollmentNumber.trim().toUpperCase(),
      technicalBackground: form.technicalBackground.trim(),
      whyThisCourse: form.whyThisCourse.trim()
    });
  };

  const whyLength = form.whyThisCourse.trim().length;
  const displayError = validationError || serverError;

  return createPortal(
    <AnimatePresence>
      {isOpen && course && (
        <motion.div
          key="course-reg-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-reg-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-5 overscroll-contain"
          onClick={onClose}
        >
          <motion.div
            key="course-reg-panel"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: MOTION_EASE }}
            className="modal-panel-fullscreen bg-[#071c30] sm:rounded-3xl border-0 sm:border sm:border-white/15 shadow-2xl w-full sm:max-w-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#041221]/90 border-b border-white/10 px-6 py-5 relative shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close course registration modal"
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex flex-wrap items-center gap-2 pr-10 mb-1.5">
                <span className="px-2.5 py-0.5 rounded bg-[#C68A2B]/20 border border-[#C68A2B]/40 text-[#e0a648] font-mono text-[10px] font-bold uppercase">
                  {course.curriculumCode || `COURSE-${course.id}`}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-[#C68A2B]" /> {course.duration}
                </span>
              </div>

              <h2 id="course-reg-modal-title" className="text-xl font-extrabold text-white pr-8">
                {isStudentAuthenticated ? `Course Registration: ${course.title}` : 'Student Account Required to Enroll'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {isStudentAuthenticated
                  ? 'Complete all mandatory details below to register your seat in this course cohort.'
                  : `Selected Course: ${course.title} (${course.technology})`}
              </p>
            </div>

            {!isStudentAuthenticated ? (
              /* STEP 1 GATE: ASK STUDENT TO CREATE ACCOUNT FIRST (OR SIGN IN) */
              <div className="p-6 sm:p-7 space-y-5 overflow-y-auto text-xs sm:text-sm">
                <div className="bg-[#041221]/80 border border-[#C68A2B]/40 rounded-2xl p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648] flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <strong className="text-white text-sm block">How Course Enrollment Works</strong>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        To access course lecture videos, submit daily technical logs, and earn a verified certificate, you must first create and verify your DIGIFOX Student Account.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <span className="font-bold text-[#e0a648] block">Step 1: Create Account</span>
                      <span className="text-slate-300">Register with your college details &amp; verify your 6-digit email OTP.</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <span className="font-bold text-emerald-300 block">Step 2: Register for Course</span>
                      <span className="text-slate-300">Fill in course-specific mandatory details and why you chose this track.</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleGoToCreateAccount}
                    className="btn-sheen flex-1 h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Create Student Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleGoToLogin}
                    className="flex-1 h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition"
                  >
                    <LogIn className="w-4 h-4 text-[#e0a648]" />
                    <span>Already Have an Account? Sign In</span>
                  </button>
                </div>
              </div>
            ) : (
              /* STEP 2: COURSE REGISTRATION FORM WITH MANDATORY FIELDS & WHY THIS COURSE */
              <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
                {displayError && (
                  <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{displayError}</span>
                  </div>
                )}

                <div className="bg-[#041221]/70 rounded-xl border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#e0a648] shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Selected Course Track</span>
                      <strong className="text-white text-sm">{course.title}</strong>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-sky-300">{course.technology}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Full Legal Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Student full name"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Mobile / WhatsApp Number <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      title="Enter exactly 10 digits (0-9 only)"
                      required
                      placeholder="9876543210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      College / Institution &amp; Dept <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Andhra University, B.Tech CSE"
                      value={form.collegeAndDepartment}
                      onChange={(e) => setForm({ ...form, collegeAndDepartment: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      University USN / Roll No. <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., 21131A0542"
                      value={form.enrollmentNumber}
                      onChange={(e) => setForm({ ...form, enrollmentNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 font-mono uppercase focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Academic Year / Semester <span className="text-red-400">*</span>
                    </label>
                    <select
                      required
                      value={form.academicYear}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      {ACADEMIC_YEAR_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#061e33]">{opt}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Prior Skill Level <span className="text-red-400">*</span>
                    </label>
                    <select
                      required
                      value={form.priorSkillLevel}
                      onChange={(e) => setForm({ ...form, priorSkillLevel: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      {SKILL_LEVEL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#061e33]">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Relevant Skills / Tools Known <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Core Java, HTML/CSS, SQL, Git"
                      value={form.technicalBackground}
                      onChange={(e) => setForm({ ...form, technicalBackground: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">
                      Preferred Cohort Schedule <span className="text-red-400">*</span>
                    </label>
                    <select
                      required
                      value={form.preferredSchedule}
                      onChange={(e) => setForm({ ...form, preferredSchedule: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      {SCHEDULE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#061e33]">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-200 uppercase">
                      Why do you want to register for this course? <span className="text-red-400">*</span>
                    </label>
                    <span className={`text-[11px] font-mono ${whyLength >= 20 ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {whyLength}/20 min chars
                    </span>
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Explain why you chose this specific course, what skills you want to build, and your capstone or career goal..."
                    value={form.whyThisCourse}
                    onChange={(e) => setForm({ ...form, whyThisCourse: e.target.value })}
                    className="w-full px-3 py-2.5 bg-[#041221] border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#041221]/75 border border-white/10 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    required
                    checked={form.confirmedAccuracy}
                    onChange={(e) => setForm({ ...form, confirmedAccuracy: e.target.checked })}
                    className="mt-0.5 rounded border-white/30 bg-[#071c30]"
                  />
                  <span>
                    I confirm all details above are accurate and commit to completing modules, submitting authentic daily Git logs, and maintaining 75%+ verified attendance. <span className="text-red-400">*</span>
                  </span>
                </label>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-4 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-sheen h-10 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider inline-flex items-center gap-2 transition disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? 'Registering...' : 'Complete Course Registration'}</span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CourseRegistrationModal;
