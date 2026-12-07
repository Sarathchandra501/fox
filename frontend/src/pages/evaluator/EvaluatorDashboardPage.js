import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Printer,
  Award,
  Search,
  CheckCircle2,
  GitBranch,
  FileText,
  Edit3,
  Trash2,
  School,
  GitCommit,
  X
} from 'lucide-react';
import api from '../../services/api';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';

const EvaluatorDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('roster');
  const [auditData, setAuditData] = useState(null);
  const [courses, setCourses] = useState([]);
  const [mous, setMous] = useState([]);
  const [remarksList, setRemarksList] = useState([]);
  const [searchFilter, setSearchFilter] = useState('');

  // Drill-down dossier + Remark CRUD state
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [remarkForm, setRemarkForm] = useState({
    recommendation: 'SATISFACTORY_CREDIT_ELIGIBLE',
    remarkText: ''
  });
  const [editingRemarkId, setEditingRemarkId] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadEvaluatorData = useCallback(async () => {
    const [sumRes, catRes, mouRes, remRes] = await Promise.allSettled([
      api.get('/evaluator/summary'),
      api.get('/internships/catalog'),
      api.get('/partnerships/mous'),
      api.get('/evaluator/remarks')
    ]);

    if (sumRes.status === 'fulfilled') {
      setAuditData(sumRes.value.data.data);
    } else {
      setAuditData({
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
  }, []);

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

  const handleDeleteRemark = async (remarkId) => {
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

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Official Evaluator Header */}
        <div className="bg-[#1F4E5F] text-white rounded-2xl p-6 sm:p-8 shadow-xl border-b-4 border-[#C68A2B] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#e0a648] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Academic Evaluation & Institutional Audit Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading">
              Internship Audit & Academic Evaluation Console
            </h1>
            <p className="text-xs text-slate-300">
              Authorized Reviewer: {user?.name || 'Academic Evaluator'} • DIGIFOX NEO TECHNOLOGIES
            </p>
          </div>

          <div className="flex items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-[#C68A2B]" /> Export Audit Report
            </button>
            <Link
              to="/verify"
              className="px-4 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#a16f21] text-slate-950 text-xs font-bold transition shadow flex items-center gap-1.5"
            >
              <Award className="w-4 h-4" /> Live Ledger Check
            </Link>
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
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs print:hidden">
            {errorMessage}
          </div>
        )}

        {/* Counters Matrix */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Students</span>
            <span className="text-2xl font-extrabold text-[#0a3d62] block mt-1">
              {auditData?.totalRegisteredStudents ?? 0}
            </span>
            <span className="text-[10px] text-slate-500 font-medium">Registered Interns</span>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Interns</span>
            <span className="text-2xl font-extrabold text-[#1F4E5F] block mt-1">
              {auditData?.activeInternshipsCount ?? 0}
            </span>
            <span className="text-[10px] text-emerald-700 font-semibold">Live Daily Logging</span>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed</span>
            <span className="text-2xl font-extrabold text-emerald-700 block mt-1">
              {auditData?.totalCompletedInternships ?? 0}
            </span>
            <span className="text-[10px] text-slate-500 font-medium">Credits Awarded</span>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completion Rate</span>
            <span className="text-2xl font-extrabold text-[#0a3d62] block mt-1">
              {auditData?.overallCompletionRate ?? 0}%
            </span>
            <span className="text-[10px] text-emerald-700 font-semibold">Live Audit Metric</span>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Verified MOUs</span>
            <span className="text-2xl font-extrabold text-[#C68A2B] block mt-1">
              {auditData?.totalInstitutionalMous ?? 0}
            </span>
            <span className="text-[10px] text-slate-500 font-medium">Signed & Active</span>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Open Grievances</span>
            <span className={`text-2xl font-extrabold block mt-1 ${(auditData?.pendingGrievances ?? 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {auditData?.pendingGrievances ?? 0}
            </span>
            <span className="text-[10px] text-slate-500 font-medium">Live Queue Status</span>
          </div>
        </div>

        {/* Evaluator Workspace Tabs */}
        <div className="flex border-b border-slate-200 gap-4 sm:gap-6 overflow-x-auto whitespace-nowrap print:hidden">
          {[
            { id: 'roster', label: `Audit Roster & Remarks (${filteredRecords.length})` },
            { id: 'courses', label: `Courses & Interconnections (${courses.length})` },
            { id: 'mous', label: `Institutional MOUs (${mous.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-xs font-bold uppercase tracking-wider transition border-b-2 shrink-0 ${
                activeTab === tab.id ? 'border-[#1F4E5F] text-[#1F4E5F]' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: AUDIT ROSTER & EVALUATOR REMARKS CRUD */}
        {activeTab === 'roster' && (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student name, engineering college, or course..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#0a3d62]"
                />
              </div>
              <div className="text-xs text-slate-500 font-medium">
                Showing <strong className="text-slate-900">{filteredRecords.length}</strong> audited student records
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#0a3d62]">Auditable Student Internship Roster</h2>
                  <span className="text-xs text-slate-500">
                    Click Inspect & Evaluate to audit daily Git logs, module completion, and record evaluation remarks
                  </span>
                </div>
                <span className="text-[11px] font-mono font-bold text-[#1F4E5F] bg-[#1F4E5F]/10 px-3 py-1 rounded-full border border-[#1F4E5F]/20">
                  AUDIT CONSOLE: ACTIVE
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200 font-bold">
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
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecords.length > 0 ? (
                      filteredRecords.map((item) => (
                        <tr key={item.enrollmentId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                            {item.studentName}
                            {item.enrollmentNumber && (
                              <span className="block font-mono text-[10px] text-slate-400 font-normal">
                                {item.enrollmentNumber}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-slate-700">{item.college}</td>
                          <td className="py-4 px-6 text-[#0a3d62] font-semibold">
                            {item.internshipTitle}
                          </td>
                          <td className="py-4 px-6 font-mono font-bold">
                            <span className={`px-2 py-0.5 rounded text-[11px] ${
                              item.attendancePercentage >= 75 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
                            }`}>
                              {item.attendancePercentage}%
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-slate-700">
                            <div>{item.modulesCompleted || 0}/{item.totalModules || 0} Modules</div>
                            <div className="text-[11px] text-[#0a3d62] font-bold">{item.totalHoursLogged} hrs • {item.logsApprovedCount} logs</div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              item.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() => openStudentDossier(item.enrollmentId)}
                              className="px-3 py-1.5 rounded-lg bg-[#1F4E5F] hover:bg-[#163743] text-white text-[11px] font-bold transition"
                            >
                              Inspect & Evaluate
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-12 text-center text-slate-500">
                          <div className="max-w-md mx-auto space-y-1.5">
                            <p className="font-semibold text-slate-700 text-sm">No active student audits on record</p>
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

            {/* Detailed Audit Dossier & Evaluation Remarks Panel */}
            {selectedDossier && (
              <div className="bg-white rounded-2xl border-2 border-[#1F4E5F] shadow-xl p-6 sm:p-8 space-y-6 animate-fade-in">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase text-[#C68A2B]">
                      Student Audit Dossier • Enrollment #{selectedDossier.enrollment.id}
                    </span>
                    <h3 className="text-xl font-extrabold text-[#0a3d62]">
                      {selectedDossier.enrollment.user?.name} — {selectedDossier.enrollment.internship?.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedDossier.enrollment.user?.organizationOrCollege} • Status: {selectedDossier.enrollment.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDossier(null)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Logs Inspection */}
                  <div className="lg:col-span-7 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0a3d62]">
                      Submitted Git & Technical Logs ({selectedDossier.logs.length})
                    </h4>
                    {selectedDossier.logs.length === 0 ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                        No daily work logs submitted yet for this enrollment.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                        {selectedDossier.logs.map((l) => (
                          <div key={l.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <strong>{l.logDate} • {l.hoursLogged} hrs</strong>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                l.approvalStatus === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {l.approvalStatus}
                              </span>
                            </div>
                            <p className="text-slate-700">{l.taskDescription}</p>
                            {l.gitCommitOrPrLink && (
                              <a href={l.gitCommitOrPrLink} target="_blank" rel="noreferrer" className="text-[#3c6382] font-mono text-[11px] hover:underline inline-flex items-center gap-1">
                                <GitCommit className="w-3 h-3 text-[#C68A2B]" /> {l.gitCommitOrPrLink}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Evaluation Remarks CRUD */}
                  <div className="lg:col-span-5 space-y-4 bg-slate-50 p-5 rounded-xl border border-slate-200">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F4E5F] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#C68A2B]" />
                      {editingRemarkId ? `Edit Remark #${editingRemarkId}` : 'Record Academic Evaluation Remark'}
                    </h4>

                    <form onSubmit={handleSaveRemark} className="space-y-3 text-xs">
                      <select
                        value={remarkForm.recommendation}
                        onChange={(e) => setRemarkForm({ ...remarkForm, recommendation: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="SATISFACTORY_CREDIT_ELIGIBLE">Satisfactory — Academic Credit Eligible</option>
                        <option value="EXCELLENT_DISTINCTION">Commendable / Distinction Recommended</option>
                        <option value="NEEDS_MORE_HOURS">Needs Additional Logged Hours</option>
                        <option value="AUDIT_FLAGGED">Audit Attention Required</option>
                      </select>

                      <textarea
                        required
                        rows={3}
                        placeholder="Enter official university evaluation remark..."
                        value={remarkForm.remarkText}
                        onChange={(e) => setRemarkForm({ ...remarkForm, remarkText: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      />

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-2 rounded-lg bg-[#1F4E5F] hover:bg-[#163743] text-white font-bold uppercase tracking-wider transition"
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
                            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>

                    {(selectedDossier.remarks || []).length > 0 && (
                      <div className="space-y-2 pt-3 border-t border-slate-200">
                        {selectedDossier.remarks.map((r) => (
                          <div key={r.id} className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-bold text-[#0a3d62]">{r.recommendation}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRemarkId(r.id);
                                    setRemarkForm({ recommendation: r.recommendation, remarkText: r.remarkText });
                                  }}
                                  className="text-[#0a3d62] hover:underline"
                                  title="Edit Remark"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRemark(r.id)}
                                  className="text-red-600 hover:underline"
                                  title="Delete Remark"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-slate-700">{r.remarkText}</p>
                            <div className="text-[10px] text-slate-400">By {r.evaluatorName}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Global Evaluator Remarks Log */}
            {remarksList.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#0a3d62]">Recorded Evaluation Remarks ({remarksList.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {remarksList.map((r) => (
                    <div key={r.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-[#0a3d62]">{r.studentName} — {r.internshipTitle}</strong>
                        <button
                          type="button"
                          onClick={() => handleDeleteRemark(r.id)}
                          className="text-red-600 hover:underline"
                          title="Delete Remark"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-[#1F4E5F]">
                        {r.recommendation}
                      </span>
                      <p className="text-slate-700">{r.remarkText}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COURSES & INTERCONNECTIONS AUDIT (READ) */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#C68A2B] bg-[#fdf8ee] px-2.5 py-0.5 rounded border border-[#C68A2B]/30">
                    {c.curriculumCode}
                  </span>
                  <span className="text-xs font-bold text-[#1F4E5F]">
                    {c.enrolledCount || 0} / {c.maxSeats} Enrolled
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0a3d62]">{c.title}</h3>
                <p className="text-xs text-slate-600">{c.technology} • {c.duration} • {(c.modules || []).length} Modules</p>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-[11px] space-y-1.5">
                  <div className="font-bold text-[#0a3d62] flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Course Pathway Interconnections
                  </div>
                  <div>
                    <strong>Prerequisites:</strong>{' '}
                    {(c.interconnections?.prerequisites || []).length > 0
                      ? c.interconnections.prerequisites.map((p) => p.title).join(', ')
                      : 'Foundation Entry'}
                  </div>
                  <div>
                    <strong>Leads To:</strong>{' '}
                    {(c.interconnections?.nextTracks || []).length > 0
                      ? c.interconnections.nextTracks.map((n) => n.title).join(', ')
                      : 'Capstone Terminal Track'}
                  </div>
                  {c.interconnections?.linkedService && (
                    <div>
                      <strong>Corporate Practice:</strong> {c.interconnections.linkedService.title}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: INSTITUTIONAL MOUS AUDIT (READ) */}
        {activeTab === 'mous' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            {mous.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-slate-500">
                <School className="w-8 h-8 text-[#C68A2B] mx-auto" />
                <p className="font-bold text-slate-700">No executed institutional MOUs on file yet</p>
                <p>Institutional MOUs provisioned by the Corporate Administrator appear here for verification.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {mous.map((m) => (
                  <div key={m.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm text-[#0a3d62]">{m.collegeName}</strong>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200">
                        {m.collegeCode}
                      </span>
                    </div>
                    <div className="text-slate-600">Liaison: {m.contactPerson} ({m.contactEmail})</div>
                    <div className="text-slate-500">Signed: {m.mouSignDate} • Valid Until: {m.validUntil}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EvaluatorDashboardPage;
