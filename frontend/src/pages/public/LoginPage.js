import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';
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
  UserCheck
} from 'lucide-react';

const ROLE_PORTALS = [
  {
    key: 'STUDENT',
    roleCode: 'ROLE_STUDENT',
    label: 'Student Intern',
    title: 'Student Workspace',
    route: '/student/dashboard',
    provisioning: 'Students can register directly through the Apply Now page.',
    permissions: [
      'Enroll in software and AI internship tracks',
      'Submit daily work logs with Git commit links',
      'Track mentor feedback and 75%+ attendance progress',
      'Reach the Student Grievance Cell when support is needed'
    ],
    icon: GraduationCap
  },
  {
    key: 'EVALUATOR',
    roleCode: 'ROLE_EVALUATOR',
    label: 'College Evaluator',
    title: 'Evaluator Console',
    route: '/evaluator/dashboard',
    provisioning: 'Accounts are provisioned for partner college faculty coordinators.',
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
    provisioning: 'Restricted to authorized DigiFox Neo mentors and administrators.',
    permissions: [
      'Review and approve student daily work logs',
      'Manage courses, student rosters, and college MOUs',
      'Respond to student support and grievance tickets',
      'Manage evaluator and staff portal access'
    ],
    icon: Briefcase
  }
];

const LoginPage = () => {
  const [selectedRoleCode, setSelectedRoleCode] = useState('ROLE_STUDENT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acknowledgedPolicy, setAcknowledgedPolicy] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, isAuthenticated, user, isAdmin, isEvaluator, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activePortal = ROLE_PORTALS.find((p) => p.roleCode === selectedRoleCode) || ROLE_PORTALS[0];

  const currentDashboardPath = isAdmin
    ? '/admin/dashboard'
    : isEvaluator
    ? '/evaluator/dashboard'
    : '/student/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!acknowledgedPolicy) {
      setError('Please accept the Terms of Service and Privacy Policy before signing in.');
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password, selectedRoleCode);
    setSubmitting(false);

    if (result.success) {
      const requestedPath = location.state?.from?.pathname;
      if (
        requestedPath &&
        (requestedPath === '/grievance' ||
          result.role === 'ROLE_ADMIN' ||
          (result.role === 'ROLE_EVALUATOR' && requestedPath.startsWith('/evaluator')) ||
          (result.role === 'ROLE_STUDENT' && requestedPath.startsWith('/student')))
      ) {
        navigate(requestedPath, { replace: true });
      } else if (result.role === 'ROLE_ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (result.role === 'ROLE_EVALUATOR') {
        navigate('/evaluator/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } else {
      setError(result.message);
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
                Choose your role and sign in with your registered email and password.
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
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                        <span>{perm}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#041221]/70 p-4 rounded-xl border border-white/10 text-xs text-slate-300 space-y-1 leading-relaxed">
                    <strong className="text-[#e0a648] block">Account Note</strong>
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
                If you are having trouble signing in or need support with your cohort account, reach out to our team.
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

          {/* RIGHT COLUMN: SIGN IN FORM */}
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
                  <span>Select Role &amp; Sign In</span>
                </div>
                <span className="text-xs text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded border border-emerald-400/30 font-semibold">
                  Secure Login
                </span>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                {/* Role Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">
                    Your Role <span className="text-red-400">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                          className={`relative p-3.5 rounded-xl border text-left transition flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2 ${
                            isSelected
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

                {error && (
                  <div className="p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35 flex items-start gap-2.5 animate-fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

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
                    <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                      Password <span className="text-red-400">*</span>
                    </label>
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

                  <div className="bg-[#041221]/70 rounded-xl p-4 border border-white/10 text-xs text-slate-300">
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
                    New student?{' '}
                    <Link to="/register" className="font-semibold text-[#e0a648] hover:underline">
                      Apply Now →
                    </Link>
                  </span>
                  <Link to="/grievance" className="text-slate-200 hover:text-white font-medium">
                    Need help?
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
