import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  Sparkles,
  PenLine,
  Briefcase,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  FileText,
  X,
  Send,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import api from '../../services/api';

const initialCandidateForm = () => ({
  name: '',
  email: '',
  phone: '',
  location: '',
  preferredWorkMode: 'REMOTE',
  availability: '',
  // Internship / Student
  collegeOrOrg: '',
  degreeBranch: '',
  currentYear: '',
  graduationYear: '',
  cgpa: '',
  durationPreference: '12 Weeks',
  nocRequired: 'No',
  // Job / Candidate
  experienceYears: '',
  currentCompany: '',
  currentTitle: '',
  noticePeriod: 'Immediate',
  expectedCtc: '',
  highestQualification: '',
  // Common profile & links
  skills: '',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  resumeUrl: '',
  coverNote: '',
  consentAccepted: false
});

const CareerApplyPage = () => {
  const [searchParams] = useSearchParams();
  const queryOpeningId = searchParams.get('openingId') || '';
  const queryType = String(searchParams.get('type') || '').toUpperCase();

  const [openings, setOpenings] = useState([]);
  const [loadingOpenings, setLoadingOpenings] = useState(true);

  const [entryMode, setEntryMode] = useState('AUTO_FILL'); // 'AUTO_FILL' | 'MANUAL'
  const [applicationType, setApplicationType] = useState(
    queryType === 'JOB' ? 'JOB' : 'INTERNSHIP'
  );
  const [selectedOpeningId, setSelectedOpeningId] = useState(queryOpeningId || 'GENERAL');

  const [form, setForm] = useState(initialCandidateForm);
  const [resumeFileInfo, setResumeFileInfo] = useState(null); // { resumeFileId, resumeFileName, fileSizeBytes }
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeMessage, setResumeMessage] = useState('');
  const [resumeError, setResumeError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingOpenings(true);
      try {
        const res = await api.get('/careers');
        const list = Array.isArray(res?.data?.data?.openings) ? res.data.data.openings : [];
        if (!active) return;
        setOpenings(list);
        if (queryOpeningId) {
          const matched = list.find((o) => String(o.id) === String(queryOpeningId));
          if (matched) {
            setSelectedOpeningId(String(matched.id));
            setApplicationType(matched.type === 'JOB' ? 'JOB' : 'INTERNSHIP');
          } else {
            setSelectedOpeningId('GENERAL');
          }
        }
      } catch {
        if (active) setOpenings([]);
      } finally {
        if (active) setLoadingOpenings(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [queryOpeningId]);

  const selectedOpening = useMemo(
    () => openings.find((o) => String(o.id) === String(selectedOpeningId)) || null,
    [openings, selectedOpeningId]
  );

  const handleOpeningChange = (val) => {
    setSelectedOpeningId(val);
    if (val !== 'GENERAL') {
      const found = openings.find((o) => String(o.id) === String(val));
      if (found) setApplicationType(found.type === 'JOB' ? 'JOB' : 'INTERNSHIP');
    }
  };

  const handleTypeChange = (nextType) => {
    setApplicationType(nextType);
    if (nextType === 'INTERNSHIP') {
      setForm((f) => ({ ...f, preferredWorkMode: 'REMOTE' }));
    }
    if (selectedOpening && selectedOpening.type !== nextType) {
      setSelectedOpeningId('GENERAL');
    }
  };

  const handleResumeUpload = async (file) => {
    if (!file) return;
    setResumeError('');
    setResumeMessage('');
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('Resume file must be 5 MB or smaller.');
      return;
    }
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (!['.pdf', '.doc', '.docx', '.txt'].includes(ext)) {
      setResumeError('Supported formats: PDF, DOC, DOCX, or TXT.');
      return;
    }

    setUploadingResume(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await api.post('/careers/resume-upload', fd);
      const data = res?.data?.data || {};
      setResumeFileInfo({
        resumeFileId: data.resumeFileId || '',
        resumeFileName: data.resumeFileName || file.name,
        fileSizeBytes: data.fileSizeBytes || file.size
      });

      const extracted = data.extracted || {};
      const keys = Object.keys(extracted);
      if (entryMode === 'AUTO_FILL' && keys.length > 0) {
        setForm((prev) => ({
          ...prev,
          name: extracted.name || prev.name,
          email: extracted.email || prev.email,
          phone: extracted.phone || prev.phone,
          linkedinUrl: extracted.linkedinUrl || prev.linkedinUrl,
          githubUrl: extracted.githubUrl || prev.githubUrl,
          skills: extracted.skills || prev.skills,
          collegeOrOrg: extracted.collegeOrOrg || prev.collegeOrOrg,
          degreeBranch: extracted.degreeBranch || prev.degreeBranch,
          highestQualification: extracted.degreeBranch || prev.highestQualification,
          graduationYear: extracted.graduationYear || prev.graduationYear,
          cgpa: extracted.cgpa || prev.cgpa,
          experienceYears: extracted.experienceYears || prev.experienceYears
        }));
        setResumeMessage(
          `Resume uploaded & ${keys.length} field${keys.length === 1 ? '' : 's'} auto-filled. Please review and complete any missing details below.`
        );
      } else if (entryMode === 'AUTO_FILL') {
        setResumeMessage(
          'Resume uploaded successfully. This file format could not be parsed automatically — please enter your details below.'
        );
      } else {
        setResumeMessage('Resume uploaded and attached to your application.');
      }
    } catch (err) {
      setResumeError(
        err?.response?.data?.message ||
          'Could not upload your resume right now. Please try again or paste a resume link below.'
      );
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (form.name.trim().length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      setSubmitError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!resumeFileInfo?.resumeFileId) {
      setSubmitError('Please upload your resume file (PDF, DOC, DOCX, or TXT) before submitting.');
      return;
    }
    for (const [label, url] of [
      ['LinkedIn URL', form.linkedinUrl],
      ['GitHub URL', form.githubUrl],
      ['Portfolio URL', form.portfolioUrl]
    ]) {
      const trimmed = String(url || '').trim();
      if (trimmed && !/^https?:\/\//i.test(trimmed)) {
        setSubmitError(`${label} must start with http:// or https://`);
        return;
      }
    }
    if (!form.consentAccepted) {
      setSubmitError('Please confirm the accuracy and privacy consent checkbox before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        openingId: selectedOpeningId !== 'GENERAL' ? parseInt(selectedOpeningId, 10) : 0,
        applicationType,
        entryMode,
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        resumeFileId: resumeFileInfo?.resumeFileId || '',
        resumeFileName: resumeFileInfo?.resumeFileName || ''
      };
      const endpoint =
        selectedOpeningId !== 'GENERAL' ? `/careers/${selectedOpeningId}/apply` : '/careers/apply';
      const res = await api.post(endpoint, payload);
      setConfirmation({
        applicationId: res?.data?.data?.applicationId,
        openingTitle:
          res?.data?.data?.openingTitle ||
          selectedOpening?.title ||
          `General ${applicationType === 'JOB' ? 'Job' : 'Internship'} Application`,
        message:
          res?.data?.message ||
          'Application submitted successfully! Our hiring team will review your profile.'
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message ||
          'Unable to submit your application right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C68A2B] transition-colors';
  const labelClass = 'block text-[11px] font-semibold text-slate-200 mb-1';

  if (confirmation) {
    return (
      <div className="min-h-screen py-12 px-4 sm:px-6 text-slate-100">
        <div className="max-w-lg mx-auto rounded-2xl bg-[#071c30]/90 border border-emerald-400/35 p-8 text-center space-y-4 shadow-2xl">
          <CheckCircle2 className="w-12 h-12 text-emerald-300 mx-auto" />
          <h1 className="font-heading text-2xl font-bold text-white">Application Submitted</h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
            {confirmation.message}
          </p>
          <div className="rounded-xl bg-[#041221]/80 border border-white/10 p-4 text-xs text-slate-300 space-y-1">
            <div>
              <span className="text-slate-400">Reference ID:</span>{' '}
              <strong className="text-[#e0a648]">
                DFX-APP-{String(confirmation.applicationId || 0).padStart(4, '0')}
              </strong>
            </div>
            <div>
              <span className="text-slate-400">Position:</span>{' '}
              <strong className="text-white">{confirmation.openingTitle}</strong>
            </div>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/careers"
              className="px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider"
            >
              Back to Careers
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setForm(initialCandidateForm());
                setResumeFileInfo(null);
                setResumeMessage('');
              }}
              className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold text-xs"
            >
              Submit Another Application
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-7 sm:py-9 px-4 sm:px-6 lg:px-8 text-slate-100">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/careers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#e0a648] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Careers</span>
          </Link>
          <span className="text-[11px] text-slate-400">Takes about 2–3 minutes</span>
        </div>

        {/* Title Card */}
        <header className="rounded-2xl bg-[#071c30]/85 border border-white/10 p-5 sm:p-6 backdrop-blur-md shadow-xl space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] text-[10px] font-bold uppercase tracking-wider">
              <Briefcase className="w-3 h-3" />
              <span>Candidate Application</span>
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Apply for a Position
            </h1>
            <p className="text-xs text-slate-300">
              Choose whether you want to auto-fill details from your resume or enter everything manually.
            </p>
          </div>

          {/* Entry Mode Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setEntryMode('AUTO_FILL')}
              className={`rounded-xl p-3 border text-left transition-all flex items-start gap-2.5 ${
                entryMode === 'AUTO_FILL'
                  ? 'bg-[#C68A2B]/15 border-[#C68A2B] text-white'
                  : 'bg-[#041221]/70 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <Sparkles
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  entryMode === 'AUTO_FILL' ? 'text-[#e0a648]' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-bold">Auto-Fill with Resume</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Upload PDF / DOCX / TXT and review extracted details
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setEntryMode('MANUAL')}
              className={`rounded-xl p-3 border text-left transition-all flex items-start gap-2.5 ${
                entryMode === 'MANUAL'
                  ? 'bg-[#C68A2B]/15 border-[#C68A2B] text-white'
                  : 'bg-[#041221]/70 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <PenLine
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  entryMode === 'MANUAL' ? 'text-[#e0a648]' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-bold">Fill Manually</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Type your information directly and upload your resume
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* Application Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#071c30]/85 border border-white/10 p-5 sm:p-6 backdrop-blur-md shadow-xl space-y-6"
        >
          {/* Step 1: Role Selection */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] border-b border-white/10 pb-2">
              1. Position &amp; Track
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleTypeChange('INTERNSHIP')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-bold transition-colors ${
                  applicationType === 'INTERNSHIP'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#041221]/70 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Internship (Student)</span>
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('JOB')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-bold transition-colors ${
                  applicationType === 'JOB'
                    ? 'bg-purple-500/20 border-purple-400 text-purple-100'
                    : 'bg-[#041221]/70 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>Job Role (Candidate)</span>
              </button>
            </div>

            <div>
              <label htmlFor="apply-opening" className={labelClass}>
                Select Open Position
              </label>
              <select
                id="apply-opening"
                value={selectedOpeningId}
                onChange={(e) => handleOpeningChange(e.target.value)}
                className={inputClass}
                disabled={loadingOpenings}
              >
                <option value="GENERAL">
                  General {applicationType === 'JOB' ? 'Job' : 'Internship'} Application (Talent Pool)
                </option>
                {openings.map((o) => (
                  <option key={o.id} value={String(o.id)}>
                    [{o.type === 'INTERNSHIP' ? 'Internship' : 'Job'}] {o.title} — {o.location || 'Remote'}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Step 2: Resume Upload (highlighted first in Auto-Fill mode) */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] border-b border-white/10 pb-2">
              2. Resume Upload {entryMode === 'AUTO_FILL' ? '(Auto-Fill)' : '(Attach File)'}
            </h2>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) handleResumeUpload(dropped);
              }}
              className={`rounded-xl border border-dashed p-4 text-center transition-colors ${
                entryMode === 'AUTO_FILL'
                  ? 'border-[#C68A2B]/70 bg-[#C68A2B]/5'
                  : 'border-white/20 bg-[#041221]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleResumeUpload(file);
                  e.target.value = '';
                }}
              />
              {resumeFileInfo ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-200 min-w-0">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="font-semibold truncate">{resumeFileInfo.resumeFileName}</span>
                    <span className="text-slate-400 shrink-0">
                      ({(resumeFileInfo.fileSizeBytes / 1024).toFixed(0)} KB)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-semibold text-[#e0a648] hover:underline"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResumeFileInfo(null);
                        setResumeMessage('');
                      }}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white"
                      aria-label="Remove resume"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {uploadingResume ? (
                    <Loader2 className="w-6 h-6 text-[#e0a648] animate-spin mx-auto" />
                  ) : (
                    <Upload className="w-6 h-6 text-[#e0a648] mx-auto" />
                  )}
                  <div className="text-xs text-slate-200 font-medium">
                    {uploadingResume
                      ? 'Uploading & scanning your resume...'
                      : 'Drag and drop your resume here, or '}
                    {!uploadingResume && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[#e0a648] font-bold hover:underline"
                      >
                        browse file
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    PDF, DOC, DOCX, or TXT • Max 5 MB
                  </p>
                </div>
              )}
            </div>

            {resumeMessage && (
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-3 py-2 text-[11px] text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{resumeMessage}</span>
              </div>
            )}
            {resumeError && (
              <div className="rounded-lg bg-red-500/10 border border-red-400/30 px-3 py-2 text-[11px] text-red-200 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{resumeError}</span>
              </div>
            )}
          </section>

          {/* Step 3: Personal & Contact Details */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] border-b border-white/10 pb-2">
              3. Personal Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="apply-name" className={labelClass}>
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="apply-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-email" className={labelClass}>
                  Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  id="apply-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-phone" className={labelClass}>
                  Phone Number <span className="text-red-400">*</span>
                </label>
                <input
                  id="apply-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 9876543210"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-location" className={labelClass}>
                  Current City / Location
                </label>
                <input
                  id="apply-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="e.g., Visakhapatnam, AP"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-work-mode" className={labelClass}>
                  Preferred Work Mode
                </label>
                <select
                  id="apply-work-mode"
                  value={applicationType === 'INTERNSHIP' ? 'REMOTE' : form.preferredWorkMode}
                  onChange={(e) => setForm((f) => ({ ...f, preferredWorkMode: e.target.value }))}
                  className={inputClass}
                >
                  {applicationType === 'INTERNSHIP' ? (
                    <option value="REMOTE">Remote</option>
                  ) : (
                    <>
                      <option value="HYBRID">Hybrid</option>
                      <option value="REMOTE">Remote</option>
                      <option value="ON_SITE">On-Site</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="apply-availability" className={labelClass}>
                  Earliest Start Date / Availability
                </label>
                <input
                  id="apply-availability"
                  type="text"
                  value={form.availability}
                  onChange={(e) => setForm((f) => ({ ...f, availability: e.target.value }))}
                  placeholder="e.g., Immediate / Jan 2027"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Step 4: Role-Specific Details */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] border-b border-white/10 pb-2">
              4. {applicationType === 'INTERNSHIP' ? 'Academic & Internship Details' : 'Experience & Compensation Details'}
            </h2>
            {applicationType === 'INTERNSHIP' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="apply-college" className={labelClass}>
                    College / University
                  </label>
                  <input
                    id="apply-college"
                    type="text"
                    value={form.collegeOrOrg}
                    onChange={(e) => setForm((f) => ({ ...f, collegeOrOrg: e.target.value }))}
                    placeholder="College or university name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-degree" className={labelClass}>
                    Degree &amp; Branch
                  </label>
                  <input
                    id="apply-degree"
                    type="text"
                    value={form.degreeBranch}
                    onChange={(e) => setForm((f) => ({ ...f, degreeBranch: e.target.value }))}
                    placeholder="e.g., B.Tech CSE / MCA"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-year" className={labelClass}>
                    Current Year / Semester
                  </label>
                  <input
                    id="apply-year"
                    type="text"
                    value={form.currentYear}
                    onChange={(e) => setForm((f) => ({ ...f, currentYear: e.target.value }))}
                    placeholder="e.g., 3rd Year / 6th Sem"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-grad" className={labelClass}>
                    Expected Graduation Year
                  </label>
                  <input
                    id="apply-grad"
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => setForm((f) => ({ ...f, graduationYear: e.target.value }))}
                    placeholder="e.g., 2027"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-cgpa" className={labelClass}>
                    CGPA / Percentage
                  </label>
                  <input
                    id="apply-cgpa"
                    type="text"
                    value={form.cgpa}
                    onChange={(e) => setForm((f) => ({ ...f, cgpa: e.target.value }))}
                    placeholder="e.g., 8.4 CGPA or 82%"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-duration" className={labelClass}>
                    Preferred Internship Duration
                  </label>
                  <select
                    id="apply-duration"
                    value={form.durationPreference}
                    onChange={(e) => setForm((f) => ({ ...f, durationPreference: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="4 Weeks">4 Weeks</option>
                    <option value="8 Weeks">8 Weeks</option>
                    <option value="12 Weeks">12 Weeks (3 Months)</option>
                    <option value="24 Weeks">24 Weeks (6 Months)</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="apply-noc" className={labelClass}>
                    Academic Credits / College NOC Needed?
                  </label>
                  <select
                    id="apply-noc"
                    value={form.nocRequired}
                    onChange={(e) => setForm((f) => ({ ...f, nocRequired: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="apply-exp" className={labelClass}>
                    Total Experience (Years)
                  </label>
                  <input
                    id="apply-exp"
                    type="text"
                    value={form.experienceYears}
                    onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
                    placeholder="e.g., 0 (Fresher) or 2.5"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-qual" className={labelClass}>
                    Highest Qualification
                  </label>
                  <input
                    id="apply-qual"
                    type="text"
                    value={form.highestQualification}
                    onChange={(e) => setForm((f) => ({ ...f, highestQualification: e.target.value }))}
                    placeholder="e.g., B.Tech CSE / MCA"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-company" className={labelClass}>
                    Current / Most Recent Company
                  </label>
                  <input
                    id="apply-company"
                    type="text"
                    value={form.currentCompany}
                    onChange={(e) => setForm((f) => ({ ...f, currentCompany: e.target.value }))}
                    placeholder="Company name (or N/A)"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-title" className={labelClass}>
                    Current / Last Job Title
                  </label>
                  <input
                    id="apply-title"
                    type="text"
                    value={form.currentTitle}
                    onChange={(e) => setForm((f) => ({ ...f, currentTitle: e.target.value }))}
                    placeholder="e.g., Software Engineer"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="apply-notice" className={labelClass}>
                    Notice Period
                  </label>
                  <select
                    id="apply-notice"
                    value={form.noticePeriod}
                    onChange={(e) => setForm((f) => ({ ...f, noticePeriod: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="Immediate">Immediate</option>
                    <option value="15 Days">15 Days</option>
                    <option value="30 Days">30 Days</option>
                    <option value="60 Days">60 Days</option>
                    <option value="90 Days">90 Days</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="apply-ctc" className={labelClass}>
                    Expected CTC / Compensation
                  </label>
                  <input
                    id="apply-ctc"
                    type="text"
                    value={form.expectedCtc}
                    onChange={(e) => setForm((f) => ({ ...f, expectedCtc: e.target.value }))}
                    placeholder="e.g., ₹4.5 LPA or Negotiable"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Step 5: Skills, Profiles & Summary */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] border-b border-white/10 pb-2">
              5. Skills, Links &amp; Additional Info
            </h2>
            <div>
              <label htmlFor="apply-skills" className={labelClass}>
                Key Skills / Technologies (comma-separated)
              </label>
              <input
                id="apply-skills"
                type="text"
                value={form.skills}
                onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
                placeholder="React, Node.js, Python, SQL, Git..."
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="apply-linkedin" className={labelClass}>
                  LinkedIn URL
                </label>
                <input
                  id="apply-linkedin"
                  type="url"
                  value={form.linkedinUrl}
                  onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-github" className={labelClass}>
                  GitHub URL
                </label>
                <input
                  id="apply-github"
                  type="url"
                  value={form.githubUrl}
                  onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
                  placeholder="https://github.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="apply-portfolio" className={labelClass}>
                  Portfolio Website
                </label>
                <input
                  id="apply-portfolio"
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) => setForm((f) => ({ ...f, portfolioUrl: e.target.value }))}
                  placeholder="https://yoursite.com"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="apply-cover" className={labelClass}>
                Cover Note / Why You Are a Good Fit
              </label>
              <textarea
                id="apply-cover"
                rows={3}
                maxLength={2000}
                value={form.coverNote}
                onChange={(e) => setForm((f) => ({ ...f, coverNote: e.target.value }))}
                placeholder="Briefly highlight key projects, achievements, or why you are interested in DIGIFOX NEO."
                className={inputClass}
              />
            </div>
          </section>

          {/* Consent & Submit */}
          <div className="space-y-4 pt-2 border-t border-white/10">
            <label className="flex items-start gap-2.5 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.consentAccepted}
                onChange={(e) => setForm((f) => ({ ...f, consentAccepted: e.target.checked }))}
                className="mt-0.5 rounded border-white/30 bg-[#041221] text-[#C68A2B] focus:ring-[#C68A2B]"
              />
              <span>
                I confirm the information provided is accurate and consent to DIGIFOX NEO
                TECHNOLOGIES processing my application details for recruitment evaluation under the{' '}
                <Link to="/privacy" className="text-[#e0a648] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            {submitError && (
              <div className="rounded-lg bg-red-500/15 border border-red-400/35 px-3 py-2.5 text-xs text-red-100 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Secure encrypted submission</span>
              </span>
              <button
                type="submit"
                disabled={submitting || uploadingResume}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CareerApplyPage;
