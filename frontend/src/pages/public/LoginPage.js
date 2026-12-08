import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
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
        (result.role === 'ROLE_ADMIN' ||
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
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md pb-16">

      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#072740] via-[#0a3d62] to-[#1F4E5F] text-white py-10 sm:py-12 border-b-4 border-[#C68A2B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#C68A2B]/40 text-[#e0a648] text-xs font-semibold">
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

            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-4 text-xs space-y-1 shrink-0">
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-slate-300 font-mono">UDYAM: UDYAM-KR-03-0189421</div>
              <div className="text-slate-300">RRV Puram, Visakhapatnam 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">

        {/* Active Session Notice */}
        {isAuthenticated && user && (
          <div className="mb-8 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-3 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <strong className="block">Signed in as {user.name}</strong>
                <span className="text-emerald-700 text-xs">{user.email}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to={currentDashboardPath}
                className="h-9 px-4 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="h-9 px-4 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: ROLE DETAILS */}
          <aside className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="w-10 h-10 rounded-xl bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#0a3d62]">
                    {activePortal.title}
                  </h2>
                  <span className="text-xs text-slate-500">
                    {activePortal.label} Access
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  What you can do here
                </div>
                {activePortal.permissions.map((perm, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                    <span>{perm}</span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1 leading-relaxed">
                <strong className="text-[#0a3d62] block">Account Note</strong>
                <span>{activePortal.provisioning}</span>
              </div>
            </div>

            <div className="bg-[#0a3d62] text-white rounded-2xl p-6 shadow-md border-b-4 border-[#C68A2B] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                Need Help?
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                If you are having trouble signing in or need support with your cohort account, reach out to our team.
              </p>
              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs">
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
              className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden"
            >
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0a3d62] uppercase tracking-wider">
                  <Lock className="w-4 h-4 text-[#C68A2B]" />
                  <span>Select Role &amp; Sign In</span>
                </div>
                <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 font-semibold">
                  Secure Login
                </span>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                {/* Role Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Your Role <span className="text-red-600">*</span>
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
                          className={`p-3.5 rounded-xl border text-left transition flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2 ${
                            isSelected
                              ? 'bg-[#0a3d62] text-white border-[#0a3d62] shadow-md'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                          }`}
                        >
                          <IconComp className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#C68A2B]' : 'text-[#3c6382]'}`} />
                          <div className="text-xs font-bold">{role.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="p-4 rounded-xl bg-red-50 text-red-800 text-sm border border-red-200 flex items-start gap-2.5 animate-fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address <span className="text-red-600">*</span>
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
                        className="w-full h-11 pl-10 pr-3.5 border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password <span className="text-red-600">*</span>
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
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-700">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acknowledgedPolicy}
                        onChange={() => setAcknowledgedPolicy(!acknowledgedPolicy)}
                        className="mt-0.5 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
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

                  <motion.button
                    type="submit"
                    disabled={submitting || !acknowledgedPolicy}
                    whileHover={acknowledgedPolicy && !submitting ? { scale: 1.01 } : {}}
                    whileTap={acknowledgedPolicy && !submitting ? { scale: 0.99 } : {}}
                    className="w-full h-11 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-semibold text-sm transition shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <LogIn className="w-4 h-4 text-[#C68A2B]" />
                    <span>
                      {submitting ? 'Signing in...' : `Sign In to ${activePortal.title}`}
                    </span>
                  </motion.button>
                </form>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    New student?{' '}
                    <Link to="/register" className="font-semibold text-[#0a3d62] hover:underline">
                      Apply Now →
                    </Link>
                  </span>
                  <Link to="/grievance" className="text-slate-600 hover:text-[#0a3d62] font-medium">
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
