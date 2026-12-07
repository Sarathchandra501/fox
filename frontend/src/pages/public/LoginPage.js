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
  Award,
  FileText,
  UserCheck
} from 'lucide-react';

const ROLE_PORTALS = [
  {
    key: 'STUDENT',
    roleCode: 'ROLE_STUDENT',
    label: 'Student Intern',
    title: 'Student Intern Portal',
    route: '/student/dashboard',
    provisioning: 'Self-register via Official Student Onboarding Portal.',
    permissions: [
      'Enroll in curriculum-mapped engineering internship tracks',
      'Submit daily technical work logs with Git commit / PR evidence',
      'Monitor mentor log approvals and 75%+ attendance compliance',
      'Lodge tickets with the Statutory Grievance Redressal Cell'
    ],
    icon: GraduationCap
  },
  {
    key: 'EVALUATOR',
    roleCode: 'ROLE_EVALUATOR',
    label: 'Academic Evaluator',
    title: 'Academic Evaluator Console',
    route: '/evaluator/dashboard',
    provisioning: 'Credentials provisioned by DIGIFOX Corporate Administrator.',
    permissions: [
      'Inspect live registered student rosters across affiliated colleges',
      'Audit verified attendance percentages and mentor-approved log counts',
      'Review completed technical hours and grievance queue metrics',
      'Generate print-ready institutional evaluation audit reports'
    ],
    icon: ShieldCheck
  },
  {
    key: 'ADMIN',
    roleCode: 'ROLE_ADMIN',
    label: 'Corporate Admin',
    title: 'Corporate Mentor & Admin Console',
    route: '/admin/dashboard',
    provisioning: 'Restricted to authorized DIGIFOX NEO TECHNOLOGIES executives.',
    permissions: [
      'Approve or request revisions on student daily technical logs',
      'Issue tamper-proof SHA-256 internship certificates to public ledger',
      'Review and resolve student grievance tickets with Ombudsman notes',
      'Provision Evaluator / Admin accounts and manage user access status'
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
      setError('Please acknowledge the Authorized Access & Governance Policy before signing in.');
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
    <div className="min-h-screen bg-slate-50 pb-20">

      {/* Official Corporate Authentication Banner */}
      <section className="bg-gradient-to-r from-[#072740] via-[#0a3d62] to-[#1F4E5F] text-white py-12 border-b-4 border-[#C68A2B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#C68A2B]/40 text-[#e0a648] text-[11px] font-bold uppercase tracking-wider">
                <KeyRound className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                Role-Enforced RBAC Authentication • Form DFX-AUTH-SSO-2026
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                Enterprise & Academic Portal Sign In
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Select your assigned portal role and authenticate with registered credentials. Role authorization is strictly verified by the server before issuing signed JWT session tokens.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 text-xs space-y-1.5 shrink-0">
              <div className="font-bold text-[#e0a648] uppercase tracking-wider text-[10px]">
                Verified Portal Operator
              </div>
              <div className="font-bold text-white">DIGIFOX NEO TECHNOLOGIES</div>
              <div className="text-slate-300 font-mono text-[11px]">UDYAM: UDYAM-KR-03-0189421</div>
              <div className="text-slate-300 text-[11px]">Sreemitra Heights, Block 1, RRV Puram, 530029</div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">

        {/* Active Session Notice if already authenticated */}
        {isAuthenticated && user && (
          <div className="mb-8 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <strong className="block">Active Authenticated Session: {user.name}</strong>
                <span className="text-emerald-700">
                  Authorized Role: <span className="font-mono font-semibold">{user.role}</span> ({user.email})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={currentDashboardPath}
                className="px-4 py-2 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold inline-flex items-center gap-1.5 transition"
              >
                Open Console <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: ACTIVE ROLE AUTHORIZATION SCOPE & SECURITY DISCLOSURES */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="w-9 h-9 rounded-lg bg-[#0a3d62] text-[#C68A2B] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-[#0a3d62]">
                    {activePortal.title} Scope
                  </h2>
                  <span className="font-mono text-[11px] text-[#1F4E5F] font-semibold">
                    Required Claim: {activePortal.roleCode}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Authorized Capabilities Upon Sign-In:
                </div>
                {activePortal.permissions.map((perm, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{perm}</span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <strong className="text-[#0a3d62] block">Account Provisioning Policy:</strong>
                <span>{activePortal.provisioning}</span>
              </div>
            </div>

            {/* Security & Public Gateway Card */}
            <div className="bg-[#0a3d62] text-white rounded-2xl p-6 shadow-md border-b-4 border-[#C68A2B] space-y-4">
              <div className="flex items-center gap-2 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
                <FileText className="w-4 h-4" /> Cryptographic & RBAC Enforcement
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every protected API route validates both your signed JWT signature and your account’s role claim. Cross-role logins and unauthorized endpoint requests are automatically rejected (`HTTP 403`).
              </p>
              <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                <Link to="/verify" className="text-[#e0a648] hover:underline font-bold inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Public Certificate Ledger →
                </Link>
                <Link to="/grievance" className="text-slate-200 hover:underline font-semibold">
                  Grievance Support →
                </Link>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: ROLE-SPECIFIC AUTHENTICATION FORM */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            >
              <div className="bg-slate-50 px-6 sm:px-8 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0a3d62] uppercase tracking-wider">
                  <Lock className="w-4 h-4 text-[#C68A2B]" />
                  Step 1: Select Role & Authenticate
                </div>
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 font-semibold">
                  RBAC ENFORCED
                </span>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {/* Role Channel Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Select Authorized Portal Role <span className="text-red-600">*</span>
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
                          className={`p-3.5 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                            isSelected
                              ? 'bg-[#0a3d62] text-white border-[#0a3d62] shadow-md'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <IconComp className={`w-4 h-4 ${isSelected ? 'text-[#C68A2B]' : 'text-[#3c6382]'}`} />
                            <span className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-white/15 text-[#e0a648]' : 'bg-white text-slate-500 border border-slate-200'
                            }`}>
                              {role.roleCode}
                            </span>
                          </div>
                          <div className="text-xs font-bold">{role.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="p-4 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-start gap-2.5 animate-fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Registered Email Address <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62] focus:ring-2 focus:ring-[#0a3d62]/10 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Portal Password <span className="text-red-600">*</span>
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
                  </div>

                  {/* Authorized Portal Usage Formality */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs text-slate-700">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acknowledgedPolicy}
                        onChange={() => setAcknowledgedPolicy(!acknowledgedPolicy)}
                        className="mt-0.5 rounded border-slate-300 text-[#0a3d62] focus:ring-[#0a3d62]"
                      />
                      <span className="leading-relaxed text-[11px]">
                        <strong>Authorized Role Access Declaration:</strong> I confirm I am signing in strictly under my assigned role (<span className="font-mono font-semibold">{selectedRoleCode}</span>) in compliance with DIGIFOX NEO TECHNOLOGIES{' '}
                        <Link to="/terms" target="_blank" className="text-[#0a3d62] font-bold hover:underline">
                          Terms of Service
                        </Link>{' '}
                        and{' '}
                        <Link to="/privacy" target="_blank" className="text-[#0a3d62] font-bold hover:underline">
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
                    className="w-full py-3.5 rounded-xl bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <LogIn className="w-4 h-4 text-[#C68A2B]" />
                    {submitting
                      ? `Verifying ${activePortal.label} Credentials...`
                      : `Sign In to ${activePortal.title}`}
                  </motion.button>
                </form>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    New student intern?{' '}
                    <Link to="/register" className="font-bold text-[#0a3d62] hover:underline">
                      Complete Official Student Registration →
                    </Link>
                  </span>
                  <Link to="/grievance" className="text-slate-600 hover:text-[#0a3d62] font-medium">
                    Account / Ombudsman Support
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
