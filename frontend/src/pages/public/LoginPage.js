import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import OtpCodeInput from '../../components/common/OtpCodeInput';
import { readPendingEnrollCourse } from '../../components/common/CourseRegistrationModal';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';
import { hyphenateCode } from '../../utils/formatters';
import {
  LogIn,
  Lock,
  Mail,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  Briefcase,
  GraduationCap,
  CheckCircle2,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  RefreshCw,
  ShieldAlert,
  BookOpen
} from 'lucide-react';

const ROLE_PORTALS = [
  {
    key: 'STUDENT',
    roleCode: 'ROLE_STUDENT',
    label: 'Student Intern',
    title: 'Student Workspace',
    route: '/student/dashboard',
    provisioning: 'Students can register on Apply Now and activate via email OTP.',
    permissions: [
      'Enroll in software and AI internship tracks',
      'Submit daily work logs with Git commit links',
      'Track mentor feedback and 75%+ attendance progress',
      'Reach the Student Grievance Cell when support is needed'
    ],
    icon: GraduationCap
  },
  {
    key: 'TEACHER',
    roleCode: 'ROLE_TEACHER',
    label: 'Teacher / Faculty',
    title: 'Faculty Console',
    route: '/teacher/dashboard',
    provisioning: 'Faculty accounts are provisioned by Admin and verified via email OTP.',
    permissions: [
      'Inspect assigned courses & enrolled student cohorts',
      'Review, approve, or request revisions on student Git logs',
      'Track student attendance & syllabus progress',
      'Record academic evaluation remarks for cohorts'
    ],
    icon: BookOpen
  },
  {
    key: 'EVALUATOR',
    roleCode: 'ROLE_EVALUATOR',
    label: 'College Evaluator',
    title: 'Evaluator Console',
    route: '/evaluator/dashboard',
    provisioning: 'Evaluator accounts verify their official email via OTP before first sign-in.',
    permissions: [
      'Review student rosters across partner colleges',
      'Check attendance ratios and mentor-approved hours',
      'Record academic evaluation remarks for university credits',
      'Export clean, print-ready audit reports'
    ],
    icon: ShieldCheck
  },
  {
    key: 'ADMIN',
    roleCode: 'ROLE_ADMIN',
    label: 'Mentor & Admin',
    title: 'Admin Console',
    route: '/admin/dashboard',
    provisioning: 'Restricted to verified DigiFox Neo mentors and administrators.',
    permissions: [
      'Review and approve student daily work logs',
      'Manage courses, student rosters, and college MOUs',
      'Respond to student support and grievance tickets',
      'Manage evaluator and staff portal access'
    ],
    icon: Briefcase
  }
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

const LoginPage = () => {
  const { login, completeSession, isAuthenticated, user, isAdmin, isTeacher, isEvaluator, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedRoleCode, setSelectedRoleCode] = useState(location.state?.role || 'ROLE_STUDENT');
  const pendingEnrollCourse = location.state?.enrollCourseId
    ? { id: location.state.enrollCourseId, title: location.state.enrollCourseTitle || '' }
    : readPendingEnrollCourse();
  const [email, setEmail] = useState(location.state?.verifiedEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acknowledgedPolicy, setAcknowledgedPolicy] = useState(true);
  const [error, setError] = useState('');
  const [successBanner, setSuccessBanner] = useState(
    location.state?.verifiedEmail
      ? pendingEnrollCourse?.title
        ? `Account verified! Sign in below to complete your course registration for "${pendingEnrollCourse.title}".`
        : 'Your email OTP verification is complete. Sign in below.'
      : pendingEnrollCourse?.title
      ? `Sign in as Student Intern to complete registration for "${pendingEnrollCourse.title}".`
      : ''
  );
  const [submitting, setSubmitting] = useState(false);

  // Panel Mode: 'SIGN_IN' | 'FORGOT_EMAIL' | 'FORGOT_OTP' | 'FORGOT_RESET' | 'VERIFY_ACCOUNT'
  const [panelMode, setPanelMode] = useState('SIGN_IN');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryAccountInfo, setRecoveryAccountInfo] = useState(null);
  const [recoveryOtp, setRecoveryOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [pendingVerifyOtp, setPendingVerifyOtp] = useState('');
  const [pendingVerifyPurpose, setPendingVerifyPurpose] = useState('ACCOUNT_VERIFY');
  const [pendingChallengeToken, setPendingChallengeToken] = useState('');
  const [pendingVerifyReason, setPendingVerifyReason] = useState('');
  const [trustDevice, setTrustDevice] = useState(true);

  const activePortal = ROLE_PORTALS.find((p) => p.roleCode === selectedRoleCode) || ROLE_PORTALS[0];

  const currentDashboardPath = isAdmin
    ? '/admin/dashboard'
    : isTeacher
      ? '/teacher/dashboard'
      : isEvaluator
        ? '/evaluator/dashboard'
        : '/student/dashboard';

  const newPasswordStrength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);
  const newPasswordsMatch = confirmNewPassword.length > 0 && newPassword === confirmNewPassword;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const resetToSignIn = (preserveSuccess = '') => {
    setError('');
    setSuccessBanner(preserveSuccess);
    setPanelMode('SIGN_IN');
    setRecoveryOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPendingVerifyOtp('');
  };

  const navigateToAuthenticatedPortal = (role) => {
    const requestedPath = location.state?.from?.pathname;
    if (role === 'ROLE_STUDENT' && pendingEnrollCourse?.id) {
      navigate('/student/dashboard', {
        replace: true,
        state: { openCourseRegistrationId: pendingEnrollCourse.id }
      });
    } else if (
      requestedPath &&
      (requestedPath === '/grievance' ||
        role === 'ROLE_ADMIN' ||
        (role === 'ROLE_TEACHER' && requestedPath.startsWith('/teacher')) ||
        (role === 'ROLE_EVALUATOR' && requestedPath.startsWith('/evaluator')) ||
        (role === 'ROLE_STUDENT' && requestedPath.startsWith('/student')))
    ) {
      navigate(requestedPath, { replace: true });
    } else if (role === 'ROLE_ADMIN') {
      navigate('/admin/dashboard', { replace: true });
    } else if (role === 'ROLE_TEACHER') {
      navigate('/teacher/dashboard', { replace: true });
    } else if (role === 'ROLE_EVALUATOR') {
      navigate('/evaluator/dashboard', { replace: true });
    } else {
      navigate('/student/dashboard', { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessBanner('');

    if (!acknowledgedPolicy) {
      setError('Please accept the Terms of Service and Privacy Policy before signing in.');
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password, selectedRoleCode, trustDevice);
    setSubmitting(false);

    if (result.success) {
      navigateToAuthenticatedPortal(result.role);
    } else if (result.requiresVerification) {
      setPendingVerifyEmail(result.email || email.trim());
      setPendingVerifyOtp('');
      setPendingVerifyPurpose(result.otpPurpose || 'ACCOUNT_VERIFY');
      setPendingChallengeToken(result.challengeToken || '');
      setPendingVerifyReason(result.reason || '');
      setResendCooldown(result.resendAfterSeconds || 30);
      setSuccessBanner(result.message);
      setPanelMode('VERIFY_ACCOUNT');
    } else {
      setError(result.message);
    }
  };

  // Forgot Password Step 1: Check if email exists & dispatch OTP
  const handleForgotEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessBanner('');
    const targetEmail = recoveryEmail.trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setRecoveryLoading(true);
    try {
      const res = await api.post('/auth/forgot-password/initiate', { email: targetEmail });
      const data = res.data?.data;
      setRecoveryAccountInfo(data);
      setRecoveryOtp('');
      setResendCooldown(data?.resendAfterSeconds || 30);
      setSuccessBanner(`Verified! A 6-digit password reset OTP has been sent to ${data?.email || targetEmail}.`);
      setPanelMode('FORGOT_OTP');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to initiate password reset. Please confirm your email address is registered.'
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Forgot Password Step 2: Verify OTP
  const handleForgotVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessBanner('');
    const cleanOtp = recoveryOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Please enter the full 6-digit OTP code sent to your email.');
      return;
    }

    setRecoveryLoading(true);
    try {
      const res = await api.post('/auth/forgot-password/verify-otp', {
        email: (recoveryAccountInfo?.email || recoveryEmail).trim(),
        otp: cleanOtp
      });
      setResetToken(res.data?.data?.resetToken || '');
      setSuccessBanner('OTP verified. Create and confirm your new portal password below.');
      setPanelMode('FORGOT_RESET');
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed. Please check the code and try again.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Forgot Password Step 3: Set New Password + Confirm Password
  const handleForgotResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessBanner('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and Confirm Password do not match.');
      return;
    }

    setRecoveryLoading(true);
    try {
      const targetEmail = (recoveryAccountInfo?.email || recoveryEmail).trim();
      const res = await api.post('/auth/forgot-password/reset', {
        email: targetEmail,
        resetToken,
        newPassword,
        confirmPassword: confirmNewPassword
      });
      const updatedRole = res.data?.data?.role || recoveryAccountInfo?.role;
      if (updatedRole) {
        setSelectedRoleCode(updatedRole);
      }
      setEmail(targetEmail);
      setPassword('');
      resetToSignIn('Password updated successfully! Sign in now with your new password.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password. Your recovery session may have expired.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Resend OTP (both Password Reset & Pending Account Verification)
  const handleResendOtp = async (purpose, targetEmail) => {
    setError('');
    setSuccessBanner('');
    setRecoveryLoading(true);
    try {
      const res = await api.post('/auth/resend-otp', {
        email: targetEmail.trim(),
        purpose
      });
      setResendCooldown(res.data?.data?.resendAfterSeconds || 30);
      setSuccessBanner(`A fresh 6-digit OTP has been sent to ${targetEmail.trim()}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to resend OTP right now.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  // Verify Pending Account OTP directly from Login
  const handleVerifyPendingAccount = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessBanner('');
    const cleanOtp = pendingVerifyOtp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification OTP sent to your email.');
      return;
    }

    setRecoveryLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', {
        email: pendingVerifyEmail.trim(),
        otp: cleanOtp,
        purpose: pendingVerifyPurpose,
        challengeToken: pendingChallengeToken,
        trustDevice
      });
      const verifiedPayload = res.data?.data;
      if (verifiedPayload?.token) {
        const sess = completeSession(verifiedPayload);
        if (sess.success) {
          navigateToAuthenticatedPortal(sess.role);
          return;
        }
      }
      const activatedRole = verifiedPayload?.role;
      if (activatedRole) {
        setSelectedRoleCode(activatedRole);
      }
      setEmail(pendingVerifyEmail.trim());
      resetToSignIn('Email verified and account activated! Click Sign In below to enter your portal.');
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed. Please try again.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100 pb-16">

      {/* Header Banner */}
      <section className="bg-transparent text-white py-10 sm:py-12 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#e0a648] text-xs font-semibold">
                <KeyRound className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                <span>Role-Based Portal Access</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                Portal Sign In
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                Choose your role and sign in with your verified email and password.
              </p>
            </div>

            <div className="bg-[#071c30]/75 backdrop-blur-xl border border-white/[0.08] rounded-xl p-4 text-xs space-y-1 shrink-0 shadow-lg">
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-[#e0a648] font-mono">UDYAM: UDYAM-KR-03-0189421</div>
              <div className="text-slate-300">RRV Puram, Visakhapatnam 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">

        {/* Active Session Notice */}
        {isAuthenticated && user && (
          <div className="mb-8 p-4 rounded-2xl bg-emerald-500/15 backdrop-blur-md border border-emerald-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-3 text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <strong className="block text-white">Signed in as {user.name}</strong>
                <span className="text-emerald-300 text-xs">{user.email}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to={currentDashboardPath}
                className="btn-sheen h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="h-9 px-4 rounded-lg bg-[#102b44] border border-slate-500/45 hover:bg-[#163858] text-white text-xs font-semibold transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: ROLE DETAILS */}
          <aside className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <DepthSurface3D
              tiltStrength={2.5}
              spotlightColor="rgba(255, 255, 255, 0.04)"
              className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl p-6 space-y-5"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePortal.roleCode}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[#C68A2B] flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base text-white">
                        {activePortal.title}
                      </h2>
                      <span className="text-xs text-slate-400">
                        {activePortal.label} Access
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      What you can do here
                    </div>
                    {activePortal.permissions.map((perm, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
                        <span>{perm}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#041221]/70 p-4 rounded-xl border border-white/10 text-xs text-slate-300 space-y-1 leading-relaxed">
                    <strong className="text-[#e0a648] block">Account Security</strong>
                    <span>{activePortal.provisioning}</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </DepthSurface3D>

            <div className="bg-[#071c30]/85 backdrop-blur-xl text-white rounded-2xl p-6 shadow-xl border border-white/[0.08] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                Need Help?
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Forgot your password? Use the <strong>Forgot password?</strong> link inside Sign In to verify your email with an OTP and create a new password.
              </p>
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <Link to="/grievance" className="text-[#e0a648] hover:underline font-semibold">
                  Grievance Support →
                </Link>
                <Link to="/mous" className="text-slate-200 hover:underline font-medium">
                  College MOUs →
                </Link>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: SIGN IN / RECOVERY / OTP VERIFICATION */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="bg-[#071c30]/80 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl overflow-hidden"
            >
              <div className="bg-[#041221]/70 px-6 py-4 border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                  <Lock className="w-4 h-4 text-[#C68A2B]" />
                  <span>
                    {panelMode === 'SIGN_IN' && 'Select Role & Sign In'}
                    {panelMode === 'VERIFY_ACCOUNT' && 'Verify Email OTP to Activate Account'}
                    {(panelMode === 'FORGOT_EMAIL' || panelMode === 'FORGOT_OTP' || panelMode === 'FORGOT_RESET') && 'Password Recovery via Email OTP'}
                  </span>
                </div>
                {panelMode === 'SIGN_IN' ? (
                  <span className="text-xs text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded border border-emerald-400/30 font-semibold">
                    OTP Protected
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => resetToSignIn('')}
                    className="text-xs text-[#e0a648] hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                )}
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                {successBanner && (
                  <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-200 text-sm border border-emerald-400/35 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    <span>{successBanner}</span>
                  </div>
                )}

                {error && (
                  <div className="p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35 flex items-start gap-2.5 animate-fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {panelMode === 'SIGN_IN' && (
                  <>
                    {/* Role Selector */}
                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">
                        Your Role <span className="text-red-400">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {ROLE_PORTALS.map((role) => {
                          const IconComp = role.icon;
                          const isSelected = selectedRoleCode === role.roleCode;
                          return (
                            <button
                              key={role.key}
                              type="button"
                              onClick={() => {
                                setSelectedRoleCode(role.roleCode);
                                setError('');
                              }}
                              className={`relative p-3.5 rounded-xl border text-left transition flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2 ${isSelected
                                ? 'text-slate-950 border-[#C68A2B] shadow-md'
                                : 'bg-[#041221]/70 hover:bg-white/10 border-white/15 text-slate-200'
                                }`}
                            >
                              {isSelected && (
                                <motion.span
                                  layoutId="login-role-pill"
                                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                  className="absolute inset-0 rounded-xl bg-[#C68A2B]"
                                />
                              )}
                              <IconComp className={`relative z-10 w-4 h-4 shrink-0 ${isSelected ? 'text-slate-950' : 'text-slate-400'}`} />
                              <div className="relative z-10 text-xs font-bold">{role.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                          Email Address <span className="text-red-400">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                            Password <span className="text-red-400">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setError('');
                              setSuccessBanner('');
                              setRecoveryEmail(email.trim());
                              setRecoveryAccountInfo(null);
                              setPanelMode('FORGOT_EMAIL');
                            }}
                            className="text-xs font-semibold text-[#e0a648] hover:underline"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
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
                      </div>

                      <div className="bg-[#041221]/70 rounded-xl p-4 border border-white/10 text-xs text-slate-300 space-y-2.5">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={trustDevice}
                            onChange={() => setTrustDevice(!trustDevice)}
                            className="mt-0.5 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                          />
                          <span className="leading-relaxed">
                            <strong className="text-slate-100">Trust this device for 30 days</strong> (skip repeated email OTP verification on future logins from this browser).
                          </span>
                        </label>
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={acknowledgedPolicy}
                            onChange={() => setAcknowledgedPolicy(!acknowledgedPolicy)}
                            className="mt-0.5 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                          />
                          <span className="leading-relaxed">
                            I agree to the{' '}
                            <Link to="/terms" target="_blank" className="text-[#e0a648] font-semibold hover:underline">
                              Terms of Service
                            </Link>{' '}
                            and{' '}
                            <Link to="/privacy" target="_blank" className="text-[#e0a648] font-semibold hover:underline">
                              Privacy Policy
                            </Link>.
                          </span>
                        </label>
                      </div>

                      <motion.button
                        type="submit"
                        disabled={submitting || !acknowledgedPolicy}
                        whileHover={acknowledgedPolicy && !submitting ? { scale: 1.01 } : {}}
                        whileTap={acknowledgedPolicy && !submitting ? { scale: 0.99 } : {}}
                        className="btn-sheen w-full h-11 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:border disabled:border-slate-600 disabled:cursor-not-allowed"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>
                          {submitting ? 'Signing in...' : `Sign In to ${activePortal.title}`}
                        </span>
                      </motion.button>
                    </form>

                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                      <span>
                        New user or role account?{' '}
                        <Link to="/register" className="font-semibold text-[#e0a648] hover:underline">
                          Create Verified Account →
                        </Link>
                      </span>
                      <Link to="/grievance" className="text-slate-200 hover:text-white font-medium">
                        Need help?
                      </Link>
                    </div>
                  </>
                )}

                {panelMode === 'VERIFY_ACCOUNT' && (
                  <form onSubmit={handleVerifyPendingAccount} className="space-y-5">
                    <div className="bg-[#041221]/75 border border-amber-400/30 rounded-xl p-4 text-sm text-slate-200 leading-relaxed flex items-start gap-3">
                      <ShieldAlert className="w-5 h-5 text-[#e0a648] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div>
                          {pendingVerifyPurpose === 'FIRST_LOGIN_VERIFY'
                            ? 'First-login activation step: Enter the 6-digit OTP sent to '
                            : pendingVerifyReason === 'REVOKED_DEVICE' || pendingVerifyReason === 'SUSPICIOUS_ACTIVITY'
                              ? 'Security verification required: Enter the 6-digit OTP sent to '
                              : 'Enter the 6-digit OTP sent to '}
                          <strong className="text-[#e0a648]">{pendingVerifyEmail}</strong>.
                        </div>
                        {pendingVerifyPurpose === 'FIRST_LOGIN_VERIFY' && (
                          <div className="text-xs text-slate-300">
                            After OTP verification, you will be prompted to set a permanent personal password to activate dashboard access.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                        6-Digit Verification OTP <span className="text-red-400">*</span>
                      </label>
                      <OtpCodeInput value={pendingVerifyOtp} onChange={setPendingVerifyOtp} disabled={recoveryLoading} />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={trustDevice}
                        onChange={() => setTrustDevice(!trustDevice)}
                        className="rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
                      />
                      <span>Trust this device for 30 days (skip OTP on future logins from this browser)</span>
                    </label>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="submit"
                        disabled={recoveryLoading || pendingVerifyOtp.replace(/\D/g, '').length < 6}
                        className="btn-sheen flex-1 h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {recoveryLoading
                            ? 'Verifying...'
                            : pendingVerifyPurpose === 'FIRST_LOGIN_VERIFY'
                              ? 'Verify OTP & Set Password'
                              : 'Verify OTP & Sign In'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={recoveryLoading || resendCooldown > 0}
                        onClick={() => handleResendOtp(pendingVerifyPurpose || 'ACCOUNT_VERIFY', pendingVerifyEmail)}
                        className="h-11 px-4 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${recoveryLoading ? 'animate-spin' : ''}`} />
                        <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {panelMode === 'FORGOT_EMAIL' && (
                  <form onSubmit={handleForgotEmailSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                        Step 1 of 3 • Account Lookup
                      </span>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Enter the email address associated with your account. We will check that your account exists and send an exclusive 6-digit recovery OTP to your inbox.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Registered Email Address <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="Enter your account email"
                          value={recoveryEmail}
                          onChange={(e) => setRecoveryEmail(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={recoveryLoading}
                      className="btn-sheen w-full h-11 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <Mail className="w-4 h-4" />
                      <span>{recoveryLoading ? 'Checking Account & Sending OTP...' : 'Verify Email Exists & Send OTP'}</span>
                    </button>
                  </form>
                )}

                {panelMode === 'FORGOT_OTP' && (
                  <form onSubmit={handleForgotVerifyOtp} className="space-y-5">
                    <div className="bg-[#041221]/75 border border-white/10 rounded-xl p-4 text-xs sm:text-sm space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648] block">
                        Step 2 of 3 • Verify Recovery Code
                      </span>
                      <p className="text-slate-200">
                        Account verified for <strong className="text-white">{recoveryAccountInfo?.email || recoveryEmail}</strong>
                        {recoveryAccountInfo?.role ? ` (${hyphenateCode(recoveryAccountInfo.role)})` : ''}. Enter the 6-digit OTP from your email.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider">
                        6-Digit Password Reset OTP <span className="text-red-400">*</span>
                      </label>
                      <OtpCodeInput value={recoveryOtp} onChange={setRecoveryOtp} disabled={recoveryLoading} />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="submit"
                        disabled={recoveryLoading || recoveryOtp.replace(/\D/g, '').length < 6}
                        className="btn-sheen flex-1 h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>{recoveryLoading ? 'Verifying OTP...' : 'Verify OTP & Continue'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={recoveryLoading || resendCooldown > 0}
                        onClick={() => handleResendOtp('PASSWORD_RESET', recoveryAccountInfo?.email || recoveryEmail)}
                        className="h-11 px-4 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${recoveryLoading ? 'animate-spin' : ''}`} />
                        <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {panelMode === 'FORGOT_RESET' && (
                  <form onSubmit={handleForgotResetPassword} className="space-y-5">
                    <div className="space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                        Step 3 of 3 • Set New Password
                      </span>
                      <p className="text-sm text-slate-300">
                        Create a strong new password for <strong className="text-white">{recoveryAccountInfo?.email || recoveryEmail}</strong>.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        New Password <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full h-11 pl-10 pr-10 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          aria-label="Toggle new password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={`h-1 rounded-full transition-colors ${newPasswordStrength.score >= level ? newPasswordStrength.color : 'bg-white/15'
                                }`}
                            />
                          ))}
                        </div>
                        <div className={`text-xs font-medium ${newPasswordStrength.textColor}`}>
                          {newPasswordStrength.label}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Confirm New Password <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showConfirmNewPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Re-enter new password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          className="w-full h-11 pl-10 pr-10 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B] focus:ring-2 focus:ring-[#C68A2B]/20 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                          aria-label="Toggle confirm password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                        >
                          {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {confirmNewPassword && (
                        <div className={`text-xs font-medium mt-2 ${newPasswordsMatch ? 'text-emerald-300' : 'text-red-300'}`}>
                          {newPasswordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={recoveryLoading}
                      className="btn-sheen w-full h-11 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{recoveryLoading ? 'Updating Password...' : 'Reset Password & Sign In'}</span>
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
