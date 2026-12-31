import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  ArrowRight,
  KeyRound,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { hyphenateCode } from '../../utils/formatters';
import { DEFAULT_COURSES, dedupeCourses } from '../../data/catalogData';
import OtpCodeInput from '../../components/common/OtpCodeInput';
import { readPendingEnrollCourse } from '../../components/common/CourseRegistrationModal';

const DEFAULT_TRACKS = DEFAULT_COURSES.map((c) => `${c.title} (${c.duration})`);

function resolveInitialTrack(tracks, pendingCourse) {
  if (!Array.isArray(tracks) || tracks.length === 0) return DEFAULT_TRACKS[0];
  if (!pendingCourse) return tracks[0];
  const titleHint = String(pendingCourse.title || '').trim().toLowerCase();
  if (titleHint) {
    const byTitle = tracks.find((t) => t.toLowerCase().includes(titleHint));
    if (byTitle) return byTitle;
  }
  if (pendingCourse.id) {
    const courseMatch = DEFAULT_COURSES.find((c) => Number(c.id) === Number(pendingCourse.id));
    if (courseMatch) {
      const byIdTitle = tracks.find((t) => t.toLowerCase().includes(courseMatch.title.toLowerCase()));
      if (byIdTitle) return byIdTitle;
      return `${courseMatch.title} (${courseMatch.duration})`;
    }
  }
  return tracks[0];
}

const REGISTRATION_ROLES = [
  {
    code: 'ROLE_STUDENT',
    label: 'Student Intern',
    subtitle: 'Join training cohorts & log Git work (Teacher, Evaluator & Admin accounts are provisioned by Corporate Admin)',
    icon: GraduationCap,
    orgLabel: 'College / University',
    orgPlaceholder: 'e.g., Andhra University',
    idLabel: 'USN / Roll Number',
    idPlaceholder: 'e.g., 21131A0542'
  }
];

const DEGREE_OPTIONS = [
  'B.Tech / B.E. - Computer Science & Engineering (CSE)',
  'B.Tech / B.E. - Information Technology (IT)',
  'B.Tech / B.E. - AI, Machine Learning & Data Science',
  'B.Tech / B.E. - Electronics & Communication (ECE)',
  'MCA / M.Tech - Postgraduate Computer Applications',
  'Polytechnic / Engineering Diploma',
  'B.Sc / BCA - Computer Science & Applications'
];

const ACADEMIC_YEAR_OPTIONS = [
  '2nd Year (Semester III / IV)',
  '3rd Year (Semester V / VI)',
  '4th / Final Year (Semester VII / VIII)',
  'Recent Graduate'
];

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: 'Minimum 8 characters', color: 'bg-white/15', textColor: 'text-slate-400' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak (use at least 8 characters)', color: 'bg-red-500', textColor: 'text-red-300' };
  if (score === 2) return { score: 2, label: 'Fair (add numbers or symbols)', color: 'bg-amber-400', textColor: 'text-amber-300' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-teal-500', textColor: 'text-teal-300' };
  return { score: 4, label: 'Strong password', color: 'bg-emerald-400', textColor: 'text-emerald-300' };
};

const RegisterPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { completeSession, login } = useAuth();
  const pendingEnrollCourse = useMemo(
    () =>
      location.state?.enrollCourseId
        ? { id: location.state.enrollCourseId, title: location.state.enrollCourseTitle || '' }
        : readPendingEnrollCourse(),
    [location.state]
  );

  const [selectedRole, setSelectedRole] = useState(
    location.state?.role || (pendingEnrollCourse ? 'ROLE_STUDENT' : 'ROLE_STUDENT')
  );
  const [step, setStep] = useState('FORM'); // 'FORM' | 'OTP' | 'VERIFIED'

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    passwordHash: '',
    phone: '',
    organizationOrCollege: '',
    enrollmentNumber: ''
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [degreeProgram, setDegreeProgram] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [preferredTrack, setPreferredTrack] = useState(() =>
    resolveInitialTrack(DEFAULT_TRACKS, pendingEnrollCourse)
  );
  const [availableTracks, setAvailableTracks] = useState(DEFAULT_TRACKS);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [declarations, setDeclarations] = useState({
    accurateRecords: false,
    loggingCommitment: false,
    termsAndPrivacy: false
  });

  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [smtpNotice, setSmtpNotice] = useState('');
  const [error, setError] = useState('');
  const [registrationRef, setRegistrationRef] = useState('');
  const [verifiedAuthData, setVerifiedAuthData] = useState(null);
  const [enteringPortal, setEnteringPortal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  const activeRoleMeta = REGISTRATION_ROLES.find((r) => r.code === selectedRole) || REGISTRATION_ROLES[0];

  useEffect(() => {
    api.get('/internships/catalog')
      .then((res) => {
        const list = dedupeCourses(res.data?.data);
        if (list.length > 0) {
          const formatted = list.map((t) => `${t.title} (${t.duration})`);
          setAvailableTracks(formatted);
          const matched = resolveInitialTrack(formatted, pendingEnrollCourse);
          if (pendingEnrollCourse) {
            setPreferredTrack(matched);
          } else {
            setPreferredTrack((prev) => (formatted.includes(prev) ? prev : formatted[0]));
          }
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    const handleEnterDashboard = async () => {
      setError('');
      setEnteringPortal(true);
      const navState = pendingEnrollCourse?.id
        ? { openCourseRegistrationId: pendingEnrollCourse.id }
        : undefined;

      if (verifiedAuthData?.token) {
        const sess = completeSession(verifiedAuthData);
        if (sess.success) {
          navigate('/student/dashboard', { replace: true, state: navState });
          return;
        }
      }

      if (formData.email && formData.passwordHash) {
        const loginRes = await login(formData.email.trim(), formData.passwordHash, selectedRole);
        if (loginRes.success) {
          navigate('/student/dashboard', { replace: true, state: navState });
          return;
        }
      }

      setEnteringPortal(false);
      navigate('/login', {
        state: {
          verifiedEmail: formData.email.trim(),
          role: selectedRole,
          ...(pendingEnrollCourse
            ? { enrollCourseId: pendingEnrollCourse.id, enrollCourseTitle: pendingEnrollCourse.title }
            : {})
        }
      });
    };

    return () => clearInterval(timer);
  }, [resendCooldown]);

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
    setSmtpNotice('');

    if (formData.name.trim().length < 3) {
      setError('Please enter your full name (minimum 3 characters).');
      return;
    }

    if (formData.passwordHash.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (formData.passwordHash !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    const digitsOnly = formData.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    if (selectedRole === 'ROLE_STUDENT' && !degreeProgram) {
      setError('Select your degree and branch.');
      return;
    }

    if (selectedRole === 'ROLE_STUDENT' && !academicYear) {
      setError('Select your current academic year.');
      return;
    }

    if (!allDeclared) {
      setError('Please review and accept all three declarations before submitting.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post('/auth/register', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        passwordHash: formData.passwordHash,
        role: selectedRole,
        phone: formData.phone.trim(),
        organizationOrCollege: formData.organizationOrCollege.trim(),
        enrollmentNumber: formData.enrollmentNumber.trim().toUpperCase()
      });

      const data = res.data?.data;
      setOtpCode('');
      setResendCooldown(data?.resendAfterSeconds || 30);
      setStep('OTP');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const errData = err.response?.data?.data;
      if (errData?.requiresOtpVerification) {
        setOtpCode('');
        setResendCooldown(0);
        setSmtpNotice(
          err.response?.data?.message ||
          'Account created, but SMTP failed to send the OTP email. Fix SMTP settings and click Resend OTP.'
        );
        setStep('OTP');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setError(err.response?.data?.message || 'Registration failed. Please check your details and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSmtpNotice('');

    const cleanOtp = otpCode.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Please enter the full 6-digit OTP sent to your email address.');
      return;
    }

    setVerifyingOtp(true);
    try {
      const verifyRes = await api.post('/auth/verify-otp', {
        email: formData.email.trim(),
        otp: cleanOtp
      });
      const refNumber = `DFX-REG-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      setVerifiedAuthData(verifyRes.data?.data || null);
      setRegistrationRef(refNumber);
      setStep('VERIFIED');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed. Please check your code and try again.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setSmtpNotice('');
    setResendingOtp(true);
    try {
      const res = await api.post('/auth/resend-otp', {
        email: formData.email.trim(),
        purpose: 'ACCOUNT_VERIFY'
      });
      setResendCooldown(res.data?.data?.resendAfterSeconds || 30);
      setSmtpNotice(`A fresh 6-digit verification OTP has been dispatched to ${formData.email.trim()}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to resend OTP right now. Please try again.');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleEnterDashboard = async () => {
    setError('');
    setEnteringPortal(true);
    const navState = pendingEnrollCourse?.id
      ? { openCourseRegistrationId: pendingEnrollCourse.id }
      : undefined;

    if (verifiedAuthData?.token) {
      const sess = completeSession(verifiedAuthData);
      if (sess.success) {
        navigate('/student/dashboard', { replace: true, state: navState });
        return;
      }
    }

    if (formData.email && formData.passwordHash) {
      const loginRes = await login(formData.email.trim(), formData.passwordHash, selectedRole);
      if (loginRes.success) {
        navigate('/student/dashboard', { replace: true, state: navState });
        return;
      }
    }

    setEnteringPortal(false);
    navigate('/login', {
      state: {
        verifiedEmail: formData.email.trim(),
        role: selectedRole,
        ...(pendingEnrollCourse
          ? { enrollCourseId: pendingEnrollCourse.id, enrollCourseTitle: pendingEnrollCourse.title }
          : {})
      }
    });
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100 pb-16">

      {/* Header Banner */}
      <section className="bg-transparent text-white py-10 sm:py-12 border-b border-white/10 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#e0a648] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                <span>Student Registration</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                Create Your Student Account
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                Register for DIGIFOX engineering programs using your personal and academic details. A six-digit verification code will be sent to your email address to confirm your registration and activate your student account.
              </p>
            </div>

            <div className="bg-[#071c30]/75 backdrop-blur-xl border border-white/15 rounded-xl p-4 text-xs space-y-1 shrink-0 shadow-lg">
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-[#e0a648] font-mono">UDYAM: UDYAM-AP-10-0153227</div>
              <div className="text-slate-300">RRV Puram, Visakhapatnam 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        {step === 'OTP' ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-2xl mx-auto bg-[#071c30]/90 backdrop-blur-xl rounded-2xl border border-[#C68A2B]/50 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#041221]/85 px-6 sm:px-8 py-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/40 flex items-center justify-center text-[#e0a648] shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#e0a648] block">
                    Step 2 of 2 • Identity Verification
                  </span>
                  <h2 className="text-xl font-extrabold text-white">
                    Verify Your Email OTP
                  </h2>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 font-mono text-xs font-bold text-[#e0a648]">
                {hyphenateCode(selectedRole)}
              </span>
            </div>

            <form onSubmit={handleVerifyOtp} className="p-6 sm:p-8 space-y-6">
              <div className="bg-[#041221]/75 border border-white/10 rounded-xl p-4 text-sm text-slate-200 leading-relaxed">
                We dispatched an exclusive 6-digit verification code to{' '}
                <strong className="text-[#e0a648] break-anywhere">{formData.email}</strong>. Enter the code below within{' '}
                <strong className="text-white">10 minutes</strong> to activate your{' '}
                <strong className="text-white">{activeRoleMeta.label}</strong> account.
              </div>

              {smtpNotice && (
                <div className="p-4 rounded-xl bg-amber-500/15 text-amber-100 text-xs sm:text-sm border border-amber-400/35 flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1 break-anywhere">{smtpNotice}</span>
                </div>
              )}

              {error && (
                <div className="p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1 break-anywhere">{error}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Enter 6-Digit Email OTP <span className="text-red-400">*</span>
                </label>
                <OtpCodeInput value={otpCode} onChange={setOtpCode} disabled={verifyingOtp} />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="submit"
                  disabled={verifyingOtp || otpCode.replace(/\D/g, '').length < 6}
                  className="btn-sheen flex-1 min-h-[2.75rem] py-2.5 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{verifyingOtp ? 'Verifying OTP...' : 'Verify OTP & Activate Account'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendingOtp || resendCooldown > 0}
                  className="min-h-[2.75rem] py-2.5 px-4 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resendingOtp ? 'animate-spin' : ''}`} />
                  <span>
                    {resendingOtp
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : 'Resend OTP'}
                  </span>
                </button>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSmtpNotice('');
                    setStep('FORM');
                  }}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit registration email or details</span>
                </button>
                <Link to="/login" className="text-[#e0a648] hover:underline font-semibold">
                  Already verified? Sign In →
                </Link>
              </div>
            </form>
          </motion.div>
        ) : step === 'VERIFIED' ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl mx-auto bg-[#071c30]/90 backdrop-blur-xl rounded-2xl border border-[#C68A2B]/60 shadow-2xl overflow-hidden print:bg-white print:text-slate-900"
          >
            <div className="bg-[#041221]/80 text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 print:bg-[#0a3d62]">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#e0a648] block">
                    OTP Verified &amp; Account Activated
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
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 text-xs">
                <div>
                  <span className="text-slate-400 block">Reference Number</span>
                  <strong className="font-mono text-sm text-[#e0a648]">{registrationRef}</strong>
                </div>
                <div className="sm:text-right">
                  <span className="text-slate-400 block">Verified At</span>
                  <strong className="text-white print:text-slate-900">{new Date().toLocaleString()}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#041221]/70 p-5 rounded-xl border border-white/10 text-xs sm:text-sm print:bg-slate-50 print:text-slate-900">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-xs">Full Name</span>
                  <strong className="text-white print:text-slate-900 break-words block">{formData.name}</strong>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 block text-xs">Verified Email</span>
                  <strong className="text-white print:text-slate-900 break-all block">{formData.email}</strong>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 block text-xs">Assigned Role</span>
                  <strong className="font-mono text-[#e0a648] print:text-[#0a3d62] break-words block">
                    {activeRoleMeta.label} ({hyphenateCode(selectedRole)})
                  </strong>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 block text-xs">{activeRoleMeta.orgLabel}</span>
                  <strong className="text-white print:text-slate-900 break-words block">{formData.organizationOrCollege}</strong>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 block text-xs">{activeRoleMeta.idLabel}</span>
                  <strong className="font-mono text-[#e0a648] print:text-[#0a3d62] break-all block">{formData.enrollmentNumber.toUpperCase()}</strong>
                </div>
                {selectedRole === 'ROLE_STUDENT' && (
                  <div className="min-w-0">
                    <span className="text-slate-400 block text-xs">Preferred Track</span>
                    <strong className="text-[#e0a648] print:text-[#1F4E5F] break-words block">{preferredTrack}</strong>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-emerald-200 space-y-1.5 leading-relaxed print:text-emerald-900">
                <strong className="block font-bold text-white print:text-emerald-900">Account Active for Sign In</strong>
                <p>
                  Your email OTP verification is complete and a confirmation email has been sent. Sign in under{' '}
                  <strong>{activeRoleMeta.label}</strong>{' '}
                  {pendingEnrollCourse?.title
                    ? `to fill out your registration form for "${pendingEnrollCourse.title}".`
                    : 'to access your portal dashboard.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 print:hidden">
                <button
                  type="button"
                  disabled={enteringPortal}
                  onClick={handleEnterDashboard}
                  className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow disabled:opacity-60"
                >
                  <span>
                    {enteringPortal
                      ? 'Opening Workspace...'
                      : pendingEnrollCourse
                        ? 'Continue & Complete Course Registration'
                        : 'Open My Student Dashboard'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login"
                    state={{
                      verifiedEmail: formData.email.trim(),
                      role: selectedRole,
                      ...(pendingEnrollCourse
                        ? { enrollCourseId: pendingEnrollCourse.id, enrollCourseTitle: pendingEnrollCourse.title }
                        : {})
                    }}
                    className="h-11 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-xs font-semibold inline-flex items-center justify-center transition"
                  >
                    Sign In Manually
                  </Link>
                  <Link
                    to="/internships"
                    className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-sm font-semibold inline-flex items-center justify-center transition"
                  >
                    Browse Courses
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: ONBOARDING GUIDE */}
            <aside className="lg:col-span-4 space-y-6 order-2 lg:order-1">
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl p-6 space-y-5">
                <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#C68A2B] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-white">Student Account Registration</h2>
                    <span className="text-xs text-slate-400">Email OTP verification required</span>
                  </div>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#C68A2B]/20 border border-[#C68A2B]/40 text-[#e0a648] font-bold flex items-center justify-center shrink-0 text-xs">
                      1
                    </span>
                    <div>
                      <strong className="text-white block">Student Account Registration</strong>
                      <span className="text-slate-300 text-xs leading-relaxed">
                        Create your student account using your personal and academic details. Verify your registered email address using the six-digit verification code to activate your account.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#C68A2B]/20 border border-[#C68A2B]/40 text-[#e0a648] font-bold flex items-center justify-center shrink-0 text-xs">
                      2
                    </span>
                    <div>
                      <strong className="text-white block">Administrative Access</strong>
                      <span className="text-slate-300 text-xs leading-relaxed">
                        Teacher, evaluator and administrator accounts are created and managed exclusively by authorised DIGIFOX administrators.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#C68A2B]/20 border border-[#C68A2B]/40 text-[#e0a648] font-bold flex items-center justify-center shrink-0 text-xs">
                      3
                    </span>
                    <div>
                      <strong className="text-white block">Verify &amp; Unlock Access</strong>
                      <span className="text-slate-300 text-xs leading-relaxed">
                        Enter your OTP to activate your role permissions and sign in immediately.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#071c30]/85 backdrop-blur-xl text-white rounded-2xl p-6 shadow-xl border border-white/[0.08] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                  Account Security
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Your credentials are encrypted and gated by email OTP confirmation before login access is granted.
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-200 pt-1">
                  <Clock className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                  <span>10-Minute OTP Validity Window</span>
                </div>
                <div className="pt-2 border-t border-white/[0.08] flex flex-wrap gap-4 text-xs">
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
                className="bg-[#071c30]/80 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl overflow-hidden"
              >
                <div className="bg-[#041221]/70 px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                    <UserPlus className="w-4 h-4 text-[#C68A2B]" />
                    <span>Registration Details</span>
                  </div>
                  <span className="text-xs text-slate-300">
                    Fields with <span className="text-red-400 font-bold">*</span> are required
                  </span>
                </div>

                <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-7">
                  {error && (
                    <div className="p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35 flex items-start gap-2.5 animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span className="min-w-0 flex-1 break-anywhere">{error}</span>
                    </div>
                  )}

                  {/* ROLE SELECTION */}
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                      Account Type <span className="text-red-400">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {REGISTRATION_ROLES.map((roleOpt) => {
                        const IconComp = roleOpt.icon;
                        const active = selectedRole === roleOpt.code;
                        const handleEnterDashboard = async () => {
                          setError('');
                          setEnteringPortal(true);
                          const navState = pendingEnrollCourse?.id
                            ? { openCourseRegistrationId: pendingEnrollCourse.id }
                            : undefined;

                          if (verifiedAuthData?.token) {
                            const sess = completeSession(verifiedAuthData);
                            if (sess.success) {
                              navigate('/student/dashboard', { replace: true, state: navState });
                              return;
                            }
                          }

                          if (formData.email && formData.passwordHash) {
                            const loginRes = await login(formData.email.trim(), formData.passwordHash, selectedRole);
                            if (loginRes.success) {
                              navigate('/student/dashboard', { replace: true, state: navState });
                              return;
                            }
                          }

                          setEnteringPortal(false);
                          navigate('/login', {
                            state: {
                              verifiedEmail: formData.email.trim(),
                              role: selectedRole,
                              ...(pendingEnrollCourse
                                ? { enrollCourseId: pendingEnrollCourse.id, enrollCourseTitle: pendingEnrollCourse.title }
                                : {})
                            }
                          });
                        };

                        return (
                          <button
                            key={roleOpt.code}
                            type="button"
                            onClick={() => {
                              setSelectedRole(roleOpt.code);
                              setError('');
                            }}
                            className={`relative p-3.5 rounded-xl border text-left transition flex items-start gap-3 sm:flex-col sm:gap-1.5 ${active
                              ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950 shadow-md'
                              : 'bg-[#041221]/75 hover:bg-white/10 border-white/15 text-slate-200'
                              }`}
                          >
                            <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-slate-950' : 'text-[#C68A2B]'}`} />
                            <div>
                              <div className="text-xs font-bold">{roleOpt.label}</div>
                              <div className={`text-[11px] leading-snug mt-0.5 ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                                {roleOpt.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* SECTION 01 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#C68A2B] text-slate-950 text-xs font-bold font-mono">
                        01
                      </span>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                        Personal &amp; Contact Details
                      </h3>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Full Name <span className="text-red-400">*</span>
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
                          className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          Email Address (For OTP) <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            name="email"
                            placeholder="you@domain.com"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          Mobile Number <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            pattern="[0-9]{10}"
                            title="Enter exactly 10 digits (0-9 only)"
                            required
                            name="phone"
                            placeholder="9876543210"
                            value={formData.phone}
                            onChange={(e) => handleChange({ target: { name: 'phone', value: e.target.value.replace(/\D/g, '').slice(0, 10) } })}
                            className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 02 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#C68A2B] text-slate-950 text-xs font-bold font-mono">
                        02
                      </span>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                        {selectedRole === 'ROLE_STUDENT' ? 'College & Academic Details' : 'Institutional Credentials'}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          {activeRoleMeta.orgLabel} <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            name="organizationOrCollege"
                            placeholder={activeRoleMeta.orgPlaceholder}
                            value={formData.organizationOrCollege}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          {activeRoleMeta.idLabel} <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            name="enrollmentNumber"
                            placeholder={activeRoleMeta.idPlaceholder}
                            value={formData.enrollmentNumber}
                            onChange={handleChange}
                            className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm font-mono uppercase text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                        </div>
                      </div>
                    </div>

                    {selectedRole === 'ROLE_STUDENT' && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                              Degree &amp; Branch <span className="text-red-400">*</span>
                            </label>
                            <select
                              value={degreeProgram}
                              onChange={(e) => setDegreeProgram(e.target.value)}
                              className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221]/80 focus:outline-none focus:border-[#C68A2B]"
                            >
                              <option className="bg-[#061e33] text-slate-400" value="">Select your degree and branch</option>
                              {DEGREE_OPTIONS.map((deg) => (
                                <option className="bg-[#061e33] text-white" key={deg} value={deg}>{deg}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                              Academic Year <span className="text-red-400">*</span>
                            </label>
                            <select
                              value={academicYear}
                              onChange={(e) => setAcademicYear(e.target.value)}
                              className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221]/80 focus:outline-none focus:border-[#C68A2B]"
                            >
                              <option className="bg-[#061e33] text-slate-400" value="">Select your academic year</option>
                              {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                                <option className="bg-[#061e33] text-white" key={yr} value={yr}>{yr}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                            Preferred Internship Track
                          </label>
                          <select
                            value={preferredTrack}
                            onChange={(e) => setPreferredTrack(e.target.value)}
                            className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221]/80 focus:outline-none focus:border-[#C68A2B]"
                          >
                            {availableTracks.map((track) => (
                              <option className="bg-[#061e33] text-white" key={track} value={track}>{track}</option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}
                  </div>

                  {/* SECTION 03 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#C68A2B] text-slate-950 text-xs font-bold font-mono">
                        03
                      </span>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                        Account Security
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          Password <span className="text-red-400">*</span>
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
                            className="w-full h-11 pl-10 pr-10 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label="Toggle password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        <div className="mt-2 space-y-1">
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((level) => (
                              <div
                                key={level}
                                className={`h-1 rounded-full transition-colors ${passwordStrength.score >= level ? passwordStrength.color : 'bg-white/15'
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
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          Confirm Password <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            placeholder="Re-enter password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full h-11 pl-10 pr-10 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            aria-label="Toggle confirm password visibility"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <div className={`text-xs font-medium mt-2 ${passwordsMatch ? 'text-emerald-300' : 'text-red-300'}`}>
                            {passwordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 04 */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                      <span className="px-2 py-0.5 rounded bg-[#C68A2B] text-slate-950 text-xs font-bold font-mono">
                        04
                      </span>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                        Declarations and Consent
                      </h3>
                    </div>

                    <div className="bg-[#041221]/70 rounded-xl p-4 sm:p-5 border border-white/10 space-y-3 text-xs sm:text-sm text-slate-200">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.accurateRecords}
                          onChange={() => handleDeclarationChange('accurateRecords')}
                          className="mt-1 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                        />
                        <span className="leading-relaxed">
                          I confirm that my full name, institution, and identification number match my official records.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.loggingCommitment}
                          onChange={() => handleDeclarationChange('loggingCommitment')}
                          className="mt-1 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                        />
                        <span className="leading-relaxed">
                          I consent to email OTP identity verification and responsible use of role-based portal privileges.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={declarations.termsAndPrivacy}
                          onChange={() => handleDeclarationChange('termsAndPrivacy')}
                          className="mt-1 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                        />
                        <span className="leading-relaxed">
                          I agree to the{' '}
                          <Link to="/terms" target="_blank" rel="noopener noreferrer" className="text-[#e0a648] font-semibold hover:underline">
                            Terms of Service
                          </Link>{' '}
                          and{' '}
                          <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-[#e0a648] font-semibold hover:underline">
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
                      title={!allDeclared ? 'Accept all mandatory declarations above to create your account' : ''}
                      whileHover={allDeclared && !submitting ? { scale: 1.01 } : {}}
                      whileTap={allDeclared && !submitting ? { scale: 0.99 } : {}}
                      className="btn-sheen w-full min-h-[2.75rem] py-2.5 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:border disabled:border-slate-600 disabled:cursor-not-allowed"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>
                        {submitting ? 'Sending Verification Code...' : 'Create Account & Verify Email'}
                      </span>
                    </motion.button>
                    {!allDeclared && !submitting && (
                      <p className="text-[11px] text-amber-300/90 text-center">
                        Check all mandatory declarations above to enable account creation.
                      </p>
                    )}

                    <div className="text-center text-xs text-slate-300 pt-3 border-t border-white/10">
                      Already registered?{' '}
                      <Link to="/login" className="font-semibold text-[#e0a648] hover:underline">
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
