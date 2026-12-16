import React, { useState } from 'react';
import { hyphenateCode } from '../../utils/formatters';
import {
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  ChevronDown,
  Building2,
  Hash,
  Mail
} from 'lucide-react';

const RoleProfileBanner = ({
  user,
  roleCode,
  roleTitle,
  department,
  responsibilities = [],
  permissions = [],
  accentClass = 'bg-[#0a3d62]',
  extraAction = null,
  defaultExpanded = true
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const displayTitle = user?.roleTitle || roleTitle;
  const displayDept = user?.department || department;
  const displayResponsibilities =
    (user?.responsibilities && user.responsibilities.length > 0)
      ? user.responsibilities
      : responsibilities;
  const displayPermissions =
    (user?.permissions && user.permissions.length > 0)
      ? user.permissions
      : permissions;

  return (
    <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg overflow-hidden print:hidden">
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-start gap-3.5 min-w-0 max-w-full">
          <div className={`w-11 h-11 rounded-xl ${accentClass} border border-white/15 text-[#C68A2B] flex items-center justify-center shrink-0 shadow-sm`}>
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-white uppercase tracking-wider">
                {displayTitle}
              </span>
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-slate-200">
                {hyphenateCode(user?.role || roleCode)}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 uppercase">
                {hyphenateCode(user?.status || 'ACTIVE')}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
              <span className="inline-flex items-baseline gap-1.5 min-w-0 max-w-full">
                <Mail className="w-3 h-3 text-[#C68A2B] shrink-0 self-center" />
                <span className="break-anywhere min-w-0">{user?.email || 'Authenticated Member'}</span>
              </span>
              {user?.organizationOrCollege && (
                <span className="inline-flex items-baseline gap-1.5 min-w-0 max-w-full">
                  <Building2 className="w-3 h-3 text-slate-400 shrink-0 self-center" />
                  <span className="break-anywhere min-w-0">{user.organizationOrCollege}</span>
                </span>
              )}
              {user?.enrollmentNumber && (
                <span className="inline-flex items-baseline gap-1.5 font-mono min-w-0 max-w-full">
                  <Hash className="w-3 h-3 text-[#C68A2B] shrink-0 self-center" />
                  <span className="break-anywhere min-w-0">{user.enrollmentNumber}</span>
                </span>
              )}
              <span className="text-slate-400">• {displayDept}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {extraAction}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            Role Charter & Authorizations
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-5 sm:p-6 bg-[#041221]/60 grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#e0a648]">
              Role Responsibilities & Operational Mandate
            </div>
            <ul className="space-y-1.5">
              {displayResponsibilities.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-slate-300">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 space-y-2.5 lg:border-l lg:border-white/10 lg:pl-6">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#C68A2B]" /> Granted System Authorizations
            </div>
            <div className="flex flex-wrap gap-1.5">
              {displayPermissions.map((perm) => (
                <span
                  key={perm}
                  className="px-2 py-1 rounded bg-[#071c30]/90 border border-white/10 font-mono text-[10px] font-bold text-slate-200 shadow-sm max-w-full break-all"
                >
                  {hyphenateCode(perm)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleProfileBanner;
