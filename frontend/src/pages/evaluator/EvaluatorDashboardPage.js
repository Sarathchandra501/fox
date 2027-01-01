import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Printer,
  Search,
  CheckCircle2,
  GitBranch,
  FileText,
  Edit3,
  Trash2,
  School,
  GitCommit,
  X,
  CalendarCheck,
  AlertTriangle,
  Upload,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import PageSkeleton from '../../components/common/PageSkeleton';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DashboardToast from '../../components/common/DashboardToast';
import { hyphenateCode, validateSafeDocumentFile } from '../../utils/formatters';

const EvaluatorDashboardPage = () => {
  const { user, setFeatureLock } = useAuth();
  const [activeTab, setActiveTab] = useState('roster');
  const [auditData, setAuditData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [mous, setMous] = useState([]);
  const [remarksList, setRemarksList] = useState([]);
  const [attendanceData, setAttendanceData] = useState({
    assignedCollege: 'All Partner Colleges',
    summary: {
      totalStudents: 0,
      totalSessions: 0,
      presentCount: 0,
      lateCount: 0,
      excusedCount: 0,
      absentCount: 0,
      averageAttendancePercentage: 100,
      compliantCount: 0,
      belowThresholdCount: 0
    },
    students: [],
    records: [],
    alerts: []
  });
  const [attendanceFilters, setAttendanceFilters] = useState({
    search: '',
    courseId: 'ALL',
    compliance: 'ALL',
    date: ''
  });
  const [searchFilter, setSearchFilter] = useState('');

  // College Student Excel Import state
  const [excelFile, setExcelFile] = useState(null);
  const [excelInputKey, setExcelInputKey] = useState(0);
  const [importDefaultCourseId, setImportDefaultCourseId] = useState('');
  const [importSendEmail, setImportSendEmail] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [excelUploadProgress, setExcelUploadProgress] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [importResult, setImportResult] = useState(null);

  // Drill-down dossier + Remark CRUD state
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [remarkForm, setRemarkForm] = useState({
    recommendation: 'SATISFACTORY_CREDIT_ELIGIBLE',
    remarkText: ''
  });
  const [editingRemarkId, setEditingRemarkId] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    setFeatureLock(selectedDossier ? 'Student Audit Dossier' : null);
    return () => setFeatureLock(null);
  }, [selectedDossier, setFeatureLock]);

  const loadEvaluatorData = useCallback(async () => {
    const attParams = new URLSearchParams();
    if (attendanceFilters.courseId !== 'ALL') attParams.set('courseId', attendanceFilters.courseId);
    if (attendanceFilters.compliance !== 'ALL') attParams.set('compliance', attendanceFilters.compliance);
    if (attendanceFilters.date) attParams.set('date', attendanceFilters.date);
    if (attendanceFilters.search.trim()) attParams.set('search', attendanceFilters.search.trim());

    const [sumRes, catRes, mouRes, remRes, attRes] = await Promise.allSettled([
      api.get('/evaluator/summary'),
      api.get('/internships/catalog'),
      api.get('/partnerships/mous'),
      api.get('/evaluator/remarks'),
      api.get(`/evaluator/attendance${attParams.toString() ? `?${attParams.toString()}` : ''}`)
    ]);

    if (sumRes.status === 'fulfilled') {
      setAuditData(sumRes.value.data.data);
    } else {
      setAuditData({
        assignedCollege: 'All Partner Colleges',
        totalRegisteredStudents: 0,
        activeInternshipsCount: 0,
        totalCompletedInternships: 0,
        overallCompletionRate: 0,
        verifiedCertificatesIssued: 0,
        totalInstitutionalMous: 0,
        pendingGrievances: 0,
        recentAudits: []
      });
    }
    if (catRes.status === 'fulfilled') setCourses(catRes.value.data?.data || []);
    if (mouRes.status === 'fulfilled') setMous(mouRes.value.data?.data || []);
    if (remRes.status === 'fulfilled') setRemarksList(remRes.value.data?.data || []);
    if (attRes.status === 'fulfilled' && attRes.value.data?.data) {
      setAttendanceData(attRes.value.data.data);
    }
    setInitialLoading(false);
  }, [attendanceFilters]);

  useEffect(() => {
    loadEvaluatorData();
  }, [loadEvaluatorData]);

  const openStudentDossier = async (enrollmentId) => {
    setErrorMessage('');
    try {
      const res = await api.get(`/evaluator/enrollments/${enrollmentId}/details`);
      setSelectedDossier(res.data.data);
      setEditingRemarkId(null);
      setRemarkForm({ recommendation: 'SATISFACTORY_CREDIT_ELIGIBLE', remarkText: '' });
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load student audit dossier.');
    }
  };

  const handleSaveRemark = async (e) => {
    e.preventDefault();
    if (!selectedDossier?.enrollment?.id) return;
    setErrorMessage('');
    setStatusMessage('');

    try {
      if (editingRemarkId) {
        const res = await api.put(`/evaluator/remarks/${editingRemarkId}`, remarkForm);
        const updated = res.data.data;
        setRemarksList(remarksList.map((r) => (r.id === editingRemarkId ? updated : r)));
        setSelectedDossier((prev) => ({
          ...prev,
          remarks: prev.remarks.map((r) => (r.id === editingRemarkId ? updated : r))
        }));
        setStatusMessage(`Evaluation remark #${editingRemarkId} updated.`);
      } else {
        const res = await api.post('/evaluator/remarks', {
          enrollmentId: selectedDossier.enrollment.id,
          ...remarkForm
        });
        const created = res.data.data;
        setRemarksList([created, ...remarksList]);
        setSelectedDossier((prev) => ({
          ...prev,
          remarks: [created, ...(prev.remarks || [])]
        }));
        setStatusMessage('Official academic evaluation remark recorded.');
      }
      setEditingRemarkId(null);
      setRemarkForm({ recommendation: 'SATISFACTORY_CREDIT_ELIGIBLE', remarkText: '' });
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save evaluation remark.');
    }
  };

  const handleDeleteRemark = (remarkId) => {
    setConfirmAction({
      title: 'Delete Evaluation Remark',
      message: `Delete evaluation remark #${remarkId}? This action cannot be undone.`,
      confirmLabel: 'Delete Remark',
      onConfirm: async () => {
        setConfirmAction(null);
        setErrorMessage('');
        setStatusMessage('');
        try {
          await api.delete(`/evaluator/remarks/${remarkId}`);
          setRemarksList(remarksList.filter((r) => r.id !== remarkId));
          if (selectedDossier) {
            setSelectedDossier((prev) => ({
              ...prev,
              remarks: (prev.remarks || []).filter((r) => r.id !== remarkId)
            }));
          }
          setStatusMessage(`Evaluation remark #${remarkId} removed.`);
        } catch (err) {
          setErrorMessage(err.response?.data?.message || 'Unable to delete evaluation remark.');
        }
      }
    });
  };

  const handleDownloadExcelTemplate = async () => {
    setErrorMessage('');
    try {
      const res = await api.get('/evaluator/students/template', { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'digifox-college-students-template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setErrorMessage('Unable to download Excel template right now.');
    }
  };

  const handleImportExcelStudents = async (e) => {
    e.preventDefault();
    if (!excelFile) {
      setErrorMessage('Please select an Excel (.xlsx, .csv, .tsv) student list file first.');
      return;
    }
    const safetyCheck = validateSafeDocumentFile(excelFile, { excelOnly: true });
    if (!safetyCheck.valid) {
      setErrorMessage(safetyCheck.error);
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setImportingExcel(true);
    setExcelUploadProgress(0);
    try {
      const fd = new FormData();
      fd.append('file', excelFile);
      if (importDefaultCourseId) fd.append('defaultCourseId', importDefaultCourseId);
      fd.append('sendWelcomeEmail', importSendEmail ? 'true' : 'false');
      const res = await api.post('/evaluator/students/import', fd, {
        onUploadProgress: (evt) => {
          if (evt.total) setExcelUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      setImportResult(res.data?.data || null);
      setStatusMessage(res.data?.message || 'College student spreadsheet imported cleanly.');
      setExcelFile(null);
      setExcelInputKey((k) => k + 1);
      await loadEvaluatorData();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to import student spreadsheet. Verify column headers.');
    } finally {
      setImportingExcel(false);
    }
  };

  const filteredRecords =
    auditData?.recentAudits?.filter((record) => {
      const q = searchFilter.toLowerCase();
      return (
        (record.studentName || '').toLowerCase().includes(q) ||
        (record.college || '').toLowerCase().includes(q) ||
        (record.internshipTitle || '').toLowerCase().includes(q)
      );
    }) || [];

  if (initialLoading) {
    return <PageSkeleton variant="workspace" />;
  }

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100 portal-workspace print:bg-[#041221] print:py-2">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 print:max-w-none print:px-2">

        {/* Official Evaluator Header */}
        <div className="bg-[#071c30]/85 backdrop-blur-xl text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-6 print:bg-[#071c30] print:border-[#C68A2B]/50 overflow-hidden">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#e0a648] text-xs font-bold uppercase tracking-wider max-w-full">
              <ShieldCheck className="w-4 h-4 text-[#C68A2B] shrink-0" /> <span className="break-words">Academic Evaluation &amp; Institutional Audit Console</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading break-words">
              Internship Audit &amp; Academic Evaluation Console
            </h1>
            <p className="text-xs text-slate-300 break-words">
              Authorized Reviewer: {user?.name || 'Academic Evaluator'} • Assigned College:{' '}
              <strong className="text-[#e0a648]">
                {auditData?.assignedCollege || user?.assignedCollege || user?.organizationOrCollege || 'All Partner Colleges'}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition inline-flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#e0a648]" /> Import Students (Excel)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-sheen h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold transition shadow inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Export Report
            </button>
          </div>
        </div>

        {/* Role Identity, Responsibilities & Authorization Panel */}
        <RoleProfileBanner
          user={user}
          roleCode="ROLE_EVALUATOR"
          roleTitle="Academic Evaluator & Institutional Auditor"
          department="University Liaison & Academic Evaluation Cell"
          accentClass="bg-[#1F4E5F]"
          responsibilities={[
            'Audit affiliated student rosters, attendance compliance ratios, and approved Git technical hours',
            'Inspect course module completion and interconnected learning pathways across cohorts',
            'Record, update, and manage official Academic Evaluation Remarks & Credit Eligibility decisions',
            'Review active institutional College MOUs and export formal audit reports'
          ]}
          permissions={[
            'EVALUATOR_DASHBOARD_READ',
            'STUDENT_PROGRESS_AUDIT',
            'COURSES_PATHWAYS_INSPECT',
            'EVALUATION_REMARKS_CRUD',
            'MOUS_INSPECT',
            'AUDIT_REPORT_EXPORT'
          ]}
        />

        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs print:hidden">
            {errorMessage}
          </div>
        )}

        {/* Counters Matrix */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Students</span>
            <span className="text-2xl font-extrabold text-white block mt-1">
              {auditData?.totalRegisteredStudents ?? 0}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Registered Interns</span>
          </div>

          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/[0.08] shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Interns</span>
            <span className="text-2xl font-extrabold text-slate-100 block mt-1">
              {auditData?.activeInternshipsCount ?? 0}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">Live Daily Logging</span>
          </div>

          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed</span>
            <span className="text-2xl font-extrabold text-emerald-400 block mt-1">
              {auditData?.totalCompletedInternships ?? 0}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Credits Awarded</span>
          </div>

          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completion Rate</span>
            <span className="text-2xl font-extrabold text-white block mt-1">
              {auditData?.overallCompletionRate ?? 0}%
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">Live Audit Metric</span>
          </div>

          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Verified MOUs</span>
            <span className="text-2xl font-extrabold text-[#e0a648] block mt-1">
              {auditData?.totalInstitutionalMous ?? 0}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Signed & Active</span>
          </div>

          <div className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 shadow-lg text-center print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Open Grievances</span>
            <span className={`text-2xl font-extrabold block mt-1 ${(auditData?.pendingGrievances ?? 0) > 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
              {auditData?.pendingGrievances ?? 0}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Live Queue Status</span>
          </div>
        </div>

        {/* Evaluator Workspace Pill Tabs */}
        <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1 overflow-x-auto max-w-full print:hidden">
          {[
            { id: 'roster', label: `Audit Roster & Remarks (${filteredRecords.length})` },
            { id: 'attendance', label: `College Student Attendance (${attendanceData.students.length})` },
            { id: 'import', label: 'Import Excel Students' },
            { id: 'courses', label: `Courses & Interconnections (${courses.length})` },
            { id: 'mous', label: `Institutional MOUs (${mous.length})` }
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`liquid-swap-item relative px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
                  active ? 'text-[#fef3c7]' : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="evaluator-tab-pill"
                    transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                    className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AUDIT ROSTER & EVALUATOR REMARKS CRUD */}
        {activeTab === 'roster' && (
          <div className="space-y-6">
            <div className="bg-[#071c30]/75 backdrop-blur-xl p-4 rounded-xl border border-white/15 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student name, engineering college, or course..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
              </div>
              <div className="text-xs text-slate-300 font-medium">
                Showing <strong className="text-white">{filteredRecords.length}</strong> audited student records
              </div>
            </div>

            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden print:bg-[#071c30] print:text-white print:border-[#C68A2B]/40">
              <div className="p-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold text-white">Auditable Student Internship Roster</h2>
                  <span className="text-xs text-slate-400 break-words">
                    Click Inspect & Evaluate to audit daily Git logs, module completion, and record evaluation remarks
                  </span>
                </div>
                <span className="text-[11px] font-mono font-medium text-slate-300 bg-white/[0.05] px-3 py-1 rounded-full border border-white/[0.08] shrink-0">
                  AUDIT CONSOLE: ACTIVE
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase tracking-wider border-b border-white/10 font-bold print:bg-[#041221] print:text-[#e0a648]">
                    <tr>
                      <th className="py-3.5 px-6">Student Intern</th>
                      <th className="py-3.5 px-6">Affiliated College</th>
                      <th className="py-3.5 px-6">Course Track</th>
                      <th className="py-3.5 px-6">Attendance</th>
                      <th className="py-3.5 px-6">Modules / Hours</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6 text-right print:hidden">Audit Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredRecords.length > 0 ? (
                      filteredRecords.map((item) => (
                        <tr key={item.enrollmentId} className="hover:bg-white/5 transition-colors">
                          <td className="py-4 px-6 font-bold text-white whitespace-nowrap">
                            {item.studentName}
                            {item.enrollmentNumber && (
                              <span className="block font-mono text-[10px] text-slate-400 font-normal">
                                {item.enrollmentNumber}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-slate-300">{item.college}</td>
                          <td className="py-4 px-6 text-slate-200 font-semibold">
                            {item.internshipTitle}
                          </td>
                          <td className="py-4 px-6 font-mono font-bold">
                            <span className={`px-2 py-0.5 rounded text-[11px] ${
                              item.attendancePercentage >= 75 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                            }`}>
                              {item.attendancePercentage}%
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-300">
                            <div>{item.modulesCompleted || 0}/{item.totalModules || 0} Modules</div>
                            <div className="text-[11px] text-[#e0a648] font-bold">{item.totalHoursLogged} hrs • {item.logsApprovedCount} logs</div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              item.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-200'
                            }`}>
                              {hyphenateCode(item.status)}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() => openStudentDossier(item.enrollmentId)}
                              className="btn-sheen px-3 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-[11px] font-bold transition"
                            >
                              Inspect & Evaluate
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-12 text-center text-slate-400">
                          <div className="max-w-md mx-auto space-y-1.5">
                            <p className="font-semibold text-slate-200 text-sm">No active student audits on record</p>
                            <p className="text-xs text-slate-400">
                              Once students enroll in internship courses and submit daily Git logs, their progress metrics appear here for academic auditing.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Audit Dossier & Evaluation Remarks Modal (Compact Isolated Workspace) */}
            {selectedDossier && (
              <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain">
                <div className="modal-panel-fullscreen modal-scroll-body bg-[#071c30]/95 backdrop-blur-xl sm:rounded-2xl border-0 sm:border sm:border-[#C68A2B]/55 shadow-2xl sm:max-w-3xl w-full p-4 sm:p-5 space-y-5 animate-fade-in">
                  <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-[#e0a648]">
                        Student Audit Dossier • Enrollment #{selectedDossier.enrollment.id}
                      </span>
                      <h3 className="text-lg font-extrabold text-white">
                        {selectedDossier.enrollment.user?.name} ({selectedDossier.enrollment.internship?.title})
                      </h3>
                      <p className="text-xs text-slate-300">
                        {selectedDossier.enrollment.user?.organizationOrCollege} • Status: {hyphenateCode(selectedDossier.enrollment.status)} • Attendance: {selectedDossier.enrollment.attendancePercentage ?? 100}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDossier(null)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Close
                    </button>
                  </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Logs Inspection */}
                  <div className="lg:col-span-7 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Submitted Git & Technical Logs ({selectedDossier.logs.length})
                    </h4>
                    {selectedDossier.logs.length === 0 ? (
                      <div className="p-4 rounded-xl bg-[#041221]/75 border border-white/10 text-xs text-slate-400">
                        No daily work logs submitted yet for this enrollment. Ask the student to submit logs from their workspace.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                        {selectedDossier.logs.map((l) => (
                          <div key={l.id} className="p-3.5 rounded-xl bg-[#041221]/75 border border-white/10 text-xs space-y-1">
                            <div className="flex items-center justify-between text-white">
                              <strong>{l.logDate} • {l.hoursLogged} hrs</strong>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                l.approvalStatus === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                              }`}>
                                {hyphenateCode(l.approvalStatus)}
                              </span>
                            </div>
                            <p className="text-slate-300 break-words">{l.taskDescription}</p>
                            {l.gitCommitOrPrLink && (
                              <a href={l.gitCommitOrPrLink} target="_blank" rel="noreferrer" className="text-[#e0a648] font-mono text-[11px] hover:underline flex items-start gap-1.5 break-all min-w-0">
                                <GitCommit className="w-3 h-3 text-[#C68A2B] shrink-0 mt-0.5" />
                                <span className="break-all min-w-0">{l.gitCommitOrPrLink}</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {(selectedDossier.attendanceRecords || []).length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Attendance Sessions ({selectedDossier.attendanceRecords.length})
                        </h4>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                          {selectedDossier.attendanceRecords.map((a) => (
                            <div key={a.id} className="p-2.5 rounded-lg bg-[#041221]/75 border border-white/10 text-xs flex items-center justify-between gap-2">
                              <div>
                                <strong className="text-white">{a.date}</strong>
                                <span className="text-slate-400 ml-2">{a.courseTitle}</span>
                                {a.remarks && <div className="text-[11px] text-slate-400">{a.remarks}</div>}
                              </div>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                a.status === 'PRESENT'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : a.status === 'ABSENT'
                                  ? 'bg-red-500/20 text-red-300'
                                  : 'bg-amber-500/20 text-amber-200'
                              }`}>
                                {hyphenateCode(a.status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Evaluation Remarks CRUD */}
                  <div className="lg:col-span-5 space-y-4 bg-[#041221]/75 p-5 rounded-xl border border-white/10">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#e0a648] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#C68A2B]" />
                      {editingRemarkId ? `Edit Remark #${editingRemarkId}` : 'Record Academic Evaluation Remark'}
                    </h4>

                    <form onSubmit={handleSaveRemark} className="space-y-3 text-xs">
                      <select
                        value={remarkForm.recommendation}
                        onChange={(e) => setRemarkForm({ ...remarkForm, recommendation: e.target.value })}
                        className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221] text-white focus:outline-none focus:border-[#C68A2B]"
                      >
                        <option className="bg-[#061e33] text-white" value="SATISFACTORY_CREDIT_ELIGIBLE">Satisfactory (Performance Verified)</option>
                        <option className="bg-[#061e33] text-white" value="EXCELLENT_DISTINCTION">Commendable / Distinction Recommended</option>
                        <option className="bg-[#061e33] text-white" value="NEEDS_MORE_HOURS">Needs Additional Logged Hours</option>
                        <option className="bg-[#061e33] text-white" value="AUDIT_FLAGGED">Audit Attention Required</option>
                      </select>

                      <textarea
                        required
                        rows={3}
                        placeholder="Enter official university evaluation remark..."
                        value={remarkForm.remarkText}
                        onChange={(e) => setRemarkForm({ ...remarkForm, remarkText: e.target.value })}
                        className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221] text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                      />

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="btn-sheen flex-1 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition"
                        >
                          {editingRemarkId ? 'Update Remark' : 'Save Official Remark'}
                        </button>
                        {editingRemarkId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRemarkId(null);
                              setRemarkForm({ recommendation: 'SATISFACTORY_CREDIT_ELIGIBLE', remarkText: '' });
                            }}
                            className="px-3 py-2 rounded-lg border border-white/20 bg-white/10 text-white font-semibold"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>

                    {(selectedDossier.remarks || []).length > 0 && (
                      <div className="space-y-2 pt-3 border-t border-white/10">
                        {selectedDossier.remarks.map((r) => (
                          <div key={r.id} className="bg-white/5 p-3 rounded-lg border border-white/10 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-bold text-[#e0a648]">{hyphenateCode(r.recommendation)}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRemarkId(r.id);
                                    setRemarkForm({ recommendation: r.recommendation, remarkText: r.remarkText });
                                  }}
                                  className="text-slate-200 hover:text-white hover:underline"
                                  title="Edit Remark"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRemark(r.id)}
                                  className="text-red-300 hover:underline"
                                  title="Delete Remark"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-slate-200">{r.remarkText}</p>
                            <div className="text-[10px] text-slate-400">By {r.evaluatorName}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                </div>
              </div>
            )}

            {/* Global Evaluator Remarks Log */}
            {remarksList.length > 0 && (
              <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-6 space-y-3">
                <h3 className="text-sm font-bold text-white">Recorded Evaluation Remarks ({remarksList.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {remarksList.map((r) => (
                    <div key={r.id} className="p-4 rounded-xl bg-[#041221]/75 border border-white/10 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-white">{r.studentName} ({r.internshipTitle})</strong>
                        <button
                          type="button"
                          onClick={() => handleDeleteRemark(r.id)}
                          className="text-red-300 hover:underline"
                          title="Delete Remark"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[#e0a648]">
                        {hyphenateCode(r.recommendation)}
                      </span>
                      <p className="text-slate-300">{r.remarkText}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COLLEGE STUDENT ATTENDANCE TRACKING */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#071c30]/80 p-5 rounded-xl border border-white/15">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned College</span>
                <strong className="text-sm font-extrabold text-[#e0a648] mt-1 block truncate">
                  {attendanceData.assignedCollege || 'All Partner Colleges'}
                </strong>
                <span className="text-[10px] text-slate-400">{attendanceData.summary.totalStudents} tracked enrollments</span>
              </div>
              <div className="bg-[#071c30]/80 p-5 rounded-xl border border-white/15">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Avg Attendance</span>
                <strong className={`text-2xl font-extrabold mt-1 block ${
                  attendanceData.summary.averageAttendancePercentage >= 75 ? 'text-emerald-400' : 'text-red-400'
                }`}>
                  {attendanceData.summary.averageAttendancePercentage}%
                </strong>
                <span className="text-[10px] text-slate-400">{attendanceData.summary.totalSessions} marked sessions</span>
              </div>
              <div className="bg-[#071c30]/80 p-5 rounded-xl border border-white/15">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">75%+ Compliant</span>
                <strong className="text-2xl font-extrabold text-emerald-400 mt-1 block">
                  {attendanceData.summary.compliantCount}
                </strong>
                <span className="text-[10px] text-slate-400">Eligible for credit sign-off</span>
              </div>
              <div className="bg-[#071c30]/80 p-5 rounded-xl border border-white/15">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Below 75% Alert</span>
                <strong className={`text-2xl font-extrabold mt-1 block ${
                  attendanceData.summary.belowThresholdCount > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}>
                  {attendanceData.summary.belowThresholdCount}
                </strong>
                <span className="text-[10px] text-slate-400">Requires college follow-up</span>
              </div>
            </div>

            {attendanceData.alerts.length > 0 && (
              <div className="bg-red-500/10 border border-red-400/35 rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-red-200 uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>Low Attendance Alerts (&lt;75%) for {attendanceData.assignedCollege} ({attendanceData.alerts.length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {attendanceData.alerts.map((al) => (
                    <div key={al.id} className="p-3.5 rounded-xl bg-[#041221]/80 border border-red-400/25 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-white">{al.studentName}</strong>
                        <span className="font-mono font-bold text-red-300">{al.attendancePercentage}%</span>
                      </div>
                      <div className="text-[11px] text-slate-300">{al.courseTitle}</div>
                      <p className="text-[11px] text-slate-400">{al.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#071c30]/80 p-4 rounded-xl border border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs print:hidden">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student, USN, course..."
                  value={attendanceFilters.search}
                  onChange={(e) => setAttendanceFilters((prev) => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white placeholder-slate-400"
                />
              </div>
              <select
                value={attendanceFilters.courseId}
                onChange={(e) => setAttendanceFilters((prev) => ({ ...prev, courseId: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
              >
                <option className="bg-[#061e33]" value="ALL">All Course Tracks</option>
                {courses.map((c) => (
                  <option className="bg-[#061e33]" key={c.id} value={String(c.id)}>{c.title}</option>
                ))}
              </select>
              <select
                value={attendanceFilters.compliance}
                onChange={(e) => setAttendanceFilters((prev) => ({ ...prev, compliance: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
              >
                <option className="bg-[#061e33]" value="ALL">All Compliance Levels</option>
                <option className="bg-[#061e33]" value="COMPLIANT">Compliant (75%+)</option>
                <option className="bg-[#061e33]" value="LOW">Below Threshold (&lt;75%)</option>
              </select>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={attendanceFilters.date}
                  onChange={(e) => setAttendanceFilters((prev) => ({ ...prev, date: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
                {attendanceFilters.date && (
                  <button
                    type="button"
                    onClick={() => setAttendanceFilters((prev) => ({ ...prev, date: '' }))}
                    className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="bg-[#071c30]/85 rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-[#e0a648]" />
                  <div>
                    <h2 className="text-base font-bold text-white">Student Attendance Compliance Ledger</h2>
                    <p className="text-xs text-slate-400">
                      Scoped to {attendanceData.assignedCollege}: Present / Late / Excused / Absent breakdown
                    </p>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3.5 px-5">Student &amp; USN</th>
                      <th className="py-3.5 px-5">College</th>
                      <th className="py-3.5 px-5">Course</th>
                      <th className="py-3.5 px-5">Sessions (P / L / E / A)</th>
                      <th className="py-3.5 px-5">Attendance %</th>
                      <th className="py-3.5 px-5">Last Marked</th>
                      <th className="py-3.5 px-5 text-right print:hidden">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {attendanceData.students.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-10 text-center text-slate-400">
                          No student attendance records match the current college and filter criteria.
                        </td>
                      </tr>
                    ) : (
                      attendanceData.students.map((st) => (
                        <tr key={st.enrollmentId} className="hover:bg-white/5">
                          <td className="py-3.5 px-5">
                            <div className="font-bold text-white">{st.studentName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {st.enrollmentNumber || st.studentEmail}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-slate-300">{st.college}</td>
                          <td className="py-3.5 px-5 text-slate-200 font-semibold">{st.courseTitle}</td>
                          <td className="py-3.5 px-5 font-mono text-slate-300">
                            <span className="text-emerald-300">{st.presentCount}P</span> /{' '}
                            <span className="text-amber-200">{st.lateCount}L</span> /{' '}
                            <span className="text-sky-300">{st.excusedCount}E</span> /{' '}
                            <span className="text-red-300">{st.absentCount}A</span>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                              st.belowThreshold
                                ? 'bg-red-500/20 text-red-300 border border-red-400/35'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            }`}>
                              {st.attendancePercentage}%
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-slate-300">
                            {st.lastMarkedDate ? (
                              <span>
                                {st.lastMarkedDate} ({hyphenateCode(st.lastStatus)})
                              </span>
                            ) : (
                              <span className="text-slate-500">Not marked yet</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() => openStudentDossier(st.enrollmentId)}
                              className="px-3 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold text-[11px]"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {attendanceData.records.length > 0 && (
              <div className="bg-[#071c30]/80 rounded-2xl border border-white/15 p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Marked Session History ({attendanceData.records.length})
                </h3>
                <div className="divide-y divide-white/10 max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-[#041221]/70">
                  {attendanceData.records.map((rec) => (
                    <div key={rec.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <strong className="text-white">{rec.targetName}</strong>
                        <span className="text-slate-400 ml-2">{rec.courseTitle}</span>
                        {rec.remarks && <div className="text-[11px] text-slate-400 mt-0.5">{rec.remarks}</div>}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[11px] text-slate-300">{rec.date}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.status === 'PRESENT'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rec.status === 'ABSENT'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}>
                          {hyphenateCode(rec.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: EXCEL STUDENT BATCH IMPORT */}
        {activeTab === 'import' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleImportExcelStudents}
              className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 space-y-4 text-xs shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <FileSpreadsheet className="w-5 h-5 text-[#e0a648] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white">Upload College Student Excel</h2>
                    <p className="text-[11px] text-slate-400 break-words">
                      Scoped to{' '}
                      <strong className="text-[#e0a648]">
                        {auditData?.assignedCollege || user?.assignedCollege || user?.organizationOrCollege || 'Partner College'}
                      </strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadExcelTemplate}
                  className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-[#e0a648] font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" /> .xlsx Template
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#041221]/80 border border-white/10 space-y-1.5 text-[11px] text-slate-300">
                <strong className="text-white block">Supported Columns:</strong>
                <p>
                  <span className="text-[#e0a648] font-semibold">Full Name *</span>,{' '}
                  <span className="text-[#e0a648] font-semibold">Email *</span>, USN / Roll Number, Phone, College, Course Track, Academic Year, Branch.
                </p>
                <p className="text-slate-400">
                  Accepts Excel (.xlsx), XML .xls, CSV (.csv), and TSV (.tsv). Students outside your assigned college are blocked automatically.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-200 uppercase mb-1.5">
                  Excel / Spreadsheet File (.xlsx, .csv, .tsv) *
                </label>
                <input
                  key={excelInputKey}
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv,.xml"
                  required
                  onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-200 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#C68A2B] file:text-slate-950 file:font-bold hover:file:bg-[#d89935]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-200 uppercase mb-1.5">
                  Default Course Track (If Not Specified In Sheet)
                </label>
                <select
                  value={importDefaultCourseId}
                  onChange={(e) => setImportDefaultCourseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white"
                >
                  <option className="bg-[#061e33]" value="">Create Student Account Only (Enroll Later)</option>
                  {courses.map((c) => (
                    <option className="bg-[#061e33]" key={c.id} value={String(c.id)}>
                      {c.title} ({c.curriculumCode})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer bg-[#041221]/60 p-3 rounded-xl border border-white/10">
                <input
                  type="checkbox"
                  checked={importSendEmail}
                  onChange={(e) => setImportSendEmail(e.target.checked)}
                  className="mt-0.5 rounded border-white/30 bg-[#041221] text-[#C68A2B]"
                />
                <span className="text-[11px] text-slate-300 leading-relaxed">
                  Email temporary login credentials to each newly created student (first-login password change enforced).
                </span>
              </label>

              {importingExcel && excelUploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-300">
                    <span>Uploading spreadsheet...</span>
                    <span>{excelUploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-[#C68A2B] transition-all" style={{ width: `${excelUploadProgress}%` }} />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={importingExcel || !excelFile}
                title={!excelFile ? 'Select an .xlsx spreadsheet file above to enable import' : ''}
                className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-4 h-4" />
                <span>{importingExcel ? (excelUploadProgress > 0 ? `Importing (${excelUploadProgress}%)...` : 'Importing Excel Rows...') : 'Upload & Import College Students'}</span>
              </button>
              {!excelFile && !importingExcel && (
                <p className="text-[11px] text-slate-400 text-center">
                  Select an `.xlsx` spreadsheet above to enable import.
                </p>
              )}
            </form>

            <div className="lg:col-span-7 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 shadow-xl space-y-4 text-xs">
              <h3 className="text-base font-bold text-white border-b border-white/10 pb-3">
                College Student Import Results
              </h3>

              {!importResult ? (
                <div className="py-12 text-center space-y-2 text-slate-400">
                  <FileSpreadsheet className="w-9 h-9 text-[#e0a648] mx-auto" />
                  <p className="text-sm font-semibold text-white">Ready to import students from your college</p>
                  <p className="text-xs max-w-md mx-auto">
                    Download the sample .xlsx workbook, add student rows coming from your college, and upload it here. Newly imported students immediately appear in your Attendance &amp; Audit rosters.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#041221]/80 border border-white/10 text-center">
                      <span className="text-[10px] text-slate-400 uppercase block">Total Rows</span>
                      <strong className="text-xl font-extrabold text-white">{importResult.totalRows}</strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-center">
                      <span className="text-[10px] text-emerald-300 uppercase block">New Students</span>
                      <strong className="text-xl font-extrabold text-emerald-300">{importResult.createdStudentsCount}</strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-center">
                      <span className="text-[10px] text-sky-300 uppercase block">Enrolled</span>
                      <strong className="text-xl font-extrabold text-sky-300">{importResult.enrolledCount}</strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-center">
                      <span className="text-[10px] text-amber-200 uppercase block">Skipped</span>
                      <strong className="text-xl font-extrabold text-amber-200">{importResult.skippedCount}</strong>
                    </div>
                  </div>

                  {(importResult.rowErrors || []).length > 0 && (
                    <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 space-y-1">
                      <strong className="block text-[11px] uppercase">Skipped Rows / Warnings:</strong>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                        {importResult.rowErrors.map((errLine, idx) => (
                          <li key={idx}>{errLine}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(importResult.importedStudents || []).length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#041221]/70">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#041221] text-slate-300 uppercase border-b border-white/10">
                          <tr>
                            <th className="py-2.5 px-4">Student &amp; USN</th>
                            <th className="py-2.5 px-4">College</th>
                            <th className="py-2.5 px-4">Course</th>
                            <th className="py-2.5 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {importResult.importedStudents.map((st) => (
                            <tr key={`${st.id}-${st.email}`}>
                              <td className="py-2.5 px-4">
                                <div className="font-bold text-white">{st.name}</div>
                                <div className="text-[11px] text-slate-400 font-mono break-anywhere">{st.email} • {st.enrollmentNumber}</div>
                              </td>
                              <td className="py-2.5 px-4 text-slate-300">{st.college}</td>
                              <td className="py-2.5 px-4 text-slate-200">{st.courseTitle || 'Account Ready'}</td>
                              <td className="py-2.5 px-4 text-right">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                                  {hyphenateCode(st.importAction)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: COURSES & INTERCONNECTIONS AUDIT (READ) */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((c) => (
              <div key={c.id} className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/[0.08] p-6 shadow-lg space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#e0a648] bg-[#C68A2B]/15 px-2.5 py-0.5 rounded border border-[#C68A2B]/35">
                    {c.curriculumCode}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {c.enrolledCount || 0} / {c.maxSeats} Enrolled
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{c.title}</h3>
                <p className="text-xs text-slate-300">{c.technology} • {c.duration} • {(c.modules || []).length} Modules</p>

                <div className="bg-[#041221]/75 p-3.5 rounded-xl border border-white/[0.08] text-[11px] space-y-1.5 text-slate-300">
                  <div className="font-bold text-slate-200 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Course Pathway Interconnections
                  </div>
                  <div>
                    <strong className="text-white">Prerequisites:</strong>{' '}
                    {(c.interconnections?.prerequisites || []).length > 0
                      ? c.interconnections.prerequisites.map((p) => p.title).join(', ')
                      : 'Foundation Entry'}
                  </div>
                  <div>
                    <strong className="text-white">Leads To:</strong>{' '}
                    {(c.interconnections?.nextTracks || []).length > 0
                      ? c.interconnections.nextTracks.map((n) => n.title).join(', ')
                      : 'Capstone Terminal Track'}
                  </div>
                  {c.interconnections?.linkedService && (
                    <div>
                      <strong className="text-white">Corporate Practice:</strong> {c.interconnections.linkedService.title}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: INSTITUTIONAL MOUS AUDIT (READ) */}
        {activeTab === 'mous' && (
          <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 p-6 shadow-lg">
            {mous.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-slate-400">
                <School className="w-8 h-8 text-[#C68A2B] mx-auto" />
                <p className="font-bold text-white">No executed institutional MOUs on file yet</p>
                <p>Institutional MOUs provisioned by the Corporate Administrator appear here for verification.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {mous.map((m) => (
                  <div key={m.id} className="p-5 rounded-xl bg-[#041221]/75 border border-white/10 text-xs space-y-2 overflow-hidden min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-sm text-white break-words min-w-0">{m.collegeName}</strong>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[#e0a648] shrink-0">
                        {m.collegeCode}
                      </span>
                    </div>
                    <div className="text-slate-300 break-words">Liaison: {m.contactPerson} (<span className="break-all">{m.contactEmail}</span>)</div>
                    <div className="text-slate-400">Signed: {m.mouSignDate} • Valid Until: {m.validUntil}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        onConfirm={() => confirmAction?.onConfirm?.()}
        onCancel={() => setConfirmAction(null)}
      />
      <DashboardToast
        message={errorMessage || statusMessage}
        type={errorMessage ? 'error' : 'success'}
        onClose={() => {
          setErrorMessage('');
          setStatusMessage('');
        }}
      />
    </div>
  );
};

export default EvaluatorDashboardPage;
