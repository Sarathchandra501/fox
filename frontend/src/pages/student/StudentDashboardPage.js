import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  PlusCircle,
  GitCommit,
  Award,
  BookOpen,
  ArrowRight,
  X,
  Edit3,
  Trash2,
  GitBranch,
  Layers,
  ShieldAlert,
  UserCheck
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import { useModalLock } from '../../components/common/useModalLock';

const StudentDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('logbook');
  const [enrollments, setEnrollments] = useState([]);
  const [catalogCourses, setCatalogCourses] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [overview, setOverview] = useState(null);
  const [myGrievances, setMyGrievances] = useState([]);

  // Create / Edit Log Modal State
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [taskDescription, setTaskDescription] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState('');
  const [hoursLogged, setHoursLogged] = useState('8.00');
  const [gitCommit, setGitCommit] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  // Grievance Form State
  const [grievanceForm, setGrievanceForm] = useState({
    category: 'TECHNICAL_MENTORSHIP',
    priority: 'MEDIUM',
    subject: '',
    description: ''
  });

  // Profile Edit State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    organizationOrCollege: user?.organizationOrCollege || ''
  });

  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [warningMsg, setWarningMsg] = useState('');

  useModalLock(showLogModal, () => setShowLogModal(false));

  const loadEnrollmentDetails = useCallback(async (enrollmentId) => {
    try {
      const [overviewRes, logsRes] = await Promise.all([
        api.get(`/student/overview/${enrollmentId}`),
        api.get(`/student/logs/${enrollmentId}`)
      ]);
      setOverview(overviewRes.data.data);
      setLogs(logsRes.data.data || []);
    } catch (err) {
      console.error('Error fetching details', err);
    }
  }, []);

  const fetchStudentData = useCallback(async () => {
    try {
      const [enrRes, catRes, grievRes] = await Promise.allSettled([
        api.get('/student/enrollments'),
        api.get('/internships/catalog'),
        api.get('/grievances/my-tickets')
      ]);

      if (catRes.status === 'fulfilled') {
        setCatalogCourses(catRes.value.data?.data || []);
      }
      if (grievRes.status === 'fulfilled') {
        setMyGrievances(grievRes.value.data?.data || []);
      }

      const list = enrRes.status === 'fulfilled' ? (enrRes.value.data?.data || []) : [];
      setEnrollments(list);
      if (list.length > 0) {
        setSelectedEnrollment((prev) => {
          const matched = prev ? list.find((item) => item.id === prev.id) : null;
          const target = matched || list[0];
          loadEnrollmentDetails(target.id);
          return target;
        });
      } else {
        setSelectedEnrollment(null);
        setOverview({
          totalHoursApproved: 0,
          totalLogsSubmitted: 0,
          approvedLogsCount: 0,
          attendancePercentage: 0
        });
        setLogs([]);
      }
    } catch (err) {
      setEnrollments([]);
      setSelectedEnrollment(null);
    }
  }, [loadEnrollmentDetails]);

  useEffect(() => {
    fetchStudentData();
  }, [fetchStudentData]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        organizationOrCollege: user.organizationOrCollege || ''
      });
    }
  }, [user]);

  const openCreateModal = () => {
    if (!selectedEnrollment) {
      setWarningMsg('Please enroll in a course track first before logging daily work.');
      return;
    }
    setEditingLogId(null);
    setLogDate(new Date().toISOString().split('T')[0]);
    setTaskDescription('');
    setLearningOutcomes('');
    setHoursLogged('8.00');
    setGitCommit('');
    setWarningMsg('');
    setShowLogModal(true);
  };

  const openEditLogModal = (log) => {
    setEditingLogId(log.id);
    setLogDate(log.logDate);
    setTaskDescription(log.taskDescription || '');
    setLearningOutcomes(log.learningOutcomes || '');
    setHoursLogged(String(log.hoursLogged || '8.00'));
    setGitCommit(log.gitCommitOrPrLink || '');
    setShowLogModal(true);
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEnrollment) return;
    setSubmittingLog(true);
    setFeedbackMsg('');
    setWarningMsg('');

    try {
      const payload = {
        enrollmentId: selectedEnrollment.id,
        logDate,
        taskDescription,
        learningOutcomes,
        hoursLogged: parseFloat(hoursLogged),
        gitCommitOrPrLink: gitCommit
      };

      if (editingLogId) {
        const res = await api.put(`/student/logs/${editingLogId}`, payload);
        setLogs(logs.map((l) => (l.id === editingLogId ? res.data.data : l)));
        setFeedbackMsg(`Work log #${editingLogId} updated and resubmitted for mentor verification.`);
      } else {
        const res = await api.post('/student/logs', payload);
        setLogs([res.data.data, ...logs]);
        setOverview((prev) =>
          prev ? { ...prev, totalLogsSubmitted: (prev.totalLogsSubmitted || 0) + 1 } : prev
        );
        setFeedbackMsg('Daily log submitted for mentor verification.');
      }

      setShowLogModal(false);
      setEditingLogId(null);
      setTaskDescription('');
      setLearningOutcomes('');
      setGitCommit('');
    } catch (err) {
      setWarningMsg(
        err.response?.data?.message ||
          'Unable to save daily log. Please verify permissions and try again.'
      );
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleDeleteLog = async (logId) => {
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      await api.delete(`/student/logs/${logId}`);
      setLogs(logs.filter((l) => l.id !== logId));
      setFeedbackMsg(`Pending daily log #${logId} deleted.`);
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to delete daily log.');
    }
  };

  const handleEnrollCourse = async (internshipId) => {
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      const res = await api.post('/student/enroll', { internshipId });
      const newEnr = res.data.data;
      setFeedbackMsg(res.data.message || 'Successfully enrolled in course track.');
      await fetchStudentData();
      if (newEnr) {
        setSelectedEnrollment(newEnr);
        loadEnrollmentDetails(newEnr.id);
      }
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to enroll in selected course.');
    }
  };

  const handleToggleModule = async (enrollmentId, moduleId) => {
    setWarningMsg('');
    try {
      const res = await api.patch(`/student/enrollments/${enrollmentId}/modules`, { moduleId });
      const updated = res.data.data;
      setEnrollments(enrollments.map((e) => (e.id === enrollmentId ? { ...e, completedModuleIds: updated.completedModuleIds } : e)));
      if (selectedEnrollment?.id === enrollmentId) {
        setSelectedEnrollment((prev) => ({ ...prev, completedModuleIds: updated.completedModuleIds }));
      }
      setFeedbackMsg('Course module completion state updated.');
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to update module progress.');
    }
  };

  const handleWithdrawEnrollment = async (enrollmentId) => {
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      await api.delete(`/student/enrollments/${enrollmentId}`);
      setFeedbackMsg(`Withdrawn from course enrollment #${enrollmentId}.`);
      await fetchStudentData();
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to withdraw from course.');
    }
  };

  const handleGrievanceSubmit = async (e) => {
    e.preventDefault();
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      const res = await api.post('/grievances/submit', grievanceForm);
      setMyGrievances([res.data.data, ...myGrievances]);
      setGrievanceForm({
        category: 'TECHNICAL_MENTORSHIP',
        priority: 'MEDIUM',
        subject: '',
        description: ''
      });
      setFeedbackMsg(
        res.data?.message ||
          `Ticket ${res.data.data.ticketCode || `#${res.data.data.id}`} submitted (${res.data.data.priority} priority).`
      );
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to submit grievance.');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      const res = await api.put('/auth/me', profileForm);
      localStorage.setItem('digifox_user', JSON.stringify(res.data.data));
      setFeedbackMsg('Student profile details updated successfully.');
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const activeCourse = selectedEnrollment?.internship;
  const courseModules = activeCourse?.modules || [];
  const completedModuleIds = selectedEnrollment?.completedModuleIds || [];
  const moduleProgressPct =
    courseModules.length > 0
      ? Math.round((completedModuleIds.length / courseModules.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-transparent py-10 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Top Welcome Header */}
        <div className="bg-[#071c30]/85 backdrop-blur-xl text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-white/[0.08]">
          <div>
            <div className="text-xs uppercase font-bold tracking-widest text-[#e0a648] mb-1">
              Student Intern Portal • ROLE_STUDENT Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading">
              Welcome back, {user?.name || 'Student Intern'}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              {user?.organizationOrCollege || selectedEnrollment?.user?.organizationOrCollege || 'Registered Student Intern'}
              {user?.enrollmentNumber ? ` • USN/ID: ${user.enrollmentNumber}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-sheen h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold transition shadow inline-flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> Log Daily Work
            </button>
          </div>
        </div>

        {/* Role Belongings, Responsibilities & Authorization Panel */}
        <RoleProfileBanner
          user={user}
          roleCode="ROLE_STUDENT"
          roleTitle="Technical Engineering Intern"
          department="Applied Engineering & Cloud Software Labs"
          responsibilities={[
            'Enroll in curriculum-mapped internship tracks and follow interconnected learning pathways',
            'Complete structured course modules and maintain minimum 75% verified attendance',
            'Submit authentic daily technical logs with Git commit or Pull Request URLs',
            'Revise flagged logs upon mentor feedback and raise grievance tickets when blocked'
          ]}
          permissions={[
            'COURSES_BROWSE_ENROLL',
            'MODULE_PROGRESS_UPDATE',
            'DAILY_LOGS_SELF_CRUD',
            'PERSONAL_ATTENDANCE_READ',
            'GRIEVANCE_SUBMIT_TRACK',
            'PROFILE_SELF_UPDATE'
          ]}
        />

        {warningMsg && (
          <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs flex items-center justify-between gap-2 animate-fade-in">
            <span>{warningMsg}</span>
            <button type="button" onClick={() => setWarningMsg('')} className="font-bold hover:underline shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {feedbackMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/15 gap-4 sm:gap-6 overflow-x-auto whitespace-nowrap">
          {[
            { id: 'logbook', label: `Daily Logbook & Progress (${logs.length})` },
            { id: 'courses', label: `Courses & Interconnections (${enrollments.length} Enrolled)` },
            { id: 'grievances', label: `Grievances & Profile (${myGrievances.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-3 text-xs font-bold uppercase tracking-wider transition shrink-0 ${
                activeTab === tab.id ? 'text-[#e0a648]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.span
                  layoutId="student-tab-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#C68A2B]"
                />
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: DAILY LOGBOOK & METRICS */}
        {activeTab === 'logbook' && (
          <div className="space-y-6">
            {!selectedEnrollment && (
              <div className="bg-amber-500/15 backdrop-blur-md border border-amber-400/35 rounded-2xl p-6 text-center space-y-3">
                <h3 className="text-base font-bold text-[#e0a648]">
                  No Active Course Enrollment Found
                </h3>
                <p className="text-xs text-slate-200 max-w-lg mx-auto">
                  Switch to the <strong>Courses & Interconnections</strong> tab or browse the catalog to enroll in a technical track and activate daily Git logging.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('courses')}
                    className="btn-sheen inline-flex items-center gap-1.5 px-4 py-2 bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-bold rounded-lg transition"
                  >
                    Enroll in a Course <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    to="/internships"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-bold rounded-lg transition"
                  >
                    View Public Catalog
                  </Link>
                </div>
              </div>
            )}

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendance Metric</span>
                  <Clock className="w-5 h-5 text-slate-400" />
                </div>
                <div className="text-3xl font-extrabold text-white mt-3">
                  {overview?.attendancePercentage ?? 0}%
                </div>
                {!selectedEnrollment ? (
                  <div className="text-[11px] text-slate-400 font-medium mt-1">
                    Enroll in a course to track attendance
                  </div>
                ) : (overview?.attendancePercentage ?? 0) >= 75 ? (
                  <div className="text-[11px] text-emerald-400 font-semibold mt-1">
                    ✓ Complies with 75% minimum attendance rule
                  </div>
                ) : (
                  <div className="text-[11px] text-amber-300 font-semibold mt-1">
                    Below 75% minimum attendance threshold
                  </div>
                )}
              </div>

              <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Approved Work Hours</span>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-extrabold text-white mt-3">
                  {overview?.totalHoursApproved ?? 0} hrs
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Target requirement: 480 technical hours
                </div>
              </div>

              <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Daily Logs Verified</span>
                  <BookOpen className="w-5 h-5 text-[#C68A2B]" />
                </div>
                <div className="text-3xl font-extrabold text-white mt-3">
                  {overview?.approvedLogsCount ?? 0} {(overview?.approvedLogsCount ?? 0) === 1 ? 'Log' : 'Logs'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {logs.length} total submitted • Course Modules: {moduleProgressPct}%
                </div>
              </div>

              <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/[0.08] shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Enrollment Status</span>
                  <Award className="w-5 h-5 text-[#C68A2B]" />
                </div>
                <div className={`text-2xl font-extrabold mt-3 ${selectedEnrollment ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {selectedEnrollment ? selectedEnrollment.status : 'NOT ENROLLED'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate">
                  Mentor: {selectedEnrollment?.mentorName?.split(',')[0] || (selectedEnrollment ? 'Lead Mentor' : 'None')}
                </div>
              </div>
            </div>

            {/* Daily Logbook Table with Edit & Delete CRUD */}
            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl overflow-hidden">
              <div className="p-6 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Verifiable Technical Logbook</h2>
                  <span className="text-xs text-slate-400">
                    Create, revise pending/flagged entries, or remove mistaken pending logs
                  </span>
                </div>
                {enrollments.length > 1 ? (
                  <select
                    aria-label="Select Enrolled Internship Track"
                    value={selectedEnrollment?.id || ''}
                    onChange={(e) => {
                      const found = enrollments.find((item) => String(item.id) === e.target.value);
                      if (found) {
                        setSelectedEnrollment(found);
                        loadEnrollmentDetails(found.id);
                      }
                    }}
                    className="text-xs font-bold text-slate-200 bg-[#041221]/85 px-3 py-1.5 rounded-lg border border-white/10 focus:outline-none focus:border-[#C68A2B]"
                  >
                    {enrollments.map((enr) => (
                      <option className="bg-[#061e33] text-white" key={enr.id} value={enr.id}>
                        Track: {enr.internship?.title || `Enrollment #${enr.id}`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-medium text-slate-300 bg-white/[0.05] px-3 py-1.5 rounded-lg border border-white/[0.08]">
                    Track: {selectedEnrollment?.internship?.title || 'No Active Track'}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase tracking-wider border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3.5 px-6">Date</th>
                      <th className="py-3.5 px-6">Technical Tasks Completed</th>
                      <th className="py-3.5 px-6">Hours</th>
                      <th className="py-3.5 px-6">Git Evidence</th>
                      <th className="py-3.5 px-6">Status & Feedback</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {logs.length > 0 ? (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-4 px-6 font-semibold text-slate-200 whitespace-nowrap">
                            {log.logDate}
                          </td>
                          <td className="py-4 px-6 max-w-md">
                            <p className="font-semibold text-white leading-snug">{log.taskDescription}</p>
                            {log.learningOutcomes && (
                              <p className="text-[11px] text-slate-400 mt-1">
                                <strong className="text-slate-300">Outcome:</strong> {log.learningOutcomes}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-6 font-mono font-bold text-[#e0a648] whitespace-nowrap">
                            {log.hoursLogged} hrs
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            {log.gitCommitOrPrLink ? (
                              <a
                                href={log.gitCommitOrPrLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#e0a648] hover:underline font-mono text-[11px]"
                              >
                                <GitCommit className="w-3.5 h-3.5 text-[#C68A2B]" /> view commit
                              </a>
                            ) : (
                              <span className="text-slate-500 text-[11px]">N/A</span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${
                                log.approvalStatus === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                  : log.approvalStatus === 'REJECTED'
                                  ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                              }`}
                            >
                              {log.approvalStatus}
                            </span>
                            {log.mentorFeedback && (
                              <p className="text-[11px] text-slate-300 italic">"{log.mentorFeedback}"</p>
                            )}
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            {log.approvalStatus !== 'APPROVED' ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditLogModal(log)}
                                  className="p-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-slate-200"
                                  title="Edit / Revise Log"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLog(log.id)}
                                  className="p-1.5 rounded-lg border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-red-300"
                                  title="Delete Pending Log"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] font-semibold text-slate-400">Locked</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-10 text-center text-slate-400">
                          <div className="max-w-sm mx-auto space-y-1">
                            <p className="font-semibold text-slate-200 text-xs">No technical work logs submitted yet</p>
                            <p className="text-[11px] text-slate-400">
                              Click "Log Daily Work" above to submit daily tasks and Git commit links.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COURSES, MODULES & INTERCONNECTIONS */}
        {activeTab === 'courses' && (
          <div className="space-y-8">
            {/* Enrolled Course Modules & Pathway Interconnections */}
            {selectedEnrollment && activeCourse && (
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                      ACTIVE ENROLLED COURSE • {activeCourse.curriculumCode}
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-2">{activeCourse.title}</h2>
                    <p className="text-xs text-slate-300 mt-0.5">{activeCourse.technology} • {activeCourse.duration}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Module Progress</span>
                      <span className="text-lg font-extrabold text-[#e0a648]">{moduleProgressPct}%</span>
                    </div>
                    {selectedEnrollment.status !== 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => handleWithdrawEnrollment(selectedEnrollment.id)}
                        className="px-3.5 py-2 rounded-lg border border-red-400/35 bg-red-500/10 text-red-200 hover:bg-red-500/20 text-xs font-bold transition"
                      >
                        Withdraw Track
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Course Modules Checklist */}
                  <div className="lg:col-span-7 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                      Course Syllabus Modules (Click to Mark Completed)
                    </h3>
                    {courseModules.map((mod, idx) => {
                      const done = completedModuleIds.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => handleToggleModule(selectedEnrollment.id, mod.id)}
                          className={`w-full text-left p-4 rounded-xl border transition flex items-center justify-between gap-3 ${
                            done
                              ? 'bg-emerald-500/15 border-emerald-400/35 text-white'
                              : 'bg-[#041221]/70 hover:bg-white/5 border-white/10 text-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${done ? 'text-emerald-400' : 'text-slate-500'}`} />
                            <div>
                              <div className="text-xs font-bold">
                                Module {idx + 1}: {mod.title}
                              </div>
                              <div className="text-[11px] text-slate-400">Allocated Effort: {mod.hours} Hours</div>
                            </div>
                          </div>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 border border-white/15 text-slate-300'
                          }`}>
                            {done ? 'Completed' : 'In Progress'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Course Pathway Interconnections */}
                  <div className="lg:col-span-5 bg-[#041221]/75 p-5 rounded-xl border border-white/10 space-y-4 text-xs">
                    <div className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4 text-[#C68A2B]" /> Course Pathway Interconnections
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1">Prerequisite Courses:</span>
                      {(activeCourse.interconnections?.prerequisites || []).length > 0 ? (
                        activeCourse.interconnections.prerequisites.map((p) => (
                          <div key={p.id} className="p-2.5 rounded-lg bg-white/5 border border-white/10 mb-1.5 font-semibold text-white">
                            ← {p.title} <span className="font-mono text-[10px] text-slate-400">({p.curriculumCode})</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-[11px] text-slate-400 italic">Entry-level foundation track (No prior track required)</div>
                      )}
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1">Recommended Next Interconnected Courses:</span>
                      {(activeCourse.interconnections?.nextTracks || []).length > 0 ? (
                        activeCourse.interconnections.nextTracks.map((n) => (
                          <div key={n.id} className="p-2.5 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/35 mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-bold text-[#e0a648]">→ {n.title}</span>
                            {!enrollments.some((e) => e.internship?.id === n.id) && (
                              <button
                                type="button"
                                onClick={() => handleEnrollCourse(n.id)}
                                className="px-2.5 py-1 rounded bg-[#C68A2B] text-slate-950 text-[10px] font-bold shrink-0"
                              >
                                Enroll Next
                              </button>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="text-[11px] text-slate-400 italic">Capstone specialization track</div>
                      )}
                    </div>

                    {activeCourse.interconnections?.linkedService && (
                      <div className="pt-2 border-t border-white/10">
                        <span className="text-[11px] font-semibold text-slate-400 block mb-1">Linked Enterprise Practice:</span>
                        <Link
                          to={`/services#${activeCourse.interconnections.linkedService.id}`}
                          className="inline-flex items-center gap-1.5 font-bold text-[#e0a648] hover:underline"
                        >
                          <Layers className="w-3.5 h-3.5 text-[#C68A2B]" />
                          {activeCourse.interconnections.linkedService.title}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Available Courses Directory for Direct Enrollment */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Available Courses & Pathway Enrollment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {catalogCourses.map((course) => {
                  const isEnrolled = enrollments.some((e) => e.internship?.id === course.id);
                  return (
                    <div key={course.id} className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/[0.08] p-6 shadow-lg flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-slate-200">
                            {course.technology}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 font-medium">{course.curriculumCode}</span>
                        </div>
                        <h4 className="text-base font-bold text-white">{course.title}</h4>
                        <p className="text-xs text-slate-300">{course.description}</p>
                        {(course.interconnections?.nextTracks || []).length > 0 && (
                          <div className="text-[11px] text-slate-300 font-semibold pt-1">
                            Leads to → {course.interconnections.nextTracks.map(n => n.title).join(', ')}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                        <span className="text-xs text-slate-400 font-semibold">{course.duration} • {(course.modules || []).length} Modules</span>
                        {isEnrolled ? (
                          <span className="text-xs font-bold text-emerald-300 bg-emerald-500/15 px-3 py-1.5 rounded-lg border border-emerald-400/30">
                            ✓ Enrolled
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEnrollCourse(course.id)}
                            className="btn-sheen px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-bold transition"
                          >
                            Enroll Now
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MY GRIEVANCES & SELF PROFILE CRUD */}
        {activeTab === 'grievances' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Submit & Track Grievances */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-6 space-y-4">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-[#C68A2B]" /> Submit Grievance Ticket
                </h2>
                <form onSubmit={handleGrievanceSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={grievanceForm.category}
                      onChange={(e) => setGrievanceForm({ ...grievanceForm, category: e.target.value })}
                      className="px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33] text-white" value="TECHNICAL_MENTORSHIP">Technical Mentorship</option>
                      <option className="bg-[#061e33] text-white" value="ATTENDANCE_LOGS">Attendance & Daily Logs</option>
                      <option className="bg-[#061e33] text-white" value="CERTIFICATION">Certificate & Credits</option>
                      <option className="bg-[#061e33] text-white" value="OTHER">General Concern</option>
                    </select>
                    <select
                      value={grievanceForm.priority}
                      onChange={(e) => setGrievanceForm({ ...grievanceForm, priority: e.target.value })}
                      className="px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33] text-white" value="LOW">Low Priority (72h SLA)</option>
                      <option className="bg-[#061e33] text-white" value="MEDIUM">Medium Priority (48h SLA)</option>
                      <option className="bg-[#061e33] text-white" value="HIGH">High Priority (24h SLA)</option>
                      <option className="bg-[#061e33] text-white" value="CRITICAL">Critical Priority (4h SLA)</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Grievance subject..."
                    value={grievanceForm.subject}
                    onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Detailed explanation..."
                    value={grievanceForm.description}
                    onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                  <button
                    type="submit"
                    className="btn-sheen px-5 py-2.5 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition"
                  >
                    Submit Ticket
                  </button>
                </form>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">My Grievance Tickets ({myGrievances.length})</h3>
                {myGrievances.length === 0 ? (
                  <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-xl border border-white/15 text-xs text-slate-400 text-center">
                    No grievance tickets submitted.
                  </div>
                ) : (
                  myGrievances.map((g) => (
                    <div key={g.id} className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#e0a648]">
                            {g.ticketCode || `#${g.id}`}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#0f2942] border border-white/10 text-[10px] font-bold text-slate-200">
                            {g.priority} &bull; {g.slaHours || 48}h SLA
                          </span>
                          <strong className="text-white">{g.subject}</strong>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          g.status === 'RESOLVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        }`}>
                          {g.status}
                        </span>
                      </div>
                      <p className="text-slate-300">{g.description}</p>
                      <div className="text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
                        <span>Desk: <strong className="text-slate-200">{g.assignedDesk || 'Academic & Support Desk'}</strong></span>
                        <span>Registered Email: <strong className="text-slate-200">{g.requesterEmail || user?.email}</strong></span>
                      </div>
                      {g.adminResponse && (
                        <div className="bg-[#C68A2B]/15 p-2.5 rounded border border-[#C68A2B]/35 text-slate-200">
                          <strong className="text-[#e0a648]">Ombudsman Response:</strong> {g.adminResponse}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Update Student Profile */}
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-6 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#C68A2B]" /> Update Intern Belongings & Profile
              </h2>
              <form onSubmit={handleProfileSave} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">College / Institution</label>
                  <input
                    type="text"
                    value={profileForm.organizationOrCollege}
                    onChange={(e) => setProfileForm({ ...profileForm, organizationOrCollege: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Create / Edit Daily Work Log */}
        {showLogModal && createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overscroll-contain">
            <div className="bg-[#071c30]/95 backdrop-blur-xl rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain p-6 sm:p-8 shadow-2xl border border-white/15 space-y-6 relative text-slate-100">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {editingLogId ? `Revise Daily Log #${editingLogId}` : 'Submit Daily Work Log'}
                  </h3>
                  <span className="text-xs text-slate-400">Record Git-evidenced engineering work for mentor approval</span>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setShowLogModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-200 uppercase mb-1">Log Date *</label>
                    <input
                      type="date"
                      required
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-200 uppercase mb-1">Hours Spent *</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="14"
                      required
                      value={hoursLogged}
                      onChange={(e) => setHoursLogged(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">Technical Task Description *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Specify code modules, APIs created, or bug fixes implemented..."
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">Key Learning Outcomes</label>
                  <textarea
                    rows={2}
                    placeholder="Concepts mastered (e.g., Hibernate caching, React memoization)..."
                    value={learningOutcomes}
                    onChange={(e) => setLearningOutcomes(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">Git Commit / PR Link (Proof of Work)</label>
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={gitCommit}
                    onChange={(e) => setGitCommit(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs font-mono text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowLogModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-500/45 bg-[#102b44] hover:bg-[#163858] text-xs font-semibold text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingLog}
                    className="btn-sheen px-5 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold uppercase transition disabled:bg-slate-700 disabled:text-slate-300"
                  >
                    {submittingLog ? 'Saving...' : editingLogId ? 'Save Revisions' : 'Submit Log'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
      </div>
    </div>
  );
};

export default StudentDashboardPage;
