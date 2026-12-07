import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Search,
  Printer
} from 'lucide-react';
import api from '../../services/api';

const CertificateVerifyPage = () => {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [certificateData, setCertificateData] = useState(null);
  const [error, setError] = useState('');

  // Handle URL query parameter if passed (e.g. /verify?id=DFX-CERT-XXXX)
  useEffect(() => {
    const idFromUrl = searchParams.get('id');
    if (idFromUrl) {
      setQuery(idFromUrl);
      performVerification(idFromUrl);
    }
  }, [searchParams]);

  const performVerification = async (certId) => {
    if (!certId.trim()) return;
    setLoading(true);
    setError('');
    setCertificateData(null);

    try {
      const response = await api.get(`/certificates/verify/${encodeURIComponent(certId.trim())}`);
      setCertificateData(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'No official verifiable certificate record matches this credential ID or SHA-256 hash. Certificates are issued and verifiable once students successfully complete an active internship track.');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    performVerification(query);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Verification Portal Header */}
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/30 text-[#1F4E5F] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Public Credential Verification Gateway
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0a3d62]">
            Verifiable Credential Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Universities, corporate recruiters, and academic evaluators can authenticate the validity of student internships by querying our cryptographically signed database.
          </p>
        </div>

        {/* Search Query Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md mb-8 print:hidden">
          <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Enter Certificate ID (e.g., DFX-CERT-XXXX) or SHA-256 Hash..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-[#0a3d62] text-slate-800 placeholder-slate-400 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-[#0a3d62] hover:bg-[#3c6382] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
            >
              {loading ? 'Validating...' : 'Verify Credential'}
            </button>
          </form>

          {/* Verification Ledger Notice */}
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 text-center">
            Public Cryptographic Verification: Certificates issued by DIGIFOX NEO TECHNOLOGIES are permanently auditable via unique Certificate ID or SHA-256 hash.
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3 mb-8 animate-fade-in">
            <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm">Credential Verification Failed</h4>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Verified Certificate Display Card */}
        {certificateData && (
          <div className="bg-white rounded-2xl border-4 border-[#C68A2B] shadow-2xl overflow-hidden mb-12">

            {/* Top Status Header */}
            <div className="bg-[#0a3d62] text-white p-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#C68A2B]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#e0a648] block">
                    Digifox Verified Credential
                  </span>
                  <h3 className="text-lg font-bold text-white">
                    Verified Authentic & Tamper-Proof
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition border border-white/20"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
              </div>
            </div>

            {/* Certificate Body */}
            <div className="p-8 sm:p-12 space-y-8 bg-gradient-to-b from-white via-slate-50/50 to-white">

              {/* Institution Seal & Watermark Header */}
              <div className="text-center space-y-2 border-b border-slate-200 pb-6">
                <div className="inline-block px-3 py-1 bg-[#1F4E5F] text-[#e0a648] text-[10px] font-bold uppercase tracking-widest rounded-full mb-1">
                  DIGIFOX NEO TECHNOLOGIES
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a3d62] font-heading tracking-wide">
                  CERTIFICATE OF INDUSTRY INTERNSHIP
                </h2>
                <p className="text-xs text-slate-500">
                  Official Industry Internship Certification • Digifox Neo Technologies
                </p>
              </div>

              {/* Recipient Details */}
              <div className="text-center space-y-3">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                  This is to officially certify that
                </p>
                <div className="text-2xl sm:text-3xl font-extrabold font-heading text-[#0a3d62]">
                  {certificateData.studentName}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  from <span className="font-bold text-slate-800">{certificateData.collegeOrOrganization}</span>
                </p>
                <p className="text-xs text-slate-600 max-w-2xl mx-auto leading-relaxed pt-2">
                  has successfully undergone and completed the industry internship program in
                  <strong className="block text-sm text-[#0a3d62] font-bold mt-1">
                    {certificateData.internshipTitle} ({certificateData.technologyDomain})
                  </strong>
                </p>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Duration</span>
                  <span className="text-xs font-bold text-[#0a3d62]">{certificateData.duration}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Hours Logged</span>
                  <span className="text-xs font-bold text-[#0a3d62]">{certificateData.totalHoursCompleted} Hours</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Evaluation</span>
                  <span className="text-xs font-bold text-emerald-700">{certificateData.gradeOrEvaluation}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Issue Date</span>
                  <span className="text-xs font-bold text-[#0a3d62]">{certificateData.issueDate}</span>
                </div>
              </div>

              {/* Capstone Project Title */}
              <div className="bg-[#fdf8ee] p-4 rounded-xl border border-[#C68A2B]/30 text-xs">
                <span className="font-bold text-[#C68A2B] uppercase tracking-wider block mb-1">
                  Evaluated Capstone Project
                </span>
                <p className="text-slate-800 font-medium">
                  {certificateData.projectTitle}
                </p>
              </div>

              {/* Signatures & Corporate Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-slate-200">
                <div className="space-y-1 text-xs">
                  <span className="font-bold text-slate-700 block">Corporate Authority</span>
                  <span className="text-slate-600">{certificateData.authorizedSignatory}</span>
                  <div className="text-[11px] text-slate-400">
                    REG ID: {certificateData.corporatePartnerReg || certificateData.corporatePartnerCin || 'UDYAM-KR-03-0189421'}
                  </div>
                </div>

                <div className="space-y-1 text-xs sm:text-right">
                  <span className="font-bold text-slate-700 block">Cryptographic Fingerprint</span>
                  <div className="font-mono text-[10px] text-slate-500 break-all bg-slate-100 p-2 rounded border border-slate-200">
                    SHA-256: {certificateData.uniqueHash}
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom Verification Seal Footer */}
            <div className="bg-slate-100 px-8 py-3 border-t border-slate-200 text-center text-[11px] text-slate-500 flex flex-wrap justify-between items-center gap-2">
              <span>Certificate Identifier: <strong className="font-mono text-slate-800">{certificateData.certificateId}</strong></span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Authenticated & Verified
              </span>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default CertificateVerifyPage;

