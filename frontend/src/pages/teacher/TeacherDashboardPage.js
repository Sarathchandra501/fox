import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Users,
  CheckCircle2,
  GitCommit,
  Clock,
  Award,
  AlertCircle,
  GraduationCap
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';

const TeacherDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('courses');
  const [dashboardData, setDashboardData] = useState(null);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadTeacherDashboard = useCallback(async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setDashboardData(res.data?.data || {});
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load faculty workspace.');
    }
  }, []);

  useEffect(() => {
    loadTeacherDashboard();
  }, [loadTeacherDashboard]);

  const handleReviewLog = async (logId, action) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const feedback = (feedbackMap[logId] || '').trim();
      await api.patch(`/teacher/logs/${logId}/${action}`, feedback ? { feedback } : {});
      setStatusMessage(`Work log #${logId} ${action === 'approve' ? 'approved' : 'returned for revision'}.`);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to review student work log.');
    }
  };

  const profile = dashboardData?.profile || user || {};
  const assignedCourses = dashboardData?.assignedCourses || [];
  const cohortEnrollments = dashboardData?.enrollments || [];
  const cohortLogs = dashboardData?.logs || [];
  const pendingLogs = cohortLogs.filter((l) => l.approvalStatus === 'PENDING');

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Faculty Header */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071c30]/95 via-[#09243d]/90 to-[#041221]/95 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl p-6 sm:p-8">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#9b6a1b] via-[#e0a648] to-[#9b6a1b]" />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#f3c873] text-[11px] font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Faculty &amp; Instructor Console • ROLE_TEACHER</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-white">
                {profile.name || 'Technical Faculty'}
              </h1>
              <div className="text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{profile.designation || 'Technical Faculty & Mentor'}</span>
                {profile.qualification && <span className="text-slate-400">• {profile.qualification}</span>}
                {profile.departmentName && <span className="text-[#e0a648]">• {profile.departmentName}</span>}
                {profile.experienceYears > 0 && <span className="text-slate-400">• {profile.experienceYears} yrs exp</span>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0 text-center">
              <div className="bg-[#041221]/75 border border-white/10 rounded-xl px-4 py-3">
                <div className="text-[10px] font-bold uppercase text-slate-400">Courses</div>
                <div className="text-xl font-extrabold text-[#f3c873]">{assignedCourses.length}</div>
              </div>
              <div className="bg-[#041221]/75 border border-white/10 rounded-xl px-4 py-3">
                <div className="text-[10px] font-bold uppercase text-slate-400">Students</div>
                <div className="text-xl font-extrabold text-white">{cohortEnrollments.length}</div>
              </div>
              <div className="bg-[#041221]/75 border border-white/10 rounded-xl px-4 py-3">
                <div className="text-[10px] font-bold uppercase text-slate-400">Pending Logs</div>
                <div className="text-xl font-extrabold text-amber-300">{pendingLogs.length}</div>
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-4 pt-4 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
              {profile.bio}
            </p>
          )}
        </section>

        <RoleProfileBanner
          user={profile}
          roleCode="ROLE_TEACHER"
          roleTitle="Technical Faculty & Instructor"
          department={profile.departmentName || 'Technical Instruction Faculty'}
          defaultExpanded={false}
          responsibilities={[
            'Instruct assigned technical courses and mentor student cohorts',
            'Review and verify student daily Git commit logs and work hours',
            'Monitor attendance ratios and module completion across assigned tracks'
          ]}
          permissions={[
            'TEACHER_DASHBOARD_READ',
            'ASSIGNED_COURSES_MANAGE',
            'STUDENT_ROSTER_READ',
            'LOGS_APPROVE_REJECT'
          ]}
        />

        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Navigation Pill Tabs */}
        <div className="inline-flex p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1">
          {[
            { id: 'courses', label: `Assigned Courses (${assignedCourses.length})`, icon: BookOpen },
            { id: 'students', label: `Cohort Students (${cohortEnrollments.length})`, icon: Users },
            { id: 'logs', label: `Log Verification (${pendingLogs.length})`, icon: Clock }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-2 ${
                  active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="teacher-tab-pill"
                    className="absolute inset-0 rounded-xl bg-[#C68A2B]"
                  />
                )}
                <Icon className={`relative z-10 w-3.5 h-3.5 ${active ? 'text-slate-950' : 'text-[#e0a648]'}`} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: ASSIGNED COURSES */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assignedCourses.map((c) => {
              const enrolledHere = cohortEnrollments.filter((e) => e.internship?.id === c.id).length;
              return (
                <div key={c.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 space-y-3 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                      {c.curriculumCode}
                    </span>
                    <span className="text-xs font-semibold text-emerald-300">{enrolledHere} Students Enrolled</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{c.title}</h3>
                  <p className="text-xs text-slate-300">{c.technology} • {c.duration} • {(c.modules || []).length} Modules</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{c.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: COHORT STUDENTS ROSTER */}
        {activeTab === 'students' && (
          <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#C68A2B]" />
              <h2 className="text-base font-bold text-white">Students in Your Assigned Courses</h2>
            </div>
            {cohortEnrollments.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No students enrolled in your assigned courses yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3.5 px-6">Student</th>
                      <th className="py-3.5 px-6">Course Track</th>
                      <th className="py-3.5 px-6">Attendance</th>
                      <th className="py-3.5 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {cohortEnrollments.map((enr) => (
                      <tr key={enr.id} className="hover:bg-white/5">
                        <td className="py-3.5 px-6">
                          <div className="font-bold text-white">{enr.user?.name}</div>
                          <div className="text-[11px] text-slate-400">{enr.user?.email}</div>
                        </td>
                        <td className="py-3.5 px-6 text-slate-200">{enr.internship?.title}</td>
                        <td className="py-3.5 px-6 font-mono font-bold text-[#e0a648]">{enr.attendancePercentage ?? 100}%</td>
                        <td className="py-3.5 px-6">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                            {enr.status}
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

        {/* TAB 3: LOG VERIFICATION */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            {cohortLogs.length === 0 ? (
              <div className="bg-[#071c30]/75 p-10 text-center rounded-2xl border border-white/15 text-xs text-slate-400">
                No student daily logs submitted under your courses yet.
              </div>
            ) : (
              cohortLogs.map((log) => (
                <div key={log.id} className="bg-[#071c30]/85 p-6 rounded-2xl border border-white/15 shadow-lg space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div>
                      <strong className="text-sm text-white block">{log.studentName}</strong>
                      <span className="text-slate-300">{log.internshipTitle} • {log.logDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.approvalStatus === 'APPROVED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : log.approvalStatus === 'REJECTED'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-amber-500/20 text-amber-200'
                      }`}>
                        {log.approvalStatus}
                      </span>
                      <span className="font-mono font-bold text-[#e0a648]">{log.hoursLogged} hrs</span>
                    </div>
                  </div>
                  <p className="text-slate-200">{log.taskDescription}</p>
                  {log.gitCommitOrPrLink && (
                    <a href={log.gitCommitOrPrLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#e0a648] hover:underline font-mono">
                      <GitCommit className="w-3.5 h-3.5" /> {log.gitCommitOrPrLink}
                    </a>
                  )}
                  {log.approvalStatus === 'PENDING' && (
                    <div className="pt-2 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Faculty review note..."
                        value={feedbackMap[log.id] || ''}
                        onChange={(e) => setFeedbackMap({ ...feedbackMap, [log.id]: e.target.value })}
                        className="flex-1 px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleReviewLog(log.id, 'reject')}
                        className="px-4 py-2 rounded-xl border border-red-400/35 bg-red-500/10 text-red-200 font-bold"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewLog(log.id, 'approve')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" /> Approve
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboardPage;
