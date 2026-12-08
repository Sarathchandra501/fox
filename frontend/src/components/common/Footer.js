import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  FileText,
  Lock,
  Scale,
  ExternalLink
} from 'lucide-react';

const Footer = () => {
  return (
    <footer className="relative z-10 bg-[#061e33]/92 backdrop-blur-md text-slate-300 pt-16 pb-12 border-t-4 border-[#C68A2B] print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-700/60">

          {/* Column 1: Corporate Identity & Legal Registrations */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/digifox-icon.jpg"
                alt="DigiFox Neo Icon"
                className="w-10 h-10 rounded-full object-cover border border-[#C68A2B]/60 shadow-sm shrink-0"
              />
              <div>
                <span className="font-heading font-bold text-lg text-white tracking-wide block">
                  DIGIFOX NEO
                </span>
                <span className="text-[11px] text-slate-300 uppercase tracking-widest block font-medium">
                  Technologies
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              Technology solutions enterprise providing full-stack software development, cloud systems, and structured industry technical training for engineering students.
            </p>

            <div className="bg-[#1F4E5F]/60 p-3 rounded-lg border border-[#3c6382]/60 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B]" />
                <span>Statutory Registrations</span>
              </div>
              <div className="text-slate-300 text-[11px]">
                <strong className="text-slate-200">Govt. Reg ID:</strong> UDYAM-KR-03-0189421
              </div>
              <div className="text-slate-300 text-[11px]">
                <strong className="text-slate-200">GSTIN:</strong> 29AAFCD1234F1Z8
              </div>
              <div className="text-slate-300 text-[11px]">
                <strong className="text-slate-200">Enterprise Entity:</strong> Technology &amp; Digital Solutions
              </div>
            </div>
          </div>

          {/* Column 2: Our Services */}
          <div>
            <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
              Our Services
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/services#web-software-dev" className="hover:text-[#C68A2B] transition-colors">
                  Website &amp; Software Development
                </Link>
              </li>
              <li>
                <Link to="/services#digital-marketing" className="hover:text-[#C68A2B] transition-colors">
                  Digital Marketing &amp; PPC
                </Link>
              </li>
              <li>
                <Link to="/services#seo-visibility" className="hover:text-[#C68A2B] transition-colors">
                  SEO &amp; Search Optimization
                </Link>
              </li>
              <li>
                <Link to="/services#social-media" className="hover:text-[#C68A2B] transition-colors">
                  Social Media Strategy &amp; Management
                </Link>
              </li>
              <li>
                <Link to="/services#branding-identity" className="hover:text-[#C68A2B] transition-colors">
                  Corporate Branding &amp; UI/UX Systems
                </Link>
              </li>
              <li>
                <Link to="/services#automation-integration" className="hover:text-[#C68A2B] transition-colors">
                  Automation &amp; Enterprise Integration
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Training Centre & Programs */}
          <div>
            <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-[#C68A2B] pl-2.5">
              Training Centre
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/internships" className="hover:text-[#C68A2B] transition-colors">
                  Training Centre Curriculum
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-[#C68A2B] transition-colors flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#C68A2B]" /> Public Certificate Verification
                </Link>
              </li>
              <li>
                <Link to="/mous" className="hover:text-[#C68A2B] transition-colors">
                  Institutional College MOUs
                </Link>
              </li>
              <li>
                <Link to="/grievance" className="hover:text-[#C68A2B] transition-colors text-[#e0a648] font-medium">
                  Student Grievance Redressal Portal
                </Link>
              </li>
              <li>
                <Link to="/evaluator/dashboard" className="hover:text-[#C68A2B] transition-colors flex items-center gap-1">
                  Evaluator Portal Login <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#C68A2B] transition-colors text-slate-400 flex items-center gap-1">
                  Student Enrollment <ExternalLink className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Registered Office & Address */}
          <div className="space-y-4">
            <h4 className="font-heading text-sm font-bold text-white uppercase tracking-wider border-l-2 border-[#C68A2B] pl-2.5">
              Registered Address
            </h4>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C68A2B] shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Sreemitra Heights, Block 1,<br />
                  RRV Puram, 530029,<br />
                  Andhra Pradesh, India
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <span className="flex flex-wrap items-center gap-x-1.5">
                  <a href="tel:+917780376984" className="hover:text-[#C68A2B] transition-colors font-medium">7780376984</a>,
                  <a href="tel:+918919254335" className="hover:text-[#C68A2B] transition-colors font-medium">8919254335</a>
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#C68A2B] shrink-0" />
                <a href="mailto:digifoxneotech@gmail.com" className="hover:text-[#C68A2B] transition-colors font-medium break-all">digifoxneotech@gmail.com</a>
              </div>

              <div className="bg-[#072740] p-2.5 rounded border border-[#3c6382]/40 text-[11px]">
                <span className="text-[#e0a648] font-bold block mb-0.5">Statutory Grievance Officer:</span>
                <span>Dr. Vikramaditya Rao (Lead Architect)</span>
                <span className="block text-slate-400">digifoxneotech@gmail.com</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Disclaimer & Copyright */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <div className="text-center md:text-left">
            © {new Date().getFullYear()} DIGIFOX NEO TECHNOLOGIES. All rights reserved. Enterprise Software Solutions &amp; Training Portal.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/terms" className="hover:text-white transition-colors flex items-center gap-1">
              <Scale className="w-3.5 h-3.5" /> Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Privacy Policy
            </Link>
            <Link to="/grievance" className="hover:text-white transition-colors flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> Student Redressal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;