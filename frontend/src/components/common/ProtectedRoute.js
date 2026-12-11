import React from 'react';
import { Navigate, useLocation, Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user, loading, logout, isAdmin, isTeacher, isEvaluator } = useAuth();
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
              <span className="font-mono font-bold text-[#e0a648]">{user?.role}</span>, which is not authorized for this route (Required:{' '}
              <span className="font-mono font-semibold text-slate-100">{allowedRoles.join(' / ')}</span>).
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

  return children;
};

export default ProtectedRoute;
