import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  ShieldCheck, 
  Menu, 
  X, 
  Award, 
  Briefcase, 
  LayoutDashboard, 
  LogOut, 
  LogIn
} from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, logout, isAdmin, isStudent, isEvaluator } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-[#0a3d62] text-white shadow-md border-b border-[#3c6382]/40 print:hidden">
      {/* Top Statutory & Operations Bar */}
      <div className="bg-[#1F4E5F] text-[11px] sm:text-xs py-1.5 px-4 text-center border-b border-[#3c6382]/30 flex items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#e0a648] leading-tight">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>DIGIFOX NEO TECHNOLOGIES • ENTERPRISE TECHNOLOGY & INTERNSHIP PORTAL</span>
        </span>
        <span className="hidden md:inline text-slate-300">|</span>
        <span className="hidden md:inline text-slate-300">
          Sreemitra Heights, Block 1, RRV Puram, 530029 • UDYAM: UDYAM-KR-03-0189421
        </span>
      </div>

      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-[#3c6382] to-[#0a3d62] border border-[#C68A2B]/40 flex items-center justify-center shadow-inner group-hover:border-[#C68A2B] transition-colors">
              <span className="font-heading font-extrabold text-2xl text-[#C68A2B]">D</span>
            </div>
            <div>
              <div className="font-heading font-bold text-lg tracking-wider text-white flex items-center gap-1.5">
                DIGIFOX <span className="text-[#C68A2B]">NEO</span>
              </div>
              <div className="text-[10px] text-slate-300 tracking-widest uppercase font-medium">
                Technologies
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-1">
            <Link
              to="/services"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/services') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:text-white hover:bg-[#3c6382]/20'
              }`}
            >
              Services
            </Link>

            <Link
              to="/internships"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/internships') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:text-white hover:bg-[#3c6382]/20'
              }`}
            >
              Internships
            </Link>

            <Link
              to="/verify"
              className={`px-3 py-2 rounded-md text-sm font-medium inline-flex items-center gap-1 transition-colors ${
                isActive('/verify') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:text-white hover:bg-[#3c6382]/20'
              }`}
            >
              <Award className="w-4 h-4 text-[#C68A2B]" /> Verify Certificate
            </Link>

            <Link
              to="/mous"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/mous') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:text-white hover:bg-[#3c6382]/20'
              }`}
            >
              Institutional MOUs
            </Link>

            <Link
              to="/grievance"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/grievance') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:text-white hover:bg-[#3c6382]/20'
              }`}
            >
              Grievance Cell
            </Link>
          </div>

          {/* User Status / Action Button */}
          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {isStudent && (
                  <Link
                    to="/student/dashboard"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3c6382] hover:bg-[#1F4E5F] text-white text-xs font-semibold transition shadow-sm"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" /> Intern Dashboard
                  </Link>
                )}

                {isEvaluator && (
                  <Link
                    to="/evaluator/dashboard"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold transition shadow-sm"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Evaluator Console
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm"
                  >
                    <Briefcase className="w-3.5 h-3.5" /> Admin Console
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#3c6382]/30 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:bg-[#3c6382]/40 transition"
                >
                  <LogIn className="w-4 h-4" /> Portal Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold tracking-wide transition shadow-sm"
                >
                  Apply Internship
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
              className="p-2 rounded-md text-slate-200 hover:text-white hover:bg-[#3c6382]/30 focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {isOpen && (
          <div className="lg:hidden pb-4 pt-2 border-t border-[#3c6382]/40 space-y-1 animate-fade-in">
            <Link
              to="/services"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActive('/services') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:bg-[#3c6382]/30'
              }`}
            >
              Corporate Services
            </Link>
            <Link
              to="/internships"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActive('/internships') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:bg-[#3c6382]/30'
              }`}
            >
              Internship Catalog
            </Link>
            <Link
              to="/verify"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActive('/verify') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:bg-[#3c6382]/30'
              }`}
            >
              Verify Certificate
            </Link>
            <Link
              to="/mous"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActive('/mous') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:bg-[#3c6382]/30'
              }`}
            >
              Institutional Accreditations & MOUs
            </Link>
            <Link
              to="/grievance"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                isActive('/grievance') ? 'text-[#C68A2B] bg-[#3c6382]/30' : 'text-slate-200 hover:bg-[#3c6382]/30'
              }`}
            >
              Grievance Redressal
            </Link>

            <div className="pt-3 border-t border-[#3c6382]/40 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  {isStudent && (
                    <Link
                      to="/student/dashboard"
                      onClick={() => setIsOpen(false)}
                      className="px-4 py-2 rounded-md bg-[#3c6382] text-white text-center font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <LayoutDashboard className="w-4 h-4" /> Intern Dashboard
                    </Link>
                  )}
                  {isEvaluator && (
                    <Link
                      to="/evaluator/dashboard"
                      onClick={() => setIsOpen(false)}
                      className="px-4 py-2 rounded-md bg-[#C68A2B] text-slate-950 text-center font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4" /> Evaluator Console
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setIsOpen(false)}
                      className="px-4 py-2 rounded-md bg-emerald-700 text-white text-center font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Briefcase className="w-4 h-4" /> Admin Console
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setIsOpen(false);
                    }}
                    className="px-4 py-2 rounded-md text-slate-300 hover:text-white hover:bg-[#3c6382]/20 text-center inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 py-2 text-center rounded-md border border-[#3c6382] text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsOpen(false)}
                    className="flex-1 py-2 text-center rounded-md bg-[#C68A2B] text-slate-950 text-sm font-bold"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;

