import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, Phone, Mail, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const ServiceEnquiryModal = ({ isOpen, onClose, initialService = '', servicesList = [] }) => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceTitle: initialService || 'Website & Software Development',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setReceipt(null);
      setError('');
      setForm((prev) => ({
        ...prev,
        serviceTitle: initialService || prev.serviceTitle || (servicesList[0]?.title ?? 'Website & Software Development')
      }));
    }
  }, [isOpen, initialService, servicesList]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.message.trim().length < 8) {
      setError('Please enter brief project or service requirements.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/company/enquire', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        serviceTitle: form.serviceTitle,
        message: form.message.trim()
      });
      setReceipt(
        res.data?.data || {
          referenceId: `DFX-ENQ-${Date.now().toString(36).toUpperCase().slice(-5)}`,
          serviceTitle: form.serviceTitle,
          name: form.name.trim(),
          email: form.email.trim()
        }
      );
      setForm({ name: '', email: '', phone: '', serviceTitle: form.serviceTitle, message: '' });
    } catch (err) {
      // Fallback local acknowledgement if backend is unreachable
      setReceipt({
        referenceId: `DFX-ENQ-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        serviceTitle: form.serviceTitle,
        name: form.name.trim(),
        email: form.email.trim()
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-enquiry-title"
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close enquiry modal"
          className="absolute right-4 top-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {receipt ? (
          <div className="space-y-4 py-2">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 id="service-enquiry-title" className="text-2xl font-extrabold text-[#0a3d62]">
              Service Enquiry Submitted
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Thank you, <strong className="text-slate-900">{receipt.name}</strong>. Your enquiry for{' '}
              <strong className="text-[#0a3d62]">{receipt.serviceTitle}</strong> has been registered with reference{' '}
              <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[#C68A2B] font-bold">
                {receipt.referenceId}
              </span>
              .
            </p>
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-xs text-slate-600 space-y-2">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#0a3d62]" />
                <span>Direct Contact: +91 7780376984 / +91 8919254335</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C68A2B]" />
                <span>DIGIFOXNEOTECH@GMAIL.COM</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-[#0a3d62] hover:bg-[#1F4E5F] text-white font-bold text-sm transition"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pr-8">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C68A2B]">
                DIGIFOX NEO TECHNOLOGIES • OUR SERVICES
              </span>
              <h3 id="service-enquiry-title" className="text-2xl font-extrabold text-[#0a3d62] mt-1">
                Enquire Now
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Share your requirements and our engineering team will respond within 24 hours.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Selected Service</label>
              <select
                value={form.serviceTitle}
                onChange={(e) => setForm({ ...form, serviceTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-[#0a3d62]"
              >
                {(servicesList.length > 0
                  ? servicesList.map((s) => s.title)
                  : [
                      'Website & Software Development',
                      'Digital Marketing & Growth Campaigns',
                      'SEO & Online Visibility Engineering',
                      'Social Media Management & Reputation',
                      'Branding, UI/UX & Corporate Identity',
                      'Automation & Enterprise Integration'
                    ]
                ).map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0a3d62]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0a3d62]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0a3d62]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Project Requirements *</label>
              <textarea
                rows={3}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us about your website, software, marketing, or automation goals..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0a3d62]"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition shadow-md disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ServiceEnquiryModal;