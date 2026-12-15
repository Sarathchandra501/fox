import React from 'react';

/**
 * Accessible dark-navy skeleton loading shell for route transitions,
 * lazy-loaded role dashboards, and auth session checks.
 */
const PageSkeleton = ({ variant = 'workspace' }) => {
  if (variant === 'public') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading page"
        className="min-h-screen bg-transparent py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto space-y-10 motion-safe:animate-pulse">
          {/* Hero Split Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="h-6 w-44 rounded-full bg-[#071c30] border border-white/10" />
              <div className="h-10 sm:h-12 w-5/6 rounded-xl bg-[#071c30] border border-white/10" />
              <div className="h-10 sm:h-12 w-3/5 rounded-xl bg-[#071c30] border border-white/10" />
              <div className="h-4 w-4/5 rounded bg-white/10" />
              <div className="h-4 w-2/3 rounded bg-white/10" />
              <div className="flex flex-wrap gap-3 pt-2">
                <div className="h-11 w-36 rounded-xl bg-[#C68A2B]/30 border border-[#C68A2B]/40" />
                <div className="h-11 w-36 rounded-xl bg-[#071c30] border border-white/10" />
              </div>
            </div>
            <div className="lg:col-span-5 space-y-4">
              <div className="h-[260px] sm:h-[320px] rounded-2xl bg-[#071c30]/80 border border-white/10" />
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-10 rounded-lg bg-[#071c30] border border-white/10" />
                ))}
              </div>
            </div>
          </div>

          {/* Card Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl bg-[#071c30]/80 border border-white/10 p-5 space-y-3"
              >
                <div className="h-5 w-1/3 rounded bg-[#C68A2B]/25" />
                <div className="h-4 w-5/6 rounded bg-white/10" />
                <div className="h-4 w-2/3 rounded bg-white/10" />
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">Loading page content...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading workspace"
      className="min-h-screen bg-transparent py-8 sm:py-10 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-6 motion-safe:animate-pulse">
        {/* Top Portal Header Banner Skeleton */}
        <div className="rounded-2xl bg-[#071c30]/85 border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-3 flex-1">
            <div className="h-5 w-40 rounded-full bg-[#C68A2B]/25" />
            <div className="h-8 w-64 sm:w-80 rounded-lg bg-white/10" />
            <div className="h-4 w-52 rounded bg-white/10" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-28 rounded-xl bg-white/10" />
            <div className="h-10 w-28 rounded-xl bg-[#C68A2B]/30" />
          </div>
        </div>

        {/* Navigation Tabs Skeleton */}
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-10 w-28 rounded-xl bg-[#071c30]/80 border border-white/10"
            />
          ))}
        </div>

        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-[#071c30]/80 border border-white/10 p-5 space-y-3"
            >
              <div className="h-3.5 w-24 rounded bg-white/10" />
              <div className="h-7 w-16 rounded bg-[#C68A2B]/30" />
              <div className="h-3 w-32 rounded bg-white/10" />
            </div>
          ))}
        </div>

        {/* Table / Content Panel Skeleton */}
        <div className="rounded-2xl bg-[#071c30]/80 border border-white/10 overflow-hidden">
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div className="h-5 w-48 rounded bg-white/10" />
            <div className="h-8 w-28 rounded-lg bg-white/10" />
          </div>
          <div className="p-5 space-y-3.5">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-12 rounded-xl bg-[#041221]/70 border border-white/[0.06] px-4 flex items-center justify-between gap-4"
              >
                <div className="h-3.5 w-1/3 rounded bg-white/10" />
                <div className="h-3.5 w-1/4 rounded bg-white/10" />
                <div className="h-6 w-20 rounded-md bg-[#C68A2B]/25" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading workspace...</span>
    </div>
  );
};

export default PageSkeleton;
