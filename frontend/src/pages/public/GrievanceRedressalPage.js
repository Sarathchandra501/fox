import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  Send,
  CheckCircle2,
  Lock,
  Mail,
  Clock,
  ArrowRight,
  LogIn
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const PRIORITY_SLA_PREVIEW = {
  CRITICAL: {
    sla: '4 Hours',
    desk: 'Director & Grievance Ombudsman Desk',
    initialStage: 'Fast-tracked to UNDER_REVIEW',
    badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40'
  },
  HIGH: {
    sla: '24 Hours',
    desk: 'Senior Technical Lead Desk',
    initialStage: 'Fast-tracked to UNDER_REVIEW',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40'
  },
  MEDIUM: {
    sla: '48 Hours',
    desk: 'Academic & Support Desk',
    initialStage: 'Queued as SUBMITTED',
    badgeClass: 'bg-slate-600/40 text-slate-200 border-slate-400/35'
  },
  LOW: {
    sla: '72 Hours',
    desk: 'General Review Queue',
    initialStage: 'Queued as SUBMITTED',
    badgeClass: 'bg-slate-700/50 text-slate-300 border-slate-500/35'
  }
};

const GrievanceRedressalPage = () => {
  const { isAuthenticated, user } = useAuth();
  const [category, setCategory] = useState('TECHNICAL_MENTORSHIP');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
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
      // Handled via auth interceptor if session expires
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyTickets();
  }, [loadMyTickets]);

  const activePriorityInfo = PRIORITY_SLA_PREVIEW[priority] || PRIORITY_SLA_PREVIEW.MEDIUM;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setError('Authentication required: please sign in with your registered email before creating a ticket.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await api.post('/grievances/submit', {
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority
      });
      const created = res.data.data;
      setSubmittedTicket(created);
      setMyTickets((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to submit your ticket right now. Verify you are signed in and the backend server is reachable.'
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
            <ShieldAlert className="w-4 h-4 text-[#C68A2B]" /> Priority Support &amp; Grievance Flow
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Grievance &amp; Redressal Cell
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
            Authenticated priority ticketing backed by sequential tracking, SLA escalation, and direct updates sent to your registered email ID.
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
                className="bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 p-6 sm:p-8 text-center space-y-5"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#0f2942] border border-[#C68A2B]/40 text-[#e0a648] flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-2 max-w-lg mx-auto">
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    Sign In Required to Open a Ticket
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    To prevent unverified submissions and ensure every priority alert reaches your registered email ID with SLA tracking, tickets require an authenticated portal account.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left max-w-xl mx-auto pt-1">
                  {Object.entries(PRIORITY_SLA_PREVIEW).map(([lvl, cfg]) => (
                    <div key={lvl} className="bg-[#06182b] border border-white/10 rounded-xl p-3">
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${cfg.badgeClass}`}>
                        {lvl}
                      </span>
                      <div className="text-xs font-semibold text-white mt-1.5">{cfg.sla} SLA</div>
                      <div className="text-[11px] text-slate-400 leading-tight mt-0.5">{cfg.initialStage}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/grievance' } }}
                    className="btn-sheen h-11 px-6 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In with Registered Email</span>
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
                <h3 className="text-2xl font-bold text-white">Priority Ticket Logged</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Registered under{' '}
                  <strong className="text-[#e0a648] font-mono">
                    {submittedTicket.ticketCode || `#${submittedTicket.id}`}
                  </strong>
                  . Confirmation has been dispatched to your registered email:{' '}
                  <strong className="text-white">{submittedTicket.requesterEmail || user?.email}</strong>.
                </p>
                <div className="bg-[#06182b] p-4 rounded-xl text-xs max-w-md mx-auto text-left space-y-2 border border-white/10 text-slate-200">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Priority &amp; SLA:</span>
                    <span className="text-[#e0a648] font-bold">
                      {submittedTicket.priority} ({submittedTicket.slaHours || 48}h SLA)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Assigned Desk:</span>
                    <span className="text-white">{submittedTicket.assignedDesk}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Workflow Status:</span>
                    <span className="text-emerald-300 font-bold">{submittedTicket.status}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 font-semibold">Registered Email:</span>
                    <span className="text-slate-200">{submittedTicket.requesterEmail || user?.email}</span>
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
                  Submit Another Request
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
                      <h2 className="text-xl font-bold text-white">Submit a Priority Ticket</h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                        Sequentially assigned and routed according to your selected priority SLA.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f2942] border border-white/10 text-xs">
                      <Mail className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                      <span className="text-slate-300">Registered Email:</span>
                      <strong className="text-white">{user?.email}</strong>
                    </div>
                  </div>

                  {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-500/15 text-red-200 text-sm border border-red-400/35">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                          Priority (Determines SLA &amp; Routing) *
                        </label>
                        <select
                          value={priority}
                          onChange={(e) => setPriority(e.target.value)}
                          className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221] focus:outline-none focus:border-[#C68A2B]"
                        >
                          <option className="bg-[#061e33] text-white" value="LOW">Low — 72h SLA (General Review)</option>
                          <option className="bg-[#061e33] text-white" value="MEDIUM">Medium — 48h SLA (Academic &amp; Support Desk)</option>
                          <option className="bg-[#061e33] text-white" value="HIGH">High — 24h SLA (Blocking Work / Lead Desk)</option>
                          <option className="bg-[#061e33] text-white" value="CRITICAL">Critical — 4h SLA (Director Escalation)</option>
                        </select>
                      </div>
                    </div>

                    {/* Priority SLA Routing Preview */}
                    <div className="bg-[#06182b] border border-white/10 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-200">
                        <Clock className="w-4 h-4 text-[#C68A2B] shrink-0" />
                        <span>
                          <strong>Target SLA:</strong> {activePriorityInfo.sla} &bull;{' '}
                          <strong>Desk:</strong> {activePriorityInfo.desk}
                        </span>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${activePriorityInfo.badgeClass}`}>
                        {activePriorityInfo.initialStage}
                      </span>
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
                        Updates will be delivered to <strong className="text-slate-200">{user?.email}</strong>
                      </span>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-sheen w-full sm:w-auto h-11 px-6 bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold rounded-xl transition shadow inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
                      >
                        <Send className="w-4 h-4" />
                        <span>{submitting ? 'Routing Ticket...' : 'Submit Priority Ticket'}</span>
                      </button>
                    </div>
                  </form>
                </DepthSurface3D>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live Authenticated Ticket History */}
          {isAuthenticated && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  My Ticket Queue ({myTickets.length})
                </h2>
                <span className="text-xs text-slate-400">
                  Sorted by active priority &amp; SLA
                </span>
              </div>

              {myTickets.length === 0 ? (
                <div className="bg-[#081e34] p-6 rounded-2xl border border-white/10 text-xs text-slate-400 text-center">
                  No tickets logged under {user?.email} yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {myTickets.map((t) => {
                    const pCfg = PRIORITY_SLA_PREVIEW[t.priority] || PRIORITY_SLA_PREVIEW.MEDIUM;
                    return (
                      <div
                        key={t.id}
                        className="bg-[#081e34] p-5 rounded-2xl border border-white/10 shadow-lg space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#e0a648]">
                              {t.ticketCode || `#${t.id}`}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${pCfg.badgeClass}`}>
                              {t.priority} ({t.slaHours || 48}h SLA)
                            </span>
                            <strong className="text-white text-sm">{t.subject}</strong>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              t.status === 'RESOLVED'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <p className="text-slate-300">{t.description}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                          <span>Desk: <strong className="text-slate-200">{t.assignedDesk}</strong></span>
                          <span>Notified Email: <strong className="text-slate-200">{t.requesterEmail || user?.email}</strong></span>
                        </div>
                        {t.adminResponse && (
                          <div className="bg-[#C68A2B]/15 p-3 rounded-lg border border-[#C68A2B]/35 text-slate-200">
                            <strong className="text-[#e0a648]">Response Note:</strong> {t.adminResponse}
                          </div>
                        )}
                      </div>
                    );
                  })}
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
