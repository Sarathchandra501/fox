import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  UserPlus,
  Lock,
  Mail,
  User,
  School,
  Hash,
  Phone,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  AlertCircle,
  Clock,
  Printer,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';
import { DEFAULT_COURSES, dedupeCourses } from '../../data/catalogData';

const DEFAULT_TRACKS = DEFAULT_COURSES.map((c) => `${c.title} (${c.duration})`);

const DEGREE_OPTIONS = [
  'B.Tech / B.E. — Computer Science & Engineering (CSE)',
  'B.Tech / B.E. — Information Technology (IT)',
  'B.Tech / B.E. — AI, Machine Learning & Data Science',
  'B.Tech / B.E. — Electronics & Communication (ECE)',
  'MCA / M.Tech — Postgraduate Computer Applications',
  'Polytechnic / Engineering Diploma',
  'B.Sc / BCA — Computer Science & Applications'
];

const ACADEMIC_YEAR_OPTIONS = [
  '2nd Year (Semester III / IV)',
  '3rd Year (Semester V / VI)',
  '4th / Final Year (Semester VII / VIII)',
  'Recent Graduate'
];

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: 'Minimum 8 characters', color: 'bg-slate-200', textColor: 'text-slate-400' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak (use at least 8 characters)', color: 'bg-red-500', textColor: 'text-red-600' };
  if (score === 2) return { score: 2, label: 'Fair (add numbers or symbols)', color: 'bg-amber-500', textColor: 'text-amber-600' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-600', textColor: 'text-blue-700' };
  return { score: 4, label: 'Strong password', color: 'bg-emerald-600', textColor: 'text-emerald-700' };
};

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    passwordHash: '',
    phone: '',
    organizationOrCollege: '',
    enrollmentNumber: ''
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [degreeProgram, setDegreeProgram] = useState(DEGREE_OPTIONS[0]);
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEAR_OPTIONS[2]);
  const [preferredTrack, setPreferredTrack] = useState(DEFAULT_TRACKS[0]);
  const [availableTracks, setAvailableTracks] = useState(DEFAULT_TRACKS);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [declarations, setDeclarations] = useState({
    accurateRecords: false,
    loggingCommitment: false,
    termsAndPrivacy: false
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [registrationRef, setRegistrationRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/internships/catalog')
      .then((res) => {
        const list = dedupeCourses(res.data?.data);
        if (list.length > 0) {
          const formatted = list.map((t) => `${t.title} (${t.duration})`);
          setAvailableTracks(formatted);
          setPreferredTrack(formatted[0]);
        }
      })
      .catch(() => {});
  }, []);

  const passwordStrength = useMemo(
    () => getPasswordStrength(formData.passwordHash),
    [formData.passwordHash]
  );

  const passwordsMatch =
    confirmPassword.length > 0 && formData.passwordHash === confirmPassword;

  const allDeclared =
    declarations.accurateRecords &&
    declarations.loggingCommitment &&
    declarations.termsAndPrivacy;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleDeclarationChange = (key) => {
    setDeclarations((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.name.trim().length < 3) {
      setError('Please enter your full name (minimum 3 characters).');
      return;
    }

    if (formData.passwordHash.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (formData.passwordHash !== confirmPassword) {
      setError('Passwords do not match. Please check and try again.');
      return;
    }

    const digitsOnly = formData.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!allDeclared) {
      setError('Please review and accept all three declarations before submitting.');
      return;
    }

    setSubmitting(true);

    try {
      await api.post('/auth/register/student', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        passwordHash: formData.passwordHash,
        phone: formData.phone.trim(),
        organizationOrCollege: formData.organizationOrCollege.trim(),
        enrollmentNumber: formData.enrollmentNumber.trim().toUpperCase()
      });

      const refNumber = `DFX-REG-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      setRegistrationRef(refNumber);
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md pb-16">

      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#072740] via-[#0a3d62] to-[#1F4E5F] text-white py-10 sm:py-12 border-b-4 border-[#C68A2B] print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#C68A2B]/40 text-[#e0a648] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                <span>Student Onboarding</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                Apply for Training &amp; Internships
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                Create your student account with your college details to join a cohort, log daily Git work, and track attendance.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4 text-xs space-y-1 shrink-0">
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-slate-300 font-mono">UDYAM: UDYAM-KR-03-0189421</div>
              <div className="text-slate-300">RRV Puram, Visakhapatnam 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        {success ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl mx-auto bg-white rounded-2xl border-2 border-[#C68A2B] shadow-xl overflow-hidden"
          >
            <div className="bg-[#0a3d62] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#C68A2B]">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#e0a648] block">
                    Account Created
                  </span>
                  <h2 className="text-xl font-extrabold text-white">
                    Registration Confirmed
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 inline-flex items-center gap-1.5 transition print:hidden"
              >
                <Printer className="w-3.5 h-3.5 text-[#C68A2B]" /> Print Copy
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Reference Number</span>
                  <strong className="font-mono text-sm text-[#0a3d62]">{registrationRef}</strong>
                </div>
                <div className="sm:text-right">
                  <span className="text-slate-500 block">Submitted</span>
                  <strong className="text-slate-800">{new Date().toLocaleString()}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200 text-xs sm:text-sm">
                <div>
                  <span className="text-slate-500 block text-xs">Full Name</span>
                  <strong className="text-slate-900">{formData.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Email</span>
                  <strong className="text-slate-900">{formData.email}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">College / Institution</span>
                  <strong className="text-slate-900">{formData.organizationOrCollege}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">USN / Roll Number</span>
                  <strong className="font-mono text-[#0a3d62]">{formData.enrollmentNumber.toUpperCase()}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Program &amp; Year</span>
                  <strong className="text-slate-800">{degreeProgram} • {academicYear}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Preferred Track</span>
                  <strong className="text-[#1F4E5F]">{preferredTrack}</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-1.5 leading-relaxed">
                <strong className="block font-bold">Next Steps</strong>
                <p>
                  1. Sign in to your Student Workspace with your email and password.<br />
                  2. Open the Training Centre while signed in and click <strong>Enroll Now</strong> on your chosen course.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 print:hidden">
                <Link
                  to="/login"
                  className="h-11 px-5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow"
                >
                  <span>Sign In Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/internships"
                  className="h-11 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold inline-flex items-center justify-center transition"
                >
                  Browse Courses
                </Link>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: ONBOARDING GUIDE */}
            <aside className="lg:col-span-4 space-y-6 order-2 lg:order-1">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-[#0a3d62]">Before You Apply</h2>
                    <span className="text-xs text-slate-500">Quick checklist</span>
                  </div>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-xs">
                      1
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Use Your Official Name</strong>
                      <span className="text-slate-600 text-xs leading-relaxed">
                        Enter your full name as it appears on your college records.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-xs">
                      2
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Accurate USN / Roll Number</strong>
                      <span className="text-slate-600 text-xs leading-relaxed">
                        Helps your college coordinator review your attendance and hours.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-xs">
                      3
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Daily Logs &amp; Attendance</strong>
                      <span className="text-slate-600 text-xs leading-relaxed">
                        Submit daily Git progress and maintain 75%+ approved attendance.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#0a3d62] text-white rounded-2xl p-6 shadow-md border-b-4 border-[#C68A2B] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                  Student Support
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Your account data is securely encrypted, and you have direct access to our Grievance Cell if you ever need help.
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-200 pt-1">
                  <Clock className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                  <span>72-Hour Support Response</span>
                </div>
                <div className="pt-2 border-t border-white/15 flex flex-wrap gap-4 text-xs">
                  <Link to="/grievance" className="text-[#e0a648] hover:underline font-semibold">
                    Grievance Cell →
                  </Link>
                  <Link to="/mous" className="text-slate-200 hover:underline font-medium">
                    College MOUs →
                  </Link>
                </div>
              </div>
            </aside>

            {/* RIGHT COLUMN: REGISTRATION FORM */}
            <div className="lg:col-span-8 order-1 lg:order-2">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden"
              >
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0a3d62] uppercase tracking-wider">
                    <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                    <span>Student Registration Form</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    Fields with <span className="text-red-600 font-bold">*</span> are required
                  </span>
                </div>

                <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-7">
                  {error && (
                    <div className="p-4 rounded-xl bg-red-50 text-red-800 text-sm border border-red-200 flex items-start gap-2.5 animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* SECTION 01 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-xs font-bold font-mono">
                        01
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Personal Details
                      </h3>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Full Name <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          name="name"
                          placeholder="e.g., Aarav Krishna Sharma"
                          value={formData.name}
                          onChange={handleChange}
                          className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Email Address <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            name="email"
                            placeholder="student@college.edu.in"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Mobile Number <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            name="phone"
                            placeholder="+91 9876543210"
                            value={formData.phone}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 02 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-xs font-bold font-mono">
                        02
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        College &amp; Academic Details
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          College / University <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            name="organizationOrCollege"
                            placeholder="e.g., Andhra University"
                            value={formData.organizationOrCollege}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          USN / Roll Number <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            name="enrollmentNumber"
                            placeholder="e.g., 21131A0542"
                            value={formData.enrollmentNumber}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm font-mono uppercase text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Degree &amp; Branch <span className="text-red-600">*</span>
                        </label>
                        <select
                          value={degreeProgram}
                          onChange={(e) => setDegreeProgram(e.target.value)}
                          className="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                        >
                          {DEGREE_OPTIONS.map((deg) => (
                            <option key={deg} value={deg}>{deg}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Current Year <span className="text-red-600">*</span>
                        </label>
                        <select
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                        >
                          {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Preferred Internship Track
                      </label>
                      <select
                        value={preferredTrack}
                        onChange={(e) => setPreferredTrack(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                      >
                        {availableTracks.map((track) => (
                          <option key={track} value={track}>{track}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* SECTION 03 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-xs font-bold font-mono">
                        03
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Account Password
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Password <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            name="passwordHash"
                            placeholder="Minimum 8 characters"
                            value={formData.passwordHash}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-10 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label="Toggle password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        <div className="mt-2 space-y-1">
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((level) => (
                              <div
                                key={level}
                                className={`h-1 rounded-full transition-colors ${
                                  passwordStrength.score >= level ? passwordStrength.color : 'bg-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                          <div className={`text-xs font-medium ${passwordStrength.textColor}`}>
                            {passwordStrength.label}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Confirm Password <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            placeholder="Re-enter password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full h-11 pl-10 pr-10 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label="Toggle confirm password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <div className={`text-xs font-medium mt-2 ${passwordsMatch ? 'text-emerald-700' : 'text-red-600'}`}>
                            {passwordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 04 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-xs font-bold font-mono">
                        04
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Confirmations
                      </h3>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 sm:p-5 border border-slate-200 space-y-3 text-xs sm:text-sm text-slate-700">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.accurateRecords}
                          onChange={() => handleDeclarationChange('accurateRecords')}
                          className="mt-1 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          I confirm that my name, college, and USN/Roll Number match my official college records.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.loggingCommitment}
                          onChange={() => handleDeclarationChange('loggingCommitment')}
                          className="mt-1 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          I agree to submit honest daily work logs with Git links and maintain at least 75% attendance.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.termsAndPrivacy}
                          onChange={() => handleDeclarationChange('termsAndPrivacy')}
                          className="mt-1 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          I agree to the{' '}
                          <Link to="/terms" target="_blank" className="text-[#0a3d62] font-semibold hover:underline">
                            Terms of Service
                          </Link>{' '}
                          and{' '}
                          <Link to="/privacy" target="_blank" className="text-[#0a3d62] font-semibold hover:underline">
                            Privacy Policy
                          </Link>.
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* SUBMIT */}
                  <div className="pt-2 space-y-4">
                    <motion.button
                      type="submit"
                      disabled={submitting || !allDeclared}
                      whileHover={allDeclared && !submitting ? { scale: 1.01 } : {}}
                      whileTap={allDeclared && !submitting ? { scale: 0.99 } : {}}
                      className="w-full h-11 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-semibold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <UserPlus className="w-4 h-4 text-[#C68A2B]" />
                      <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
                    </motion.button>

                    <div className="text-center text-xs text-slate-500 pt-3 border-t border-slate-100">
                      Already registered?{' '}
                      <Link to="/login" className="font-semibold text-[#0a3d62] hover:underline">
                        Sign In
                      </Link>
                    </div>
                  </div>
                </form>
              </motion.div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default RegisterPage;
