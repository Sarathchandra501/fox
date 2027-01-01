import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  MapPin,
  Clock,
  Users,
  Calendar,
  IndianRupee,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Laptop,
  FileText
} from 'lucide-react';
import api from '../../services/api';
import { formatDateIN } from '../../utils/formatters';

const WORK_MODE_LABELS = {
  ON_SITE: 'On-Site',
  REMOTE: 'Remote',
  HYBRID: 'Hybrid'
};

function formatDeadline(value) {
  const formatted = formatDateIN(value);
  return formatted === '—' ? formatted : `${formatted} (IST)`;
}

const CareersPage = () => {
  const [openings, setOpenings] = useState([]);
  const [closedOpenings, setClosedOpenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  const fetchCareers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.get('/careers');
      const data = res?.data?.data || {};
      setOpenings(Array.isArray(data.openings) ? data.openings : []);
      setClosedOpenings(Array.isArray(data.closedOpenings) ? data.closedOpenings : []);
    } catch (err) {
      setLoadError(
        err?.response?.data?.message ||
          'We could not load current openings right now. Please try again in a moment.'
      );
      setOpenings([]);
      setClosedOpenings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCareers();
  }, [fetchCareers]);

  const filteredOpenings = useMemo(() => {
    if (filterType === 'ALL') return openings;
    return openings.filter((item) => item.type === filterType);
  }, [openings, filterType]);

  const filteredClosed = useMemo(() => {
    if (filterType === 'ALL') return closedOpenings;
    return closedOpenings.filter((item) => item.type === filterType);
  }, [closedOpenings, filterType]);

  return (
    <div className="min-h-screen py-7 sm:py-9 px-4 sm:px-6 lg:px-8 text-slate-100">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Compact Header Banner */}
        <section className="rounded-2xl bg-[#071c30]/80 border border-white/10 p-5 sm:p-6 backdrop-blur-md shadow-xl shadow-slate-950/35">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] text-[10px] font-bold uppercase tracking-wider">
                <Briefcase className="w-3 h-3" />
                <span>Careers &amp; Internships</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Careers at <span className="text-[#e0a648]">DIGIFOX NEO</span>
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                Explore open job roles and internship opportunities. Review eligibility, stipend,
                work mode, and deadlines — applications auto-close after each deadline.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/careers/apply"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-md shadow-[#C68A2B]/20 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Apply for a Position</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {!loadError && (
                <button
                  type="button"
                  onClick={fetchCareers}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold text-xs transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Row */}
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter career openings">
              {[
                { id: 'ALL', label: !loading && !loadError ? `All (${openings.length})` : 'All' },
                {
                  id: 'INTERNSHIP',
                  label: !loading && !loadError
                    ? `Internships (${openings.filter((o) => o.type === 'INTERNSHIP').length})`
                    : 'Internships'
                },
                {
                  id: 'JOB',
                  label: !loading && !loadError
                    ? `Jobs (${openings.filter((o) => o.type === 'JOB').length})`
                    : 'Jobs'
                }
              ].map((tab) => {
                const active = filterType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterType(tab.id)}
                    className={`liquid-swap-item relative px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-colors ${
                      active
                        ? 'border-transparent text-[#fef3c7]'
                        : 'bg-[#041221]/70 border-white/15 text-slate-300 hover:border-[#38bdf8]/45 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="careers-filter-pill"
                        transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                        className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-400">
              {loading ? (
                <span>Loading roles...</span>
              ) : loadError ? null : (
                <>
                  Showing <strong className="text-white">{filteredOpenings.length}</strong> open{' '}
                  {filteredOpenings.length === 1 ? 'role' : 'roles'}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="rounded-xl bg-[#071c30]/60 border border-white/10 p-4 animate-pulse space-y-3"
              >
                <div className="h-4 w-24 bg-white/10 rounded" />
                <div className="h-5 w-3/4 bg-white/10 rounded" />
                <div className="h-12 w-full bg-white/5 rounded" />
                <div className="h-8 w-28 bg-white/10 rounded-lg" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && loadError && (
          <div className="rounded-xl bg-red-500/10 border border-red-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-bold text-red-200">Openings Temporarily Unavailable</h2>
                <p className="text-[11px] text-red-100/80 mt-0.5">We couldn&apos;t retrieve current openings. Please try again shortly.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchCareers}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-[11px] font-bold text-red-100"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !loadError && filteredOpenings.length === 0 && (
          <div className="rounded-xl bg-[#071c30]/75 border border-white/10 p-8 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-[#e0a648]/80 mx-auto" />
            <h2 className="text-base font-bold text-white">No Current Openings</h2>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              We have no open positions at this time. New opportunities will appear here.
            </p>
            <div className="pt-1">
              <Link
                to="/careers/apply"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs uppercase tracking-wider"
              >
                <span>Apply for a Position</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Active Openings Grid (compact) */}
        {!loading && !loadError && filteredOpenings.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Open positions">
            {filteredOpenings.map((job) => (
              <article
                key={job.id}
                className="rounded-xl bg-[#071c30]/80 border border-white/10 hover:border-[#C68A2B]/50 transition-colors p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-lg shadow-slate-950/25 backdrop-blur-md"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          job.type === 'INTERNSHIP'
                            ? 'bg-sky-500/15 text-sky-200 border-sky-400/35'
                            : 'bg-purple-500/15 text-purple-200 border-purple-400/35'
                        }`}
                      >
                        {job.type === 'INTERNSHIP' ? 'Internship' : 'Job'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-emerald-500/15 text-emerald-300 border-emerald-400/35">
                        Open
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {job.department || 'Engineering'}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-heading text-base font-bold text-white leading-snug">
                      {job.title}
                    </h2>
                    {job.description && (
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed line-clamp-3">
                        {job.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#041221]/75 border border-white/10 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <Laptop className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span className="truncate">{WORK_MODE_LABELS[job.workMode] || job.workMode}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span className="truncate">{job.location || 'Remote'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <Clock className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span className="truncate">{job.duration || '—'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <IndianRupee className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span className="truncate">{job.stipend || 'Negotiable'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <Users className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span>{job.positions} {job.positions === 1 ? 'position' : 'positions'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-200 truncate">
                      <Calendar className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
                      <span>By {formatDeadline(job.deadline)}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-300 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                    <span className="text-[#e0a648] font-bold uppercase tracking-wider text-[10px] mr-1.5">
                      Eligibility:
                    </span>
                    {job.eligibility}
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">
                    Closes {formatDeadline(job.deadline)}, 11:59 PM IST
                  </span>
                  <Link
                    to={`/careers/apply?openingId=${job.id}&type=${encodeURIComponent(job.type || 'INTERNSHIP')}`}
                    className="inline-flex items-center gap-1.5 h-10 sm:h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap"
                  >
                    <span>Apply Now</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Recently Auto-Closed Openings */}
        {!loading && !loadError && filteredClosed.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm font-bold text-slate-300 uppercase tracking-wider">
              Recently Closed Openings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredClosed.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl bg-[#041221]/65 border border-white/10 p-3.5 space-y-1.5 opacity-80"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {job.type === 'INTERNSHIP' ? 'Internship' : 'Job'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-slate-500/20 text-slate-300 border border-slate-400/30">
                      Closed (Deadline Passed)
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-xs">{job.title}</h3>
                  <p className="text-[11px] text-slate-400">
                    {WORK_MODE_LABELS[job.workMode] || job.workMode} • Closed {formatDeadline(job.deadline)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default CareersPage;
