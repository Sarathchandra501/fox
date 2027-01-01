import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, LogIn, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ACADEMY_NAV_ITEMS = [
  { to: '/academy', label: 'Academy Home' },
  { to: '/internships', label: 'Programs' },
  { to: '/mous', label: 'Institutions' }
];

const AcademyNavbar = () => {
  const { isAuthenticated, logout, isAdmin, isTeacher, isEvaluator } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);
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

  const isActive = (item) => location.pathname === item.to;

  return (
    <header
      className={`sticky top-0 z-50 text-white border-b transition-all duration-300 print:hidden ${
        scrolled
          ? 'bg-[#041526]/95 backdrop-blur-xl border-white/15 shadow-lg shadow-slate-950/25'
          : 'bg-[#061e33]/75 backdrop-blur-md border-white/10 shadow-sm'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="DIGIFOX Academy Navigation">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-4">
          {/* Academy Brand */}
          <Link to="/academy" className="flex items-center gap-3 group shrink-0">
            <img
              src="/digifox-icon-80.webp"
              width="40"
              height="40"
              decoding="async"
              alt="DIGIFOX Academy logo"
              className="w-10 h-10 rounded-full object-cover border border-[#C68A2B]/60 group-hover:border-[#e0a648] transition-colors shrink-0"
            />
            <div className="leading-tight">
              <div className="font-heading font-bold text-base sm:text-lg tracking-wide text-white">
                DIGIFOX <span className="text-[#C68A2B]">Academy</span>
              </div>
              <div className="text-[11px] text-slate-300 tracking-wider font-medium">
                Technical Education
              </div>
            </div>
          </Link>

          {/* Desktop Navigation with Swapping Liquid Active Pill */}
          <div
            className="hidden lg:flex items-center gap-1 xl:gap-1.5"
            onMouseLeave={() => setHoveredNav(null)}
          >
            {ACADEMY_NAV_ITEMS.map((item) => {
              const active = isActive(item);
              const hovered = hoveredNav === item.to;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onMouseEnter={() => setHoveredNav(item.to)}
                  onFocus={() => setHoveredNav(item.to)}
                  className={`nav-liquid-link relative whitespace-nowrap px-3.5 py-2 rounded-full text-sm font-medium transition-colors duration-200 ${
                    active ? 'text-[#fef3c7] font-semibold' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {hovered && !active && (
                    <motion.span
                      layoutId="academy-navbar-hover-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.7 }}
                      className="liquid-nav-hover-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="academy-navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                      className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="h-9 px-3 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#e0a648]" />
              <span>Back to Corporate Website</span>
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to={dashboardPath}
                  className="h-9 px-3.5 rounded-lg bg-[#3c6382] hover:bg-[#2a6980] text-white text-xs font-semibold inline-flex items-center transition"
                >
                  My Workspace
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="h-9 px-3 rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 hover:text-white hover:bg-red-500/15 hover:border-red-400/40 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#e0a648]" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  state={{ fromAcademy: true }}
                  className="h-9 px-3.5 rounded-lg text-xs font-semibold text-slate-100 hover:text-white hover:bg-white/10 border border-white/15 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  state={{ fromAcademy: true }}
                  className="h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center justify-center transition shadow-sm whitespace-nowrap"
                >
                  Apply for Internship
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle Academy navigation menu"
              aria-expanded={isOpen}
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:hidden overflow-hidden border-t border-white/10"
            >
              <div className="py-4 space-y-2">
                {ACADEMY_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setIsOpen(false)}
                    className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isActive(item)
                        ? 'bg-[#C68A2B]/15 text-[#f5d08a] border border-[#C68A2B]/50'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 border border-white/10"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#e0a648]" />
                  <span>Back to Corporate Website</span>
                </Link>
                <div className="pt-2 flex flex-col gap-2">
                  {isAuthenticated ? (
                    <Link
                      to={dashboardPath}
                      onClick={() => setIsOpen(false)}
                      className="h-10 rounded-xl bg-[#3c6382] text-white text-sm font-semibold inline-flex items-center justify-center"
                    >
                      My Workspace
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        state={{ fromAcademy: true }}
                        onClick={() => setIsOpen(false)}
                        className="h-10 rounded-xl border border-white/20 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Sign In</span>
                      </Link>
                      <Link
                        to="/register"
                        state={{ fromAcademy: true }}
                        onClick={() => setIsOpen(false)}
                        className="h-10 rounded-xl bg-[#C68A2B] text-slate-950 text-sm font-bold inline-flex items-center justify-center"
                      >
                        Apply for Internship
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};

export default AcademyNavbar;
