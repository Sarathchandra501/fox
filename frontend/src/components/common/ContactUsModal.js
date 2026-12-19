import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Phone, Mail, ShieldCheck, MessageSquare } from 'lucide-react';
import { useModalLock } from './useModalLock';
import { MOTION_EASE } from './MotionPrimitives';

const ContactUsModal = ({
  isOpen,
  onClose,
  title = 'Contact Us',
  subtitle = 'Official Registered Office, Direct Mobile Support & Email Desk'
}) => {
  useModalLock(isOpen, onClose);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="contact-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-us-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain"
          onClick={onClose}
        >
          <motion.div
            key="contact-modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18, rotateX: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12, rotateX: -3 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            style={{ transformPerspective: 1100 }}
            className="modal-panel-fullscreen bg-[#071c30]/95 backdrop-blur-xl sm:rounded-3xl border-0 sm:border sm:border-white/10 shadow-2xl w-full sm:max-w-lg overscroll-contain text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#041221]/85 border-b border-white/10 text-white px-4 py-4 sm:px-6 sm:py-5 pr-14 relative shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact dialog"
                className="absolute right-3 top-3 sm:right-4 sm:top-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e0a648] mb-1">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>DIGIFOX NEO TECHNOLOGIES</span>
              </div>
              <h2 id="contact-us-modal-title" className="text-xl sm:text-2xl font-extrabold font-heading">
                {title}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {subtitle}
              </p>
            </div>

            {/* Contact Details (Scrollable) */}
            <div className="modal-scroll-body p-4 sm:p-6 space-y-3.5 sm:space-y-4 bg-[#071c30]/50">
              {/* Registered Address */}
              <div className="bg-[#041221]/75 rounded-2xl border border-white/[0.08] p-4 flex items-start gap-3.5 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-[#C68A2B]" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Registered Address
                  </div>
                  <p className="text-sm font-semibold text-white mt-1 leading-relaxed">
                    Sreemitra Heights, Block 1,<br />
                    RRV Puram, 530029,<br />
                    Andhra Pradesh, India
                  </p>
                </div>
              </div>

              {/* Mobile Numbers */}
              <div className="bg-[#041221]/75 rounded-2xl border border-white/10 p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Phone className="w-4 h-4 text-[#C68A2B]" />
                  <span>Mobile Numbers</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href="tel:+917780376984"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-[#C68A2B] hover:text-slate-950 border border-white/15 text-sm font-bold font-mono text-white transition"
                  >
                    <span>7780376984</span>
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <a
                    href="tel:+918919254335"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-[#C68A2B] hover:text-slate-950 border border-white/15 text-sm font-bold font-mono text-white transition"
                  >
                    <span>8919254335</span>
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>

              {/* Email Addresses */}
              <div className="bg-[#041221]/75 rounded-2xl border border-white/10 p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Mail className="w-4 h-4 text-[#C68A2B]" />
                  <span>Email Addresses</span>
                </div>
                <div className="flex flex-col gap-2">
                  {[
                    'digifoxneotech@gmail.com',
                    'himaswaroop@digifoxneotech.online',
                    'sarath@digifoxneotech.online'
                  ].map((addr) => (
                    <a
                      key={addr}
                      href={`mailto:${addr}`}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-[#C68A2B] hover:text-slate-950 border border-white/15 text-xs sm:text-sm font-bold font-mono text-[#e0a648] transition group"
                    >
                      <span className="break-all min-w-0">{addr}</span>
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions (Pinned Footer) */}
            <div className="shrink-0 bg-[#041221]/90 sm:bg-[#071c30]/50 border-t border-white/10 sm:border-t-0 px-4 py-3 sm:px-6 sm:pt-0 sm:pb-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="https://wa.me/917780376984"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-sheen inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp Us</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[2.75rem] px-4 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-xs transition"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ContactUsModal;
