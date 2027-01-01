import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, CheckCircle2, Phone, Mail, AlertCircle, Copy, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { DEFAULT_SERVICES, DEFAULT_COURSES } from '../../data/catalogData';
import { SERVICE_DETAILS } from '../../data/serviceDetails';
import { useModalLock } from './useModalLock';
import { useUnsavedChangesWarning } from './useUnsavedChangesWarning';
import { MOTION_EASE } from './MotionPrimitives';

const SERVICE_PLACEHOLDERS = {
  'Web & Software Development': 'Describe the features, users and systems to connect.',
  'Digital Marketing': 'Share your campaign goals and target audience.',
  'SEO & Search Visibility': 'Enter your website URL and the services or locations to target.',
  'Branding & Graphic Design': 'List the designs, formats and brand guidelines you need.',
  'Social Media Management': 'List your channels and the content you need us to manage.',
  'Business Automation & Integration': 'Describe the manual task and the applications involved.',
  'Technical Training': 'Tell us your preferred program and current experience.',
  'Institutional Partnership / College MOU': 'Share the institution, department, expected student count and proposed collaboration.'
};

const getServicePromptForTitle = (title) => {
  if (title === 'Institutional Partnership / College MOU') {
    return 'Share the institution, department, expected student count and proposed collaboration.';
  }
  if (title === 'Technical Training') {
    return 'Which program are you interested in, and what is your current experience level?';
  }
  const svc = DEFAULT_SERVICES.find((s) => s.title === title);
  return svc ? (SERVICE_DETAILS[svc.id]?.inquiryPrompt || '') : '';
};

const ENQUIRY_DRAFT_KEY = 'digifox_enquiry_draft';

const readEnquiryDraft = () => {
  try {
    const raw = sessionStorage.getItem(ENQUIRY_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const makeRequestId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const ServiceEnquiryModal = ({ isOpen, onClose, initialService = '', helperPrompt = '', servicesList = [], mode = 'SERVICE' }) => {
  const isTraining = mode === 'TRAINING';
  const fallbackList = isTraining ? DEFAULT_COURSES : DEFAULT_SERVICES;
  const baseOptions = servicesList.length > 0 ? servicesList : fallbackList;
  const activeOptions = isTraining
    ? baseOptions
    : baseOptions.some((o) => o?.title === 'Technical Training')
      ? baseOptions
      : [...baseOptions, { id: 'technical-training', title: 'Technical Training' }];

  const [form, setForm] = useState(() => {
    const draft = readEnquiryDraft();
    return {
      name: draft?.name || '',
      email: draft?.email || '',
      phone: draft?.phone || '',
      serviceTitle: initialService || activeOptions[0]?.title || DEFAULT_SERVICES[0].title,
      message: draft?.message || ''
    };
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [requestId, setRequestId] = useState(makeRequestId);

  const hasUnsavedInput = isOpen && !receipt && Boolean(form.name.trim() || form.email.trim() || form.phone.trim() || form.message.trim());
  useUnsavedChangesWarning(hasUnsavedInput);

  const handleCopyRef = () => {
    if (!receipt?.referenceId || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(receipt.referenceId)
      .then(() => {
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isOpen) {
      setReceipt(null);
      setError('');
      setRequestId(makeRequestId());
      setForm((prev) => ({
        ...prev,
        serviceTitle: initialService || activeOptions[0]?.title || prev.serviceTitle || 'Web & Software Development'
      }));
    }
  }, [isOpen, initialService, servicesList, isTraining]);

  useEffect(() => {
    if (isOpen && !receipt) {
      try {
        sessionStorage.setItem(ENQUIRY_DRAFT_KEY, JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          message: form.message
        }));
      } catch {}
    }
  }, [isOpen, receipt, form.name, form.email, form.phone, form.message]);

  useModalLock(isOpen, onClose);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a complete email address, such as name@example.com.');
      return;
    }
    if (form.message.trim().length < 8) {
      setError(
        isTraining
          ? 'Please enter your training enquiry or batch questions.'
          : 'Please enter brief project or service requirements.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/company/enquire', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        serviceTitle: form.serviceTitle,
        message: form.message.trim(),
        requestId,
        sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/'
      });
      setReceipt(res.data?.data);
      try { sessionStorage.removeItem(ENQUIRY_DRAFT_KEY); } catch {}
      setRequestId(makeRequestId());
      setForm({ name: '', email: '', phone: '', serviceTitle: form.serviceTitle, message: '' });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to submit your enquiry right now. Please try again or email himaswaroop@digifoxneotech.online.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="enquiry-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-enquiry-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain"
          onClick={onClose}
        >
          <motion.div
            key="enquiry-modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18, rotateX: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12, rotateX: -3 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            style={{ transformPerspective: 1100 }}
            className="modal-panel-fullscreen bg-[#071c30]/95 backdrop-blur-xl sm:rounded-2xl border-0 sm:border sm:border-white/15 shadow-2xl w-full sm:max-w-lg overscroll-contain relative text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center justify-end px-4 pt-3 pb-1 sm:p-0 sm:block shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry modal"
            className="sm:absolute sm:right-4 sm:top-4 w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition z-10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="modal-scroll-body px-4 pb-6 pt-1 sm:p-8">

        {receipt ? (
          <div className="space-y-4 py-2">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 id="service-enquiry-title" className="text-2xl font-extrabold text-white">
              {isTraining ? 'Training Enquiry Submitted' : 'Service Enquiry Submitted'}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed break-words">
              Your enquiry has been received. Keep this reference for follow-up:{' '}
              <span className="inline-flex items-center gap-1.5 align-middle">
                <span className="font-mono text-xs bg-[#041221]/80 px-2 py-0.5 rounded border border-white/10 text-[#e0a648] font-bold">
                  {receipt.referenceId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  aria-label="Copy reference number"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition"
                >
                  {copiedRef ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                </button>
              </span>
              . Our team will review your <strong className="text-[#e0a648]">{receipt.serviceTitle}</strong> requirements and contact you using the details provided.
            </p>
            <div className="bg-[#041221]/75 rounded-xl border border-white/10 p-4 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#C68A2B]" />
                <span>Direct Contact: +91 7780376984 / +91 8919254335</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <span className="whitespace-nowrap">himaswaroop@digifoxneotech.online</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-sheen w-full py-3 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold text-sm transition"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pr-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                {isTraining
                  ? 'Training Center'
                  : /institutional|college|mou/i.test(form.serviceTitle || '')
                  ? 'Institutional Enquiry'
                  : 'Our Services'}
              </span>
              <h3 id="service-enquiry-title" className="text-2xl font-extrabold text-white mt-1">
                Enquire Now
              </h3>
              <p className="text-sm text-slate-300 mt-1">
                {isTraining
                  ? 'Ask about training tracks, batch schedules, mentorship, or college cohorts.'
                  : 'We aim to respond within one business day to discuss your requirements.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-200 mb-1">
                {isTraining ? 'Selected Training Track' : 'Selected Service'}
              </label>
              <select
                value={form.serviceTitle}
                onChange={(e) => setForm({ ...form, serviceTitle: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#041221]/85 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C68A2B]"
              >
                {activeOptions.map((s) => s.title).map((title) => (
                  <option className="bg-[#061e33] text-white" key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Full Name *</label>
                <input
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  className="w-full rounded-xl bg-[#041221]/85 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">Email *</label>
                <input
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={isTraining ? 'student@college.edu' : 'you@company.com'}
                  className="w-full rounded-xl bg-[#041221]/85 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-200 mb-1">Phone / WhatsApp</label>
              <input
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                title="Enter exactly 10 digits (0-9 only)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="9876543210"
                className="w-full rounded-xl bg-[#041221]/85 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
              />
            </div>

            <div>
              {(() => {
                const isCollegeMou = form.serviceTitle === 'Institutional Partnership / College MOU';
                const dynamicPrompt = !isTraining ? (getServicePromptForTitle(form.serviceTitle) || helperPrompt) : '';
                const dynamicPlaceholder = isTraining
                  ? 'Tell us which training track, batch schedule, or institutional cohort details you need...'
                  : (SERVICE_PLACEHOLDERS[form.serviceTitle] || 'Describe your requirements and expected outcomes.');
                return (
                  <>
                    <label className="block text-xs font-bold text-slate-200 mb-1">
                      {isTraining
                        ? 'Training Enquiry / Questions *'
                        : isCollegeMou
                          ? 'Partnership Requirements *'
                          : 'Project Requirements *'}
                    </label>
                    {dynamicPrompt && (
                      <p className="text-[11px] text-[#e0a648]/90 mb-1.5 leading-relaxed">
                        {dynamicPrompt}
                      </p>
                    )}
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder={dynamicPlaceholder}
                      className="w-full rounded-xl bg-[#041221]/85 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </>
                );
              })()}
            </div>

            {error && (
              <div role="alert" aria-live="polite" className="flex items-center gap-2 rounded-lg bg-rose-500/15 border border-rose-400/35 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              We use these details only to respond to your enquiry. See our{' '}
              <Link to="/privacy" onClick={onClose} className="text-[#e0a648] hover:underline font-medium">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link to="/terms" onClick={onClose} className="text-[#e0a648] hover:underline font-medium">
                Terms of Service
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="btn-sheen w-full h-11 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md disabled:bg-slate-700 disabled:text-slate-300 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
            </button>
          </form>
        )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ServiceEnquiryModal;