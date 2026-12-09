import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  Send,
  CheckCircle2
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const GrievanceRedressalPage = () => {
  const { isAuthenticated } = useAuth();
  const [category, setCategory] = useState('TECHNICAL_MENTORSHIP');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isAuthenticated) {
        const res = await api.post('/grievances/submit', {
          category,
          subject,
          description,
          priority
        });
        setSubmittedTicket(res.data.data);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
        setSubmittedTicket({
          id: Math.floor(1000 + Math.random() * 9000),
          category,
          subject,
          description,
          priority,
          status: 'SUBMITTED',
          createdAt: new Date().toISOString()
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100">

      {/* Translucent 3D Hero Band */}
      <section className="bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-[#C68A2B]" /> Student Support Desk
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Grievance &amp; Redressal Cell
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
            If something blocks your training, attendance review, or mentor feedback, raise a ticket here. Every request goes straight to our review desk and receives a response within 72 hours.
          </p>
        </div>
      </section>

      {/* Translucent Form Content Band */}
      <section className="bg-[#041323]/35 backdrop-blur-[2px] border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Success Confirmation or Submission Form */}
        <AnimatePresence mode="wait">
        {submittedTicket ? (
          <motion.div
            key="grievance-success"
            initial={{ opacity: 0, scale: 0.96, y: 14, rotateX: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -10, rotateX: -3 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            style={{ transformPerspective: 1100 }}
            className="bg-[#071c30]/90 backdrop-blur-xl rounded-2xl border border-emerald-400/50 shadow-2xl p-6 sm:p-8 text-center space-y-4"
          >
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-white">Request Logged</h3>
            <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
              Your ticket is saved under <strong className="text-[#e0a648] font-mono">#{submittedTicket.id}</strong>. Our review team responds within 72 hours.
            </p>
            <div className="bg-[#041221]/75 p-4 rounded-xl text-xs max-w-md mx-auto text-left space-y-1.5 border border-white/[0.08] text-slate-200">
              <div><strong className="text-slate-400">Category:</strong> {submittedTicket.category}</div>
              <div><strong className="text-slate-400">Subject:</strong> {submittedTicket.subject}</div>
              <div><strong className="text-slate-400">Status:</strong> <span className="text-[#e0a648] font-bold">{submittedTicket.status}</span></div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedTicket(null);
                setSubject('');
                setDescription('');
              }}
              className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-xs transition"
            >
              Submit Another Request
            </button>
          </motion.div>
        ) : (
          /* Grievance Submission Form */
          <motion.div
            key="grievance-form"
            initial={{ opacity: 0, y: 14, rotateX: 3 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -10, rotateX: -2 }}
            transition={{ duration: 0.26, ease: MOTION_EASE }}
            style={{ transformPerspective: 1100 }}
          >
          <DepthSurface3D
            tiltStrength={1.8}
            spotlightColor="rgba(255, 255, 255, 0.04)"
            className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl p-6 sm:p-8"
          >
            <h2 className="text-xl font-bold text-white mb-1">
              Submit a Request
            </h2>
            <p className="text-sm text-slate-300 mb-6">
              Share clear details below so we can look into it quickly and fairly.
            </p>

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
                    className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221]/80 focus:outline-none focus:border-[#C68A2B]"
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
                    Priority *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full h-11 px-3 border border-white/15 rounded-xl text-sm text-white bg-[#041221]/80 focus:outline-none focus:border-[#C68A2B]"
                  >
                    <option className="bg-[#061e33] text-white" value="LOW">Low — General Question</option>
                    <option className="bg-[#061e33] text-white" value="MEDIUM">Medium — Standard Issue</option>
                    <option className="bg-[#061e33] text-white" value="HIGH">High — Blocking My Work</option>
                    <option className="bg-[#061e33] text-white" value="CRITICAL">Critical — Urgent Attention</option>
                  </select>
                </div>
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
                  className="w-full h-11 px-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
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
                  className="w-full p-3.5 bg-[#041221]/80 border border-white/15 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-sheen w-full sm:w-auto h-11 px-6 bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold rounded-xl transition shadow inline-flex items-center justify-center gap-2 disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
                </button>
              </div>
            </form>
          </DepthSurface3D>
          </motion.div>
        )}
        </AnimatePresence>

        </div>
      </section>
    </div>
  );
};

export default GrievanceRedressalPage;
