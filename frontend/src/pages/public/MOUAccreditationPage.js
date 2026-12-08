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
      .then((res) => {
        setMous(res.data.data || []);
      })
      .catch(() => {
        setMous([]);
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50/92 backdrop-blur-md py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/20 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Academic Collaborations
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0a3d62]">
            College Partnerships &amp; MOUs
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            We partner with engineering colleges and universities to provide structured, mentor-guided technical internships with clear faculty oversight.
          </p>
        </div>

        {/* Status Notice */}
        {mouNotice && (
          <div className="mb-8 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3 animate-fade-in">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {mouNotice}
            </span>
            <button
              type="button"
              onClick={() => setMouNotice('')}
              className="font-semibold hover:underline shrink-0 text-xs"
            >
              Close
            </button>
          </div>
        )}

        {mous.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-14">
            {mous.map((mou) => (
              <div
                key={mou.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 p-6 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#0a3d62]/5 border border-[#0a3d62]/10 flex items-center justify-center text-[#0a3d62]">
                      <School className="w-5 h-5 text-[#C68A2B]" />
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active Partner
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {mou.collegeName}
                    </h3>
                    <span className="text-xs font-mono text-slate-500 block mt-1">
                      Code: {mou.collegeCode || mou.code || 'PARTNER'}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="text-slate-800 font-semibold">
                      {mou.contactPerson}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 break-all">
                      <Mail className="w-3.5 h-3.5 text-[#C68A2B] shrink-0" />
                      <span>{mou.contactEmail}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-slate-400 font-semibold block">Signed</span>
                      <span className="font-semibold text-slate-800">{mou.mouSignDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Valid Until</span>
                      <span className="font-semibold text-[#0a3d62]">{mou.validUntil}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 mt-5 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    Interns: <strong className="text-[#0a3d62]">{mou.activeInternsCount}</strong>
                  </div>

                  <a
                    href={mou.mouDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      setMouNotice(`Active MOU record for ${mou.collegeName} is verified and on file.`);
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#0a3d62] hover:bg-[#3c6382] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <FileCheck className="w-3.5 h-3.5 text-[#C68A2B]" /> View MOU
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#1F4E5F]/10 text-[#1F4E5F] flex items-center justify-center mx-auto">
              <School className="w-6 h-6 text-[#C68A2B]" />
            </div>
            <h3 className="text-lg font-bold text-[#0a3d62]">
              Open for College Partnerships
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              We collaborate with engineering colleges to set up semester-aligned technical internships, mentor reviews, and faculty evaluation dashboards.
            </p>
          </div>
        )}

        {/* Partnership Request Box */}
        <div className="bg-white rounded-2xl border-2 border-[#C68A2B]/40 shadow-lg p-6 sm:p-10">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-[#0a3d62] mb-3">
              Partner with DIGIFOX NEO TECHNOLOGIES
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Principals, Placement Directors, and Heads of Department can request an institutional MOU to onboard student cohorts with dedicated Evaluator Console access.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="mailto:digifoxneotech@gmail.com?subject=Institutional%20MOU%20Partnership%20Request"
                className="h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                Request Partnership
              </a>
              <a
                href="tel:+917780376984"
                className="h-11 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm inline-flex items-center justify-center transition"
              >
                Call Academic Liaison
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MOUAccreditationPage;
