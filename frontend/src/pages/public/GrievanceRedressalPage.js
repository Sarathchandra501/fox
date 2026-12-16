import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  Send,
  CheckCircle2,
  Lock,
  Mail,
  ArrowRight,
  LogIn
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';
import { hyphenateCode } from '../../utils/formatters';

const GrievanceRedressalPage = () => {
  const { isAuthenticated, user } = useAuth();
  const [category, setCategory] = useState('TECHNICAL_MENTORSHIP');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [error, setError] = useState('');

  const loadMyTickets = useCallback(async () => {
    if (!isAuthenticated) {
      setMyTickets([]);
      return;
    }
    try {
      const res = await api.get('/grievances/my-tickets');
      setMyTickets(res.data?.data || []);
    } catch (err) {
      // Auth interceptor handles expired sessions
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyTickets();
  }, [loadMyTickets]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setError('Authentication required: please sign in before raising a grievance ticket.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await api.post('/grievances/submit', {
        category,
        subject: subject.trim(),
        description: description.trim()
      });
      const created = res.data.data;
      setSubmittedTicket(created);
      setMyTickets((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit your grievance ticket right now. Please ensure you are signed in.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      {/* Hero Band */}
      <section className="bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-[#C68A2B]" /> Student Grievance Cell
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Grievance &amp; Redressal Cell
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
            Authenticated students and portal members can raise grievance tickets here and track updates directly via their registered email ID.
          </p>
        </div>
      </section>

      {/* Main Content Band */}
      <section className="bg-[#041323]/80 border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <AnimatePresence mode="wait">
            {!isAuthenticated ? (
              <motion.div
                key="grievance-auth-gate"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: MOTION_EASE }}
                className="bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 p-7 sm:p-10 text-center space-y-5"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#0f2942] border border-[#C68A2B]/40 text-[#e0a648] flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    Sign In to Raise a Grievance
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Only signed-in portal members can raise grievance tickets so every case is tracked cleanly and tied to your registered email ID.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/grievance' } }}
                    className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In to Raise a Grievance</span>
                  </Link>
                  <Link
                    to="/register"
                    className="h-11 px-6 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition shadow-sm"
                  >
                    <span>Create Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            ) : submittedTicket ? (
              <motion.div
                key="grievance-success"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: MOTION_EASE }}
                className="bg-[#081e34] rounded-2xl border border-emerald-400/45 shadow-2xl p-6 sm:p-8 text-center space-y-4"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-white">Grievance Ticket Submitted</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Registered under{' '}
                  <strong className="text-[#e0a648] font-mono">
                    {submittedTicket.ticketCode || `#${submittedTicket.id}`}
                  </strong>
                  . Confirmation has been logged for your registered email:{' '}
                  <strong className="text-white break-anywhere">{submittedTicket.requesterEmail || user?.email}</strong>.
                </p>
                <div className="bg-[#06182b] p-4 rounded-xl text-xs max-w-md mx-auto text-left space-y-2 border border-white/10 text-slate-200">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Category:</span>
                    <span className="text-white">{hyphenateCode(submittedTicket.category)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Status:</span>
                    <span className="text-emerald-300 font-bold">{hyphenateCode(submittedTicket.status)}</span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Registered Email:</span>
                    <span className="text-slate-200 break-all min-w-0">{submittedTicket.requesterEmail || user?.email}</span>
                  </div>
                  <div className="pt-1 border-t border-white/[0.08]">
                    <span className="text-slate-400 font-semibold">Subject:</span> {submittedTicket.subject}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedTicket(null);
                    setSubject('');
                    setDescription('');
                  }}
                  className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs transition"
                >
                  Submit Another Grievance
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="grievance-form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: MOTION_EASE }}
              >
                <DepthSurface3D
                  tiltStrength={1.5}
                  spotlightColor="rgba(255, 255, 255, 0.04)"
                  className="bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
                    <div>
                      <h2 className="text-xl font-bold text-white">Raise a Grievance Ticket</h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                        Share clear details below so our grievance desk can review and respond.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f2942] border border-white/10 text-xs max-w-full min-w-0">
                      <Mail className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                      <span className="text-slate-300 shrink-0">Registered Email:</span>
                      <strong className="text-white break-all min-w-0">{user?.email}</strong>
                    </div>
                  </div>

                  {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Category *
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221] focus:outline-none focus:border-[#C68A2B]"
                      >
                        <option className="bg-[#061e33] text-white" value="TECHNICAL_MENTORSHIP">Mentorship &amp; Code Reviews</option>
                        <option className="bg-[#061e33] text-white" value="ATTENDANCE_LOGS">Attendance &amp; Daily Logs</option>
                        <option className="bg-[#061e33] text-white" value="CERTIFICATION">Credits &amp; Completion Records</option>
                        <option className="bg-[#061e33] text-white" value="HARASSMENT_ETHICS">Conduct &amp; Workplace Ethics</option>
                        <option className="bg-[#061e33] text-white" value="INFRASTRUCTURE">Portal or Tools Access</option>
                        <option className="bg-[#061e33] text-white" value="OTHER">Other Issue</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Short summary of the issue..."
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full h-11 px-3.5 bg-[#041221] border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                        Details *
                      </label>
                      <textarea
                        required
                        rows={5}
                        placeholder="Tell us what happened, along with any relevant dates or module names..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full p-3.5 bg-[#041221] border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                      />
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-400">
                        Updates will be sent to <strong className="text-slate-200 break-anywhere">{user?.email}</strong>
                      </span>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-sheen w-full sm:w-auto h-11 px-6 bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold rounded-xl transition shadow inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
                      >
                        <Send className="w-4 h-4" />
                        <span>{submitting ? 'Submitting...' : 'Submit Grievance Ticket'}</span>
                      </button>
                    </div>
                  </form>
                </DepthSurface3D>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Authenticated Ticket Queue */}
          {isAuthenticated && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  My Grievance Tickets ({myTickets.length})
                </h2>
              </div>

              {myTickets.length === 0 ? (
                <div className="bg-[#081e34] p-6 rounded-2xl border border-white/10 text-xs text-slate-400 text-center">
                  No grievance tickets logged under {user?.email} yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {myTickets.map((t) => (
                    <div
                      key={t.id}
                      className="bg-[#081e34] p-5 rounded-2xl border border-white/10 shadow-lg space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#e0a648]">
                            {t.ticketCode || `#${t.id}`}
                          </span>
                          <strong className="text-white text-sm">{t.subject}</strong>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${t.status === 'RESOLVED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            }`}
                        >
                          {hyphenateCode(t.status)}
                        </span>
                      </div>
                      <p className="text-slate-300">{t.description}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                        <span>Category: <strong className="text-slate-200">{hyphenateCode(t.category)}</strong></span>
                        <span>Registered Email: <strong className="text-slate-200 break-anywhere">{t.requesterEmail || user?.email}</strong></span>
                      </div>
                      {t.adminResponse && (
                        <div className="bg-[#C68A2B]/15 p-3 rounded-lg border border-[#C68A2B]/35 text-slate-200">
                          <strong className="text-[#e0a648]">Resolution Note:</strong> {t.adminResponse}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default GrievanceRedressalPage;
