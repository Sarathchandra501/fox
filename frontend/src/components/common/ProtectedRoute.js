import React, { useState } from 'react';
import { Navigate, useLocation, Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowRight, LogOut, KeyRound, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { hyphenateCode } from '../../utils/formatters';

const FirstLoginPasswordGate = ({ user, onSuccess, onLogout }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || (!/[0-9]/.test(newPassword) && !/[^A-Za-z0-9]/.test(newPassword))) {
      setError('New password must be 8+ characters with uppercase, lowercase, and a number or symbol.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your temporary password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and Confirm Password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword
      });
      if (res.data?.data?.token) {
        onSuccess(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password. Verify your temporary password and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent py-14 px-4 flex items-center justify-center text-slate-100">
      <div className="max-w-lg w-full bg-[#071c30]/95 backdrop-blur-xl rounded-2xl border border-[#C68A2B]/55 shadow-2xl overflow-hidden">
        <div className="bg-[#041221]/90 px-6 py-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#e0a648] block">
                Mandatory First-Login Activation • {hyphenateCode(user?.role)}
              </span>
              <h1 className="text-lg font-extrabold text-white font-heading">
                Set Permanent Password &amp; Activate Account
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-[#041221]/80 border border-white/10 text-slate-200 leading-relaxed space-y-1">
            <p>
              Welcome <strong className="text-white">{user?.name}</strong> ({user?.email}).
            </p>
            <p className="text-slate-300">
              Before accessing your{' '}
              <strong className="text-[#e0a648]">
                {user?.role === 'ROLE_EVALUATOR'
                  ? (user?.assignedCollege || user?.organizationOrCollege || 'College Evaluation')
                  : user?.role === 'ROLE_TEACHER'
                  ? (user?.departmentName || 'Faculty & Course Mentorship')
                  : (user?.organizationOrCollege || 'Portal')}
              </strong>{' '}
              responsibilities, set a permanent personal password below.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-200 uppercase mb-1.5">
              Current / Temporary Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your temporary or current password"
                className="w-full h-10 pl-9 pr-10 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                aria-label="Toggle temporary password"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-200 uppercase mb-1.5">
              New Permanent Password (Min 8 chars) *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong new password"
                className="w-full h-10 pl-9 pr-10 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                aria-label="Toggle new password"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-200 uppercase mb-1.5">
              Confirm New Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="w-full h-10 px-3.5 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-sheen w-full h-11 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Updating Password...' : 'Save New Password & Access Responsibilities'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user, loading, logout, completeSession, isAdmin, isTeacher, isEvaluator } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C68A2B]"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    const fallbackDashboard = isAdmin
      ? '/admin/dashboard'
      : isTeacher
      ? '/teacher/dashboard'
      : isEvaluator
      ? '/evaluator/dashboard'
      : '/student/dashboard';

    return (
      <div className="min-h-screen bg-transparent py-16 px-4 flex items-center justify-center text-slate-100">
        <div className="max-w-lg w-full bg-[#071c30]/90 backdrop-blur-xl rounded-2xl border border-red-400/40 shadow-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-400/35 text-red-300 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-widest text-red-300">
              HTTP 403 • Role Authorization Required
            </span>
            <h1 className="text-2xl font-extrabold text-white font-heading">
              Access Restricted for Current Role
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your authenticated account (<strong className="text-white">{user?.email}</strong>) holds role{' '}
              <span className="font-mono font-bold text-[#e0a648]">{hyphenateCode(user?.role)}</span>, which is not authorized for this route (Required:{' '}
              <span className="font-mono font-semibold text-slate-100">{allowedRoles.map(hyphenateCode).join(' / ')}</span>).
            </p>
          </div>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to={fallbackDashboard}
              className="btn-sheen px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
            >
              Go to Authorized Console <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
              className="px-5 py-2.5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user?.mustChangePassword) {
    return (
      <FirstLoginPasswordGate
        user={user}
        onSuccess={(authData) => completeSession(authData)}
        onLogout={() => {
          logout();
          navigate('/login', { replace: true });
        }}
      />
    );
  }

  return children;
};

export default ProtectedRoute;
