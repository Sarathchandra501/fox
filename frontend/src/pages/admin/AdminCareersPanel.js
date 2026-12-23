import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Briefcase,
  Plus,
  Edit3,
  Trash2,
  Users,
  CheckCircle2,
  XCircle,
  Globe,
  Lock,
  RefreshCw,
  X,
  ExternalLink,
  Calendar,
  Clock,
  IndianRupee,
  Laptop,
  AlertCircle,
  Download
} from 'lucide-react';
import api from '../../services/api';
import { useModalLock } from '../../components/common/useModalLock';

const OPENING_STATUS_STYLES = {
  PUBLISHED: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  DRAFT: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
  CLOSED: 'bg-slate-500/20 text-slate-300 border-slate-400/35'
};

const APP_STATUS_STYLES = {
  APPLIED: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
  SHORTLISTED: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
  SELECTED: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  REJECTED: 'bg-red-500/15 text-red-200 border-red-400/35'
};

const WORK_MODE_LABELS = {
  ON_SITE: 'On-Site',
  REMOTE: 'Remote',
  HYBRID: 'Hybrid'
};

function defaultDeadline() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().split('T')[0];
}

const emptyOpeningForm = () => ({
  type: 'INTERNSHIP',
  title: '',
  department: 'Engineering',
  location: 'Visakhapatnam / Remote',
  eligibility: '',
  duration: '12 Weeks',
  stipend: 'As per performance / policy',
  workMode: 'REMOTE',
  positions: 5,
  deadline: defaultDeadline(),
  description: '',
  status: 'DRAFT'
});

const AdminCareersPanel = ({ onStatus, onError, onRequestConfirm }) => {
  const [openings, setOpenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyOpeningForm);
  const [formError, setFormError] = useState('');

  const [appsModalOpening, setAppsModalOpening] = useState(null);
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [updatingAppId, setUpdatingAppId] = useState(null);

  useModalLock(Boolean(formOpen || appsModalOpening));

  const notifyOk = (msg) => {
    if (onStatus) onStatus(msg);
  };

  const notifyErr = (msg) => {
    if (onError) onError(msg);
  };

  const fetchOpenings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/careers');
      setOpenings(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch (err) {
      notifyErr(err?.response?.data?.message || 'Unable to load career openings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOpenings();
  }, [fetchOpenings]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyOpeningForm());
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (job) => {
    setEditingId(job.id);
    setForm({
      type: job.type || 'INTERNSHIP',
      title: job.title || '',
      department: job.department || 'Engineering',
      location: job.location || 'Visakhapatnam / Remote',
      eligibility: job.eligibility || '',
      duration: job.duration || '',
      stipend: job.stipend || '',
      workMode: job.workMode || 'HYBRID',
      positions: job.positions || 1,
      deadline: job.deadline ? String(job.deadline).slice(0, 10) : defaultDeadline(),
      description: job.description || '',
      status: job.status || 'DRAFT'
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveOpening = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.title.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    if (!form.eligibility.trim()) {
      setFormError('Eligibility criteria is required.');
      return;
    }
    if (!form.deadline) {
      setFormError('Application deadline date is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        eligibility: form.eligibility.trim(),
        duration: form.duration.trim(),
        stipend: form.stipend.trim(),
        description: form.description.trim(),
        positions: parseInt(form.positions, 10) || 1
      };
      if (editingId) {
        await api.put(`/admin/careers/${editingId}`, payload);
        notifyOk('Career opening updated.');
      } else {
        await api.post('/admin/careers', payload);
        notifyOk('Career opening created.');
      }
      setFormOpen(false);
      setEditingId(null);
      await fetchOpenings();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Could not save career opening.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (job, nextStatus) => {
    try {
      await api.patch(`/admin/careers/${job.id}/status`, { status: nextStatus });
      notifyOk(`Opening "${job.title}" marked as ${nextStatus}.`);
      await fetchOpenings();
    } catch (err) {
      notifyErr(err?.response?.data?.message || 'Unable to update opening status.');
    }
  };

  const handleDeleteOpening = (job) => {
    const runDelete = async () => {
      try {
        await api.delete(`/admin/careers/${job.id}`);
        notifyOk(`Deleted opening "${job.title}".`);
        if (appsModalOpening?.id === job.id) {
          setAppsModalOpening(null);
          setApplications([]);
        }
        await fetchOpenings();
      } catch (err) {
        notifyErr(err?.response?.data?.message || 'Unable to delete opening.');
      }
    };

    if (onRequestConfirm) {
      onRequestConfirm({
        title: 'Delete Career Opening?',
        message: `Delete "${job.title}" and all ${job.applicationCount || 0} associated application(s)? This cannot be undone.`,
        confirmLabel: 'Delete Opening',
        onConfirm: runDelete
      });
    } else {
      runDelete();
    }
  };

  const openApplicationsModal = async (job) => {
    setAppsModalOpening(job);
    setApplications([]);
    setAppsLoading(true);
    try {
      const res = await api.get(`/admin/careers/${job.id}/applications`);
      const data = res?.data?.data || {};
      setApplications(Array.isArray(data.applications) ? data.applications : []);
      if (data.opening) setAppsModalOpening(data.opening);
    } catch (err) {
      notifyErr(err?.response?.data?.message || 'Unable to load applications.');
    } finally {
      setAppsLoading(false);
    }
  };

  const handleApplicationStatus = async (appId, nextStatus) => {
    if (!appsModalOpening) return;
    setUpdatingAppId(appId);
    try {
      await api.put(`/admin/careers/${appsModalOpening.id}/applications/${appId}/status`, {
        status: nextStatus
      });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: nextStatus } : a))
      );
      notifyOk(`Applicant marked as ${nextStatus}.`);
      await fetchOpenings();
    } catch (err) {
      notifyErr(err?.response?.data?.message || 'Unable to update applicant status.');
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleDownloadResume = async (app) => {
    if (!app?.resumeFileId) return;
    try {
      const res = await api.get(`/admin/careers/resumes/${encodeURIComponent(app.resumeFileId)}`, {
        responseType: 'blob'
      });
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = app.resumeFileName || app.resumeFileId;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      notifyErr(err?.response?.data?.message || 'Unable to download resume file.');
    }
  };

  const publishedCount = openings.filter((o) => o.status === 'PUBLISHED').length;
  const totalApps = openings.reduce((sum, o) => sum + (o.applicationCount || 0), 0);
  const shortlistedCount = openings.reduce((sum, o) => sum + (o.statusCounts?.SHORTLISTED || 0), 0);
  const selectedCount = openings.reduce((sum, o) => sum + (o.statusCounts?.SELECTED || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="bg-[#071c30]/80 border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#e0a648]" />
              <span>Careers &amp; Internship Openings</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Create, update, publish, or close openings. Past-deadline openings automatically close.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={fetchOpenings}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider"
            >
              <Plus className="w-4 h-4" />
              <span>New Opening</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#041221]/80 border border-white/10 p-3.5">
            <span className="text-slate-400 block">Published Open</span>
            <strong className="text-2xl text-emerald-300 font-bold">{publishedCount}</strong>
          </div>
          <div className="rounded-xl bg-[#041221]/80 border border-white/10 p-3.5">
            <span className="text-slate-400 block">Total Applications</span>
            <strong className="text-2xl text-white font-bold">{totalApps}</strong>
          </div>
          <div className="rounded-xl bg-[#041221]/80 border border-white/10 p-3.5">
            <span className="text-slate-400 block">Shortlisted</span>
            <strong className="text-2xl text-amber-200 font-bold">{shortlistedCount}</strong>
          </div>
          <div className="rounded-xl bg-[#041221]/80 border border-white/10 p-3.5">
            <span className="text-slate-400 block">Selected</span>
            <strong className="text-2xl text-sky-300 font-bold">{selectedCount}</strong>
          </div>
        </div>
      </div>

      {/* Openings Table / Cards */}
      {loading ? (
        <div className="rounded-2xl bg-[#071c30]/70 border border-white/10 p-10 text-center text-xs text-slate-300">
          Loading career openings...
        </div>
      ) : openings.length === 0 ? (
        <div className="rounded-2xl bg-[#071c30]/70 border border-white/10 p-10 text-center space-y-3">
          <Briefcase className="w-9 h-9 text-[#e0a648]/80 mx-auto" />
          <p className="text-sm font-semibold text-white">No career or internship openings yet</p>
          <p className="text-xs text-slate-400">
            Click &ldquo;New Opening&rdquo; to publish your first job or internship opportunity.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {openings.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl bg-[#071c30]/80 border border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-200 border border-white/15">
                    {job.type}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      OPENING_STATUS_STYLES[job.status] || OPENING_STATUS_STYLES.CLOSED
                    }`}
                  >
                    {job.status}
                    {job.autoClosedByDeadline ? ' (AUTO-DEADLINE)' : ''}
                  </span>
                  <span className="text-[11px] text-slate-400">{job.department}</span>
                </div>
                <h3 className="text-base font-bold text-white truncate">{job.title}</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Laptop className="w-3.5 h-3.5 text-[#e0a648]" />
                    {WORK_MODE_LABELS[job.workMode] || job.workMode}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#e0a648]" />
                    {job.duration}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5 text-[#e0a648]" />
                    {job.stipend}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#e0a648]" />
                    {job.positions} seats
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#e0a648]" />
                    Deadline: {String(job.deadline || '').slice(0, 10)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-[#041221] border border-white/10 text-slate-200">
                    Apps: <strong>{job.applicationCount || 0}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/25 text-amber-200">
                    Shortlisted: <strong>{job.statusCounts?.SHORTLISTED || 0}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/25 text-emerald-300">
                    Selected: <strong>{job.statusCounts?.SELECTED || 0}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-red-500/10 border border-red-400/25 text-red-200">
                    Rejected: <strong>{job.statusCounts?.REJECTED || 0}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openApplicationsModal(job)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 text-xs font-semibold"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Applications ({job.applicationCount || 0})</span>
                </button>
                {job.status !== 'PUBLISHED' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(job, 'PUBLISHED')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-semibold"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Publish</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(job, 'CLOSED')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditForm(job)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200"
                  title="Edit Opening"
                  aria-label="Edit opening"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteOpening(job)}
                  className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/35 text-red-200"
                  title="Delete Opening"
                  aria-label="Delete opening"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Opening Modal */}
      {formOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-career-form-title"
          >
            <div className="w-full max-w-2xl rounded-2xl bg-[#071c30] border border-white/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#041221]/80">
                <h3 id="admin-career-form-title" className="text-base font-bold text-white">
                  {editingId ? 'Edit Career Opening' : 'Create Career / Internship Opening'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                  aria-label="Close form"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveOpening} className="p-6 overflow-y-auto space-y-4 text-xs">
                {formError && (
                  <div className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 flex items-start gap-2 text-red-100">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Type</label>
                    <select
                      value={form.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setForm((f) => ({
                          ...f,
                          type: nextType,
                          workMode: nextType === 'INTERNSHIP' ? 'REMOTE' : f.workMode
                        }));
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option value="INTERNSHIP">Internship</option>
                      <option value="JOB">Job Role</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-200 mb-1">
                      Role Title <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g., Full Stack Intern (React & Node.js)"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Department</label>
                    <input
                      type="text"
                      value={form.department}
                      onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                      placeholder="Engineering"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Work Mode</label>
                    <select
                      value={form.type === 'INTERNSHIP' ? 'REMOTE' : form.workMode}
                      onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      {form.type === 'INTERNSHIP' ? (
                        <option value="REMOTE">Remote</option>
                      ) : (
                        <>
                          <option value="HYBRID">Hybrid</option>
                          <option value="REMOTE">Remote</option>
                          <option value="ON_SITE">On-Site</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Location</label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                      placeholder="Visakhapatnam / Remote"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Duration</label>
                    <input
                      type="text"
                      value={form.duration}
                      onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                      placeholder="12 Weeks / Full-Time"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Stipend / Compensation</label>
                    <input
                      type="text"
                      value={form.stipend}
                      onChange={(e) => setForm((f) => ({ ...f, stipend: e.target.value }))}
                      placeholder="₹10,000 / month"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Available Positions</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={form.positions}
                      onChange={(e) => setForm((f) => ({ ...f, positions: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">
                      Application Deadline <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={form.deadline}
                      onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-200 mb-1">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option value="DRAFT">Draft (Hidden)</option>
                      <option value="PUBLISHED">Published (Accepting Applications)</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-200 mb-1">
                    Eligibility Criteria <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.eligibility}
                    onChange={(e) => setForm((f) => ({ ...f, eligibility: e.target.value }))}
                    placeholder="e.g., B.Tech / BCA / MCA students (2025-2027 batch) with basic JavaScript & Git knowledge"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-200 mb-1">Role Description</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Key responsibilities, technologies used, and learning outcomes"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId ? 'Update Opening' : 'Create Opening'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Applications Review Modal */}
      {appsModalOpening &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-career-apps-title"
          >
            <div className="w-full max-w-4xl rounded-2xl bg-[#071c30] border border-white/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 bg-[#041221]/80">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#e0a648]">
                    Applications Review
                  </span>
                  <h3 id="admin-career-apps-title" className="text-lg font-bold text-white">
                    {appsModalOpening.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAppsModalOpening(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                  aria-label="Close applications"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                {appsLoading ? (
                  <div className="py-10 text-center text-slate-300">Loading applications...</div>
                ) : applications.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">
                    No applications received for this opening yet.
                  </div>
                ) : (
                  applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl bg-[#041221]/80 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-sm text-white">{app.name}</strong>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              APP_STATUS_STYLES[app.status] || APP_STATUS_STYLES.APPLIED
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                        <div className="text-slate-300">
                          {app.email} • {app.phone}
                          {app.location ? ` • ${app.location}` : ''}
                          {app.preferredWorkMode ? ` • ${WORK_MODE_LABELS[app.preferredWorkMode] || app.preferredWorkMode}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-300/90 flex flex-wrap gap-x-3 gap-y-0.5">
                          {app.applicationType === 'JOB' ? (
                            <>
                              {app.experienceYears && <span><strong>Exp:</strong> {app.experienceYears} yrs</span>}
                              {app.currentCompany && <span><strong>Company:</strong> {app.currentCompany}</span>}
                              {app.currentTitle && <span><strong>Role:</strong> {app.currentTitle}</span>}
                              {app.noticePeriod && <span><strong>Notice:</strong> {app.noticePeriod}</span>}
                              {app.expectedCtc && <span><strong>Expected CTC:</strong> {app.expectedCtc}</span>}
                              {app.highestQualification && <span><strong>Qualification:</strong> {app.highestQualification}</span>}
                            </>
                          ) : (
                            <>
                              {app.collegeOrOrg && <span><strong>College:</strong> {app.collegeOrOrg}</span>}
                              {app.degreeBranch && <span><strong>Degree:</strong> {app.degreeBranch}</span>}
                              {app.currentYear && <span><strong>Year:</strong> {app.currentYear}</span>}
                              {app.graduationYear && <span><strong>Grad:</strong> {app.graduationYear}</span>}
                              {app.cgpa && <span><strong>Score:</strong> {app.cgpa}</span>}
                              {app.durationPreference && <span><strong>Duration:</strong> {app.durationPreference}</span>}
                              {app.nocRequired && <span><strong>NOC:</strong> {app.nocRequired}</span>}
                            </>
                          )}
                          {app.availability && <span><strong>Availability:</strong> {app.availability}</span>}
                        </div>
                        {app.skills && (
                          <div className="text-[11px] text-[#e0a648]/95">
                            <strong>Skills:</strong> {app.skills}
                          </div>
                        )}
                        {app.coverNote && (
                          <p className="text-slate-400 leading-relaxed">{app.coverNote}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {app.resumeFileId && (
                            <button
                              type="button"
                              onClick={() => handleDownloadResume(app)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25 font-semibold"
                            >
                              <Download className="w-3 h-3" />
                              <span>{app.resumeFileName || 'Download Resume'}</span>
                            </button>
                          )}
                          {app.resumeUrl && (
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Resume Link</span>
                            </a>
                          )}
                          {app.linkedinUrl && (
                            <a href={app.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200 underline">
                              LinkedIn
                            </a>
                          )}
                          {app.githubUrl && (
                            <a href={app.githubUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200 underline">
                              GitHub
                            </a>
                          )}
                          {app.portfolioUrl && (
                            <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:text-sky-200 underline">
                              Portfolio
                            </a>
                          )}
                          <span className="text-[11px] text-slate-500">
                            Applied {new Date(app.createdAt).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={updatingAppId === app.id || app.status === 'SHORTLISTED'}
                          onClick={() => handleApplicationStatus(app.id, 'SHORTLISTED')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-semibold disabled:opacity-50"
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          disabled={updatingAppId === app.id || app.status === 'SELECTED'}
                          onClick={() => handleApplicationStatus(app.id, 'SELECTED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-semibold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Select</span>
                        </button>
                        <button
                          type="button"
                          disabled={updatingAppId === app.id || app.status === 'REJECTED'}
                          onClick={() => handleApplicationStatus(app.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 text-red-200 font-semibold disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AdminCareersPanel;
