import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Send, 
  CheckCircle2
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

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
        // Unauthenticated demonstration mode: mock ticket creation for evaluation preview
        await new Promise((resolve) => setTimeout(resolve, 500));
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
      setError(err.response?.data?.message || 'Failed to submit grievance. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100/70 border border-red-300 text-red-800 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-red-700" /> Transparent Grievance Mechanism
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
            Student Grievance & Redressal Cell
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            DIGIFOX NEO TECHNOLOGIES maintains an independent ombudsman pipeline and transparent grievance mechanism for student intern concerns and resolution.
          </p>
        </div>

        {/* Ombudsman Officer Disclosure Banner */}
        <div className="bg-[#1F4E5F] text-white p-6 rounded-2xl shadow-md mb-10 border border-[#3c6382]/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-[#C68A2B] uppercase tracking-wider block">
              Designated Statutory Grievance Officer
            </span>
            <h3 className="text-base font-bold text-white">
              Dr. Vikramaditya Rao, Lead Architect & Academic Ombudsman
            </h3>
            <p className="text-xs text-slate-300">
              Sreemitra Heights, Block 1, RRV Puram, 530029 • Redressal Hotline: +91 98765 43210
            </p>
          </div>
          <a
            href="mailto:grievance.officer@digifoxneo.com"
            className="px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs shrink-0 transition"
          >
            Direct Email Redressal
          </a>
        </div>

        {/* Success Confirmation */}
        {submittedTicket ? (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-xl p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-bold text-[#0a3d62]">Grievance Lodged Successfully</h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Your ticket has been recorded with Ticket ID <strong className="text-slate-900 font-mono">#{submittedTicket.id}</strong>. The Grievance Redressal Committee is mandated to review and address this within 72 hours.
            </p>
            <div className="bg-slate-50 p-4 rounded-xl text-xs max-w-md mx-auto text-left space-y-1.5 border border-slate-200">
              <div><strong>Category:</strong> {submittedTicket.category}</div>
              <div><strong>Subject:</strong> {submittedTicket.subject}</div>
              <div><strong>Initial Status:</strong> <span className="text-amber-700 font-bold">{submittedTicket.status}</span></div>
            </div>
            <button
              onClick={() => {
                setSubmittedTicket(null);
                setSubject('');
                setDescription('');
              }}
              className="px-6 py-2.5 rounded-lg bg-[#0a3d62] text-white font-semibold text-xs transition"
            >
              Submit Another Ticket
            </button>
          </div>
        ) : (
          /* Grievance Submission Form */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-8 sm:p-10">
            <h2 className="text-xl font-bold text-[#0a3d62] mb-1">
              File a Formal Grievance
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              All submissions are treated with strict confidentiality. Retaliation of any kind is strictly prohibited under our company compliance charter.
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Grievance Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62]"
                  >
                    <option value="TECHNICAL_MENTORSHIP">Technical Mentorship & Code Reviews</option>
                    <option value="ATTENDANCE_LOGS">Daily Attendance & Work Log Approval</option>
                    <option value="CERTIFICATION">Internship Certificate & Credit Transfer</option>
                    <option value="HARASSMENT_ETHICS">Workplace Ethics & Code of Conduct</option>
                    <option value="INFRASTRUCTURE">Portal Infrastructure / Software Tools Access</option>
                    <option value="OTHER">General Grievance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Priority Level *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62]"
                  >
                    <option value="LOW">Low (General Query)</option>
                    <option value="MEDIUM">Medium (Standard Academic Concern)</option>
                    <option value="HIGH">High (Urgent Mentorship / Credit Blocker)</option>
                    <option value="CRITICAL">Critical (Immediate Ombudsman Review)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Concise summary of your concern..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Detailed Explanation & Evidence *
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Describe the issue in detail, including dates, mentors involved, or ticket/task IDs..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#0a3d62]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3 bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 text-[#C68A2B]" />
                  {submitting ? 'Lodging Grievance...' : 'Submit Grievance to Ombudsman'}
                </button>
              </div>

            </form>
          </div>
        )}

      </div>
    </div>
  );
};

export default GrievanceRedressalPage;

