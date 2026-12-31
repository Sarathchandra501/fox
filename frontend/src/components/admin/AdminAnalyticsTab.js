import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, RefreshCw, AlertCircle, ShieldCheck, Download } from 'lucide-react';
import api from '../../services/api';

const fmtPct = (value) => (value === null || value === undefined ? 'Unavailable' : `${value}%`);

const AdminAnalyticsTab = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Value'],
      ['Generated At', report.generatedAt || ''],
      ['Active Students', report.operationalKpis?.activeStudents ?? ''],
      ['Active Institutions', report.operationalKpis?.activeInstitutions ?? ''],
      ['Pending Evaluations', report.operationalKpis?.pendingEvaluations ?? ''],
      ['Attendance Exceptions (<75%)', report.operationalKpis?.attendanceExceptions ?? ''],
      ['Pending Grievances', report.operationalKpis?.pendingGrievances ?? ''],
      ['Failed Notifications', report.operationalKpis?.failedNotifications ?? ''],
      ['Pending Certificates', report.operationalKpis?.pendingCertificates ?? ''],
      ['Open Business Inquiries', report.operationalKpis?.openInquiries ?? ''],
      ['Total Service Enquiries', report.serviceInterest?.totalEnquiries ?? ''],
      ['Total Student Accounts', report.studentApplications?.totalStudents ?? ''],
      ['Verified Student Accounts', report.studentApplications?.verifiedStudents ?? ''],
      ['Confirmed Enrollments', report.learningOutcomes?.confirmedEnrolments ?? ''],
      ['Certificates Issued', report.learningOutcomes?.certificatesIssued ?? ''],
      ['Audit Events (7d)', report.reliability?.auditEvents7d ?? ''],
      ['Failed/Blocked Events (7d)', report.reliability?.failedOrBlockedEvents7d ?? '']
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digifox-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/analytics/summary');
      setReport(res.data?.data || null);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Unable to load admin analytics summary right now. Please try again.'
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a5d14]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin-Only Reporting · Aggregated Server Records</span>
          </div>
          <h2 className="text-xl font-bold text-[#0a3d62] flex items-center gap-2 mt-1">
            <BarChart3 className="w-5 h-5 text-[#C68A2B]" />
            <span>Analytics &amp; Business Reporting</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {report?.window || 'Non-personal operational counts computed directly from committed server records.'}
            {report?.generatedAt ? ` · Updated ${new Date(report.generatedAt).toLocaleString('en-IN')}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!report}
            className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0a3d62] text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={loadReport}
            disabled={loading}
            className="h-9 px-3.5 rounded-lg bg-[#0a3d62] hover:bg-[#08304d] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !report && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      )}

      {report && (
        <>
          {report.operationalKpis && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Active Students', value: report.operationalKpis.activeStudents, sub: 'Participation' },
                { label: 'Active Institutions', value: report.operationalKpis.activeInstitutions, sub: 'Partnerships' },
                { label: 'Pending Evaluations', value: report.operationalKpis.pendingEvaluations, sub: 'Academic queue' },
                { label: 'Attendance Exceptions', value: report.operationalKpis.attendanceExceptions, sub: 'Below 75%' },
                { label: 'Pending Grievances', value: report.operationalKpis.pendingGrievances, sub: 'Support SLA' },
                { label: 'Failed Notifications', value: report.operationalKpis.failedNotifications, sub: 'Email delivery' },
                { label: 'Pending Certificates', value: report.operationalKpis.pendingCertificates, sub: 'Eligible ≥75%' },
                { label: 'Open Inquiries', value: report.operationalKpis.openInquiries, sub: 'New / review' }
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{kpi.label}</div>
                  <div className="text-2xl font-extrabold text-[#0a3d62] mt-1">{kpi.value}</div>
                  <div className="text-[11px] text-slate-500">{kpi.sub}</div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Service Enquiries</div>
              <div className="text-3xl font-extrabold text-[#0a3d62] mt-1">{report.serviceInterest.totalEnquiries}</div>
              <div className="text-xs text-slate-600 mt-1">
                Unanswered: <strong>{report.serviceInterest.unansweredCount}</strong> · Won: <strong>{fmtPct(report.serviceInterest.wonRatePct)}</strong>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Student Accounts</div>
              <div className="text-3xl font-extrabold text-[#0a3d62] mt-1">{report.studentApplications.totalStudents}</div>
              <div className="text-xs text-slate-600 mt-1">
                Verified: <strong>{report.studentApplications.verifiedStudents}</strong> ({fmtPct(report.studentApplications.verificationRatePct)})
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Enrollments &amp; Attendance</div>
              <div className="text-3xl font-extrabold text-[#0a3d62] mt-1">{report.learningOutcomes.confirmedEnrolments}</div>
              <div className="text-xs text-slate-600 mt-1">
                Attendance: <strong>{report.learningOutcomes.attendancePresent}/{report.learningOutcomes.attendanceRecorded}</strong> ({fmtPct(report.learningOutcomes.attendanceRatePct)})
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Audit Events (7d)</div>
              <div className="text-3xl font-extrabold text-[#0a3d62] mt-1">{report.reliability.auditEvents7d}</div>
              <div className="text-xs text-slate-600 mt-1">
                Failed / Blocked: <strong>{report.reliability.failedOrBlockedEvents7d}</strong> ({fmtPct(report.reliability.failureRatePct)})
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-[#0a3d62]">Enquiries by Service</h3>
              {Object.keys(report.serviceInterest.byService || {}).length > 0 ? (
                <div className="divide-y divide-slate-100 text-xs">
                  {Object.entries(report.serviceInterest.byService).map(([service, count]) => (
                    <div key={service} className="py-2 flex items-center justify-between gap-3">
                      <span className="text-slate-700 font-medium">{service}</span>
                      <span className="font-bold text-[#0a3d62]">{count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No service enquiries recorded yet.</p>
              )}

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap gap-3">
                <span>Email Sent: <strong>{report.serviceInterest.emailDelivery.SENT}</strong></span>
                <span>Failed: <strong>{report.serviceInterest.emailDelivery.FAILED}</strong></span>
                <span>Pending: <strong>{report.serviceInterest.emailDelivery.PENDING}</strong></span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-[#0a3d62]">Recruitment &amp; Outcomes</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <span className="text-slate-500 block">Open Roles</span>
                  <strong className="text-lg text-[#0a3d62]">{report.recruitment.openRoles}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <span className="text-slate-500 block">Closed Roles</span>
                  <strong className="text-lg text-slate-700">{report.recruitment.closedRoles}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <span className="text-slate-500 block">Total Applications</span>
                  <strong className="text-lg text-[#0a3d62]">{report.recruitment.totalApplications}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <span className="text-slate-500 block">Certificates Issued</span>
                  <strong className="text-lg text-emerald-700">{report.learningOutcomes.certificatesIssued}</strong>
                </div>
              </div>
              {Object.keys(report.recruitment.byStage || {}).length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                  {Object.entries(report.recruitment.byStage).map(([stage, count]) => (
                    <span key={stage} className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                      {stage}: <strong>{count}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsTab;
