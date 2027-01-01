import React, { useState, useEffect } from 'react';
import { Lock, FileCheck2, GitCommit, CalendarClock, Shield, FileSpreadsheet } from 'lucide-react';

const PREVIEW_META = {
  student: {
    route: 'Illustrative Student View',
    headerLabel: 'Student Learning Workspace',
    pill: '86.4% Sample Attendance'
  },
  teacher: {
    route: 'Illustrative Teacher View',
    headerLabel: 'Faculty & Cohort Console',
    pill: 'Sample Batch A'
  },
  evaluator: {
    route: 'Illustrative Evaluator View',
    headerLabel: 'College Evaluator Desk',
    pill: 'College Scoped'
  },
  admin: {
    route: 'Illustrative Admin View',
    headerLabel: 'Corporate Admin Console',
    pill: 'Sample Audit'
  }
};

const ATTENDANCE_STATUSES = ['Present', 'Late', 'Absent', 'Excused'];

const STATUS_BADGE_CLASSES = {
  Present: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  Late: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  Absent: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  Excused: 'bg-sky-500/20 text-sky-300 border-sky-400/40'
};

const PortalPreviewMockup = ({ roleId = 'student' }) => {
  const meta = PREVIEW_META[roleId] || PREVIEW_META.student;
  const [studentView, setStudentView] = useState('log');
  const [teacherAttendance, setTeacherAttendance] = useState('Present');
  const [teacherModule, setTeacherModule] = useState('exam');
  const [evaluatorView, setEvaluatorView] = useState('roster');
  const [adminView, setAdminView] = useState('security');

  useEffect(() => {
    setStudentView('log');
    setTeacherAttendance('Present');
    setTeacherModule('exam');
    setEvaluatorView('roster');
    setAdminView('security');
  }, [roleId]);

  const dynamicPill =
    roleId === 'teacher' && teacherAttendance === 'Absent'
      ? 'Alert <75% Ready'
      : meta.pill;

  return (
    <div
      role="region"
      aria-label={`${meta.headerLabel} interactive preview`}
      className="relative rounded-xl border border-white/15 bg-[#041221]/95 overflow-hidden shadow-lg shadow-black/40"
    >
      {/* Window Chrome */}
      <div className="px-3.5 py-2.5 bg-[#06182b] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-slate-600" />
            <span className="w-2 h-2 rounded-full bg-slate-600" />
            <span className="w-2 h-2 rounded-full bg-[#C68A2B]" />
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-300 truncate">
            <Lock className="w-3 h-3 text-[#e0a648] shrink-0" aria-hidden="true" />
            {meta.route}
          </span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/30 shrink-0">
          {dynamicPill}
        </span>
      </div>

      {/* Role-Specific Interactive Workspace Preview */}
      <div className="p-3.5 sm:p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="font-semibold text-slate-200">{meta.headerLabel}</span>
          <span className="text-[#e0a648]/90">Interactive Preview</span>
        </div>

        {roleId === 'student' && (
          <>
            <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">Enterprise Full Stack Java &amp; Cloud</span>
                <span className="text-[11px] font-mono text-emerald-400">78% Complete</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-[78%] rounded-full bg-[#C68A2B]" />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={studentView === 'log'}
                onClick={() => setStudentView('log')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  studentView === 'log'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                Daily Git Log
              </button>
              <button
                type="button"
                aria-pressed={studentView === 'cert'}
                onClick={() => setStudentView('cert')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  studentView === 'cert'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                PDF Certificate
              </button>
            </div>

            {studentView === 'log' ? (
              <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GitCommit className="w-4 h-4 text-[#38bdf8] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">Build sign-in and access controls (Example)</div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">sample commit · 4.5 hrs (illustrative)</div>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shrink-0">
                  APPROVED
                </span>
              </div>
            ) : (
              <div className="rounded-lg bg-[#06182b] border border-[#C68A2B]/35 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCheck2 className="w-4 h-4 text-[#e0a648] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">Verifiable PDF Certificate</div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">DFX-2026-0104 · SHA-256</div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shrink-0">
                  VERIFIED
                </span>
              </div>
            )}
          </>
        )}

        {roleId === 'teacher' && (
          <>
            <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">Attendance Ledger (Click to Test)</span>
                <span className="text-[10px] text-amber-300">Auto-alert &lt;75%</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                <span className="text-[11px] text-slate-200 font-mono">1BM22CS014 · Ananya R.</span>
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Sample attendance status selector">
                  {ATTENDANCE_STATUSES.map((status) => {
                    const active = teacherAttendance === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTeacherAttendance(status)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                          active
                            ? STATUS_BADGE_CLASSES[status]
                            : 'bg-white/5 text-slate-400 border-transparent hover:border-white/20 hover:text-slate-200'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={teacherModule === 'exam'}
                onClick={() => setTeacherModule('exam')}
                className={`text-left rounded-lg border p-3 space-y-1 transition ${
                  teacherModule === 'exam'
                    ? 'bg-[#071c30] border-[#C68A2B]/60'
                    : 'bg-[#071c30]/60 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[#e0a648] font-semibold">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Exam Scheduled</span>
                </div>
                <div className="text-[11px] text-slate-300">Mid-Cohort Practical · 10:00 AM</div>
              </button>
              <button
                type="button"
                aria-pressed={teacherModule === 'notes'}
                onClick={() => setTeacherModule('notes')}
                className={`text-left rounded-lg border p-3 space-y-1 transition ${
                  teacherModule === 'notes'
                    ? 'bg-[#071c30] border-[#38bdf8]/60'
                    : 'bg-[#071c30]/60 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="font-semibold text-[#38bdf8]">Syllabus &amp; Notes</div>
                <div className="text-[11px] text-slate-300 truncate">Week4_Design.pdf (Sanitized)</div>
              </button>
            </div>
          </>
        )}

        {roleId === 'evaluator' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={evaluatorView === 'roster'}
                onClick={() => setEvaluatorView('roster')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  evaluatorView === 'roster'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                .xlsx Roster Sync
              </button>
              <button
                type="button"
                aria-pressed={evaluatorView === 'audit'}
                onClick={() => setEvaluatorView('audit')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  evaluatorView === 'audit'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                Student Credit Audit
              </button>
            </div>

            {evaluatorView === 'roster' ? (
              <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">Cohort Roster (.xlsx Import)</div>
                    <div className="text-[11px] text-slate-400 truncate">Roster imported · 42 sample students</div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shrink-0">
                  Synced
                </span>
              </div>
            ) : (
              <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-100">Student Credit Audit</span>
                  <span className="text-[#e0a648] font-mono">88.0% Present</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1 border-t border-white/10">
                  <span>Approved Logs: 14 / 16</span>
                  <span className="text-emerald-300 font-semibold">Satisfactory</span>
                </div>
              </div>
            )}
          </>
        )}

        {roleId === 'admin' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={adminView === 'security'}
                onClick={() => setAdminView('security')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  adminView === 'security'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                Session &amp; RBAC
              </button>
              <button
                type="button"
                aria-pressed={adminView === 'audit'}
                onClick={() => setAdminView('audit')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition border ${
                  adminView === 'audit'
                    ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]'
                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                Audit &amp; Storage
              </button>
            </div>

            {adminView === 'security' ? (
              <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Shield className="w-4 h-4 text-[#e0a648] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">Role &amp; Session Governance</div>
                    <div className="text-[11px] text-slate-400 truncate">HttpOnly JWT · CSRF · Trusted Devices</div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 shrink-0">
                  Protected
                </span>
              </div>
            ) : (
              <div className="rounded-lg bg-[#071c30] border border-white/10 p-3 space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center justify-between text-slate-300">
                  <span>CERTIFICATE_ISSUED</span>
                  <span className="text-emerald-400">DFX-2026-0104</span>
                </div>
                <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-white/10">
                  <span>SQLITE_WAL + STORAGE</span>
                  <span className="text-slate-200">READY</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PortalPreviewMockup;
