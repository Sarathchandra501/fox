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
  Award,
  Clock,
  Printer,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import api from '../../services/api';

const DEFAULT_TRACKS = [
  'Enterprise Full Stack Java & Cloud Development (16 Weeks)',
  'Python Development & Applied AI/ML (12 Weeks)',
  'Modern Web Engineering & React Ecosystem (12 Weeks)',
  'Enterprise Automation & Cloud DevOps (16 Weeks)'
];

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
  'Recent Graduate / Final Semester Project'
];

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: 'Enter password', color: 'bg-slate-200', textColor: 'text-slate-400' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak (Min 8 chars recommended)', color: 'bg-red-500', textColor: 'text-red-600' };
  if (score === 2) return { score: 2, label: 'Fair (Add numbers or symbols)', color: 'bg-amber-500', textColor: 'text-amber-600' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-600', textColor: 'text-blue-700' };
  return { score: 4, label: 'Strong Enterprise Password', color: 'bg-emerald-600', textColor: 'text-emerald-700' };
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

  // Official Onboarding Formalities & Academic Metadata
  const [confirmPassword, setConfirmPassword] = useState('');
  const [degreeProgram, setDegreeProgram] = useState(DEGREE_OPTIONS[0]);
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEAR_OPTIONS[2]);
  const [preferredTrack, setPreferredTrack] = useState(DEFAULT_TRACKS[0]);
  const [availableTracks, setAvailableTracks] = useState(DEFAULT_TRACKS);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Mandatory Formalities Declarations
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
        const list = res.data?.data;
        if (Array.isArray(list) && list.length > 0) {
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
      setError('Please enter your complete legal name (minimum 3 characters) as per academic records.');
      return;
    }

    if (formData.passwordHash.length < 8) {
      setError('Password must be at least 8 characters long for account security.');
      return;
    }

    if (formData.passwordHash !== confirmPassword) {
      setError('Password and Confirm Password do not match. Please verify.');
      return;
    }

    const digitsOnly = formData.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Please enter a valid 10-digit mobile contact number.');
      return;
    }

    if (!allDeclared) {
      setError('You must review and accept all three mandatory onboarding declarations before submitting.');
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
      setError(err.response?.data?.message || 'Registration failed. Please verify your inputs and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">

      {/* Official Header Banner */}
      <section className="bg-gradient-to-r from-[#072740] via-[#0a3d62] to-[#1F4E5F] text-white py-12 border-b-4 border-[#C68A2B] print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#C68A2B]/40 text-[#e0a648] text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                Official Candidate Onboarding Portal • Form DFX-INT-REG-2026
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                Student Intern Official Registration
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Complete your institutional profile and statutory formalities to enroll in DIGIFOX NEO TECHNOLOGIES technical cohorts, log daily Git work, and earn SHA-256 verifiable credentials.
              </p>
            </div>

            {/* Official Entity Stamp Box */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 text-xs space-y-1.5 shrink-0">
              <div className="font-bold text-[#e0a648] uppercase tracking-wider text-[10px]">
                Issuing Corporate Entity
              </div>
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-slate-300 font-mono text-[11px]">UDYAM: UDYAM-KR-03-0189421</div>
              <div className="text-slate-300 text-[11px]">Sreemitra Heights, Block 1, RRV Puram, 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {success ? (
          /* OFFICIAL ACKNOWLEDGEMENT DOSSIER */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl mx-auto bg-white rounded-2xl border-2 border-[#C68A2B] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#0a3d62] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#C68A2B]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#e0a648] block">
                    Registration Acknowledged & Activated
                  </span>
                  <h2 className="text-xl font-extrabold text-white">
                    Official Candidate Onboarding Receipt
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 inline-flex items-center gap-1.5 transition print:hidden"
              >
                <Printer className="w-3.5 h-3.5 text-[#C68A2B]" /> Print Receipt
              </button>
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Reference Number</span>
                  <strong className="font-mono text-sm text-[#0a3d62]">{registrationRef}</strong>
                </div>
                <div className="sm:text-right">
                  <span className="text-slate-500 block">Registration Timestamp</span>
                  <strong className="text-slate-800">{new Date().toLocaleString()}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px]">Registered Candidate Name</span>
                  <strong className="text-slate-900 text-sm">{formData.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Official Portal Email</span>
                  <strong className="text-slate-900">{formData.email}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Institution / Engineering College</span>
                  <strong className="text-slate-900">{formData.organizationOrCollege}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">USN / Roll / Enrollment ID</span>
                  <strong className="font-mono text-[#0a3d62]">{formData.enrollmentNumber.toUpperCase()}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Academic Program & Year</span>
                  <strong className="text-slate-800">{degreeProgram} • {academicYear}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Preferred Internship Track</span>
                  <strong className="text-[#1F4E5F]">{preferredTrack}</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <strong className="block font-bold">Next Mandatory Steps:</strong>
                <p>
                  1. Sign in to your Student Intern Portal using your registered email and password.<br />
                  2. Visit the Internship Catalog while logged in and click <strong>“Enroll in Track”</strong> on your chosen cohort to activate your Daily Technical Logbook.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 print:hidden">
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold uppercase tracking-wider transition shadow inline-flex items-center gap-2"
                >
                  Proceed to Portal Sign In <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/internships"
                  className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
                >
                  Review Internship Tracks
                </Link>
              </div>
            </div>
          </motion.div>
        ) : (
          /* TWO-COLUMN OFFICIAL REGISTRATION LAYOUT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: OFFICIAL FORMALITIES & COMPLIANCE SIDEBAR */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <div className="w-9 h-9 rounded-lg bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-[#0a3d62]">Onboarding Protocol</h2>
                    <span className="text-[11px] text-slate-500">Mandatory Verification Requirements</span>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-[11px]">
                      1
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Legal Name Consistency</strong>
                      <span className="text-slate-600 text-[11px] leading-relaxed">
                        Your entered full name is imprinted verbatim on official completion certificates and SHA-256 ledger entries.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-[11px]">
                      2
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Institutional USN Verification</strong>
                      <span className="text-slate-600 text-[11px] leading-relaxed">
                        Your Roll Number / USN maps your attendance and mentor hours to your college’s Evaluator Audit Console.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] font-bold flex items-center justify-center shrink-0 text-[11px]">
                      3
                    </span>
                    <div>
                      <strong className="text-slate-900 block">Daily Git & Attendance Mandate</strong>
                      <span className="text-slate-600 text-[11px] leading-relaxed">
                        Certificate issuance requires a minimum 75% approved attendance ratio and mentor-reviewed daily Git evidence.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#0a3d62] text-white rounded-2xl p-6 shadow-md border-b-4 border-[#C68A2B] space-y-4">
                <div className="flex items-center gap-2 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                  <Award className="w-4 h-4" /> Academic & Statutory Safeguards
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  All student records are protected under DPDP Act 2023 security standards with BCrypt password hashing and direct access to our Statutory Grievance Officer.
                </p>
                <div className="space-y-2 text-[11px] pt-2 border-t border-white/15">
                  <div className="flex items-center gap-2 text-slate-200">
                    <Clock className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                    <span>72-Hour Grievance Redressal SLA</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-200">
                    <BookOpen className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                    <span>Ombudsman: Dr. Vikramaditya Rao</span>
                  </div>
                </div>
                <div className="pt-1 flex flex-wrap gap-3 text-[11px]">
                  <Link to="/grievance" className="text-[#e0a648] hover:underline font-semibold">
                    Grievance Cell →
                  </Link>
                  <Link to="/mous" className="text-slate-200 hover:underline font-semibold">
                    College MOUs →
                  </Link>
                </div>
              </div>
            </aside>

            {/* RIGHT COLUMN: STRUCTURED OFFICIAL REGISTRATION FORM */}
            <div className="lg:col-span-8">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
              >
                {/* Form Top Bar */}
                <div className="bg-slate-50 px-6 sm:px-8 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0a3d62] uppercase tracking-wider">
                    <GraduationCap className="w-4 h-4 text-[#C68A2B]" />
                    Candidate Registration Dossier
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Fields marked <span className="text-red-600 font-bold">*</span> are mandatory
                  </span>
                </div>

                <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
                  {error && (
                    <div className="p-4 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-start gap-2.5 animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* SECTION 01: PERSONAL IDENTITY */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-[10px] font-bold font-mono">
                        01
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Candidate Personal Identification
                      </h3>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Full Legal Name (As Per College Marksheets / ID) <span className="text-red-600">*</span>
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
                          className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Avoid nicknames or abbreviations; this exact spelling appears on your verified certificate.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Official / College Email Address <span className="text-red-600">*</span>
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
                            className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Active Mobile Contact Number <span className="text-red-600">*</span>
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
                            className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 02: ACADEMIC & INSTITUTIONAL AFFILIATION */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-[10px] font-bold font-mono">
                        02
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Academic & Institutional Affiliation
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          College / Engineering University <span className="text-red-600">*</span>
                        </label>
                        <div className="relative">
                          <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            name="organizationOrCollege"
                            placeholder="e.g., Andhra University College of Engineering"
                            value={formData.organizationOrCollege}
                            onChange={handleChange}
                            className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          USN / Roll Number / Enrollment ID <span className="text-red-600">*</span>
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
                            className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs font-mono uppercase text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Degree & Engineering Branch <span className="text-red-600">*</span>
                        </label>
                        <select
                          value={degreeProgram}
                          onChange={(e) => setDegreeProgram(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                        >
                          {DEGREE_OPTIONS.map((deg) => (
                            <option key={deg} value={deg}>{deg}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Current Academic Year / Semester <span className="text-red-600">*</span>
                        </label>
                        <select
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                        >
                          {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                            <option key={yr} value={yr}>{yr}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Primary Internship Track Interest
                      </label>
                      <select
                        value={preferredTrack}
                        onChange={(e) => setPreferredTrack(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-[#0a3d62]"
                      >
                        {availableTracks.map((track) => (
                          <option key={track} value={track}>{track}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* SECTION 03: ACCOUNT CREDENTIALS & SECURITY */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-[10px] font-bold font-mono">
                        03
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Portal Access Credentials
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Create Account Password <span className="text-red-600">*</span>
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
                            className="w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label="Toggle password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Password Strength Meter */}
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
                          <div className={`text-[10px] font-semibold ${passwordStrength.textColor}`}>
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
                            className="w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label="Toggle confirm password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <div className={`text-[10px] font-semibold mt-2 ${passwordsMatch ? 'text-emerald-700' : 'text-red-600'}`}>
                            {passwordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 04: MANDATORY FORMALITIES & STATUTORY DECLARATIONS */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#0a3d62] text-white text-[10px] font-bold font-mono">
                        04
                      </span>
                      <h3 className="text-sm font-bold text-[#0a3d62] uppercase tracking-wider">
                        Mandatory Onboarding Declarations
                      </h3>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 space-y-3.5 text-xs text-slate-700">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.accurateRecords}
                          onChange={() => handleDeclarationChange('accurateRecords')}
                          className="mt-0.5 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          <strong>Academic & Identity Attestation:</strong> I hereby certify that the Full Name, Institution Name, and USN/Roll Number provided above match official academic records. I understand that verified certificates cannot be re-issued for fraudulent identities.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.loggingCommitment}
                          onChange={() => handleDeclarationChange('loggingCommitment')}
                          className="mt-0.5 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          <strong>Daily Engineering Log & Attendance Policy:</strong> I commit to submitting authentic daily technical task descriptions with Git commit/PR evidence and maintaining at least 75% mentor-approved attendance for credential eligibility.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.termsAndPrivacy}
                          onChange={() => handleDeclarationChange('termsAndPrivacy')}
                          className="mt-0.5 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                        />
                        <span className="leading-relaxed">
                          <strong>Legal & Data Governance Consent:</strong> I have read and agree to the{' '}
                          <Link to="/terms" target="_blank" className="text-[#0a3d62] font-bold hover:underline">
                            Terms of Service
                          </Link>
                          ,{' '}
                          <Link to="/privacy" target="_blank" className="text-[#0a3d62] font-bold hover:underline">
                            Privacy Policy (DPDP Act 2023)
                          </Link>
                          , and Code of Conduct governed by DIGIFOX NEO TECHNOLOGIES.
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* SUBMIT ACTION BAR */}
                  <div className="pt-2 space-y-4">
                    <motion.button
                      type="submit"
                      disabled={submitting || !allDeclared}
                      whileHover={allDeclared && !submitting ? { scale: 1.01 } : {}}
                      whileTap={allDeclared && !submitting ? { scale: 0.99 } : {}}
                      className="w-full py-3.5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <UserPlus className="w-4 h-4 text-[#C68A2B]" />
                      {submitting ? 'Registering Official Profile...' : 'Submit Official Intern Registration'}
                    </motion.button>

                    <div className="text-center text-xs text-slate-500 pt-3 border-t border-slate-100">
                      Already have a verified intern account?{' '}
                      <Link to="/login" className="font-bold text-[#0a3d62] hover:underline">
                        Sign In to Enterprise Portal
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
