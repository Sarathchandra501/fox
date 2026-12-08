import React, { useEffect } from 'react';
import { X, MapPin, Phone, Mail, ShieldCheck, MessageSquare } from 'lucide-react';

const ContactUsModal = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-us-modal-title"
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden text-slate-800 field-transition-forward"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#061e33] via-[#0a3d62] to-[#1F4E5F] text-white px-6 py-5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e0a648] mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>DIGIFOX NEO TECHNOLOGIES</span>
          </div>
          <h2 id="contact-us-modal-title" className="text-2xl font-extrabold font-heading">
            Contact Us
          </h2>
          <p className="text-xs text-slate-200 mt-1">
            Official Registered Office, Direct Mobile Support &amp; Email Desk
          </p>
        </div>

        {/* Contact Details */}
        <div className="p-6 space-y-4 bg-slate-50/70">
          {/* Registered Address */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#0a3d62]/10 text-[#0a3d62] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-[#C68A2B]" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Registered Address
              </div>
              <p className="text-sm font-semibold text-slate-800 mt-1 leading-relaxed">
                Sreemitra Heights, Block 1,<br />
                RRV Puram, 530029,<br />
                Andhra Pradesh, India
              </p>
            </div>
          </div>

          {/* Mobile Numbers */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Phone className="w-4 h-4 text-[#C68A2B]" />
              <span>Mobile Numbers</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="tel:+917780376984"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-[#0a3d62] hover:text-white border border-slate-200 text-sm font-bold font-mono text-[#0a3d62] transition"
              >
                <span>7780376984</span>
                <Phone className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href="tel:+918919254335"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-[#0a3d62] hover:text-white border border-slate-200 text-sm font-bold font-mono text-[#0a3d62] transition"
              >
                <span>8919254335</span>
                <Phone className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* Email */}
          <a
            href="mailto:digifoxneotech@gmail.com"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#C68A2B] p-4 flex items-center gap-3.5 shadow-sm transition group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#C68A2B]/15 text-[#C68A2B] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Email Address
              </div>
              <div className="text-sm font-bold font-mono text-[#0a3d62] group-hover:text-[#C68A2B] break-all mt-0.5 transition">
                digifoxneotech@gmail.com
              </div>
            </div>
          </a>

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a
              href="https://wa.me/917780376984"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm"
            >
              <MessageSquare className="w-4 h-4" />
              <span>WhatsApp Us</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-[#0a3d62] hover:bg-[#1F4E5F] text-white font-bold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUsModal;
