import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  FileCheck, 
  CheckCircle2,
  Mail,
  School
} from 'lucide-react';
import api from '../../services/api';

const MOUAccreditationPage = () => {
  const [mous, setMous] = useState([]);
  const [mouNotice, setMouNotice] = useState('');

  useEffect(() => {
    api.get('/partnerships/mous')
      .then(res => {
        setMous(res.data.data || []);
      })
      .catch(() => {
        setMous([]);
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/30 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Academic & Institutional Affiliations
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            Accreditations & College MOUs
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            We partner with recognized engineering colleges and universities to deliver structured, industry-monitored technical internships. Below is our repository of institutional academic agreements.
          </p>
        </div>

        {/* MOU Cards Grid or Status Box */}
        {mouNotice && (
          <div className="mb-8 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-3 animate-fade-in">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {mouNotice}
            </span>
            <button
              type="button"
              onClick={() => setMouNotice('')}
              className="font-bold hover:underline shrink-0"
            >
              Close
            </button>
          </div>
        )}
        {mous.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
            {mous.map((mou) => (
              <div 
                key={mou.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 p-7 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-[#0a3d62]/5 border border-[#0a3d62]/10 flex items-center justify-center text-[#0a3d62]">
                      <School className="w-6 h-6 text-[#C68A2B]" />
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Academic Partner
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {mou.collegeName}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 block mt-1">
                      Institution Code: {mou.collegeCode || mou.code || 'ACAD-COLL-PARTNER'}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5">
                    <div className="text-slate-700 font-semibold">
                      {mou.contactPerson}
                    </div>
                    <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                      <Mail className="w-3 h-3 text-[#C68A2B]" /> {mou.contactEmail}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">MOU Sign Date</span>
                      <span className="font-semibold text-slate-800">{mou.mouSignDate}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Valid Until</span>
                      <span className="font-semibold text-[#0a3d62]">{mou.validUntil}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between">
                  <div className="text-xs text-slate-600">
                    Active Interns: <strong className="text-[#0a3d62]">{mou.activeInternsCount} Trained</strong>
                  </div>

                  <a
                    href={mou.mouDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      setMouNotice(`Verified bilateral MOU copy for ${mou.collegeName} is on institutional file.`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold transition"
                  >
                    <FileCheck className="w-3.5 h-3.5 text-[#C68A2B]" /> View MOU
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center max-w-2xl mx-auto mb-16 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] flex items-center justify-center mx-auto">
              <School className="w-6 h-6 text-[#C68A2B]" />
            </div>
            <h3 className="text-lg font-bold text-[#0a3d62]">
              Inviting Institutional Bilateral Partnerships
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              DIGIFOX NEO TECHNOLOGIES actively establishes bilateral Memorandums of Understanding (MOUs) with accredited engineering institutions. Formal executed agreements are published here.
            </p>
          </div>
        )}

        {/* Institution Collaboration Request Box */}
        <div className="bg-white rounded-2xl border-2 border-[#C68A2B]/40 shadow-lg p-8 sm:p-10">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-[#0a3d62] mb-3">
              Request an Institutional MOU with DIGIFOX NEO TECHNOLOGIES
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              Principals, Placement Directors, and Deans of engineering institutions may submit formal collaboration requests. Our corporate office provides end-to-end assistance with internship credits and student logging portals.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="mailto:compliance@digifoxneo.com?subject=Institutional%20MOU%20Collaboration%20Request"
                className="px-6 py-3 rounded-lg bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow"
              >
                Draft Partnership Agreement
              </a>
              <a
                href="tel:+919876543210"
                className="px-6 py-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs transition"
              >
                Speak with Academic Dean Liaison
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MOUAccreditationPage;

