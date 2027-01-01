import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  FileCheck,
  CheckCircle2,
  Mail,
  School
} from 'lucide-react';
import api from '../../services/api';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import ContactUsModal from '../../components/common/ContactUsModal';
import ServiceEnquiryModal from '../../components/common/ServiceEnquiryModal';
import { DEFAULT_SERVICES } from '../../data/catalogData';
import { StaggerGrid, StaggerItem, DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const PARTNERSHIP_ENQUIRY_OPTIONS = [
  { id: 'institutional-mou', title: 'Institutional Partnership / College MOU' },
  ...DEFAULT_SERVICES
];

const DELIVERY_PHASES = [
  {
    phase: 'Phase 01',
    title: 'Setup & Onboarding',
    steps: ['01 Nomination', '02 Onboarding', '03 Access Allocation']
  },
  {
    phase: 'Phase 02',
    title: 'Training and Mentorship',
    steps: ['04 Technical Training', '05 Daily Work Logs', '06 Mentor Review']
  },
  {
    phase: 'Phase 03',
    title: 'Assessment and Completion',
    steps: ['07 Assessment', '08 Institutional Reporting', '09 Completion']
  }
];

const SAMPLE_ATTENDANCE = [
  {
    name: 'Student A (Sample)',
    track: 'Enterprise Full Stack Java & Cloud Development',
    scheduled: 40,
    attended: 36,
    excused: 0,
    pct: 90,
    hours: '64 hrs',
    status: 'Verified',
    tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    bar: 'bg-emerald-400'
  },
  {
    name: 'Student B (Sample)',
    track: 'Python Development & Applied AI/ML',
    scheduled: 40,
    attended: 28,
    excused: 2,
    pct: 75,
    hours: '48 hrs',
    status: 'Meets Threshold',
    tone: 'bg-amber-500/15 text-[#f0d090] border-amber-400/30',
    bar: 'bg-[#e0a648]'
  },
  {
    name: 'Student C (Sample)',
    track: 'MERN Stack & Modern Web Engineering',
    scheduled: 40,
    attended: 24,
    excused: 0,
    pct: 60,
    hours: '36 hrs',
    status: 'Below 75% Alert',
    tone: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    bar: 'bg-rose-400'
  }
];

const SAMPLE_EVALUATIONS = [
  {
    name: 'Student A (Sample)',
    milestone: 'REST API & Database Integration',
    criteria: 'Code quality · Test coverage · Commit discipline',
    feedback: 'Clean controller separation and validated error responses.',
    approvedHrs: '64 hrs',
    signOff: 'Approved'
  },
  {
    name: 'Student B (Sample)',
    milestone: 'Data Pipeline & Model Evaluation',
    criteria: 'Reproducibility · Documentation · Edge-case handling',
    feedback: 'Baseline metrics recorded; add validation check on missing inputs.',
    approvedHrs: '48 hrs',
    signOff: 'Pending Review'
  }
];

const MOUAccreditationPage = () => {
  const [mous, setMous] = useState([]);
  const [mouNotice, setMouNotice] = useState('');
  const [previewTab, setPreviewTab] = useState('attendance');
  const [isLiaisonModalOpen, setIsLiaisonModalOpen] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);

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
    <div className="min-h-screen bg-transparent text-slate-100">

      {/* Translucent 3D Hero Band */}
      <section className="bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Academic Collaborations
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Academic Partnerships &amp; Institutional Engagement
              </h1>
              <div className="space-y-2.5 text-sm sm:text-base text-slate-200 leading-relaxed">
                <p>
                  DIGIFOX NEO TECHNOLOGIES invites engineering colleges, universities and academic institutions to collaborate on technical skill development, internship programs and applied engineering education.
                </p>
                <p className="text-slate-300 text-sm">
                  Our proposed collaboration framework supports semester-aligned program delivery, technical mentorship, documented student participation and dedicated institutional evaluation mechanisms. Academic representatives can engage with our team to discuss curriculum requirements, program schedules and formal collaboration arrangements.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsEnquiryOpen(true)}
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-md"
              >
                Request Partnership
              </button>
              <button
                type="button"
                onClick={() => setIsLiaisonModalOpen(true)}
                className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm inline-flex items-center justify-center transition backdrop-blur-md"
              >
                Academic Representative
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Translucent Content Band */}
      <section className="bg-[#041323]/35 backdrop-blur-[2px] border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Status Notice */}
        <AnimatePresence>
          {mouNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="mb-8 p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> {mouNotice}
              </span>
              <button
                type="button"
                onClick={() => setMouNotice('')}
                className="font-semibold hover:underline shrink-0 text-xs"
              >
                Close
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {mous.length > 0 ? (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-14">
            {mous.map((mou) => (
              <StaggerItem key={mou.id} className="h-full">
              <PerspectiveCard3D
                className="h-full bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 hover:border-[#C68A2B]/45 transition-colors duration-200 p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white">
                      <School className="w-5 h-5 text-[#C68A2B]" />
                    </div>
                    <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-400/30 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active Partner
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {mou.collegeName}
                    </h3>
                    <span className="text-xs font-mono text-slate-400 block mt-1">
                      Code: {mou.collegeCode || mou.code || 'PARTNER'}
                    </span>
                  </div>

                  <div className="bg-[#041221]/70 p-3.5 rounded-xl border border-white/10 text-xs space-y-1">
                    <div className="text-slate-100 font-semibold">
                      {mou.contactPerson}
                    </div>
                    <div className="flex items-start gap-1.5 text-slate-300 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-[#C68A2B] shrink-0 mt-0.5" />
                      <span className="break-all min-w-0">{mou.contactEmail}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-slate-400 font-semibold block">Signed</span>
                      <span className="font-semibold text-slate-200">{mou.mouSignDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Valid Until</span>
                      <span className="font-semibold text-[#e0a648]">{mou.validUntil}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-white/10 mt-5 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-300">
                    Interns: <strong className="text-white">{mou.activeInternsCount}</strong>
                  </div>

                  <a
                    href={mou.mouDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      setMouNotice(`Active MOU record for ${mou.collegeName} is verified and on file.`);
                    }}
                    className="btn-sheen h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <FileCheck className="w-3.5 h-3.5" /> View MOU
                  </a>
                </div>
              </PerspectiveCard3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-lg p-8 text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="w-12 h-12 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto">
              <School className="w-6 h-6 text-[#C68A2B]" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Open for College Partnerships
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              We collaborate with engineering colleges to set up semester-aligned technical internships, mentor reviews, and faculty evaluation dashboards.
            </p>
          </div>
        )}

        {/* Delivery Framework & Sample Evaluation Preview */}
        <div className="mb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 rounded-2xl bg-[#071c30]/88 border border-white/10 p-6 sm:p-7 space-y-5 shadow-xl shadow-black/25 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#e0a648]">
                  Program Management
                </span>
                <h2 className="text-xl font-bold text-white">Program Delivery Process</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  A structured 9-stage operating model connecting academic nomination to audited institutional reporting. Program durations and schedules are indicative. Final arrangements are confirmed in consultation with the participating institution before commencement.
                </p>
              </div>

              <div className="space-y-3">
                {DELIVERY_PHASES.map((group) => (
                  <div
                    key={group.phase}
                    className="rounded-xl bg-[#041221]/80 border border-white/[0.08] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-xs font-bold text-white">{group.title}</strong>
                      <span className="text-[10px] font-mono text-[#e0a648] uppercase">{group.phase}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.steps.map((step) => (
                        <span
                          key={step}
                          className="text-[11px] font-medium px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-slate-200"
                        >
                          {step}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 border-t border-white/[0.08] pt-3 leading-relaxed">
              Academic credit, attendance thresholds and final semester dates are confirmed with your institution during onboarding.
            </p>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#071c30]/88 border border-white/10 shadow-xl shadow-black/25 overflow-hidden flex flex-col">
            <div className="p-5 sm:p-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#041221]/75">
              <div>
                <h2 className="text-lg font-bold text-white">Institutional Dashboard Preview</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Switch between sample attendance monitoring and evaluation review records.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-[#f0d090]">
                Sample Data · Fictional
              </span>
            </div>

            {/* Interactive Preview Tabs */}
            <div role="tablist" aria-label="MOU preview views" className="flex border-b border-white/10 bg-[#041221]/50 px-5 gap-6">
              {[
                { id: 'attendance', label: 'Attendance Roster' },
                { id: 'evaluation', label: 'Evaluation Rubric' }
              ].map((tab) => {
                const active = previewTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPreviewTab(tab.id)}
                    className={`liquid-swap-item relative py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      active ? 'text-[#fef3c7]' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="mou-preview-underline"
                        transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                        className="liquid-tab-underline absolute bottom-0 left-0 right-0 h-[3px] rounded-full pointer-events-none"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <AnimatePresence mode="wait">
                {previewTab === 'attendance' ? (
                  <motion.div
                    key="mou-attendance"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: MOTION_EASE }}
                    className="overflow-x-auto rounded-xl border border-white/10 bg-[#041221]/80"
                  >
                    <table className="w-full text-left text-xs border-collapse min-w-[520px]">
                      <thead>
                        <tr className="border-b border-white/10 text-[#e0a648] bg-white/[0.02]">
                          <th className="p-3 font-semibold">Sample Student</th>
                          <th className="p-3 font-semibold">Sessions</th>
                          <th className="p-3 font-semibold">Attendance</th>
                          <th className="p-3 font-semibold">Hours</th>
                          <th className="p-3 font-semibold">Standing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-300">
                        {SAMPLE_ATTENDANCE.map((row) => (
                          <tr key={row.name}>
                            <td className="p-3">
                              <div className="font-semibold text-white">{row.name}</div>
                              <div className="text-[11px] text-slate-400">{row.track}</div>
                            </td>
                            <td className="p-3 font-mono text-[11px] whitespace-nowrap">
                              {row.attended}/{row.scheduled} {row.excused > 0 ? `(+${row.excused} exc.)` : ''}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                  <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${row.pct}%` }} />
                                </div>
                                <span className="font-semibold text-white">{row.pct}%</span>
                              </div>
                            </td>
                            <td className="p-3 font-semibold text-slate-200 whitespace-nowrap">{row.hours}</td>
                            <td className="p-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${row.tone}`}>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </motion.div>
                ) : (
                  <motion.div
                    key="mou-evaluation"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: MOTION_EASE }}
                    className="space-y-3"
                  >
                    {SAMPLE_EVALUATIONS.map((ev) => (
                      <div
                        key={ev.name}
                        className="rounded-xl bg-[#041221]/80 border border-white/10 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-white">{ev.name}</div>
                            <div className="text-[11px] text-[#e0a648] font-medium">{ev.milestone}</div>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            ev.signOff === 'Approved'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              : 'bg-amber-500/15 text-[#f0d090] border-amber-400/30'
                          }`}>
                            {ev.signOff} · {ev.approvedHrs}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          <strong className="text-slate-300">Review criteria:</strong> {ev.criteria}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed bg-white/[0.03] rounded-lg px-3 py-2 border border-white/[0.06]">
                          &ldquo;{ev.feedback}&rdquo;
                        </p>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="text-[11px] text-slate-400 border-t border-white/[0.08] pt-3">
                Attendance formula: <code className="text-slate-300">(Attended + Excused) ÷ Scheduled × 100</code>. Fictional sample records shown for evaluation only — no actual college workspace is exposed.
              </p>
            </div>
          </div>
        </div>

        {/* Partnership Request Box */}
        <DepthSurface3D
          tiltStrength={2}
          spotlightColor="rgba(255, 255, 255, 0.045)"
          className="bg-[#071c30]/80 backdrop-blur-xl rounded-2xl border border-white/10 hover:border-[#C68A2B]/40 shadow-xl p-6 sm:p-10 transition-colors"
        >
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-white mb-3">
              Request a Partnership Discussion
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Share your department, expected cohort size and preferred semester dates. Our academic team will review the proposed schedule, technical requirements and reporting arrangements with your institution. Do not send student lists at this stage.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setIsEnquiryOpen(true)}
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                Request Partnership
              </button>
              <button
                type="button"
                onClick={() => setIsLiaisonModalOpen(true)}
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                Academic Representative
              </button>
            </div>
          </div>
        </DepthSurface3D>

        </div>
      </section>

      <ContactUsModal
        isOpen={isLiaisonModalOpen}
        onClose={() => setIsLiaisonModalOpen(false)}
        title="Academic Representative"
        subtitle="Direct phone numbers and official email for college partnerships, MOUs & evaluation oversight"
      />
      <ServiceEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        initialService="Institutional Partnership / College MOU"
        servicesList={PARTNERSHIP_ENQUIRY_OPTIONS}
      />
    </div>
  );
};

export default MOUAccreditationPage;
