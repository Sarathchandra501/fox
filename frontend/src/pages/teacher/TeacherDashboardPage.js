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
  GraduationCap,
  Video,
  CalendarCheck,
  Edit3,
  Trash2,
  Eye,
  Plus,
  X,
  Upload,
  Link as LinkIcon
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import CourseVideoPlayer from '../../components/common/CourseVideoPlayer';

const TeacherDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('courses');
  const [dashboardData, setDashboardData] = useState(null);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Shared Course Edit state
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    technology: '',
    duration: '',
    level: '',
    description: '',
    syllabusSummary: ''
  });
  const [savingCourse, setSavingCourse] = useState(false);

  // Course Videos Manager state
  const [videoCourse, setVideoCourse] = useState(null);
  const [courseVideos, setCourseVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [videoUploadMode, setVideoUploadMode] = useState('URL');
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [videoForm, setVideoForm] = useState({
    title: '',
    videoUrl: '',
    durationLabel: 'Recorded Session',
    moduleId: '',
    description: ''
  });
  const [videoFile, setVideoFile] = useState(null);
  const [savingVideo, setSavingVideo] = useState(false);

  // Student Profile Modal state
  const [studentProfileData, setStudentProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Attendance Marking state
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attendanceRemarks, setAttendanceRemarks] = useState({});
  const [markingAttendanceId, setMarkingAttendanceId] = useState(null);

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

  // Shared Course Edit Handlers
  const openEditCourse = (course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title || '',
      technology: course.technology || '',
      duration: course.duration || '',
      level: course.level || '',
      description: course.description || '',
      syllabusSummary: course.syllabusSummary || ''
    });
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!editingCourse) return;
    setSavingCourse(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.put(`/admin/internships/${editingCourse.id}`, courseForm);
      setStatusMessage(`Course "${courseForm.title}" updated.`);
      setEditingCourse(null);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update course.');
    } finally {
      setSavingCourse(false);
    }
  };

  // Course Video Manager Handlers
  const loadCourseVideos = async (course) => {
    setVideoCourse(course);
    setVideosLoading(true);
    setPreviewVideo(null);
    setEditingVideoId(null);
    setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
    setVideoFile(null);
    try {
      const res = await api.get(`/admin/internships/${course.id}/videos`);
      const list = res.data?.data || [];
      setCourseVideos(list);
      if (list.length > 0) setPreviewVideo(list[0]);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load course videos.');
    } finally {
      setVideosLoading(false);
    }
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    if (!videoCourse) return;
    setSavingVideo(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      if (editingVideoId) {
        await api.put(`/admin/internships/${videoCourse.id}/videos/${editingVideoId}`, videoForm);
        setStatusMessage(`Video "${videoForm.title}" updated.`);
      } else if (videoUploadMode === 'FILE' && videoFile) {
        const fd = new FormData();
        fd.append('title', videoForm.title);
        fd.append('description', videoForm.description);
        fd.append('durationLabel', videoForm.durationLabel);
        fd.append('moduleId', videoForm.moduleId);
        fd.append('video', videoFile);
        await api.post(`/admin/internships/${videoCourse.id}/videos/upload`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setStatusMessage(`Video "${videoForm.title}" uploaded.`);
      } else {
        await api.post(`/admin/internships/${videoCourse.id}/videos`, videoForm);
        setStatusMessage(`Video "${videoForm.title}" added.`);
      }
      setEditingVideoId(null);
      setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
      setVideoFile(null);
      await loadCourseVideos(videoCourse);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save course video.');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleEditVideo = (v) => {
    setEditingVideoId(v.id);
    setVideoUploadMode('URL');
    setVideoForm({
      title: v.title || '',
      videoUrl: v.videoUrl || '',
      durationLabel: v.durationLabel || 'Recorded Session',
      moduleId: v.moduleId || '',
      description: v.description || ''
    });
  };

  const handleDeleteVideo = async (videoId) => {
    if (!videoCourse) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/admin/internships/${videoCourse.id}/videos/${videoId}`);
      setStatusMessage('Course video removed.');
      await loadCourseVideos(videoCourse);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to remove course video.');
    }
  };

  // Student Profile Handler
  const handleViewStudentProfile = async (studentId) => {
    if (!studentId) return;
    setProfileLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get(`/teacher/students/${studentId}/profile`);
      setStudentProfileData(res.data?.data || null);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load student profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  // Student Attendance Marking Handler
  const handleMarkAttendance = async (enrollment, status) => {
    if (!enrollment?.user?.id) return;
    setMarkingAttendanceId(`${enrollment.id}-${status}`);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.post('/teacher/attendance', {
        targetUserId: enrollment.user.id,
        courseId: enrollment.internship?.id || null,
        date: attendanceDate,
        status,
        remarks: (attendanceRemarks[enrollment.id] || '').trim()
      });
      setStatusMessage(`Marked ${enrollment.user.name} as ${status} for ${attendanceDate}.`);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to mark attendance.');
    } finally {
      setMarkingAttendanceId(null);
    }
  };

  const profile = dashboardData?.profile || user || {};
  const assignedCourses = dashboardData?.assignedCourses || [];
  const cohortEnrollments = dashboardData?.enrollments || [];
  const cohortLogs = dashboardData?.logs || [];
  const attendanceLedger = dashboardData?.attendance || [];
  const pendingLogs = cohortLogs.filter((l) => l.approvalStatus === 'PENDING');

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Faculty Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 sm:p-8 shadow-xl space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#e0a648]">
                Teacher &amp; Faculty Workspace
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
                {profile.name || 'Technical Faculty'}
              </h1>
              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
                <span>{profile.designation || 'Technical Faculty & Mentor'}</span>
                {profile.qualification && <span className="text-slate-400">• {profile.qualification}</span>}
                {profile.departmentName && <span className="text-[#e0a648]">• {profile.departmentName}</span>}
                {profile.experienceYears > 0 && <span className="text-slate-400">• {profile.experienceYears} yrs exp</span>}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-[#041221]/80 px-4 py-2.5 rounded-xl border border-white/10">
                <div className="text-[10px] font-bold uppercase text-slate-400">Courses</div>
                <div className="text-xl font-extrabold text-[#f3c873]">{assignedCourses.length}</div>
              </div>
              <div className="bg-[#041221]/80 px-4 py-2.5 rounded-xl border border-white/10">
                <div className="text-[10px] font-bold uppercase text-slate-400">Students</div>
                <div className="text-xl font-extrabold text-emerald-300">{cohortEnrollments.length}</div>
              </div>
              <div className="bg-[#041221]/80 px-4 py-2.5 rounded-xl border border-white/10">
                <div className="text-[10px] font-bold uppercase text-slate-400">Pending Logs</div>
                <div className="text-xl font-extrabold text-amber-300">{pendingLogs.length}</div>
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="text-xs text-slate-300 bg-[#041221]/70 px-4 py-3 rounded-xl border border-white/10">
              {profile.bio}
            </p>
          )}
        </motion.div>

        <RoleProfileBanner
          user={profile}
          roleTitle="Technical Faculty & Mentor"
          department={profile.departmentName || 'Technical Instruction Faculty'}
          responsibilities={[
            'Manage assigned courses, syllabus modules, and lecture videos',
            'Track student enrollment, module progress, profiles, and attendance',
            'Verify student daily Git logs and mentor cohort delivery'
          ]}
          permissions={[
            'ASSIGNED_COURSES_MANAGE',
            'COURSE_VIDEOS_CRUD',
            'STUDENT_ATTENDANCE_MARK',
            'STUDENT_WORKLOGS_REVIEW'
          ]}
        />

        {statusMessage && (
          <div className="bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="bg-red-500/15 border border-red-400/35 text-red-200 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Navigation Pill Tabs */}
        <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1">
          {[
            { id: 'courses', label: `Assigned Courses (${assignedCourses.length})`, icon: BookOpen },
            { id: 'students', label: `Students & Progress (${cohortEnrollments.length})`, icon: Users },
            { id: 'attendance', label: `Attendance (${attendanceLedger.length})`, icon: CalendarCheck },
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

        {/* TAB 1: ASSIGNED COURSES & SHARED COURSE/VIDEO MANAGEMENT */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assignedCourses.length === 0 ? (
              <div className="md:col-span-2 bg-[#071c30]/75 p-10 text-center rounded-2xl border border-white/15 text-xs text-slate-400">
                No courses assigned to your faculty profile yet. Ask Corporate Admin to assign courses.
              </div>
            ) : (
              assignedCourses.map((c) => {
                const enrolledHere = cohortEnrollments.filter((e) => e.internship?.id === c.id).length;
                return (
                  <div key={c.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 space-y-3 shadow-lg flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                          {c.curriculumCode}
                        </span>
                        <span className="text-xs font-semibold text-emerald-300">{enrolledHere} Students • {c.videosCount || 0} Videos</span>
                      </div>
                      <h3 className="text-base font-bold text-white">{c.title}</h3>
                      <p className="text-xs text-slate-300">{c.technology} • {c.duration} • {(c.modules || []).length} Modules</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{c.description}</p>
                    </div>
                    <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEditCourse(c)}
                        className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#e0a648]" />
                        Manage Course
                      </button>
                      <button
                        type="button"
                        onClick={() => loadCourseVideos(c)}
                        className="px-3 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Manage Videos ({c.videosCount || 0})
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: COHORT STUDENTS, MODULE PROGRESS & PROFILE VIEWER */}
        {activeTab === 'students' && (
          <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#C68A2B]" />
                <h2 className="text-base font-bold text-white">Student Enrollment &amp; Module Progress</h2>
              </div>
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
                      <th className="py-3.5 px-5">Student</th>
                      <th className="py-3.5 px-5">Course Track</th>
                      <th className="py-3.5 px-5">Module Progress</th>
                      <th className="py-3.5 px-5">Attendance</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {cohortEnrollments.map((enr) => {
                      const totalMods = (enr.internship?.modules || []).length || 1;
                      const doneMods = (enr.completedModuleIds || []).length;
                      const pct = Math.min(100, Math.round((doneMods / totalMods) * 100));
                      return (
                        <tr key={enr.id} className="hover:bg-white/5">
                          <td className="py-3.5 px-5">
                            <div className="font-bold text-white">{enr.user?.name}</div>
                            <div className="text-[11px] text-slate-400">{enr.user?.email}</div>
                          </td>
                          <td className="py-3.5 px-5 text-slate-200">{enr.internship?.title}</td>
                          <td className="py-3.5 px-5 min-w-[140px]">
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-slate-300">{doneMods}/{totalMods} modules</span>
                              <span className="font-bold text-[#e0a648]">{pct}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full bg-[#C68A2B]" style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-mono font-bold text-[#e0a648]">{enr.attendancePercentage ?? 100}%</td>
                          <td className="py-3.5 px-5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                              {enr.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              disabled={profileLoading}
                              onClick={() => handleViewStudentProfile(enr.user?.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#163858] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#e0a648]" />
                              View Profile
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MARK STUDENT ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[#C68A2B]" />
                    Mark Student Attendance
                  </h2>
                  <p className="text-xs text-slate-400">Record daily attendance for students enrolled in your assigned courses.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-300">Session Date:</label>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              {cohortEnrollments.length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">No enrolled students available for attendance marking.</div>
              ) : (
                <div className="space-y-3">
                  {cohortEnrollments.map((enr) => (
                    <div key={enr.id} className="bg-[#041221]/80 rounded-xl border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-white">{enr.user?.name} <span className="text-xs font-normal text-slate-400">({enr.user?.email})</span></div>
                        <div className="text-xs text-slate-300">{enr.internship?.title} • Current Attendance: <strong className="text-[#e0a648]">{enr.attendancePercentage ?? 100}%</strong></div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="Remarks (optional)..."
                          value={attendanceRemarks[enr.id] || ''}
                          onChange={(e) => setAttendanceRemarks({ ...attendanceRemarks, [enr.id]: e.target.value })}
                          className="px-3 py-1.5 rounded-lg bg-[#071c30] border border-white/15 text-xs text-white placeholder-slate-400"
                        />
                        {['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={markingAttendanceId === `${enr.id}-${st}`}
                            onClick={() => handleMarkAttendance(enr, st)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                              st === 'PRESENT'
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : st === 'ABSENT'
                                ? 'bg-red-600/85 hover:bg-red-700 text-white'
                                : st === 'LATE'
                                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                                : 'bg-sky-600 hover:bg-sky-700 text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {attendanceLedger.length > 0 && (
              <div className="bg-[#071c30]/85 rounded-2xl border border-white/15 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Recent Student Attendance Ledger ({attendanceLedger.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#041221]/80 text-slate-400 uppercase border-b border-white/10">
                      <tr>
                        <th className="py-3 px-5">Date</th>
                        <th className="py-3 px-5">Student</th>
                        <th className="py-3 px-5">Course</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5">Marked By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {attendanceLedger.slice(0, 25).map((a) => (
                        <tr key={a.id}>
                          <td className="py-2.5 px-5 font-mono text-slate-300">{a.date}</td>
                          <td className="py-2.5 px-5 font-semibold text-white">{a.targetName}</td>
                          <td className="py-2.5 px-5 text-slate-300">{a.courseTitle}</td>
                          <td className="py-2.5 px-5 font-bold text-[#e0a648]">{a.status}</td>
                          <td className="py-2.5 px-5 text-slate-400">{a.markedByName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: LOG VERIFICATION */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            {cohortLogs.length === 0 ? (
              <div className="bg-[#071c30]/75 p-10 text-center rounded-2xl border border-white/15 text-xs text-slate-400">
                No student daily logs submitted under your courses yet.
              </div>
            ) : (
              cohortLogs.map((log) => (
                <div key={log.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-white">{log.studentName}</span>
                      <span className="text-xs text-slate-400 ml-2">({log.internshipTitle} • {log.logDate})</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      log.approvalStatus === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : log.approvalStatus === 'REJECTED'
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {log.approvalStatus}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200">{log.taskDescription}</p>
                  {log.gitCommitOrPrLink && (
                    <div className="text-[11px] font-mono text-sky-300 flex items-center gap-1.5">
                      <GitCommit className="w-3.5 h-3.5" />
                      <span>{log.gitCommitOrPrLink}</span>
                    </div>
                  )}

                  {log.approvalStatus === 'PENDING' && (
                    <div className="pt-2 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Optional faculty feedback..."
                        value={feedbackMap[log.id] || ''}
                        onChange={(e) => setFeedbackMap({ ...feedbackMap, [log.id]: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-xs text-white placeholder-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleReviewLog(log.id, 'approve')}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Award className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewLog(log.id, 'reject')}
                        className="px-4 py-2 rounded-lg bg-red-600/85 hover:bg-red-700 text-white text-xs font-bold"
                      >
                        Request Revision
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* EDIT ASSIGNED COURSE MODAL */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#071c30] border border-white/20 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Manage Course: {editingCourse.curriculumCode}</h3>
              <button type="button" onClick={() => setEditingCourse(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCourse} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Technology Stack</label>
                  <input
                    type="text"
                    value={courseForm.technology}
                    onChange={(e) => setCourseForm({ ...courseForm, technology: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Syllabus Summary</label>
                <textarea
                  rows={2}
                  value={courseForm.syllabusSummary}
                  onChange={(e) => setCourseForm({ ...courseForm, syllabusSummary: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingCourse(null)} className="px-4 py-2 rounded-lg border border-white/15 text-slate-300">Cancel</button>
                <button type="submit" disabled={savingCourse} className="px-5 py-2 rounded-lg bg-[#C68A2B] text-slate-950 font-bold">
                  {savingCourse ? 'Saving...' : 'Save Course Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COURSE VIDEO MANAGER MODAL */}
      {videoCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#071c30] border border-white/20 rounded-2xl max-w-5xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">Course Video Manager — {videoCourse.title}</h3>
                <p className="text-xs text-slate-400">Add, update, preview, or remove lecture videos for this assigned course.</p>
              </div>
              <button type="button" onClick={() => setVideoCourse(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleSaveVideo} className="lg:col-span-5 space-y-3 text-xs bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between">
                  <strong className="text-white uppercase tracking-wider">{editingVideoId ? 'Update Video' : 'Add Lecture Video'}</strong>
                  {!editingVideoId && (
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setVideoUploadMode('URL')} className={`px-2 py-1 rounded ${videoUploadMode === 'URL' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}>
                        <LinkIcon className="w-3 h-3 inline mr-1" />URL
                      </button>
                      <button type="button" onClick={() => setVideoUploadMode('FILE')} className={`px-2 py-1 rounded ${videoUploadMode === 'FILE' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}>
                        <Upload className="w-3 h-3 inline mr-1" />Upload
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Video Title *</label>
                  <input
                    type="text"
                    required
                    value={videoForm.title}
                    onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                    placeholder="e.g., Module 1: Architecture Overview"
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                  />
                </div>

                {(videoUploadMode === 'URL' || editingVideoId) ? (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Video URL (YouTube / MP4) *</label>
                    <input
                      type="url"
                      required={!editingVideoId}
                      value={videoForm.videoUrl}
                      onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Video File (.mp4/.webm) *</label>
                    <input
                      type="file"
                      accept="video/*"
                      required
                      onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-300"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Duration Label</label>
                    <input
                      type="text"
                      value={videoForm.durationLabel}
                      onChange={(e) => setVideoForm({ ...videoForm, durationLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Module</label>
                    <select
                      value={videoForm.moduleId}
                      onChange={(e) => setVideoForm({ ...videoForm, moduleId: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                    >
                      <option value="">General Lecture</option>
                      {(videoCourse.modules || []).map((m) => (
                        <option key={m.id} value={m.id}>{m.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={videoForm.description}
                    onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                  />
                </div>

                <div className="flex gap-2">
                  <button type="submit" disabled={savingVideo} className="flex-1 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center justify-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    {savingVideo ? 'Saving...' : editingVideoId ? 'Update Video' : 'Add Video'}
                  </button>
                  {editingVideoId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVideoId(null);
                        setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
                      }}
                      className="px-3 py-2 rounded-xl border border-white/15 text-slate-300"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <CourseVideoPlayer video={previewVideo} emptyMessage="Select or add a lecture video to preview it here." />
                <div className="bg-[#041221]/80 rounded-xl border border-white/10 divide-y divide-white/10 max-h-64 overflow-y-auto">
                  {videosLoading ? (
                    <div className="p-4 text-xs text-slate-400 text-center">Loading videos...</div>
                  ) : courseVideos.length === 0 ? (
                    <div className="p-4 text-xs text-slate-400 text-center">No videos added for this course yet.</div>
                  ) : (
                    courseVideos.map((v) => (
                      <div key={v.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <button type="button" onClick={() => setPreviewVideo(v)} className="text-left flex-1 hover:text-[#e0a648]">
                          <div className="font-bold text-white">{v.title}</div>
                          <div className="text-[11px] text-slate-400">{v.durationLabel} • {v.sourceType}</div>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => handleEditVideo(v)} className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-slate-200" title="Edit Video">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDeleteVideo(v.id)} className="p-1.5 rounded bg-red-500/15 hover:bg-red-500/30 text-red-300" title="Remove Video">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT PROFILE MODAL */}
      {studentProfileData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#071c30] border border-white/20 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">{studentProfileData.profile?.name}</h3>
                <p className="text-xs text-slate-400">{studentProfileData.profile?.email} • {studentProfileData.profile?.organizationOrCollege}</p>
              </div>
              <button type="button" onClick={() => setStudentProfileData(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="bg-[#041221] p-3 rounded-xl border border-white/10">
                <div className="text-slate-400">Enrollments</div>
                <div className="text-lg font-extrabold text-white">{studentProfileData.enrollments?.length || 0}</div>
              </div>
              <div className="bg-[#041221] p-3 rounded-xl border border-white/10">
                <div className="text-slate-400">Approved Hours</div>
                <div className="text-lg font-extrabold text-emerald-300">{studentProfileData.totalApprovedHours || 0}h</div>
              </div>
              <div className="bg-[#041221] p-3 rounded-xl border border-white/10">
                <div className="text-slate-400">Attendance Marks</div>
                <div className="text-lg font-extrabold text-[#e0a648]">{studentProfileData.attendance?.length || 0}</div>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="font-bold text-slate-300 uppercase">Enrolled Courses &amp; Progress</div>
              {(studentProfileData.enrollments || []).map((e) => (
                <div key={e.id} className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{e.internship?.title}</div>
                    <div className="text-slate-400">{e.modulesCompleted}/{e.totalModules} modules ({e.progressPercent}%)</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-[#e0a648]">{e.attendancePercentage ?? 100}%</div>
                    <div className="text-[10px] text-emerald-300">{e.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboardPage;
