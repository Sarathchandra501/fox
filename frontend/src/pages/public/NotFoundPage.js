import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Compass, ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NotFoundPage = () => {
  const { isAuthenticated, isAdmin, isTeacher, isEvaluator } = useAuth();
  const homePath = isAuthenticated
    ? isAdmin
      ? '/admin/dashboard'
      : isTeacher
      ? '/teacher/dashboard'
      : isEvaluator
      ? '/evaluator/dashboard'
      : '/student/dashboard'
    : '/';

  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 py-16 text-slate-100">
      <div className="max-w-lg w-full bg-[#071c30]/85 backdrop-blur-xl border border-white/15 rounded-2xl p-8 text-center shadow-2xl space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" /> Error 404
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          The page or portal route you requested does not exist or may have moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to={homePath}
            className="h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <Home className="w-4 h-4" />
            {isAuthenticated ? 'Return to My Workspace' : 'Back to Home'}
          </Link>
          {!isAuthenticated && (
            <Link
              to="/internships"
              className="h-10 px-5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 transition"
            >
              <Compass className="w-4 h-4 text-[#e0a648]" /> Explore Training Tracks
            </Link>
          )}
          <button
            type="button"
            onClick={() => window.history.back()}
            className="h-10 px-4 rounded-xl bg-[#041221] hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
