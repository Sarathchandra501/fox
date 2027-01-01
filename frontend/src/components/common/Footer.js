import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Mail,
  Phone,
  FileText,
  Lock,
  Scale,
  ExternalLink,
  Cookie,
  SlidersHorizontal
} from 'lucide-react';
import Reveal3DSection from './Reveal3DSection';
import { useAuth } from '../../context/AuthContext';

const Footer = ({ variant = 'corporate' }) => {
  const { isAuthenticated, isAdmin, isTeacher, isEvaluator } = useAuth();
  const isAcademy = variant === 'academy';
  const dashboardPath = isAdmin
    ? '/admin/dashboard'
    : isTeacher
    ? '/teacher/dashboard'
    : isEvaluator
    ? '/evaluator/dashboard'
    : '/student/dashboard';
  return (
    <footer className="relative z-10 bg-[#061e33]/95 backdrop-blur-md text-slate-300 pt-14 pb-10 border-t-4 border-[#C68A2B] print:hidden">
      <Reveal3DSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAcademy && !isAuthenticated ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-8 sm:gap-10 pb-10 border-b border-slate-700/60`}>

          {/* Column 1: Company Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/digifox-icon-80.webp"
                width="40"
                height="40"
                alt="DIGIFOX NEO TECHNOLOGIES corporate emblem"
                loading="lazy"
                decoding="async"
                className="w-10 h-10 rounded-full object-cover border border-[#C68A2B]/60 shadow-sm shrink-0"
              />
              <div>
                <span className="font-heading font-bold text-lg text-white tracking-wide block">
                  DIGIFOX NEO
                </span>
                <span className="text-xs text-slate-300 tracking-wider block font-medium">
                  Technologies
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              DIGIFOX NEO TECHNOLOGIES is an information technology and digital services company specializing in software engineering, business automation, digital solutions and industry-aligned technical education. Based in Visakhapatnam, Andhra Pradesh, India.
            </p>

            {!isAuthenticated && (
              <div className="rounded-xl bg-[#041526]/85 border border-white/10 p-4 space-y-2.5 max-w-[240px]">
                <h3 className="font-heading text-xs font-bold text-white uppercase tracking-wider border-l-2 border-[#C68A2B] pl-2">
                  College MOUs
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Semester-aligned academic partnerships &amp; evaluator oversight.
                </p>
                <Link
                  to="/mous"
                  className="btn-sheen h-8 px-3 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <span>Explore MOUs</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* Column 2: Academy Links or Commercial Services (public view) / Workspace (authenticated view) */}
          {!isAuthenticated ? (
            isAcademy ? (
              <div>
                <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
                  DIGIFOX Academy
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link to="/internships" className="hover:text-[#e0a648] transition-colors">
                      Programs
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" state={{ fromAcademy: true }} className="hover:text-[#e0a648] transition-colors">
                      Apply for Internship
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" state={{ fromAcademy: true }} className="hover:text-[#e0a648] transition-colors">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/mous" className="hover:text-[#e0a648] transition-colors">
                      Institutions
                    </Link>
                  </li>
                  <li>
                    <Link to="/grievance" state={{ fromAcademy: true }} className="hover:text-[#e0a648] transition-colors text-[#e0a648] font-medium">
                      Grievance Cell
                    </Link>
                  </li>
                </ul>
              </div>
            ) : (
            <div>
              <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
                Our Services
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/services/web-software-dev" className="hover:text-[#e0a648] transition-colors">
                    Web &amp; Software Development
                  </Link>
                </li>
                <li>
                  <Link to="/services/digital-marketing" className="hover:text-[#e0a648] transition-colors">
                    Digital Marketing &amp; Growth
                  </Link>
                </li>
                <li>
                  <Link to="/services/seo-visibility" className="hover:text-[#e0a648] transition-colors">
                    SEO &amp; Search Visibility
                  </Link>
                </li>
                <li>
                  <Link to="/services/social-media" className="hover:text-[#e0a648] transition-colors">
                    Social Media Management
                  </Link>
                </li>
                <li>
                  <Link to="/services/branding-identity" className="hover:text-[#e0a648] transition-colors">
                    Branding &amp; Graphic Design
                  </Link>
                </li>
                <li>
                  <Link to="/services/automation-integration" className="hover:text-[#e0a648] transition-colors">
                    Automation &amp; Integrations
                  </Link>
                </li>
              </ul>
            </div>
            )
          ) : (
            <div>
              <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
                Role Workspace
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to={dashboardPath} className="hover:text-[#e0a648] transition-colors font-medium">
                    My Dedicated Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/grievance" className="hover:text-[#e0a648] transition-colors">
                    Grievance Redressal Cell
                  </Link>
                </li>
              </ul>
            </div>
          )}

          {/* Column 3: Training & Portals (Corporate only; Academy omits duplicate Corporate Website link) */}
          {!isAuthenticated ? (
            !isAcademy && (
            <div>
              <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
                Training &amp; Portals
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/about" className="hover:text-[#e0a648] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/portfolio" className="hover:text-[#e0a648] transition-colors">
                    Engineering Portfolio
                  </Link>
                </li>
                <li>
                  <Link to="/internships" className="hover:text-[#e0a648] transition-colors">
                    Training Center Courses
                  </Link>
                </li>
                <li>
                  <Link to="/grievance" className="hover:text-[#e0a648] transition-colors text-[#e0a648] font-medium">
                    Student Grievance Cell
                  </Link>
                </li>
                <li>
                  <Link to="/evaluator/dashboard" className="hover:text-[#e0a648] transition-colors inline-flex items-center gap-1.5">
                    <span>Evaluator Console</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#e0a648] transition-colors inline-flex items-center gap-1.5">
                    <span>Student Registration</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </li>
              </ul>
            </div>
            )
          ) : (
            <div>
              <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
                Session Notice
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Signed-in sessions are scoped to your role workspace. Sign out from the top bar to return to the public landing page.
              </p>
            </div>
          )}

          {/* Column 4: Contact & Office */}
          <div className="space-y-4">
            <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider border-l-2 border-[#C68A2B] pl-2.5">
              Contact &amp; Office
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C68A2B] shrink-0 mt-1" />
                <span className="leading-relaxed">
                  Sreemitra Heights, Block 1,<br />
                  RRV Puram, 530029,<br />
                  Andhra Pradesh, India
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <span className="flex flex-wrap items-center gap-x-2">
                  <a href="tel:+917780376984" className="hover:text-[#e0a648] transition-colors font-medium">7780376984</a>
                  <span className="text-slate-500">/</span>
                  <a href="tel:+918919254335" className="hover:text-[#e0a648] transition-colors font-medium">8919254335</a>
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1 min-w-0 max-w-full overflow-x-auto">
                  <a href="mailto:himaswaroop@digifoxneotech.online" className="hover:text-[#e0a648] transition-colors font-medium whitespace-nowrap text-[11px] sm:text-[12px] xl:text-[13px]">
                    himaswaroop@digifoxneotech.online
                  </a>
                  <a href="mailto:sarath@digifoxneotech.online" className="hover:text-[#e0a648] transition-colors font-medium whitespace-nowrap text-[11px] sm:text-[12px] xl:text-[13px]">
                    sarath@digifoxneotech.online
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Policies */}
        <div className="pt-8 space-y-3 text-xs text-slate-400">
          <div className="flex flex-col md:flex-row items-center justify-center md:justify-end gap-4">
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-5 sm:gap-6">
              <Link to="/terms" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" /> Terms of Service
              </Link>
              <Link to="/privacy" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Privacy Policy
              </Link>
              <Link to="/cookies" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                <Cookie className="w-3.5 h-3.5" /> Cookie Policy
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('digifox:open-cookie-preferences'))}
                className="hover:text-[#e0a648] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Cookie Preferences
              </button>
              <Link to="/grievance" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Grievance Cell
              </Link>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 text-center md:text-left leading-relaxed">
            Cookie Notice: We use strictly necessary browser storage to keep portal sessions secure and remember your consent preferences, with optional preference and diagnostic storage active only when you opt in.
          </p>
        </div>
      </Reveal3DSection>
    </footer>
  );
};

export default Footer;
