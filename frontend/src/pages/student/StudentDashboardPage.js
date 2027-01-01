import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import PageSkeleton from '../../components/common/PageSkeleton';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DashboardToast from '../../components/common/DashboardToast';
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
  UserCheck,
  Copy,
  Printer,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Sparkles,
  LifeBuoy,
  Video,
  PlayCircle,
  Lock,
  Calendar,
  CalendarCheck,
  FileText,
  Download,
  ExternalLink,
  Bell,
  AlertTriangle
} from 'lucide-react';
import api from '../../services/api';
import SessionDevicesCard from '../../components/common/SessionDevicesCard';
import { useAuth } from '../../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import { hyphenateCode } from '../../utils/formatters';
import CourseOverviewModal from '../../components/common/CourseOverviewModal';
import CourseRegistrationModal, {
  readPendingEnrollCourse,
  clearPendingEnrollCourse
} from '../../components/common/CourseRegistrationModal';
import CourseVideoPlayer from '../../components/common/CourseVideoPlayer';
import { useModalLock } from '../../components/common/useModalLock';

const STUDENT_TABS = [
  { id: 'logbook', label: 'Daily Logbook', icon: BookOpen },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'courses', label: 'Tracks & Modules', icon: Layers },
  { id: 'videos', label: 'Course Videos', icon: Video },
  { id: 'exams_notes', label: 'Exams & Notes', icon: FileText },
  { id: 'credentials', label: 'Certificates & Remarks', icon: Award },
  { id: 'grievances', label: 'Support & Profile', icon: LifeBuoy }
];

const StudentDashboardPage = () => {
  const { user, updateUserProfile, setFeatureLock } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('logbook');
  const [enrollments, setEnrollments] = useState([]);
  const [catalogCourses, setCatalogCourses] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logStatusFilter, setLogStatusFilter] = useState('ALL');
  const [overview, setOverview] = useState(null);
  const [myGrievances, setMyGrievances] = useState([]);
  const [myCertificates, setMyCertificates] = useState([]);
  const [myRemarks, setMyRemarks] = useState([]);
  const [myExams, setMyExams] = useState([]);
  const [myNotes, setMyNotes] = useState([]);
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState('');
  const [attendanceData, setAttendanceData] = useState({
    records: [],
    alerts: [],
    courseBreakdown: [],
    summary: { totalSessions: 0, presentCount: 0, lateCount: 0, excusedCount: 0, absentCount: 0, attendancePercentage: 100, belowThreshold: false }
  });

  // Syllabus Preview & Course Registration Modal State
  const [syllabusProgram, setSyllabusProgram] = useState(null);
  const [registrationCourse, setRegistrationCourse] = useState(null);
  const [registrationError, setRegistrationError] = useState('');
  const [enrollingId, setEnrollingId] = useState(null);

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
    organizationOrCollege: user?.organizationOrCollege || '',
    enrollmentNumber: user?.enrollmentNumber || ''
  });

  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [warningMsg, setWarningMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [copiedHash, setCopiedHash] = useState('');

  // Registered Course Lecture Videos State
  const [courseVideos, setCourseVideos] = useState([]);
  const [activeVideo, setActiveVideo] = useState(null);
  const [videosLoading, setVideosLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [videoModuleFilter, setVideoModuleFilter] = useState('ALL');

  useModalLock(showLogModal, () => setShowLogModal(false));

  useEffect(() => {
    const activeModule = showLogModal
      ? 'Daily Log'
      : registrationCourse
      ? 'Course Registration'
      : syllabusProgram
      ? 'Course Syllabus'
      : null;
    setFeatureLock(activeModule);
    return () => setFeatureLock(null);
  }, [showLogModal, registrationCourse, syllabusProgram, setFeatureLock]);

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
      const [enrRes, catRes, grievRes, certRes, remRes, examRes, noteRes, attRes] = await Promise.allSettled([
        api.get('/student/enrollments'),
        api.get('/internships/catalog'),
        api.get('/grievances/my-tickets'),
        api.get('/student/certificates'),
        api.get('/student/remarks'),
        api.get('/student/exams'),
        api.get('/student/notes'),
        api.get('/student/attendance')
      ]);

      if (catRes.status === 'fulfilled') {
        setCatalogCourses(catRes.value.data?.data || []);
      }
      if (grievRes.status === 'fulfilled') {
        setMyGrievances(grievRes.value.data?.data || []);
      }
      if (certRes.status === 'fulfilled') {
        setMyCertificates(certRes.value.data?.data || []);
      }
      if (examRes.status === 'fulfilled') {
        setMyExams(examRes.value.data?.data || []);
      }
      if (noteRes.status === 'fulfilled') {
        setMyNotes(noteRes.value.data?.data || []);
      }
      if (attRes.status === 'fulfilled' && attRes.value.data?.data) {
        setAttendanceData(attRes.value.data.data);
      }
      if (remRes.status === 'fulfilled') {
        setMyRemarks(remRes.value.data?.data || []);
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
          targetHours: 480,
          totalLogsSubmitted: 0,
          approvedLogsCount: 0,
          pendingLogsCount: 0,
          rejectedLogsCount: 0,
          attendancePercentage: 0
        });
        setLogs([]);
      }
    } catch (err) {
      setEnrollments([]);
      setSelectedEnrollment(null);
    } finally {
      setInitialLoading(false);
    }
  }, [loadEnrollmentDetails]);

  useEffect(() => {
    fetchStudentData();
  }, [fetchStudentData]);

  useEffect(() => {
    const pendingId = location.state?.openCourseRegistrationId || readPendingEnrollCourse()?.id;
    if (!pendingId || catalogCourses.length === 0) return;

    const existing = enrollments.find((e) => e.internship?.id === Number(pendingId));
    clearPendingEnrollCourse();
    if (existing) {
      setSelectedEnrollment(existing);
      loadEnrollmentDetails(existing.id);
      setActiveTab('courses');
      return;
    }

    const foundCourse = catalogCourses.find((c) => c.id === Number(pendingId));
    if (foundCourse) {
      setActiveTab('courses');
      setRegistrationError('');
      setRegistrationCourse(foundCourse);
    }
  }, [location.state?.openCourseRegistrationId, catalogCourses, enrollments, loadEnrollmentDetails]);

  useEffect(() => {
    const courseId = selectedEnrollment?.internship?.id;
    if (!courseId) {
      setCourseVideos([]);
      setActiveVideo(null);
      return;
    }
    let cancelled = false;
    setVideosLoading(true);
    setVideoModuleFilter('ALL');
    api
      .get(`/student/courses/${courseId}/videos`)
      .then((res) => {
        if (cancelled) return;
        const list = res.data?.data || [];
        setCourseVideos(list);
        setActiveVideo((prev) => (prev ? list.find((v) => v.id === prev.id) || list[0] || null : list[0] || null));
      })
      .catch(() => {
        if (cancelled) return;
        setCourseVideos([]);
        setActiveVideo(null);
      })
      .finally(() => {
        if (!cancelled) setVideosLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEnrollment?.internship?.id]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        organizationOrCollege: user.organizationOrCollege || '',
        enrollmentNumber: user.enrollmentNumber || ''
      });
    }
  }, [user]);

  const handleSelectTrack = (enrollment) => {
    if (!enrollment) return;
    setSelectedEnrollment(enrollment);
    setLogStatusFilter('ALL');
    loadEnrollmentDetails(enrollment.id);
  };

  const openCreateModal = () => {
    if (!selectedEnrollment) {
      setWarningMsg('Enroll in a course track first so we know which program to log your work under.');
      setActiveTab('courses');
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
    setWarningMsg('');
    setShowLogModal(true);
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEnrollment) return;

    if (taskDescription.trim().length < 5) {
      setWarningMsg('Please describe the technical work completed (minimum 5 characters).');
      return;
    }

    setSubmittingLog(true);
    setFeedbackMsg('');
    setWarningMsg('');

    try {
      const payload = {
        enrollmentId: selectedEnrollment.id,
        logDate,
        taskDescription,
        learningOutcomes: learningOutcomes.trim(),
        hoursLogged: parseFloat(hoursLogged),
        gitCommitOrPrLink: gitCommit.trim()
      };

      if (editingLogId) {
        await api.put(`/student/logs/${editingLogId}`, payload);
        setFeedbackMsg(`Work log #${editingLogId} updated and resubmitted for mentor review.`);
      } else {
        await api.post('/student/logs', payload);
        setFeedbackMsg('Daily work log submitted for mentor review.');
      }

      await loadEnrollmentDetails(selectedEnrollment.id);
      setShowLogModal(false);
      setEditingLogId(null);
      setTaskDescription('');
      setLearningOutcomes('');
      setGitCommit('');
    } catch (err) {
      setWarningMsg(
        err.response?.data?.message ||
          'Unable to save daily log. Please verify inputs and try again.'
      );
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleDeleteLog = (logId) => {
    setConfirmAction({
      title: 'Delete Pending Daily Log',
      message: `Remove pending daily log #${logId}? This action cannot be undone.`,
      confirmLabel: 'Delete Log',
      onConfirm: async () => {
        setConfirmAction(null);
        setWarningMsg('');
        setFeedbackMsg('');
        try {
          await api.delete(`/student/logs/${logId}`);
          if (selectedEnrollment) {
            await loadEnrollmentDetails(selectedEnrollment.id);
          } else {
            setLogs(logs.filter((l) => l.id !== logId));
          }
          setFeedbackMsg(`Pending daily log #${logId} removed.`);
        } catch (err) {
          setWarningMsg(err.response?.data?.message || 'Unable to delete daily log.');
        }
      }
    });
  };

  const openRegistrationModal = (courseOrId) => {
    const target = typeof courseOrId === 'object'
      ? courseOrId
      : catalogCourses.find((c) => c.id === Number(courseOrId));
    if (!target) return;
    setSyllabusProgram(null);
    setRegistrationError('');
    setRegistrationCourse(target);
  };

  const handleEnrollCourse = async (internshipId, registrationDetails) => {
    setWarningMsg('');
    setFeedbackMsg('');
    setRegistrationError('');
    setEnrollingId(internshipId);
    try {
      const res = await api.post('/student/enroll', { internshipId, registrationDetails });
      const newEnr = res.data.data;
      if (newEnr?.user && updateUserProfile) {
        updateUserProfile(newEnr.user);
      }
      clearPendingEnrollCourse();
      setFeedbackMsg(res.data.message || 'Course registration completed & enrolled.');
      setSyllabusProgram(null);
      setRegistrationCourse(null);
      await fetchStudentData();
      if (newEnr) {
        setSelectedEnrollment(newEnr);
        loadEnrollmentDetails(newEnr.id);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to complete course registration.';
      setRegistrationError(msg);
      setWarningMsg(msg);
    } finally {
      setEnrollingId(null);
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
      setFeedbackMsg('Module completion updated.');
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to update module progress.');
    }
  };

  const handleWithdrawEnrollment = (enrollmentId) => {
    setConfirmAction({
      title: 'Withdraw From Course Track',
      message: `Withdraw from enrollment #${enrollmentId}? All associated pending/unapproved daily logs for this enrollment will also be removed.`,
      confirmLabel: 'Withdraw Enrollment',
      onConfirm: async () => {
        setConfirmAction(null);
        setWarningMsg('');
        setFeedbackMsg('');
        try {
          await api.delete(`/student/enrollments/${enrollmentId}`);
          setFeedbackMsg(`Withdrawn from enrollment #${enrollmentId}.`);
          await fetchStudentData();
        } catch (err) {
          setWarningMsg(err.response?.data?.message || 'Unable to withdraw from track.');
        }
      }
    });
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
          `Support ticket ${res.data.data.ticketCode || `#${res.data.data.id}`} submitted (${res.data.data.priority || 'MEDIUM'} priority).`
      );
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Unable to submit support ticket.');
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setWarningMsg('');
    setFeedbackMsg('');
    try {
      const res = await api.put('/auth/me', profileForm);
      updateUserProfile(res.data.data);
      setFeedbackMsg('Your student profile has been updated.');
    } catch (err) {
      setWarningMsg(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const handleCopyHash = (hash) => {
    if (!hash || !navigator.clipboard) return;
    navigator.clipboard.writeText(hash).then(() => {
      setCopiedHash(hash);
      setTimeout(() => setCopiedHash(''), 2000);
    }).catch(() => {});
  };

  const handleDownloadCertificatePdf = async (cert) => {
    if (!cert?.id) return;
    setWarningMsg('');
    try {
      const res = await api.get(`/certificates/${cert.id}/pdf`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${(cert.certificateId || `DFX-CERT-${cert.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setWarningMsg('Unable to download PDF certificate right now.');
    }
  };

  const activeCourse = selectedEnrollment?.internship;
  const courseModules = activeCourse?.modules || [];
  const completedModuleIds = selectedEnrollment?.completedModuleIds || [];
  const moduleProgressPct =
    courseModules.length > 0
      ? Math.round((completedModuleIds.length / courseModules.length) * 100)
      : 0;

  const targetHours = overview?.targetHours || 480;
  const approvedHours = overview?.totalHoursApproved ?? 0;
  const hoursProgressPct = Math.min(100, Math.round((approvedHours / targetHours) * 100));
  const attendancePct = overview?.attendancePercentage ?? 0;

  const filteredLogs = useMemo(() => {
    if (logStatusFilter === 'ALL') return logs;
    return logs.filter((l) => l.approvalStatus === logStatusFilter);
  }, [logs, logStatusFilter]);

  const journeyMilestones = [
    { label: 'Track Enrolled', done: Boolean(selectedEnrollment) },
    { label: 'Modules', done: courseModules.length > 0 && moduleProgressPct === 100, sub: `${moduleProgressPct}%` },
    { label: '75%+ Attendance', done: Boolean(selectedEnrollment) && attendancePct >= 75, sub: `${attendancePct}%` },
    { label: 'Certificate', done: myCertificates.some((c) => !c.isRevoked) }
  ];

  const filteredVideos = useMemo(() => {
    if (videoModuleFilter === 'ALL') return courseVideos;
    if (videoModuleFilter === 'GENERAL') return courseVideos.filter((v) => !v.moduleId);
    return courseVideos.filter((v) => v.moduleId === videoModuleFilter);
  }, [courseVideos, videoModuleFilter]);

  const getTabBadge = (tabId) => {
    if (tabId === 'logbook') return logs.length;
    if (tabId === 'attendance') return (attendanceData.records || []).length;
    if (tabId === 'courses') return enrollments.length;
    if (tabId === 'videos') return courseVideos.length;
    if (tabId === 'exams_notes') return myExams.length + myNotes.length;
    if (tabId === 'credentials') return myCertificates.length;
    return myGrievances.length;
  };

  if (initialLoading) {
    return <PageSkeleton variant="workspace" />;
  }

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100 portal-workspace">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* EXCLUSIVE STUDENT HERO CARD */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071c30]/95 via-[#09243d]/90 to-[#041221]/95 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl p-6 sm:p-8 print:hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#9b6a1b] via-[#e0a648] to-[#9b6a1b]" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#f3c873] text-[11px] font-bold uppercase tracking-wider">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student Workspace</span>
                {user?.enrollmentNumber && (
                  <span className="text-white/75 font-mono">• {user.enrollmentNumber}</span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight text-white">
                {user?.name || 'Student Intern'}
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{user?.organizationOrCollege || selectedEnrollment?.user?.organizationOrCollege || 'Registered Engineering Student'}</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300 break-anywhere">{user?.email}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-sheen h-10 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold transition shadow-md inline-flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" /> Log Daily Work
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-semibold transition inline-flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-[#e0a648]" /> Explore Tracks
              </button>
            </div>
          </div>

          {/* Clean Student Milestone Bar */}
          <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {journeyMilestones.map((m, i) => (
              <div
                key={m.label}
                className={`rounded-xl px-3.5 py-2.5 border flex items-center gap-2.5 text-xs ${
                  m.done
                    ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                    : 'bg-[#041221]/60 border-white/10 text-slate-300'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    m.done ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {m.done ? '✓' : i + 1}
                </span>
                <div className="min-w-0">
                  <div className="font-bold truncate text-white">{m.label}</div>
                  {m.sub && <div className="text-[11px] text-slate-400">{m.sub}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Compact Collapsible Role Charter (Closed by default so Student UI stays clean) */}
        <RoleProfileBanner
          user={user}
          roleCode="ROLE_STUDENT"
          roleTitle="Technical Engineering Intern"
          department="Applied Engineering & Cloud Software Labs"
          defaultExpanded={false}
          responsibilities={[
            'Enroll in curriculum tracks, inspect module syllabi, and track module completion',
            'Submit authentic daily technical logs with Git commit links and maintain 75%+ attendance',
            'Revise rejected logs after mentor review and file support tickets when blocked',
            'Review academic evaluator remarks and print your SHA-256 verifiable certificate'
          ]}
          permissions={[
            'COURSES_BROWSE_ENROLL',
            'SYLLABUS_INSPECT',
            'MODULE_PROGRESS_UPDATE',
            'DAILY_LOGS_SELF_CRUD',
            'PERSONAL_ATTENDANCE_READ',
            'CREDENTIALS_REMARKS_READ',
            'GRIEVANCE_SUBMIT_TRACK',
            'PROFILE_SELF_UPDATE'
          ]}
        />

        {((attendanceData.alerts || []).length > 0 || (Boolean(selectedEnrollment) && attendancePct < 75)) && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs flex flex-wrap items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-red-100">
                  Low Attendance Notice (&lt;75% Threshold)
                </div>
                <div className="text-red-200/90 mt-0.5">
                  {attendanceData.alerts?.[0]?.message || `Your current attendance (${attendancePct}%) is below the 75% minimum requirement.`}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('attendance')}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold shrink-0 transition"
            >
              View Attendance Ledger
            </button>
          </div>
        )}

        {warningMsg && (
          <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs flex items-center justify-between gap-2 animate-fade-in">
            <span>{warningMsg}</span>
            <button type="button" onClick={() => setWarningMsg('')} className="font-bold hover:underline shrink-0">
              Undo
            </button>
          </div>
        )}

        {feedbackMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Active Track Selector Bar + Executive Tab Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1 overflow-x-auto">
            {STUDENT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const badgeCount = getTabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`liquid-swap-item relative px-4 py-2.5 rounded-full text-xs font-bold transition inline-flex items-center gap-2 whitespace-nowrap ${
                    isActive ? 'text-[#fef3c7]' : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="student-tab-pill"
                      transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                      className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <Icon className={`relative z-10 w-3.5 h-3.5 ${isActive ? 'text-[#38bdf8]' : 'text-[#e0a648]'}`} />
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      isActive ? 'bg-white/15 text-[#fef3c7]' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                </button>
              );
            })}
          </div>

          {enrollments.length > 0 && (
            <div className="bg-[#071c30]/80 backdrop-blur-xl rounded-xl border border-white/10 px-3.5 py-2 flex items-center gap-2.5 text-xs max-w-full min-w-0 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#e0a648] shrink-0" />
              <span className="text-slate-400 font-medium shrink-0">Track:</span>
              {enrollments.length > 1 ? (
                <select
                  aria-label="Switch Active Track"
                  value={selectedEnrollment?.id || ''}
                  onChange={(e) => {
                    const found = enrollments.find((item) => String(item.id) === e.target.value);
                    if (found) handleSelectTrack(found);
                  }}
                  className="bg-[#041221] border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white font-semibold focus:outline-none focus:border-[#C68A2B] min-w-0 max-w-[200px] sm:max-w-[260px]"
                >
                  {enrollments.map((enr) => (
                    <option className="bg-[#061e33] text-white" key={enr.id} value={enr.id}>
                      {enr.internship?.title || `Track #${enr.id}`}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-bold text-white truncate max-w-[240px]">
                  {selectedEnrollment?.internship?.title}
                </span>
              )}
            </div>
          )}
        </div>

        {/* TAB 1: DAILY LOGBOOK & METRICS */}
        {activeTab === 'logbook' && (
          <div className="space-y-6">
            {!selectedEnrollment && (
              <div className="bg-[#071c30]/85 backdrop-blur-xl border border-[#C68A2B]/40 rounded-2xl p-8 text-center space-y-3 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648] flex items-center justify-center mx-auto">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  Start Your Internship Track
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                  You have not enrolled in an internship track yet. Inspect course syllabi and enroll in your chosen track to unlock daily Git logging and attendance tracking.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('courses')}
                    className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold rounded-xl transition shadow"
                  >
                    Browse &amp; Enroll in a Track <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    to="/internships"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-semibold rounded-xl transition"
                  >
                    Public Training Catalogue
                  </Link>
                </div>
              </div>
            )}

            {/* Clean 4-Card KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Attendance Rate</span>
                  <Clock className="w-4 h-4 text-[#e0a648]" />
                </div>
                <div className="text-3xl font-extrabold text-white">{attendancePct}%</div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${attendancePct >= 75 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ width: `${Math.min(100, attendancePct)}%` }}
                  />
                </div>
                <div className={`text-[11px] font-medium ${!selectedEnrollment ? 'text-slate-400' : attendancePct >= 75 ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {!selectedEnrollment ? 'No active track' : attendancePct >= 75 ? 'Meets 75% attendance target' : 'Target: 75% minimum'}
                </div>
              </div>

              <div className="bg-[#071c30]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Approved Hours</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-extrabold text-white">{approvedHours} <span className="text-sm font-semibold text-slate-400">/ {targetHours}h</span></div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#C68A2B] transition-all" style={{ width: `${hoursProgressPct}%` }} />
                </div>
                <div className="text-[11px] text-slate-400">{hoursProgressPct}% completed toward capstone</div>
              </div>

              <div className="bg-[#071c30]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Syllabus Progress</span>
                  <BookOpen className="w-4 h-4 text-teal-300" />
                </div>
                <div className="text-3xl font-extrabold text-white">{moduleProgressPct}%</div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-teal-400 transition-all" style={{ width: `${moduleProgressPct}%` }} />
                </div>
                <div className="text-[11px] text-slate-400">
                  {completedModuleIds.length} of {courseModules.length} modules completed
                </div>
              </div>

              <div className="bg-[#071c30]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Work Logs Status</span>
                  <Award className="w-4 h-4 text-[#e0a648]" />
                </div>
                <div className="text-3xl font-extrabold text-white">{overview?.approvedLogsCount ?? 0} <span className="text-sm font-semibold text-slate-400">Verified</span></div>
                <div className="text-[11px] text-slate-300">
                  {logs.length} total • {overview?.pendingLogsCount ?? logs.filter(l => l.approvalStatus === 'PENDING').length} pending
                  {(overview?.rejectedLogsCount ?? 0) > 0 && (
                    <span className="text-red-300 font-semibold"> • {overview.rejectedLogsCount} need revision</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Status: <span className="text-white font-semibold">{selectedEnrollment ? hyphenateCode(selectedEnrollment.status) : 'NOT ENROLLED'}</span>
                </div>
              </div>
            </div>

            {/* Verifiable Technical Logbook */}
            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">Daily Technical Logbook</h2>
                  <span className="text-xs text-slate-400">
                    Submit daily engineering tasks with Git proof. Approved entries lock permanently for audit integrity.
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((statusKey) => (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setLogStatusFilter(statusKey)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition border ${
                        logStatusFilter === statusKey
                          ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                          : 'bg-[#041221]/80 border-white/15 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {statusKey}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase tracking-wider border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3.5 px-6">Date</th>
                      <th className="py-3.5 px-6">Work Completed &amp; Outcomes</th>
                      <th className="py-3.5 px-6">Hours</th>
                      <th className="py-3.5 px-6">Git Proof</th>
                      <th className="py-3.5 px-6">Status &amp; Mentor Note</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredLogs.length > 0 ? (
                      filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-4 px-6 font-mono font-semibold text-slate-200 whitespace-nowrap">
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
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#e0a648] hover:bg-white/10 font-mono text-[11px]"
                              >
                                <GitCommit className="w-3.5 h-3.5 text-[#C68A2B]" /> Commit
                              </a>
                            ) : (
                              <span className="text-slate-500 text-[11px]">No link</span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${
                                log.approvalStatus === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                  : log.approvalStatus === 'REJECTED' || log.approvalStatus === 'FLAGGED'
                                  ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                              }`}
                            >
                              {hyphenateCode(log.approvalStatus)}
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
                                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-slate-200 inline-flex items-center gap-1"
                                  title="Edit / Revise Log"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  {(log.approvalStatus === 'REJECTED' || log.approvalStatus === 'FLAGGED') && (
                                    <span className="text-[10px] font-bold text-amber-300">Revise</span>
                                  )}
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
                              <span className="text-[10px] font-semibold text-slate-400">Verified</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-12 text-center text-slate-400">
                          <div className="max-w-sm mx-auto space-y-2">
                            <p className="font-semibold text-slate-200 text-xs">
                              {logs.length === 0 ? 'No daily logs submitted yet' : `No ${logStatusFilter.toLowerCase()} logs found`}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {logs.length === 0
                                ? 'Click "Log Daily Work" to record today’s engineering progress and Git commit link.'
                                : 'Try switching the status filter back to ALL.'}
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

        {/* TAB 2: COURSES, MODULES, SYLLABI & INTERCONNECTIONS */}
        {activeTab === 'courses' && (
          <div className="space-y-8">
            {selectedEnrollment && activeCourse && (
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                      ACTIVE TRACK • {activeCourse.curriculumCode}
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-2">{activeCourse.title}</h2>
                    <p className="text-xs text-slate-300 mt-0.5">{activeCourse.technology} • {activeCourse.duration}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right pr-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Modules Complete</span>
                      <span className="text-lg font-extrabold text-[#e0a648]">{moduleProgressPct}%</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSyllabusProgram(activeCourse)}
                      className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#041221]/80 hover:bg-white/10 text-white text-xs font-bold transition inline-flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#C68A2B]" /> Full Syllabus
                    </button>
                    {selectedEnrollment.status !== 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => handleWithdrawEnrollment(selectedEnrollment.id)}
                        className="px-3.5 py-2 rounded-xl border border-red-400/35 bg-red-500/10 text-red-200 hover:bg-red-500/20 text-xs font-bold transition"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Course Modules Checklist */}
                  <div className="lg:col-span-7 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                      Syllabus Checklist (Click a module to mark completed)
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
                            <span className={`w-6 h-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              done ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                            }`}>
                              {done ? '✓' : `0${idx + 1}`}
                            </span>
                            <div>
                              <div className="text-xs font-bold">{mod.title}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">Estimated Effort: {mod.hours} Hours</div>
                            </div>
                          </div>
                          <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg shrink-0 ${
                            done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 border border-white/15 text-slate-300'
                          }`}>
                            {done ? 'Completed' : 'Mark Done'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Course Pathway Interconnections */}
                  <div className="lg:col-span-5 bg-[#041221]/75 p-5 rounded-xl border border-white/10 space-y-4 text-xs">
                    <div className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4 text-[#C68A2B]" /> Learning Pathway
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">Recommended Prerequisites:</span>
                      {(activeCourse.interconnections?.prerequisites || []).length > 0 ? (
                        activeCourse.interconnections.prerequisites.map((p) => (
                          <div key={p.id} className="p-2.5 rounded-lg bg-white/5 border border-white/10 mb-1.5 font-semibold text-white">
                            ← {p.title} <span className="font-mono text-[10px] text-slate-400">({p.curriculumCode})</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-[11px] text-slate-400 italic">Entry-level foundation track (no prerequisite track needed)</div>
                      )}
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">Next Interconnected Tracks:</span>
                      {(activeCourse.interconnections?.nextTracks || []).length > 0 ? (
                        activeCourse.interconnections.nextTracks.map((n) => (
                          <div key={n.id} className="p-2.5 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/35 mb-1.5 flex items-center justify-between gap-2">
                            <span className="font-bold text-[#e0a648]">→ {n.title}</span>
                            {!enrollments.some((e) => e.internship?.id === n.id) && (
                              <button
                                type="button"
                                onClick={() => openRegistrationModal(n.id)}
                                className="px-2.5 py-1 rounded bg-[#C68A2B] text-slate-950 text-[10px] font-bold shrink-0"
                              >
                                Register Next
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
                        <span className="text-[11px] font-semibold text-slate-400 block mb-1">Industry Practice Area:</span>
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

            {/* Available Courses Directory */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-white">All Internship Tracks &amp; Syllabi</h3>
                <span className="text-xs text-slate-400">{catalogCourses.length} tracks available</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {catalogCourses.map((course) => {
                  const matchingEnrollment = enrollments.find((e) => e.internship?.id === course.id);
                  const isActiveSelected = selectedEnrollment?.internship?.id === course.id;
                  return (
                    <div
                      key={course.id}
                      className={`bg-[#071c30]/80 backdrop-blur-xl rounded-2xl border p-6 shadow-lg flex flex-col justify-between space-y-4 transition ${
                        isActiveSelected ? 'border-[#C68A2B]/70 ring-1 ring-[#C68A2B]/25' : 'border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-slate-200">
                            {course.technology}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 font-medium">{course.curriculumCode}</span>
                        </div>
                        <h4 className="text-base font-bold text-white">{course.title}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{course.description}</p>
                        {(course.interconnections?.nextTracks || []).length > 0 && (
                          <div className="text-[11px] text-[#e0a648] font-medium pt-0.5">
                            Leads to → {course.interconnections.nextTracks.map(n => n.title).join(', ')}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-slate-400 font-semibold">{course.duration} • {(course.modules || []).length} Modules</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSyllabusProgram(course)}
                            className="px-3 py-1.5 rounded-lg bg-[#041221]/85 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 transition"
                          >
                            View Syllabus
                          </button>
                          {matchingEnrollment ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectTrack(matchingEnrollment);
                                  setActiveTab('videos');
                                }}
                                className="px-3 py-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-xs font-bold inline-flex items-center gap-1 transition"
                              >
                                <PlayCircle className="w-3.5 h-3.5" /> Videos ({course.videosCount || 0})
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectTrack(matchingEnrollment)}
                                className={`text-xs font-bold px-3.5 py-1.5 rounded-lg border transition ${
                                  isActiveSelected
                                    ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35'
                                    : 'text-[#e0a648] bg-[#C68A2B]/15 border-[#C68A2B]/40 hover:bg-[#C68A2B]/25'
                                }`}
                              >
                                {isActiveSelected ? '✓ Active Track' : 'Switch Track'}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openRegistrationModal(course)}
                              disabled={enrollingId === course.id}
                              className="btn-sheen px-4 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold transition disabled:opacity-60"
                            >
                              {enrollingId === course.id ? 'Registering...' : 'Enroll Now'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2B: REGISTERED COURSE LECTURE VIDEOS */}
        {activeTab === 'videos' && (
          <div className="space-y-6">
            {!selectedEnrollment ? (
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-[#C68A2B]/40 p-10 text-center space-y-3 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-extrabold text-white">Course Videos Unlocked Upon Registration</h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                  Lecture videos are scoped strictly to the courses you are registered in. Enroll in an internship track first to watch its recorded lectures.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="btn-sheen inline-flex items-center gap-2 px-5 py-2.5 bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold rounded-xl transition shadow"
                >
                  Browse &amp; Enroll in a Course <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 sm:p-7 shadow-xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Registered Course Lecture Theatre • {activeCourse?.curriculumCode}
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-0.5">{activeCourse?.title}</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      aria-label="Filter videos by syllabus module"
                      value={videoModuleFilter}
                      onChange={(e) => setVideoModuleFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white font-semibold"
                    >
                      <option value="ALL">All Modules ({courseVideos.length})</option>
                      <option value="GENERAL">General Course Lectures</option>
                      {courseModules.map((m) => (
                        <option key={m.id} value={m.id}>{m.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {courseVideos.length === 0 ? (
                  <div className="bg-[#041221]/70 rounded-2xl border border-white/10 p-10 text-center space-y-2">
                    <Video className="w-10 h-10 text-slate-500 mx-auto" />
                    <p className="text-sm font-bold text-white">
                      {videosLoading ? 'Loading lecture videos...' : 'No Lecture Videos Uploaded Yet'}
                    </p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Your instructor or administrator has not uploaded recorded lectures for this course yet. Check back soon or switch tracks above if you are enrolled in another course.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-8 space-y-4">
                      <CourseVideoPlayer
                        video={activeVideo}
                        emptyMessage="Select any lecture from the playlist to start watching."
                      />
                      {activeVideo && (
                        <div className="bg-[#041221]/80 rounded-2xl border border-white/10 p-5 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold text-white">{activeVideo.title}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 font-bold text-[11px]">
                              {activeVideo.durationLabel || 'Recorded Session'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#e0a648] font-semibold">
                            {activeVideo.moduleTitle || 'General Course Lecture'} • Uploaded by {activeVideo.uploadedBy || 'Faculty'}
                          </div>
                          {activeVideo.description && (
                            <p className="text-slate-300 leading-relaxed pt-1">{activeVideo.description}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-4 bg-[#041221]/85 rounded-2xl border border-white/10 overflow-hidden">
                      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between text-xs">
                        <strong className="text-white uppercase tracking-wider">
                          Course Playlist ({filteredVideos.length})
                        </strong>
                        <span className="text-[11px] text-emerald-300 font-semibold">Enrolled Access</span>
                      </div>

                      <div className="divide-y divide-white/10 max-h-[460px] overflow-y-auto text-xs">
                        {filteredVideos.map((v, idx) => {
                          const isPlaying = activeVideo?.id === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setActiveVideo(v)}
                              className={`w-full text-left p-4 flex items-start gap-3 transition ${
                                isPlaying ? 'bg-[#C68A2B]/20 border-l-4 border-[#C68A2B]' : 'hover:bg-white/5'
                              }`}
                            >
                              <PlayCircle className={`w-4 h-4 mt-0.5 shrink-0 ${isPlaying ? 'text-[#e0a648]' : 'text-sky-300'}`} />
                              <div className="min-w-0 space-y-1">
                                <div className="font-bold text-white leading-snug">
                                  {idx + 1}. {v.title}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {v.moduleTitle || 'General Lecture'} • {v.durationLabel}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CREDENTIALS, GRADUATION READINESS & EVALUATOR FEEDBACK */}
        {activeTab === 'credentials' && (
          <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              {/* Earned SHA-256 Certificates */}
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#C68A2B]" />
                    <h2 className="text-base font-bold text-white">Your Verifiable Certificates</h2>
                  </div>
                  <span className="text-xs text-slate-400">{myCertificates.length} Issued</span>
                </div>

                {myCertificates.length === 0 ? (
                  <div className="bg-[#041221]/70 rounded-xl p-8 text-center space-y-2 border border-white/10">
                    <FileCheck2 className="w-9 h-9 text-slate-500 mx-auto" />
                    <p className="text-sm font-bold text-white">Certificate Pending Completion</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Finish your syllabus modules, maintain at least 75% verified attendance, and submit your daily Git logs for mentor review to earn your SHA-256 credential.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myCertificates.map((cert) => (
                      <div
                        key={cert.id || cert.certificateId}
                        className="relative overflow-hidden bg-gradient-to-br from-[#06182b] via-[#08223d] to-[#041221] rounded-2xl border-2 border-[#C68A2B]/60 p-6 space-y-4 shadow-xl"
                      >
                        {/* Crisp Company Banner */}
                        <div className="bg-[#041221] -mx-6 -mt-6 px-6 py-4 border-b-2 border-[#C68A2B] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img
                              src="/digifox-icon-80.webp"
                              width="40"
                              height="40"
                              alt="DIGIFOX NEO TECHNOLOGIES official certificate crest"
                              loading="lazy"
                              decoding="async"
                              className="w-10 h-10 rounded-full object-cover border-2 border-[#C68A2B]"
                            />
                            <div>
                              <div className="font-heading font-extrabold text-sm tracking-wide text-white">
                                DIGIFOX <span className="text-[#e0a648]">NEO</span> TECHNOLOGIES
                              </div>
                              <div className="text-[10px] text-slate-300">
                                Enterprise Technology Solutions &amp; Technical Training Center
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                            {cert.corporatePartnerReg || 'UDYAM-AP-10-0153227'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="font-mono text-xs font-bold text-[#e0a648]">{cert.certificateId}</span>
                            <h3 className="text-lg font-extrabold text-white mt-0.5">{cert.internshipTitle}</h3>
                            <p className="text-xs text-slate-300 mt-1">
                              Project: <strong className="text-white">{cert.projectTitle}</strong> • Grade:{' '}
                              <strong className="text-emerald-300">{cert.gradeOrEvaluation}</strong>
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                            cert.isRevoked
                              ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          }`}>
                            {cert.isRevoked ? 'REVOKED' : 'VERIFIED ACTIVE'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-white/[0.04] p-3.5 rounded-xl border border-white/10">
                          <div>
                            <span className="text-slate-400 block text-[11px]">Issue Date</span>
                            <strong className="text-white">{cert.issueDate}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Approved Hours</span>
                            <strong className="text-white">{cert.totalHoursCompleted} hrs</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px]">Technology Domain</span>
                            <strong className="text-white">{cert.technologyDomain}</strong>
                          </div>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <span className="text-[11px] font-bold uppercase text-slate-400 block">SHA-256 Verification Hash</span>
                          <div className="flex items-center gap-2 bg-black/35 p-2.5 rounded-xl border border-white/10 min-w-0 overflow-hidden">
                            <code className="text-[11px] font-mono text-[#e0a648] break-all min-w-0 flex-1">{cert.uniqueHash}</code>
                            <button
                              type="button"
                              onClick={() => handleCopyHash(cert.uniqueHash)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedHash === cert.uniqueHash ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2.5">
                          {cert.id && (
                            <button
                              type="button"
                              onClick={() => handleDownloadCertificatePdf(cert)}
                              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow transition"
                            >
                              <Download className="w-3.5 h-3.5" /> Download PDF Certificate
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="h-9 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow"
                          >
                            <Printer className="w-3.5 h-3.5" /> Print Credential
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Official Evaluator Remarks */}
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-[#C68A2B]" />
                    <h2 className="text-base font-bold text-white">Academic Evaluator Remarks</h2>
                  </div>
                  <span className="text-xs text-slate-400">{myRemarks.length} Remarks</span>
                </div>

                {myRemarks.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No academic evaluation remarks have been recorded yet by your institutional evaluator.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myRemarks.map((rem) => (
                      <div key={rem.id} className="bg-[#041221]/75 border border-white/10 rounded-xl p-4 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-white">{rem.internshipTitle}</strong>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-mono text-[10px] font-bold">
                            {hyphenateCode(rem.recommendation)}
                          </span>
                        </div>
                        <p className="text-slate-200 leading-relaxed">{rem.remarkText}</p>
                        <div className="text-[11px] text-slate-400">
                          Evaluator: {rem.evaluatorName} {rem.createdAt ? `• ${new Date(rem.createdAt).toLocaleDateString()}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Graduation & Capstone Readiness Checklist */}
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-white">Completion Readiness Checklist</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Requirements for issuing your official SHA-256 internship certificate
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  {
                    label: 'Enrolled in Active Internship Track',
                    done: Boolean(selectedEnrollment),
                    detail: selectedEnrollment ? selectedEnrollment.internship?.title : 'Select and enroll in a track'
                  },
                  {
                    label: 'Minimum 75% Verified Attendance',
                    done: Boolean(selectedEnrollment) && attendancePct >= 75,
                    detail: `Current: ${attendancePct}% (minimum 75% required)`
                  },
                  {
                    label: '480 Approved Technical Hours',
                    done: approvedHours >= targetHours,
                    detail: `${approvedHours} / ${targetHours} mentor-approved hours`
                  },
                  {
                    label: '100% Syllabus Modules Completed',
                    done: courseModules.length > 0 && moduleProgressPct === 100,
                    detail: `${completedModuleIds.length} / ${courseModules.length} modules completed (${moduleProgressPct}%)`
                  },
                  {
                    label: 'SHA-256 Credential Published',
                    done: myCertificates.some((c) => !c.isRevoked),
                    detail: myCertificates.length > 0 ? 'Certificate published on verifiable ledger' : 'Issued by Corporate Admin upon completion'
                  }
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                      item.done ? 'bg-emerald-500/10 border-emerald-400/30' : 'bg-[#041221]/70 border-white/10'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${item.done ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <div>
                      <strong className="text-white block">{item.label}</strong>
                      <span className="text-[11px] text-slate-300">{item.detail}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <SessionDevicesCard />
          </div>
        )}

        {/* TAB 4: SUPPORT / GRIEVANCES & STUDENT PROFILE */}
        {activeTab === 'grievances' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-6 space-y-4">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-[#C68A2B]" /> Student Support &amp; Grievance Desk
                </h2>
                <form onSubmit={handleGrievanceSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={grievanceForm.category}
                      onChange={(e) => setGrievanceForm({ ...grievanceForm, category: e.target.value })}
                      className="w-full px-3 py-2.5 border border-white/15 rounded-xl bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33] text-white" value="TECHNICAL_MENTORSHIP">Technical Mentorship</option>
                      <option className="bg-[#061e33] text-white" value="ATTENDANCE_LOGS">Attendance &amp; Daily Logs</option>
                      <option className="bg-[#061e33] text-white" value="CERTIFICATION">Certificate &amp; Credits</option>
                      <option className="bg-[#061e33] text-white" value="OTHER">General Concern</option>
                    </select>
                    <select
                      value={grievanceForm.priority}
                      onChange={(e) => setGrievanceForm({ ...grievanceForm, priority: e.target.value })}
                      className="w-full px-3 py-2.5 border border-white/15 rounded-xl bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33] text-white" value="LOW">Low Priority</option>
                      <option className="bg-[#061e33] text-white" value="MEDIUM">Medium Priority</option>
                      <option className="bg-[#061e33] text-white" value="HIGH">High Priority</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Short summary of your issue or blocker..."
                    value={grievanceForm.subject}
                    onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Explain clearly how our mentor or support team can help..."
                    value={grievanceForm.description}
                    onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                  <button
                    type="submit"
                    className="btn-sheen px-5 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider transition"
                  >
                    Submit Support Ticket
                  </button>
                </form>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">My Support Tickets ({myGrievances.length})</h3>
                {myGrievances.length === 0 ? (
                  <div className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-xl border border-white/15 text-xs text-slate-400 text-center">
                    No support or grievance tickets submitted yet.
                  </div>
                ) : (
                  myGrievances.map((g) => (
                    <div key={g.id} className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-xl border border-white/15 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#e0a648]">
                            {g.ticketCode || `#${g.id}`}
                          </span>
                          <strong className="text-white">{g.subject}</strong>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {g.priority && (
                            <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-slate-300">
                              {g.priority}
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            g.status === 'RESOLVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          }`}>
                            {hyphenateCode(g.status)}
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{g.description}</p>
                      <div className="text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
                        <span>Category: <strong className="text-slate-200">{hyphenateCode(g.category)}</strong></span>
                        <span>Registered Email: <strong className="text-slate-200">{g.requesterEmail || user?.email}</strong></span>
                      </div>
                      {g.adminResponse && (
                        <div className="bg-[#C68A2B]/15 p-3 rounded-lg border border-[#C68A2B]/35 text-slate-200">
                          <strong className="text-[#e0a648]">Response:</strong> {g.adminResponse}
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
                <UserCheck className="w-5 h-5 text-[#C68A2B]" /> Student Profile &amp; Academic ID
              </h2>
              <form onSubmit={handleProfileSave} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter exactly 10 digits (0-9 only)"
                    placeholder="9876543210"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">College / Institution</label>
                  <input
                    type="text"
                    value={profileForm.organizationOrCollege}
                    onChange={(e) => setProfileForm({ ...profileForm, organizationOrCollege: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">USN / Roll Number</label>
                  <input
                    type="text"
                    value={profileForm.enrollmentNumber}
                    onChange={(e) => setProfileForm({ ...profileForm, enrollmentNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 bg-[#041221]/85 border border-white/15 rounded-xl font-mono uppercase text-white focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider transition"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: ATTENDANCE TRACKING & <75% ALERTS */}
        {activeTab === 'attendance' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
                <div className="text-[11px] font-bold uppercase text-slate-400">Overall Rate</div>
                <div className={`text-2xl font-extrabold mt-1 ${(attendanceData.summary?.attendancePercentage ?? attendancePct) < 75 ? 'text-red-300' : 'text-emerald-300'}`}>
                  {attendanceData.summary?.totalSessions > 0 ? attendanceData.summary.attendancePercentage : attendancePct}%
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Target: 75% minimum</div>
              </div>
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
                <div className="text-[11px] font-bold uppercase text-slate-400">Sessions Marked</div>
                <div className="text-2xl font-extrabold text-white mt-1">{attendanceData.summary?.totalSessions || 0}</div>
              </div>
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
                <div className="text-[11px] font-bold uppercase text-slate-400">Present</div>
                <div className="text-2xl font-extrabold text-emerald-300 mt-1">{attendanceData.summary?.presentCount || 0}</div>
              </div>
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
                <div className="text-[11px] font-bold uppercase text-slate-400">Late / Excused</div>
                <div className="text-2xl font-extrabold text-amber-300 mt-1">
                  {(attendanceData.summary?.lateCount || 0) + (attendanceData.summary?.excusedCount || 0)}
                </div>
              </div>
              <div className="bg-[#071c30]/80 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
                <div className="text-[11px] font-bold uppercase text-slate-400">Absent</div>
                <div className="text-2xl font-extrabold text-red-300 mt-1">{attendanceData.summary?.absentCount || 0}</div>
              </div>
            </div>

            {(attendanceData.alerts || []).length > 0 && (
              <div className="bg-red-500/10 backdrop-blur-xl rounded-2xl border border-red-400/35 p-5 space-y-3">
                <h3 className="text-sm font-bold text-red-200 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-red-300" />
                  Faculty Attendance Alerts ({attendanceData.alerts.length})
                </h3>
                <div className="space-y-2.5 text-xs">
                  {attendanceData.alerts.map((al) => (
                    <div key={al.id} className="bg-[#041221]/85 p-3.5 rounded-xl border border-red-400/25 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-white">{al.courseTitle}</strong>
                        <span className="text-red-300 font-mono font-bold">{al.attendancePercentage}% • {new Date(al.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-300">{al.message}</p>
                      <div className="text-[11px] text-slate-400">Sent by Faculty: {al.sentByName}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(attendanceData.courseBreakdown || []).length > 0 && (
              <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-[#C68A2B]" /> Per-Course Attendance Standing
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {attendanceData.courseBreakdown.map((cb) => (
                    <div key={cb.enrollmentId} className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-white">{cb.courseTitle}</strong>
                        <span className={`font-mono font-bold ${cb.belowThreshold ? 'text-red-300' : 'text-emerald-300'}`}>
                          {cb.attendancePercentage}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cb.belowThreshold ? 'bg-red-400' : 'bg-emerald-400'}`}
                          style={{ width: `${Math.min(100, cb.attendancePercentage)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{cb.sessionsMarked} session(s) marked</span>
                        <span className={cb.belowThreshold ? 'text-red-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                          {cb.belowThreshold ? 'Below 75% Requirement' : 'Meets >=75% Standard'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Date-Picker Attendance Lookup */}
            <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#C68A2B]" /> Check Attendance Status by Date
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select any date to inspect your session attendance status and faculty remarks.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={selectedAttendanceDate}
                    onChange={(e) => setSelectedAttendanceDate(e.target.value)}
                    aria-label="Select Attendance Date"
                    className="px-3 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white"
                  />
                  {selectedAttendanceDate && (
                    <button
                      type="button"
                      onClick={() => setSelectedAttendanceDate('')}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
                    >
                      Show All Dates
                    </button>
                  )}
                </div>
              </div>

              {selectedAttendanceDate && (() => {
                const dayMatches = (attendanceData.records || []).filter((r) => r.date === selectedAttendanceDate);
                return dayMatches.length === 0 ? (
                  <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 text-xs text-slate-300">
                    No attendance session was marked for <strong className="text-white">{selectedAttendanceDate}</strong>.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {dayMatches.map((rec) => (
                      <div key={rec.id} className="bg-[#041221]/85 p-4 rounded-xl border border-white/15 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{rec.courseTitle}</div>
                          <div className="text-slate-400 mt-0.5">
                            {rec.remarks || 'No remarks'} • Marked by {rec.markedByName}
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                          rec.status === 'PRESENT'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rec.status === 'ABSENT'
                            ? 'bg-red-500/20 text-red-300'
                            : rec.status === 'LATE'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}>
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {(() => {
              const visibleRecords = selectedAttendanceDate
                ? (attendanceData.records || []).filter((r) => r.date === selectedAttendanceDate)
                : (attendanceData.records || []);
              return (
                <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 overflow-hidden shadow-lg">
                  <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">
                      Session-by-Session Attendance Ledger {selectedAttendanceDate ? `(${selectedAttendanceDate})` : ''}
                    </h3>
                    <span className="text-xs text-slate-400">{visibleRecords.length} record(s)</span>
                  </div>
                  {visibleRecords.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-400">
                      {selectedAttendanceDate
                        ? `No attendance marks recorded on ${selectedAttendanceDate}.`
                        : 'No daily attendance marks recorded by faculty yet.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                          <tr>
                            <th className="py-3 px-5">Date</th>
                            <th className="py-3 px-5">Course</th>
                            <th className="py-3 px-5">Status</th>
                            <th className="py-3 px-5">Remarks</th>
                            <th className="py-3 px-5">Marked By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {visibleRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-white/5">
                          <td className="py-3 px-5 font-mono text-slate-200">{rec.date}</td>
                          <td className="py-3 px-5 text-white font-semibold">{rec.courseTitle}</td>
                          <td className="py-3 px-5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rec.status === 'PRESENT'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : rec.status === 'ABSENT'
                                ? 'bg-red-500/20 text-red-300'
                                : rec.status === 'LATE'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}>
                              {rec.status}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-slate-300">{rec.remarks || '-'}</td>
                          <td className="py-3 px-5 text-slate-400">{rec.markedByName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
              );
            })()}
          </div>
        )}

        {/* TAB: SCHEDULED EXAMS & SHARED NOTES / DOCUMENTS */}
        {activeTab === 'exams_notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
            <div className="lg:col-span-6 bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#C68A2B]" /> Scheduled Exams ({myExams.length})
                </h2>
              </div>
              {myExams.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No exams scheduled for your enrolled courses yet.
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  {myExams.map((ex) => (
                    <div key={ex.id} className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white text-sm">{ex.title}</span>
                        <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold">{ex.status}</span>
                      </div>
                      <div className="text-slate-300">{ex.courseTitle} • {ex.examType}</div>
                      <div className="text-[#e0a648] font-semibold">
                        {ex.examDate} at {ex.startTime} ({ex.durationMinutes} mins • {ex.maxMarks} marks)
                      </div>
                      <div className="text-slate-400">Venue / Link: {ex.venueOrLink}</div>
                      {ex.instructions && <p className="text-slate-300 pt-1">{ex.instructions}</p>}
                      {ex.syllabusFileName && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await api.get(`/exams/${ex.id}/syllabus/download`, { responseType: 'blob' });
                                const blobUrl = window.URL.createObjectURL(res.data);
                                const link = document.createElement('a');
                                link.href = blobUrl;
                                link.download = ex.syllabusOriginalFileName || ex.syllabusFileName || `exam-${ex.id}-syllabus`;
                                document.body.appendChild(link);
                                link.click();
                                link.remove();
                                window.URL.revokeObjectURL(blobUrl);
                              } catch (err) {
                                setWarningMsg(err.response?.data?.message || 'Unable to download exam syllabus.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-400/30 text-emerald-300 font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-600/30 max-w-full min-w-0"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Syllabus: {ex.syllabusOriginalFileName || 'Download File'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C68A2B]" /> Shared Notes &amp; Documents ({myNotes.length})
                </h2>
              </div>
              {myNotes.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No study notes or documents shared for your enrolled courses yet.
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  {myNotes.map((n) => (
                    <div key={n.id} className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-2 overflow-hidden min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                        <span className="font-bold text-white text-sm break-words min-w-0">{n.title}</span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold shrink-0">
                          {n.category === 'Slide Deck' || n.category === 'Sliding Deck' ? 'PPT' : n.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 break-words">
                        {n.courseTitle} • Shared by {n.sharedBy}
                        {n.fileSizeBytes > 0 ? ` • ${n.fileSizeBytes < 1024 ? `${n.fileSizeBytes} B` : n.fileSizeBytes < 1048576 ? `${Math.round(n.fileSizeBytes / 1024)} KB` : `${(n.fileSizeBytes / 1048576).toFixed(1)} MB`}` : ''}
                      </div>
                      {n.content && <p className="text-slate-300 whitespace-pre-line break-words">{n.content}</p>}
                      <div className="flex flex-wrap gap-2 pt-1 min-w-0">
                        {n.fileName && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await api.get(`/notes/${n.id}/download`, { responseType: 'blob' });
                                const blobUrl = window.URL.createObjectURL(res.data);
                                const link = document.createElement('a');
                                link.href = blobUrl;
                                link.download = n.originalFileName || n.fileName || `document-${n.id}`;
                                document.body.appendChild(link);
                                link.click();
                                link.remove();
                                window.URL.revokeObjectURL(blobUrl);
                              } catch (err) {
                                setWarningMsg(err.response?.data?.message || 'Unable to download document file.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-400/30 text-emerald-300 font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-600/30 max-w-full min-w-0"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{n.originalFileName || 'Download File'}</span>
                          </button>
                        )}
                        {n.resourceUrl && (
                          <a
                            href={n.resourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-[#0d2740] border border-white/15 text-[#e0a648] font-semibold inline-flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Open Resource
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal: Inspect Course Syllabus */}
        <CourseOverviewModal
          isOpen={Boolean(syllabusProgram)}
          onClose={() => setSyllabusProgram(null)}
          program={syllabusProgram}
          onEnroll={openRegistrationModal}
          isStudentAuthenticated={true}
          enrolling={enrollingId === syllabusProgram?.id}
        />

        {/* Modal: Course Registration with Mandatory Fields & Why This Course */}
        <CourseRegistrationModal
          isOpen={Boolean(registrationCourse)}
          onClose={() => setRegistrationCourse(null)}
          course={registrationCourse}
          user={user}
          isStudentAuthenticated={true}
          onSubmitRegistration={handleEnrollCourse}
          submitting={registrationCourse ? enrollingId === registrationCourse.id : false}
          serverError={registrationError}
        />

        {/* Modal: Create / Edit Daily Work Log */}
        {showLogModal && createPortal(
          <div className="fixed inset-0 z-[100] flex items-stretch sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overscroll-contain">
            <div className="modal-panel-fullscreen modal-scroll-body bg-[#071c30]/95 backdrop-blur-xl sm:rounded-2xl sm:max-w-lg w-full overscroll-contain p-4 sm:p-8 shadow-2xl border-0 sm:border sm:border-white/15 space-y-6 relative text-slate-100">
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
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        onConfirm={() => confirmAction?.onConfirm?.()}
        onCancel={() => setConfirmAction(null)}
      />
      <DashboardToast
        message={warningMsg || feedbackMsg}
        type={warningMsg ? 'error' : 'success'}
        onClose={() => {
          setWarningMsg('');
          setFeedbackMsg('');
        }}
      />
    </div>
  );
};

export default StudentDashboardPage;
