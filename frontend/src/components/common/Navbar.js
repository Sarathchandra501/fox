import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Menu,
  X,
  Briefcase,
  LayoutDashboard,
  LogOut,
  LogIn,
  Phone,
  BookOpen
} from 'lucide-react';
import ContactUsModal from './ContactUsModal';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/internships', label: 'Training' },
  { to: '/careers', label: 'Careers' },
  { to: '/portfolio', label: 'Portfolio' }
];

const Navbar = () => {
  const { isAuthenticated, logout, isAdmin, isTeacher, isStudent, isEvaluator } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const dashboardPath = isAdmin
    ? '/admin/dashboard'
    : isTeacher
    ? '/teacher/dashboard'
    : isEvaluator
    ? '/evaluator/dashboard'
    : '/student/dashboard';

  const visibleNavItems = isAuthenticated
    ? [
        { to: dashboardPath, label: 'My Workspace' },
        { to: '/grievance', label: 'Grievance' }
      ]
    : NAV_ITEMS;

  const isActive = (path) => location.pathname === path;

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`sticky top-0 z-50 text-white border-b transition-all duration-300 print:hidden ${
        scrolled
          ? 'bg-[#041526]/95 backdrop-blur-xl border-white/15 shadow-lg shadow-slate-950/25'
          : 'bg-[#061e33]/75 backdrop-blur-md border-white/10 shadow-sm'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Primary Navigation">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-4">
          {/* Brand Logo */}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="shrink-0">
            <Link
              to={isAuthenticated ? dashboardPath : '/'}
              className="flex items-center gap-3 group"
            >
              <img
                src="/digifox-icon-80.webp"
                width="40"
                height="40"
                decoding="async"
                alt="DIGIFOX NEO TECHNOLOGIES logo"
                className="w-10 h-10 rounded-full object-cover border border-[#C68A2B]/60 group-hover:border-[#e0a648] transition-colors shrink-0"
              />
              <div className="leading-tight">
                <div className="font-heading font-bold text-base sm:text-lg tracking-wide text-white">
                  DIGIFOX <span className="text-[#C68A2B]">NEO</span>
                </div>
                <div className="text-[11px] text-slate-300 tracking-wider font-medium">
                  Technologies
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Desktop Navigation Links with Sliding Active Pill */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-1.5">
            {visibleNavItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    active ? 'text-[#e0a648]' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white/10 border border-white/10"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setContactOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-[#0d2740] border border-slate-500/45 hover:border-slate-400 hover:bg-[#133352] text-slate-100 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 text-[#C68A2B]" />
              <span>Contact</span>
            </motion.button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {isStudent && (
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      to="/student/dashboard"
                      className="h-9 px-3.5 rounded-lg bg-[#3c6382] hover:bg-[#2a6980] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Dashboard</span>
                    </Link>
                  </motion.div>
                )}

                {isTeacher && (
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      to="/teacher/dashboard"
                      className="h-9 px-3.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Faculty</span>
                    </Link>
                  </motion.div>
                )}

                {isEvaluator && (
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      to="/evaluator/dashboard"
                      className="h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Evaluator</span>
                    </Link>
                  </motion.div>
                )}

                {isAdmin && (
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Link
                      to="/admin/dashboard"
                      className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>Admin</span>
                    </Link>
                  </motion.div>
                )}

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleLogout}
                  className="h-9 px-3 rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 hover:text-white hover:bg-red-500/15 hover:border-red-400/40 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#e0a648]" />
                  <span>Sign Out</span>
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/login"
                    className="h-9 px-3.5 rounded-lg text-xs font-semibold text-slate-100 hover:text-white hover:bg-white/10 border border-white/15 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center justify-center transition shadow-sm whitespace-nowrap"
                  >
                    Apply for Internship
                  </Link>
                </motion.div>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            {isAuthenticated && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleLogout}
                className="h-9 px-2.5 rounded-lg border border-white/15 bg-white/[0.04] text-slate-100 hover:bg-red-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                aria-label="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5 text-[#e0a648]" />
                <span>Sign Out</span>
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setContactOpen(true)}
              aria-label="Contact Us"
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-white/15 text-[#e0a648] hover:bg-white/10 transition"
            >
              <Phone className="w-4 h-4" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-200 hover:text-white hover:bg-white/10 focus:outline-none transition"
            >
              <AnimatePresence mode="wait" initial={false}>
                {isOpen ? (
                  <motion.span
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    <X className="w-5 h-5" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Menu className="w-5 h-5" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key="mobile-nav-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden overflow-hidden border-t border-white/10"
            >
              <div className="pb-5 pt-3 space-y-1.5">
                {visibleNavItems.map((item, idx) => (
                  <motion.div
                    key={item.to}
                    initial={{ x: -12, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.22, delay: idx * 0.04 }}
                  >
                    <Link
                      to={item.to}
                      onClick={() => setIsOpen(false)}
                      className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive(item.to)
                          ? 'text-[#e0a648] bg-white/10'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                ))}

                <motion.div
                  initial={{ x: -12, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.22, delay: NAV_ITEMS.length * 0.04 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      setContactOpen(true);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white flex items-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#C68A2B]" />
                    <span>Contact Us</span>
                  </button>
                </motion.div>

                <motion.div
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.24, delay: (NAV_ITEMS.length + 1) * 0.04 }}
                  className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2.5"
                >
                  {isAuthenticated ? (
                    <>
                      {isStudent && (
                        <Link
                          to="/student/dashboard"
                          onClick={() => setIsOpen(false)}
                          className="h-11 px-4 rounded-xl bg-[#3c6382] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          <span>Student Dashboard</span>
                        </Link>
                      )}
                      {isTeacher && (
                        <Link
                          to="/teacher/dashboard"
                          onClick={() => setIsOpen(false)}
                          className="h-11 px-4 rounded-xl bg-sky-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Faculty Console</span>
                        </Link>
                      )}
                      {isEvaluator && (
                        <Link
                          to="/evaluator/dashboard"
                          onClick={() => setIsOpen(false)}
                          className="h-11 px-4 rounded-xl bg-[#C68A2B] text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Evaluator Console</span>
                        </Link>
                      )}
                      {isAdmin && (
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setIsOpen(false)}
                          className="h-11 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <Briefcase className="w-4 h-4" />
                          <span>Admin Console</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          handleLogout();
                          setIsOpen(false);
                        }}
                        className="h-11 px-4 rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 text-sm font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Link
                        to="/login"
                        onClick={() => setIsOpen(false)}
                        className="h-11 rounded-xl bg-[#0d2740] border border-slate-500/45 text-white text-sm font-semibold inline-flex items-center justify-center hover:bg-[#133352] transition"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setIsOpen(false)}
                        className="h-11 rounded-xl bg-[#C68A2B] text-slate-950 text-sm font-bold inline-flex items-center justify-center hover:bg-[#d89935] transition"
                      >
                        Apply for Internship
                      </Link>
                    </div>
                  )}
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      <ContactUsModal isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </motion.header>
  );
};

export default Navbar;
