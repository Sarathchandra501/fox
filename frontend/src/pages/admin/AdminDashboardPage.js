import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  CheckCircle,
  AlertCircle,
  UserPlus,
  BookOpen,
  GitBranch,
  Edit3,
  Trash2,
  School,
  Award,
  Inbox,
  Send,
  Activity,
  MailCheck,
  RefreshCw,
  Copy,
  Users,
  ClipboardList,
  ShieldAlert,
  Plus,
  X,
  LayoutGrid,
  Eye,
  GraduationCap,
  Filter,
  GitCommit,
  Video,
  Upload,
  PlayCircle,
  Link as LinkIcon,
  CalendarCheck,
  RotateCcw
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import CourseVideoPlayer from '../../components/common/CourseVideoPlayer';
import { useModalLock } from '../../components/common/useModalLock';
import { hyphenateCode } from '../../utils/formatters';

const SERVICE_PRACTICES = [
  { id: 'web-software-dev', title: 'Website & Software Development' },
  { id: 'digital-marketing', title: 'Digital Marketing & Growth Campaigns' },
  { id: 'seo-visibility', title: 'SEO & Online Visibility Engineering' },
  { id: 'social-media', title: 'Social Media Management & Reputation' },
  { id: 'branding-identity', title: 'Branding & Graphic Design' },
  { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
];

const PIPELINE_STAGES = ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'WON', 'ARCHIVED'];

const PIPELINE_BADGE_STYLES = {
  NEW: 'bg-sky-500/20 text-sky-200 border-sky-400/35',
  CONTACTED: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
  PROPOSAL_SENT: 'bg-purple-500/20 text-purple-200 border-purple-400/35',
  WON: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
  ARCHIVED: 'bg-slate-500/20 text-slate-300 border-slate-400/30'
};

const ADMIN_TABS = [
  { id: 'overview', label: 'App Overview', icon: LayoutGrid },
  { id: 'users', label: 'Teachers & Students', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'courses', label: 'Courses CRUD', icon: BookOpen },
  { id: 'logs', label: 'Logs & Cohorts', icon: ClipboardList },
  { id: 'enquiries', label: 'Leads CRM', icon: Inbox },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'mous', label: 'College MOUs', icon: School },
  { id: 'grievances', label: 'Grievances', icon: ShieldAlert },
  { id: 'audit', label: 'Audit & SMTP', icon: Activity }
];

const emptyModules = () => [
  { id: `mod-${Date.now()}-1`, title: 'Core Architecture & Foundations', hours: 80 },
  { id: `mod-${Date.now()}-2`, title: 'Applied Implementation & Testing', hours: 100 },
  { id: `mod-${Date.now()}-3`, title: 'Capstone Delivery & Audit Review', hours: 100 }
];

const initialUserForm = () => ({
  name: '',
  email: '',
  password: '',
  role: 'ROLE_TEACHER',
  phone: '',
  organizationOrCollege: 'DIGIFOX NEO TECHNOLOGIES',
  assignedCollege: '',
  enrollmentNumber: '',
  designation: 'Senior Technical Faculty',
  qualification: '',
  departmentName: '',
  experienceYears: 2,
  bio: '',
  assignedCourseIds: []
});

const AdminDashboardPage = () => {
  const { user, setFeatureLock } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Application Overview & Filters State
  const [overviewData, setOverviewData] = useState(null);
  const [overviewFilters, setOverviewFilters] = useState({
    courseId: 'ALL',
    status: 'ALL',
    collegeOrDept: '',
    q: ''
  });

  // Profile Inspection Modal State (Teacher or Student)
  const [profileModalData, setProfileModalData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [modalCourseIds, setModalCourseIds] = useState([]);
  const [savingModalCourses, setSavingModalCourses] = useState(false);

  // Core Data Collections
  const [pendingLogs, setPendingLogs] = useState([]);
  const [allLogs, setAllLogs] = useState([]);
  const [logViewMode, setLogViewMode] = useState('PENDING');
  const [logFeedbackMap, setLogFeedbackMap] = useState({});
  const [enrollments, setEnrollments] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [grievanceFilter, setGrievanceFilter] = useState('ALL');
  const [usersList, setUsersList] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [courses, setCourses] = useState([]);
  const [mous, setMous] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [certSearch, setCertSearch] = useState('');
  const [enquiries, setEnquiries] = useState([]);
  const [enquiryFilter, setEnquiryFilter] = useState('ALL');
  const [enquiryEdits, setEnquiryEdits] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);

  // SMTP Diagnostics State
  const [smtpStatus, setSmtpStatus] = useState(null);
  const [smtpChecking, setSmtpChecking] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState('digifoxneotech@gmail.com');
  const [sendingTestMail, setSendingTestMail] = useState(false);

  const [resolutionText, setResolutionText] = useState({});
  const [resolutionStatus, setResolutionStatus] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedHash, setCopiedHash] = useState('');

  // Certificate Issuance State
  const [enrollmentIdToCertify, setEnrollmentIdToCertify] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [grade, setGrade] = useState('Distinction (A+)');
  const [issuedCert, setIssuedCert] = useState(null);

  // Course & Interconnections CRUD Form State
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    technology: '',
    duration: '12 Weeks',
    level: 'Intermediate',
    curriculumCode: '',
    maxSeats: 50,
    description: '',
    prerequisites: '',
    syllabusSummary: '',
    linkedServiceId: 'web-software-dev',
    prerequisiteCourseIds: [],
    nextCourseIds: [],
    modules: emptyModules(),
    isActive: true
  });

  // MOU CRUD Form State
  const [editingMouId, setEditingMouId] = useState(null);
  const [mouForm, setMouForm] = useState({
    collegeName: '',
    collegeCode: '',
    contactPerson: '',
    contactEmail: '',
    mouSignDate: new Date().toISOString().split('T')[0],
    validUntil: '2029-12-31',
    activeInternsCount: 0
  });

  // Teacher / User Provision & Edit State
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState(initialUserForm);

  // Course Lecture Videos Manager Modal State
  const [videoModalCourse, setVideoModalCourse] = useState(null);
  const [courseVideos, setCourseVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [videoUploadMode, setVideoUploadMode] = useState('FILE');
  const [videoFile, setVideoFile] = useState(null);
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attendanceLedgerDateOnly, setAttendanceLedgerDateOnly] = useState(true);
  const [attendanceRoleFilter, setAttendanceRoleFilter] = useState('ALL');
  const [attendanceCourseByUser, setAttendanceCourseByUser] = useState({});
  const [attendanceRemarksByUser, setAttendanceRemarksByUser] = useState({});
  const [markingAttendanceKey, setMarkingAttendanceKey] = useState(null);
  const [lastDeletedUser, setLastDeletedUser] = useState(null);
  const [undoingDelete, setUndoingDelete] = useState(false);
  const [videoForm, setVideoForm] = useState({
    title: '',
    description: '',
    durationLabel: '',
    moduleId: '',
    videoUrl: ''
  });

  useModalLock(Boolean(profileModalData), () => setProfileModalData(null));
  useModalLock(Boolean(videoModalCourse), () => setVideoModalCourse(null));

  useEffect(() => {
    setFeatureLock(videoModalCourse ? 'Course Video Library' : profileModalData ? 'Profile Dossier' : null);
    return () => setFeatureLock(null);
  }, [videoModalCourse, profileModalData, setFeatureLock]);

  const fetchCourseVideos = useCallback(async (courseId) => {
    setVideosLoading(true);
    try {
      const res = await api.get(`/admin/internships/${courseId}/videos`);
      const list = res.data?.data || [];
      setCourseVideos(list);
      setPreviewVideo((prev) => (prev ? list.find((v) => v.id === prev.id) || list[0] || null : list[0] || null));
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load course videos.');
    } finally {
      setVideosLoading(false);
    }
  }, []);

  const openCourseVideosModal = (course) => {
    setErrorMessage('');
    setVideoModalCourse(course);
    setCourseVideos([]);
    setPreviewVideo(null);
    setEditingVideoId(null);
    setVideoUploadMode('FILE');
    setVideoFile(null);
    setUploadProgress(0);
    setVideoForm({ title: '', description: '', durationLabel: '', moduleId: '', videoUrl: '' });
    fetchCourseVideos(course.id);
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVideoFile(null);
    setUploadProgress(0);
    setVideoForm({ title: '', description: '', durationLabel: '', moduleId: '', videoUrl: '' });
  };

  const handleSaveCourseVideo = async (e) => {
    e.preventDefault();
    if (!videoModalCourse) return;
    setErrorMessage('');
    setStatusMessage('');
    setUploadingVideo(true);
    setUploadProgress(0);

    try {
      if (editingVideoId) {
        const res = await api.put(
          `/admin/internships/${videoModalCourse.id}/videos/${editingVideoId}`,
          videoForm
        );
        setStatusMessage(res.data?.message || 'Course video updated.');
      } else if (videoUploadMode === 'FILE') {
        if (!videoFile) {
          setErrorMessage('Please choose a video file (.mp4, .webm, .mov) from your computer.');
          setUploadingVideo(false);
          return;
        }
        const formData = new FormData();
        formData.append('video', videoFile);
        formData.append('title', videoForm.title);
        formData.append('description', videoForm.description);
        formData.append('durationLabel', videoForm.durationLabel);
        formData.append('moduleId', videoForm.moduleId);
        const res = await api.post(
          `/admin/internships/${videoModalCourse.id}/videos/upload`,
          formData,
          {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (evt) => {
              if (evt.total) {
                setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
              }
            }
          }
        );
        setPreviewVideo(res.data?.data || null);
        setStatusMessage(res.data?.message || 'Video uploaded to course successfully.');
      } else {
        const res = await api.post(
          `/admin/internships/${videoModalCourse.id}/videos`,
          videoForm
        );
        setPreviewVideo(res.data?.data || null);
        setStatusMessage(res.data?.message || 'Video lecture added to course successfully.');
      }
      resetVideoForm();
      await Promise.all([fetchCourseVideos(videoModalCourse.id), refreshAdminWorkspace()]);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to save course video.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleDeleteCourseVideo = async (videoId) => {
    if (!videoModalCourse) return;
    setErrorMessage('');
    try {
      const res = await api.delete(`/admin/internships/${videoModalCourse.id}/videos/${videoId}`);
      setStatusMessage(res.data?.message || 'Course video removed.');
      if (editingVideoId === videoId) resetVideoForm();
      await Promise.all([fetchCourseVideos(videoModalCourse.id), refreshAdminWorkspace()]);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to delete video.');
    }
  };

  const fetchOverview = useCallback(async (filters = overviewFilters) => {
    try {
      const params = new URLSearchParams();
      if (filters.courseId && filters.courseId !== 'ALL') params.set('courseId', filters.courseId);
      if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
      if (filters.collegeOrDept.trim()) params.set('collegeOrDept', filters.collegeOrDept.trim());
      if (filters.q.trim()) params.set('q', filters.q.trim());

      const res = await api.get(`/admin/overview?${params.toString()}`);
      setOverviewData(res.data?.data || null);
    } catch (err) {
      // Keep graceful UI if overview fails transiently
    }
  }, [overviewFilters]);

  const refreshAdminWorkspace = useCallback(async (filtersOverride) => {
    const results = await Promise.allSettled([
      api.get('/admin/logs/pending'),
      api.get('/admin/logs/all'),
      api.get('/grievances/admin/all'),
      api.get('/admin/enrollments'),
      api.get('/admin/users'),
      api.get('/admin/internships'),
      api.get('/admin/mous'),
      api.get('/admin/certificates'),
      api.get('/admin/enquiries'),
      api.get('/admin/audit-logs'),
      api.get('/admin/attendance')
    ]);

    const [
      logsRes,
      allLogsRes,
      grievRes,
      enrRes,
      usersRes,
      coursesRes,
      mousRes,
      certsRes,
      enqRes,
      auditRes,
      attRes
    ] = results;

    if (logsRes.status === 'fulfilled') setPendingLogs(logsRes.value.data?.data || []);
    if (allLogsRes.status === 'fulfilled') setAllLogs(allLogsRes.value.data?.data || []);
    if (grievRes.status === 'fulfilled') setGrievances(grievRes.value.data?.data || []);
    if (enrRes.status === 'fulfilled') {
      const list = enrRes.value.data?.data || [];
      setEnrollments(list);
      if (list.length > 0 && !enrollmentIdToCertify) {
        setEnrollmentIdToCertify(String(list[0].id));
      }
    }
    if (usersRes.status === 'fulfilled') setUsersList(usersRes.value.data?.data || []);
    if (coursesRes.status === 'fulfilled') setCourses(coursesRes.value.data?.data || []);
    if (mousRes.status === 'fulfilled') setMous(mousRes.value.data?.data || []);
    if (certsRes.status === 'fulfilled') setCertificates(certsRes.value.data?.data || []);
    if (enqRes.status === 'fulfilled') setEnquiries(enqRes.value.data?.data || []);
    if (auditRes.status === 'fulfilled') setAuditLogs(auditRes.value.data?.data || []);
    if (attRes.status === 'fulfilled') setAttendanceRecords(attRes.value.data?.data || []);

    await fetchOverview(filtersOverride || overviewFilters);
  }, [enrollmentIdToCertify, fetchOverview, overviewFilters]);

  const handleMarkAdminAttendance = async (targetUser, status) => {
    if (!targetUser?.id) return;
    setMarkingAttendanceKey(`${targetUser.id}-${status}`);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const selectedCourseId = attendanceCourseByUser[targetUser.id]
        ? parseInt(attendanceCourseByUser[targetUser.id], 10)
        : null;
      const res = await api.post('/admin/attendance', {
        targetUserId: targetUser.id,
        courseId: selectedCourseId,
        date: attendanceDate,
        status,
        remarks: (attendanceRemarksByUser[targetUser.id] || '').trim()
      });
      setStatusMessage(res.data?.message || `Marked ${targetUser.name} as ${status}.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to record attendance.');
    } finally {
      setMarkingAttendanceKey(null);
    }
  };

  const checkSmtpHealth = useCallback(async () => {
    setSmtpChecking(true);
    try {
      const res = await api.get('/admin/smtp/status');
      setSmtpStatus({ ok: true, ...(res.data?.data || {}) });
    } catch (err) {
      setSmtpStatus({
        ok: false,
        error: err.response?.data?.data?.error || err.response?.data?.message || 'SMTP check failed'
      });
    } finally {
      setSmtpChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshAdminWorkspace();
    checkSmtpHealth();
  }, [refreshAdminWorkspace, checkSmtpHealth]);

  useEffect(() => {
    fetchOverview(overviewFilters);
  }, [overviewFilters, fetchOverview]);

  // INSPECT TEACHER OR STUDENT PROFILE MODAL
  const openUserProfileModal = async (userId) => {
    setProfileLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get(`/admin/users/${userId}/profile`);
      const dossier = res.data?.data;
      setProfileModalData(dossier);
      setModalCourseIds(dossier?.profile?.assignedCourseIds || []);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load profile dossier.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveTeacherAssignedCourses = async () => {
    if (!profileModalData?.profile?.id) return;
    setSavingModalCourses(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.put(`/admin/users/${profileModalData.profile.id}`, {
        assignedCourseIds: modalCourseIds
      });
      setStatusMessage(`Assigned courses updated for ${profileModalData.profile.name}.`);
      await openUserProfileModal(profileModalData.profile.id);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to update course assignments.');
    } finally {
      setSavingModalCourses(false);
    }
  };

  // TEACHER & USER CRUD
  const resetUserForm = () => {
    setEditingUserId(null);
    setUserForm(initialUserForm());
  };

  const startEditUser = (u) => {
    setEditingUserId(u.id);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'ROLE_TEACHER',
      phone: u.phone || '',
      organizationOrCollege: u.organizationOrCollege || '',
      assignedCollege: u.assignedCollege || u.organizationOrCollege || '',
      enrollmentNumber: u.enrollmentNumber || '',
      designation: u.designation || '',
      qualification: u.qualification || '',
      departmentName: u.departmentName || '',
      experienceYears: u.experienceYears || 0,
      bio: u.bio || '',
      assignedCourseIds: Array.isArray(u.assignedCourseIds) ? u.assignedCourseIds : []
    });
    setActiveTab('users');
  };

  const toggleUserAssignedCourse = (courseId) => {
    setUserForm((prev) => {
      const current = prev.assignedCourseIds || [];
      const exists = current.includes(courseId);
      return {
        ...prev,
        assignedCourseIds: exists ? current.filter((id) => id !== courseId) : [...current, courseId]
      };
    });
  };

  const [evaluatorCollegeMode, setEvaluatorCollegeMode] = useState('LIST');
  const [otpVerifyTarget, setOtpVerifyTarget] = useState(null);
  const [otpVerifyInput, setOtpVerifyInput] = useState('');
  const [verifyingEvaluatorOtp, setVerifyingEvaluatorOtp] = useState(false);

  const availableEvaluatorColleges = useMemo(() => {
    const names = new Set();
    mous.forEach((m) => {
      if (m.collegeName) names.add(String(m.collegeName).trim());
    });
    usersList
      .filter((u) => u.role === 'ROLE_STUDENT' && u.organizationOrCollege)
      .forEach((u) => names.add(String(u.organizationOrCollege).trim()));
    if (userForm.assignedCollege && userForm.assignedCollege !== 'ALL') {
      names.add(userForm.assignedCollege.trim());
    }
    return Array.from(names).filter(Boolean).sort();
  }, [mous, usersList, userForm.assignedCollege]);

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    const payload = { ...userForm };
    if (payload.role === 'ROLE_EVALUATOR') {
      const chosenCollege = (payload.assignedCollege || payload.organizationOrCollege || '').trim();
      payload.assignedCollege = chosenCollege;
      if (chosenCollege && chosenCollege !== 'ALL') {
        payload.organizationOrCollege = chosenCollege;
      }
    }
<<<<<<< Updated upstream
    if (!editingUserId && (payload.role === 'ROLE_TEACHER' || payload.role === 'ROLE_EVALUATOR')) {
      payload.autoGeneratePassword = true;
=======
    if (!editingUserId && (payload.role === 'ROLE_EVALUATOR' || payload.role === 'ROLE_TEACHER')) {
      payload.otpVerificationFirst = true;
>>>>>>> Stashed changes
      delete payload.password;
    }
    try {
      if (editingUserId) {
        await api.put(`/admin/users/${editingUserId}`, payload);
        setStatusMessage(`Updated faculty/member profile for ${userForm.name}.`);
      } else {
        const res = await api.post('/admin/users', payload);
        const createdUser = res.data.data;
<<<<<<< Updated upstream
        if (createdUser.emailDispatched) {
          setStatusMessage(
            res.data?.message ||
            `Created ${hyphenateCode(createdUser.role)} account for ${createdUser.email}. Registered email and generated strong password dispatched (first-login OTP + password change enforced).`
=======
        if (createdUser.requiresAdminOtpVerification) {
          const memberWord = createdUser.role === 'ROLE_TEACHER' ? 'teacher' : 'evaluator';
          setOtpVerifyTarget(createdUser);
          setOtpVerifyInput('');
          setStatusMessage(
            res.data?.message ||
            `Verification OTP dispatched to ${createdUser.email}. Enter the OTP provided by the ${memberWord} below to send their login credentials.`
>>>>>>> Stashed changes
          );
        } else {
          setStatusMessage(`Account created for ${createdUser.email} (PENDING FIRST LOGIN). Note: ${createdUser.smtpError || 'SMTP dispatch failed'}.`);
        }
      }
      resetUserForm();
      setEvaluatorCollegeMode('LIST');
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save account. Check inputs.');
    }
  };

  const handleVerifyUserOtpByAdmin = async (e) => {
    e.preventDefault();
    if (!otpVerifyTarget?.id) return;
    setErrorMessage('');
    setStatusMessage('');
    const cleanOtp = otpVerifyInput.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      const memberWord = otpVerifyTarget.role === 'ROLE_TEACHER' ? 'teacher' : 'evaluator';
      setErrorMessage(`Please enter the 6-digit verification OTP shared by the ${memberWord}.`);
      return;
    }
    setVerifyingEvaluatorOtp(true);
    try {
      const res = await api.post(`/admin/users/${otpVerifyTarget.id}/verify-otp`, { otp: cleanOtp });
      setStatusMessage(
        res.data?.message ||
        `OTP verified! Strong temporary login credentials sent to ${otpVerifyTarget.email}.`
      );
      setOtpVerifyTarget(null);
      setOtpVerifyInput('');
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Invalid or expired verification OTP.');
    } finally {
      setVerifyingEvaluatorOtp(false);
    }
  };

  const handleResendUserOtp = async (targetUser) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.post(`/admin/users/${targetUser.id}/resend-otp`, {});
      setStatusMessage(res.data?.message || `Activation OTP resent to ${targetUser.email}.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to resend verification OTP.');
    }
  };

  const handleRevokeUserSessions = async (targetUser) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.post(`/admin/users/${targetUser.id}/revoke-sessions`, {});
      setStatusMessage(res.data?.message || `Revoked active sessions and trusted devices for ${targetUser.email}.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to revoke user sessions.');
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    setErrorMessage('');
    setStatusMessage('');
    const nextStatus = targetUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.patch(`/admin/users/${targetUser.id}/status`, { status: nextStatus });
      setStatusMessage(`Account ${targetUser.email} updated to ${nextStatus}.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update user status.');
    }
  };

  const handleRoleChange = async (targetUser, nextRole) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.patch(`/admin/users/${targetUser.id}/role`, { role: nextRole });
      setStatusMessage(`User ${targetUser.email} reassigned to ${nextRole}.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to change user role.');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/admin/users/${targetUser.id}`);
      setLastDeletedUser({
        id: targetUser.id,
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role
      });
      setStatusMessage(`Account ${targetUser.email} removed.`);
      if (profileModalData?.profile?.id === targetUser.id) {
        setProfileModalData(null);
      }
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to delete account.');
    }
  };

  const handleUndoDeleteUser = async () => {
    if (!lastDeletedUser?.id) return;
    setUndoingDelete(true);
    setErrorMessage('');
    try {
      await api.post(`/admin/users/${lastDeletedUser.id}/restore`);
      setStatusMessage(`Restored ${lastDeletedUser.role === 'ROLE_TEACHER' ? 'Teacher' : 'Student'} account ${lastDeletedUser.email}.`);
      setLastDeletedUser(null);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to undo account deletion.');
    } finally {
      setUndoingDelete(false);
    }
  };

  // LOGS CRUD
  const handleApproveLog = async (id) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const feedback = (logFeedbackMap[id] || '').trim();
      await api.patch(`/admin/logs/${id}/approve`, feedback ? { feedback } : {});
      setStatusMessage(`Work log #${id} approved and hours credited to student ledger.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to approve work log #${id}.`);
    }
  };

  const handleRejectLog = async (id) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const feedback = (logFeedbackMap[id] || '').trim();
      await api.patch(`/admin/logs/${id}/reject`, feedback ? { feedback } : {});
      setStatusMessage(`Work log #${id} flagged for student revision.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to flag work log #${id}.`);
    }
  };

  // COMMERCIAL LEADS CRM
  const handleUpdateEnquiry = async (enquiry) => {
    setErrorMessage('');
    setStatusMessage('');
    const draft = enquiryEdits[enquiry.id] || {};
    const payload = {
      pipelineStatus: draft.pipelineStatus || enquiry.pipelineStatus || 'NEW',
      adminNotes: draft.adminNotes !== undefined ? draft.adminNotes : enquiry.adminNotes || '',
      replyMessage: (draft.replyMessage || '').trim()
    };

    try {
      const res = await api.patch(`/admin/enquiries/${enquiry.id}/status`, payload);
      setEnquiryEdits((prev) => ({
        ...prev,
        [enquiry.id]: { ...payload, replyMessage: '' }
      }));
      setStatusMessage(res.data?.message || `Lead ${enquiry.referenceId} updated.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update service lead.');
    }
  };

  const handleDeleteEnquiry = async (enquiry) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/admin/enquiries/${enquiry.id}`);
      setStatusMessage(`Service lead ${enquiry.referenceId} removed.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to delete service lead.');
    }
  };

  // COURSES & INTERCONNECTIONS CRUD
  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      technology: '',
      duration: '12 Weeks',
      level: 'Intermediate',
      curriculumCode: '',
      maxSeats: 50,
      description: '',
      prerequisites: '',
      syllabusSummary: '',
      linkedServiceId: 'web-software-dev',
      prerequisiteCourseIds: [],
      nextCourseIds: [],
      modules: emptyModules(),
      isActive: true
    });
  };

  const startEditCourse = (c) => {
    setEditingCourseId(c.id);
    setCourseForm({
      title: c.title || '',
      technology: c.technology || '',
      duration: c.duration || '12 Weeks',
      level: c.level || 'Intermediate',
      curriculumCode: c.curriculumCode || '',
      maxSeats: c.maxSeats || 50,
      description: c.description || '',
      prerequisites: c.prerequisites || '',
      syllabusSummary: c.syllabusSummary || '',
      linkedServiceId: c.linkedServiceId || 'web-software-dev',
      prerequisiteCourseIds: c.prerequisiteCourseIds || [],
      nextCourseIds: c.nextCourseIds || [],
      modules: Array.isArray(c.modules) && c.modules.length > 0 ? c.modules : emptyModules(),
      isActive: c.isActive !== false
    });
    setActiveTab('courses');
  };

  const toggleCourseConnection = (field, targetCourseId) => {
    setCourseForm((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(targetCourseId);
      return {
        ...prev,
        [field]: exists ? current.filter((id) => id !== targetCourseId) : [...current, targetCourseId]
      };
    });
  };

  const updateCourseModule = (index, field, val) => {
    setCourseForm((prev) => {
      const updated = prev.modules.map((m, i) =>
        i === index ? { ...m, [field]: field === 'hours' ? Number(val) || 0 : val } : m
      );
      return { ...prev, modules: updated };
    });
  };

  const addCourseModule = () => {
    setCourseForm((prev) => ({
      ...prev,
      modules: [
        ...prev.modules,
        { id: `mod-${Date.now()}-${prev.modules.length + 1}`, title: '', hours: 80 }
      ]
    }));
  };

  const removeCourseModule = (index) => {
    setCourseForm((prev) => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== index)
    }));
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    const linkedSvc = SERVICE_PRACTICES.find((s) => s.id === courseForm.linkedServiceId);
    const cleanModules = (courseForm.modules || []).filter((m) => (m.title || '').trim().length > 0);
    const payload = {
      ...courseForm,
      modules: cleanModules,
      linkedServiceTitle: linkedSvc?.title || 'Enterprise Engineering'
    };
    try {
      if (editingCourseId) {
        const res = await api.put(`/admin/internships/${editingCourseId}`, payload);
        setStatusMessage(`Course "${res.data.data.title}" updated.`);
      } else {
        const res = await api.post('/admin/internships', payload);
        setStatusMessage(`New course "${res.data.data.title}" created.`);
      }
      resetCourseForm();
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save course details.');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/admin/internships/${courseId}`);
      setStatusMessage(`Course #${courseId} deleted.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to delete course.');
    }
  };

  // CERTIFICATES CRUD
  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.post(`/certificates/admin/issue/${enrollmentIdToCertify}`, {
        projectTitle,
        grade
      });
      const cert = res.data.data;
      setIssuedCert(cert);
      setStatusMessage(`Verifiable SHA-256 certificate ${cert.certificateId} published!`);
      setProjectTitle('');
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to issue certificate.');
    }
  };

  const handleToggleRevokeCert = async (certIdNum) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.patch(`/admin/certificates/${certIdNum}/revoke`, {});
      setStatusMessage(res.data.message);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to toggle certificate status.');
    }
  };

  // MOUS CRUD
  const resetMouForm = () => {
    setEditingMouId(null);
    setMouForm({
      collegeName: '',
      collegeCode: '',
      contactPerson: '',
      contactEmail: '',
      mouSignDate: new Date().toISOString().split('T')[0],
      validUntil: '2029-12-31',
      activeInternsCount: 0
    });
  };

  const handleSaveMou = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      if (editingMouId) {
        const res = await api.put(`/admin/mous/${editingMouId}`, mouForm);
        setStatusMessage(`Institutional MOU updated for ${res.data.data.collegeName}.`);
      } else {
        const res = await api.post('/admin/mous', mouForm);
        setStatusMessage(`Institutional MOU created for ${res.data.data.collegeName}.`);
      }
      resetMouForm();
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save MOU.');
    }
  };

  const handleDeleteMou = async (mouId) => {
    setErrorMessage('');
    try {
      await api.delete(`/admin/mous/${mouId}`);
      setStatusMessage(`Institutional MOU #${mouId} removed.`);
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to remove MOU.');
    }
  };

  // GRIEVANCES
  const handleResolveGrievance = async (ticketId) => {
    setErrorMessage('');
    setStatusMessage('');
    const responseNote = resolutionText[ticketId] || 'Reviewed and resolved by Grievance Officer.';
    const nextStatus = resolutionStatus[ticketId] || 'RESOLVED';
    try {
      const res = await api.patch(`/grievances/admin/${ticketId}/resolve`, {
        status: nextStatus,
        adminResponse: responseNote
      });
      setGrievances(grievances.map((g) => (g.id === ticketId ? res.data.data : g)));
      setStatusMessage(
        res.data?.message ||
          `Ticket ${res.data?.data?.ticketCode || `#${ticketId}`} marked as ${nextStatus}.`
      );
      await refreshAdminWorkspace();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to update ticket #${ticketId}.`);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setSendingTestMail(true);
    try {
      const res = await api.post('/admin/smtp/test', { to: testEmailTo.trim() });
      setStatusMessage(res.data?.message || `Test email sent to ${testEmailTo}.`);
      await checkSmtpHealth();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'SMTP test email failed.');
    } finally {
      setSendingTestMail(false);
    }
  };

  const handleCopyHash = (hash) => {
    if (!hash || !navigator.clipboard) return;
    navigator.clipboard.writeText(hash).then(() => {
      setCopiedHash(hash);
      setTimeout(() => setCopiedHash(''), 2000);
    }).catch(() => {});
  };

  const summary = overviewData?.summary || {
    totalTeachers: usersList.filter((u) => u.role === 'ROLE_TEACHER').length,
    filteredTeachersCount: usersList.filter((u) => u.role === 'ROLE_TEACHER').length,
    totalStudents: usersList.filter((u) => u.role === 'ROLE_STUDENT').length,
    filteredStudentsCount: usersList.filter((u) => u.role === 'ROLE_STUDENT').length,
    totalCourses: courses.length,
    activeCourses: courses.filter((c) => c.isActive !== false).length,
    totalEnrollments: enrollments.length,
    pendingLogsCount: pendingLogs.length,
    openGrievancesCount: grievances.filter((g) => g.status !== 'RESOLVED').length,
    validCertificatesCount: certificates.filter((c) => !c.isRevoked).length,
    newLeadsCount: enquiries.filter((e) => (e.pipelineStatus || 'NEW') === 'NEW').length,
    totalLeadsCount: enquiries.length
  };

  const courseBreakdown = overviewData?.courseBreakdown || [];
  const filteredTeachersOverview = overviewData?.filteredTeachers || [];
  const filteredStudentsOverview = overviewData?.filteredStudents || [];

  const filteredEnquiries = useMemo(() => {
    if (enquiryFilter === 'ALL') return enquiries;
    return enquiries.filter((e) => (e.pipelineStatus || 'NEW') === enquiryFilter);
  }, [enquiries, enquiryFilter]);

  const filteredCertificates = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        (c.certificateId || '').toLowerCase().includes(q) ||
        (c.studentName || '').toLowerCase().includes(q) ||
        (c.uniqueHash || '').toLowerCase().includes(q)
    );
  }, [certificates, certSearch]);

  const filteredGrievances = useMemo(() => {
    if (grievanceFilter === 'ALL') return grievances;
    return grievances.filter((g) => g.status === grievanceFilter);
  }, [grievances, grievanceFilter]);

  const filteredUsersDirectory = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      const roleMatch = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      const statusMatch = userStatusFilter === 'ALL' || u.status === userStatusFilter;
      const textMatch =
        !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.organizationOrCollege || '').toLowerCase().includes(q) ||
        (u.designation || '').toLowerCase().includes(q) ||
        (u.departmentName || '').toLowerCase().includes(q);
      return roleMatch && statusMatch && textMatch;
    });
  }, [usersList, userRoleFilter, userStatusFilter, userSearch]);

  const displayedLogs = logViewMode === 'PENDING' ? pendingLogs : allLogs;

  const getTabCount = (id) => {
    switch (id) {
      case 'overview':
        return summary.totalCourses;
      case 'users':
        return usersList.length;
      case 'courses':
        return courses.length;
      case 'logs':
        return pendingLogs.length;
      case 'enquiries':
        return enquiries.length;
      case 'certificates':
        return certificates.length;
      case 'mous':
        return mous.length;
      case 'grievances':
        return grievances.filter((g) => g.status !== 'RESOLVED').length;
      case 'audit':
        return auditLogs.length;
      default:
        return 0;
    }
  };

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100 portal-workspace">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Executive Header */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#071c30]/95 via-[#09243d]/90 to-[#041221]/95 backdrop-blur-xl text-white rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/15">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#9b6a1b] via-[#e0a648] to-[#9b6a1b]" />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#f3c873] text-[11px] font-bold uppercase tracking-wider">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Corporate Admin Console • {user?.email}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight">
                {user?.name || 'DIGIFOX Executive Admin'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Complete platform control: Teacher Faculty &amp; Student management, Course-wise counts, Profile dossiers, Course CRUD, CRM &amp; Audit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  resetUserForm();
                  setActiveTab('users');
                }}
                className="btn-sheen h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Teacher / Faculty
              </button>
              <button
                type="button"
                onClick={() => {
                  resetCourseForm();
                  setActiveTab('courses');
                }}
                className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5 text-[#e0a648]" /> New Course
              </button>
              <button
                type="button"
                onClick={checkSmtpHealth}
                disabled={smtpChecking}
                className={`h-10 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  smtpStatus?.ok
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                }`}
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>{smtpChecking ? 'Checking...' : smtpStatus?.ok ? 'SMTP Live' : 'Check SMTP'}</span>
              </button>
              <button
                type="button"
                onClick={() => refreshAdminWorkspace()}
                className="h-10 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#e0a648]" /> Sync
              </button>
            </div>
          </div>

          {/* 6-KPI Executive Summary Strip */}
          <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Teachers / Faculty', value: summary.totalTeachers, accent: 'text-sky-300', tab: 'overview' },
              { label: 'Total Students', value: summary.totalStudents, accent: 'text-emerald-300', tab: 'overview' },
              { label: 'Active Courses', value: `${summary.activeCourses}/${summary.totalCourses}`, accent: 'text-[#f3c873]', tab: 'courses' },
              { label: 'Pending Logs', value: summary.pendingLogsCount, accent: 'text-amber-300', tab: 'logs' },
              { label: 'New Leads', value: summary.newLeadsCount, accent: 'text-purple-300', tab: 'enquiries' },
              { label: 'Certificates', value: summary.validCertificatesCount, accent: 'text-white', tab: 'certificates' }
            ].map((kpi) => (
              <button
                key={kpi.label}
                type="button"
                onClick={() => setActiveTab(kpi.tab)}
                className="text-left bg-[#041221]/65 hover:bg-white/[0.07] border border-white/10 rounded-xl p-3.5 transition"
              >
                <div className="text-[11px] text-slate-400 font-semibold">{kpi.label}</div>
                <div className={`text-2xl font-extrabold mt-1 ${kpi.accent}`}>{kpi.value}</div>
              </button>
            ))}
          </div>
        </section>

        <RoleProfileBanner
          user={user}
          roleCode="ROLE_ADMIN"
          roleTitle="Corporate Executive & Technical Admin"
          department="Corporate Operations, Mentorship & Governance"
          defaultExpanded={false}
          responsibilities={[
            'Create and manage detailed Teacher/Faculty profiles and assign them to internship courses',
            'Monitor whole-application analytics with filtered teacher & student counts per course',
            'Inspect individual Teacher and Student profiles, log histories, and course progress',
            'Create, update, and delete courses, issue SHA-256 certificates, triage leads, and resolve grievances'
          ]}
          permissions={[
            'TEACHER_FACULTY_CRUD',
            'APP_OVERVIEW_ANALYTICS',
            'PROFILE_DOSSIERS_READ',
            'COURSES_FULL_CRUD',
            'LEADS_CRM_SMTP',
            'LOGS_APPROVE_REJECT',
            'CERTIFICATES_ISSUE_REVOKE',
            'MOUS_FULL_CRUD',
            'GRIEVANCES_RESOLVE'
          ]}
        />

        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            {lastDeletedUser ? (
              <button
                type="button"
                disabled={undoingDelete}
                onClick={handleUndoDeleteUser}
                className="px-3 py-1 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center gap-1.5 transition shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {undoingDelete ? 'Restoring...' : 'Undo'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatusMessage('');
                  setLastDeletedUser(null);
                }}
                className="font-bold hover:underline shrink-0"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button type="button" onClick={() => setErrorMessage('')} className="font-bold hover:underline">Dismiss</button>
          </div>
        )}

        {/* Executive Tab Pills */}
        <div className="flex p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1 overflow-x-auto">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 py-2.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-2 whitespace-nowrap ${
                  isActive ? 'text-slate-950' : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#C68A2B] shadow"
                  />
                )}
                <Icon className={`relative z-10 w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-[#e0a648]'}`} />
                <span className="relative z-10">{tab.label}</span>
                <span className={`relative z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                  isActive ? 'bg-slate-950/15 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}>
                  {getTabCount(tab.id)}
                </span>
              </button>
            );
          })}
        </div>

        {/* TAB 0: APPLICATION OVERVIEW + FILTERED COUNTS + COURSE BREAKDOWN */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Global Filter Bar */}
            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e0a648]">
                  <Filter className="w-4 h-4" /> Filter Teachers &amp; Students Across Application
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 font-bold">
                    Matching Teachers: {summary.filteredTeachersCount} / {summary.totalTeachers}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 font-bold">
                    Matching Students: {summary.filteredStudentsCount} / {summary.totalStudents}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Filter by Course</label>
                  <select
                    value={overviewFilters.courseId}
                    onChange={(e) => setOverviewFilters({ ...overviewFilters, courseId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white"
                  >
                    <option className="bg-[#061e33]" value="ALL">All Courses ({courses.length})</option>
                    {courses.map((c) => (
                      <option className="bg-[#061e33]" key={c.id} value={String(c.id)}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Account Status</label>
                  <select
                    value={overviewFilters.status}
                    onChange={(e) => setOverviewFilters({ ...overviewFilters, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white"
                  >
                    <option className="bg-[#061e33]" value="ALL">All Statuses</option>
                    <option className="bg-[#061e33]" value="ACTIVE">ACTIVE (Verified)</option>
                    <option className="bg-[#061e33]" value="PENDING_VERIFICATION">OTP PENDING</option>
                    <option className="bg-[#061e33]" value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">College / Department</label>
                  <input
                    type="text"
                    placeholder="Filter college or dept..."
                    value={overviewFilters.collegeOrDept}
                    onChange={(e) => setOverviewFilters({ ...overviewFilters, collegeOrDept: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Search Name / Email / ID</label>
                  <input
                    type="text"
                    placeholder="Search teacher or student..."
                    value={overviewFilters.q}
                    onChange={(e) => setOverviewFilters({ ...overviewFilters, q: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#041221] border border-white/15 text-white placeholder-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Course-wise Teacher & Student Counts Breakdown */}
            <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">Courses Breakdown — Teachers &amp; Students per Course</h2>
                  <span className="text-xs text-slate-400">
                    Click a course to filter rosters, inspect assigned teachers, or edit/delete courses
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetCourseForm();
                    setActiveTab('courses');
                  }}
                  className="btn-sheen px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Course
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3.5 px-5">Course &amp; Code</th>
                      <th className="py-3.5 px-5">Teachers Assigned</th>
                      <th className="py-3.5 px-5">Enrolled Students</th>
                      <th className="py-3.5 px-5">Logs / Certs</th>
                      <th className="py-3.5 px-5 text-right">Course Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {courseBreakdown.map((c) => {
                      const isFilteredHere = String(overviewFilters.courseId) === String(c.id);
                      return (
                        <tr key={c.id} className={`hover:bg-white/5 ${isFilteredHere ? 'bg-[#C68A2B]/10' : ''}`}>
                          <td className="py-3.5 px-5">
                            <div className="font-bold text-white">{c.title}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {c.curriculumCode} • {c.technology} • {c.duration}
                            </div>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-extrabold text-sky-300 text-sm">{c.teachersCount} Teachers</div>
                            {(c.assignedTeachers || []).length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {c.assignedTeachers.map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => openUserProfileModal(t.id)}
                                    className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25 text-[10px] font-semibold"
                                  >
                                    {t.name}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-extrabold text-emerald-300 text-sm">
                              {c.studentsCount} <span className="text-xs font-normal text-slate-400">/ {c.maxSeats}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-[11px] text-slate-300">
                            <div>Pending: <strong className="text-amber-300">{c.pendingLogsCount}</strong> • Approved: <strong className="text-emerald-300">{c.approvedLogsCount}</strong></div>
                            <div>Certificates: <strong className="text-white">{c.certificatesCount}</strong></div>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setOverviewFilters({
                                  ...overviewFilters,
                                  courseId: isFilteredHere ? 'ALL' : String(c.id)
                                })}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                  isFilteredHere
                                    ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                                    : 'border-white/15 bg-white/5 hover:bg-white/15 text-slate-200'
                                }`}
                              >
                                {isFilteredHere ? 'Clear Filter' : 'Filter'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const fullCourse = courses.find((item) => item.id === c.id) || c;
                                  openCourseVideosModal(fullCourse);
                                }}
                                className="px-2.5 py-1 rounded-lg border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-bold text-[11px] inline-flex items-center gap-1"
                                title="Upload & Manage Course Videos"
                              >
                                <Video className="w-3.5 h-3.5" /> {c.videosCount || 0}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const fullCourse = courses.find((item) => item.id === c.id) || c;
                                  startEditCourse(fullCourse);
                                }}
                                className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200"
                                title="Edit Course"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCourse(c.id)}
                                className="p-1.5 rounded-lg border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-red-300"
                                title="Delete Course"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Filtered Teachers & Filtered Students Side-by-Side Rosters */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Filtered Teachers */}
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
                <div className="p-5 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-sky-300" />
                    <h3 className="text-sm font-bold text-white">
                      Teachers &amp; Faculty ({filteredTeachersOverview.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetUserForm();
                      setActiveTab('users');
                    }}
                    className="text-xs font-bold text-[#e0a648] hover:underline"
                  >
                    + Add Faculty
                  </button>
                </div>

                {filteredTeachersOverview.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No teachers match the current filter. Use &quot;Add Teacher / Faculty&quot; to create faculty accounts and assign courses.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 max-h-96 overflow-y-auto text-xs">
                    {filteredTeachersOverview.map((t) => (
                      <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-white/5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <strong className="text-white text-sm">{t.name}</strong>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              t.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-200'
                            }`}>
                              {t.status === 'PENDING_VERIFICATION' ? 'OTP PENDING' : t.status}
                            </span>
                          </div>
                          <div className="text-slate-300">
                            {t.designation || 'Faculty'} {t.departmentName ? `• ${t.departmentName}` : ''}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {t.email} • {(t.assignedCourses || []).length} Courses • {t.studentsCovered || 0} Students
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserProfileModal(t.id)}
                            className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-200 hover:bg-sky-500/25 font-bold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditUser(t)}
                            className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200"
                            title="Edit Teacher"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Filtered Students */}
              <div className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
                <div className="p-5 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-300" />
                    <h3 className="text-sm font-bold text-white">
                      Students ({filteredStudentsOverview.length})
                    </h3>
                  </div>
                </div>

                {filteredStudentsOverview.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No students match the current filter.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 max-h-96 overflow-y-auto text-xs">
                    {filteredStudentsOverview.map((s) => (
                      <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-white/5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <strong className="text-white text-sm">{s.name}</strong>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-200'
                            }`}>
                              {s.status === 'PENDING_VERIFICATION' ? 'OTP PENDING' : s.status}
                            </span>
                          </div>
                          <div className="text-slate-300">
                            {s.organizationOrCollege || 'College'} {s.enrollmentNumber ? `• ${s.enrollmentNumber}` : ''}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {s.email} • {s.enrollmentsCount} Track(s) • Attendance: {s.avgAttendance}%
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openUserProfileModal(s.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] hover:bg-[#C68A2B]/25 font-bold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Profile
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: DETAILED TEACHER FACULTY CREATION + STUDENTS & RBAC DIRECTORY */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-6 sm:p-7 rounded-2xl border border-white/15 shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#C68A2B]" />
                  <div>
                    <h2 className="text-base font-bold text-white">
                      {editingUserId ? `Edit Profile #${editingUserId}` : 'Create Teacher / Role Account'}
                    </h2>
                    <span className="text-[11px] text-slate-300">
                      {editingUserId ? 'Update details and course assignments' : 'Creates account & sends 6-digit OTP email'}
                    </span>
                  </div>
                </div>
                {editingUserId && (
                  <button type="button" onClick={resetUserForm} className="text-xs text-[#e0a648] hover:underline">
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveUser} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Prof. Anita Menon"
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Official Email (Receives OTP) *</label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingUserId)}
                    placeholder="faculty@digifoxneo.com"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 disabled:opacity-60"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Assigned Role *</label>
                    <select
                      disabled={Boolean(editingUserId)}
                      value={userForm.role}
                      onChange={(e) => {
                        const nextRole = e.target.value;
                        const defaultCollege = availableEvaluatorColleges[0] || '';
                        setEvaluatorCollegeMode('LIST');
                        setUserForm((prev) => ({
                          ...prev,
                          role: nextRole,
                          assignedCollege:
                            nextRole === 'ROLE_EVALUATOR'
                              ? prev.assignedCollege || defaultCollege || 'ALL'
                              : prev.assignedCollege,
                          organizationOrCollege:
                            nextRole === 'ROLE_EVALUATOR' && prev.organizationOrCollege === 'DIGIFOX NEO TECHNOLOGIES'
                              ? defaultCollege || 'All Partner Colleges'
                              : nextRole !== 'ROLE_EVALUATOR' && !prev.organizationOrCollege
                              ? 'DIGIFOX NEO TECHNOLOGIES'
                              : prev.organizationOrCollege
                        }));
                      }}
                      className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white disabled:opacity-60"
                    >
                      <option className="bg-[#061e33]" value="ROLE_TEACHER">ROLE-TEACHER (Teacher / Faculty)</option>
                      <option className="bg-[#061e33]" value="ROLE_EVALUATOR">ROLE-EVALUATOR (College Evaluator)</option>
                      <option className="bg-[#061e33]" value="ROLE_STUDENT">ROLE-STUDENT (Student)</option>
                      <option className="bg-[#061e33]" value="ROLE_ADMIN">ROLE-ADMIN (Admin)</option>
                    </select>
                  </div>

                  {!editingUserId && userForm.role !== 'ROLE_EVALUATOR' && userForm.role !== 'ROLE_TEACHER' && (
                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Initial Password *</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Min 8 characters"
                        value={userForm.password}
                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400"
                      />
                    </div>
                  )}

                  {!editingUserId && (userForm.role === 'ROLE_EVALUATOR' || userForm.role === 'ROLE_TEACHER') && (
                    <div className="bg-[#041221]/85 border border-[#C68A2B]/35 rounded-lg p-2.5 text-[11px] text-slate-200 flex items-center">
<<<<<<< Updated upstream
                      Strong random password will be generated &amp; emailed automatically (no OTP in credentials email). First sign-in triggers OTP verification, mandatory password change &amp; activation.
=======
                      Strong random password will be emailed automatically after you verify the{' '}
                      {userForm.role === 'ROLE_TEACHER' ? 'teacher' : 'evaluator'}&apos;s OTP.
>>>>>>> Stashed changes
                    </div>
                  )}

                  {editingUserId && (
                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Phone</label>
                      <input
                        type="tel"
                        value={userForm.phone}
                        onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                        className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                      />
                    </div>
                  )}
                </div>

                {!editingUserId && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Phone Number</label>
                      <input
                        type="tel"
                        placeholder="+91 9876543210"
                        value={userForm.phone}
                        onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                        className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Faculty / Staff / USN ID</label>
                      <input
                        type="text"
                        placeholder="e.g., FAC-DFX-101"
                        value={userForm.enrollmentNumber}
                        onChange={(e) => setUserForm({ ...userForm, enrollmentNumber: e.target.value })}
                        className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg font-mono text-white"
                      />
                    </div>
                  </div>
                )}

                {userForm.role === 'ROLE_EVALUATOR' && (
                  <div className="bg-[#041221]/80 p-4 rounded-xl border border-[#C68A2B]/40 space-y-2.5">
                    <label className="block font-bold text-[#e0a648] uppercase tracking-wider text-[11px]">
                      College Evaluation Institution * (Select Evaluator&apos;s College)
                    </label>
                    <p className="text-[11px] text-slate-300">
                      This evaluator will track student attendance, logs, and audits exclusively for the selected college.
                    </p>
                    <select
                      value={evaluatorCollegeMode === 'CUSTOM' ? '__CUSTOM__' : (userForm.assignedCollege || 'ALL')}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__CUSTOM__') {
                          setEvaluatorCollegeMode('CUSTOM');
                          setUserForm((prev) => ({
                            ...prev,
                            assignedCollege: '',
                            organizationOrCollege: ''
                          }));
                        } else {
                          setEvaluatorCollegeMode('LIST');
                          setUserForm((prev) => ({
                            ...prev,
                            assignedCollege: val,
                            organizationOrCollege: val === 'ALL' ? 'All Partner Colleges' : val
                          }));
                        }
                      }}
                      className="w-full px-3 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white text-xs focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33]" value="ALL">All Partner Colleges (Unscoped)</option>
                      {availableEvaluatorColleges.map((colName) => (
                        <option className="bg-[#061e33]" key={colName} value={colName}>
                          {colName}
                        </option>
                      ))}
                      <option className="bg-[#061e33]" value="__CUSTOM__">+ Enter Another College Name...</option>
                    </select>

                    {evaluatorCollegeMode === 'CUSTOM' && (
                      <input
                        type="text"
                        required
                        placeholder="Enter exact College / University Name (e.g., Andhra University)"
                        value={userForm.assignedCollege}
                        onChange={(e) =>
                          setUserForm((prev) => ({
                            ...prev,
                            assignedCollege: e.target.value,
                            organizationOrCollege: e.target.value
                          }))
                        }
                        className="w-full px-3 py-2 bg-[#071c30] border border-[#C68A2B]/45 rounded-lg text-white placeholder-slate-400"
                      />
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Institution / Unit</label>
                    <input
                      type="text"
                      placeholder="DIGIFOX NEO / College"
                      value={userForm.organizationOrCollege}
                      onChange={(e) => setUserForm({ ...userForm, organizationOrCollege: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Department / Specialization</label>
                    <input
                      type="text"
                      placeholder="e.g., Full Stack & Cloud"
                      value={userForm.departmentName}
                      onChange={(e) => setUserForm({ ...userForm, departmentName: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                    />
                  </div>
                </div>

                {(userForm.role === 'ROLE_TEACHER' || userForm.role === 'ROLE_EVALUATOR') && (
                  <div className="bg-[#041221]/75 p-4 rounded-xl border border-white/10 space-y-3">
                    <div className="font-bold text-[#e0a648] uppercase tracking-wider text-[11px]">
                      {userForm.role === 'ROLE_EVALUATOR'
                        ? 'Academic Evaluator Profile Details'
                        : 'Detailed Faculty Profile & Course Assignment'}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block font-bold text-slate-300 uppercase mb-1">Designation</label>
                        <input
                          type="text"
                          placeholder="e.g., Assistant Professor / Lead Instructor"
                          value={userForm.designation}
                          onChange={(e) => setUserForm({ ...userForm, designation: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-300 uppercase mb-1">Exp (Yrs)</label>
                        <input
                          type="number"
                          min="0"
                          value={userForm.experienceYears}
                          onChange={(e) => setUserForm({ ...userForm, experienceYears: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-300 uppercase mb-1">Academic Qualification</label>
                      <input
                        type="text"
                        placeholder="e.g., M.Tech CSE, AWS Certified Architect"
                        value={userForm.qualification}
                        onChange={(e) => setUserForm({ ...userForm, qualification: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-300 uppercase mb-1">Faculty Bio / Teaching Responsibilities</label>
                      <textarea
                        rows={2}
                        placeholder="Course mentorship focus, research domains..."
                        value={userForm.bio}
                        onChange={(e) => setUserForm({ ...userForm, bio: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white"
                      />
                    </div>

                    {userForm.role === 'ROLE_TEACHER' && (
                      <div>
                        <label className="block font-bold text-slate-300 uppercase mb-1.5">
                          Assign Courses to Faculty ({(userForm.assignedCourseIds || []).length} selected)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {courses.map((c) => {
                            const assigned = (userForm.assignedCourseIds || []).includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => toggleUserAssignedCourse(c.id)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                                  assigned
                                    ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                                    : 'bg-[#071c30] border-white/15 text-slate-300 hover:bg-white/10'
                                }`}
                              >
                                {assigned ? '✓ ' : '+ '}{c.title}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold uppercase tracking-wider transition shadow"
                >
                  {editingUserId
                    ? 'Update Profile & Course Assignments'
<<<<<<< Updated upstream
                    : userForm.role === 'ROLE_TEACHER' || userForm.role === 'ROLE_EVALUATOR'
                    ? 'Create Account & Dispatch Credentials'
=======
                    : userForm.role === 'ROLE_EVALUATOR'
                    ? 'Create Evaluator & Send Verification OTP'
                    : userForm.role === 'ROLE_TEACHER'
                    ? 'Create Teacher & Send Verification OTP'
>>>>>>> Stashed changes
                    : 'Create Account & Dispatch OTP'}
                </button>
              </form>

              {otpVerifyTarget && (
                <form
                  onSubmit={handleVerifyUserOtpByAdmin}
                  className="mt-4 bg-[#041221]/90 border border-[#C68A2B]/60 rounded-xl p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#e0a648] block">
                        Verify {otpVerifyTarget.role === 'ROLE_TEACHER' ? 'Teacher' : 'Evaluator'} OTP &amp; Issue Credentials
                      </span>
                      <strong className="text-white text-sm">{otpVerifyTarget.name}</strong>
                      <div className="text-[11px] text-slate-300 font-mono">{otpVerifyTarget.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpVerifyTarget(null);
                        setOtpVerifyInput('');
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Ask the {otpVerifyTarget.role === 'ROLE_TEACHER' ? 'teacher' : 'evaluator'} for the 6-digit OTP sent to their email. Verifying it activates their account and emails them a strong random temporary password.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otpVerifyInput}
                      onChange={(e) => setOtpVerifyInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#071c30] border border-white/20 text-white font-mono tracking-widest text-sm"
                    />
                    <button
                      type="submit"
                      disabled={verifyingEvaluatorOtp || otpVerifyInput.length !== 6}
                      className="px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold disabled:opacity-50"
                    >
                      {verifyingEvaluatorOtp ? 'Verifying...' : 'Verify & Send Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-white">Teachers, Students &amp; RBAC Directory ({filteredUsersDirectory.length})</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Search name, email, dept..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white placeholder-slate-400"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white"
                  >
                    <option className="bg-[#061e33]" value="ALL">All Roles</option>
                    <option className="bg-[#061e33]" value="ROLE_TEACHER">ROLE-TEACHER</option>
                    <option className="bg-[#061e33]" value="ROLE_STUDENT">ROLE-STUDENT</option>
                    <option className="bg-[#061e33]" value="ROLE_EVALUATOR">ROLE-EVALUATOR</option>
                    <option className="bg-[#061e33]" value="ROLE_ADMIN">ROLE-ADMIN</option>
                  </select>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white"
                  >
                    <option className="bg-[#061e33]" value="ALL">All Statuses</option>
                    <option className="bg-[#061e33]" value="ACTIVE">ACTIVE</option>
                    <option className="bg-[#061e33]" value="PENDING_VERIFICATION">OTP PENDING</option>
                    <option className="bg-[#061e33]" value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3 px-4">Member &amp; Faculty Details</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredUsersDirectory.map((u) => (
                      <tr key={u.id} className="hover:bg-white/5">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          {(u.designation || u.departmentName || u.role === 'ROLE_EVALUATOR') && (
                            <div className="text-[10px] text-[#e0a648] mt-0.5">
                              {u.role === 'ROLE_EVALUATOR'
                                ? `College: ${u.assignedCollege && u.assignedCollege !== 'ALL' ? u.assignedCollege : (u.organizationOrCollege || 'All Partner Colleges')}`
                                : `${u.designation || ''} ${u.departmentName ? `• ${u.departmentName}` : ''}`}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Role for ${u.email}`}
                            disabled={u.id === user?.id}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="px-2 py-1 rounded bg-[#041221] border border-white/15 font-mono text-[10px] font-bold text-slate-200 disabled:opacity-60"
                          >
                            <option className="bg-[#061e33]" value="ROLE_TEACHER">ROLE-TEACHER</option>
                            <option className="bg-[#061e33]" value="ROLE_STUDENT">ROLE-STUDENT</option>
                            <option className="bg-[#061e33]" value="ROLE_EVALUATOR">ROLE-EVALUATOR</option>
                            <option className="bg-[#061e33]" value="ROLE_ADMIN">ROLE-ADMIN</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : u.status === 'PENDING_VERIFICATION'
                              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                              : 'bg-red-500/20 text-red-300'
                          }`}>
                            {u.status === 'PENDING_VERIFICATION' ? 'OTP PENDING' : u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openUserProfileModal(u.id)}
                              className="px-2 py-1 rounded-lg border border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20 text-[11px] font-bold inline-flex items-center gap-1"
                              title="Inspect Profile Dossier"
                            >
                              <Eye className="w-3 h-3" /> Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditUser(u)}
                              className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200"
                              title="Edit Details"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {u.status === 'PENDING_VERIFICATION' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOtpVerifyTarget(u);
                                    setOtpVerifyInput('');
                                  }}
                                  className="px-2 py-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 text-[10px] font-bold"
                                >
                                  Verify OTP
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResendUserOtp(u)}
                                  className="px-2 py-1 rounded-lg border border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 text-[10px] font-bold"
                                >
                                  Resend OTP
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={u.id === user?.id}
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition disabled:opacity-40 ${
                                u.status === 'ACTIVE'
                                  ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                                  : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                            </button>
                            {u.id !== user?.id && (
                              <button
                                type="button"
                                onClick={() => handleRevokeUserSessions(u)}
                                className="px-2 py-1 rounded-lg text-[10px] font-bold border border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20 transition"
                                title="Revoke active JWT sessions & trusted devices"
                              >
                                Revoke Sessions
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={u.id === user?.id}
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-lg border border-red-400/35 bg-red-500/10 text-red-300 hover:bg-red-500/20 disabled:opacity-40"
                              title="Delete Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COURSES & INTERCONNECTIONS FULL CRUD */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#C68A2B]" />
                  <h2 className="text-base font-bold text-white">
                    {editingCourseId ? `Edit Course #${editingCourseId}` : 'Create Course & Modules'}
                  </h2>
                </div>
                {editingCourseId && (
                  <button type="button" onClick={resetCourseForm} className="text-xs text-[#e0a648] hover:underline">
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveCourse} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Course Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Distributed Systems & Microservices"
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Tech Stack *</label>
                    <input
                      type="text"
                      required
                      placeholder="React / Node / Docker"
                      value={courseForm.technology}
                      onChange={(e) => setCourseForm({ ...courseForm, technology: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Duration *</label>
                    <input
                      type="text"
                      required
                      value={courseForm.duration}
                      onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Code</label>
                    <input
                      type="text"
                      placeholder="DFX-05"
                      value={courseForm.curriculumCode}
                      onChange={(e) => setCourseForm({ ...courseForm, curriculumCode: e.target.value })}
                      className="w-full px-2.5 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Level</label>
                    <input
                      type="text"
                      value={courseForm.level}
                      onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                      className="w-full px-2.5 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Seats</label>
                    <input
                      type="number"
                      min="5"
                      value={courseForm.maxSeats}
                      onChange={(e) => setCourseForm({ ...courseForm, maxSeats: e.target.value })}
                      className="w-full px-2.5 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Prerequisites Summary</label>
                  <input
                    type="text"
                    placeholder="e.g., Core Java, Git, SQL basics"
                    value={courseForm.prerequisites}
                    onChange={(e) => setCourseForm({ ...courseForm, prerequisites: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Course scope and project expectations..."
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Linked Enterprise Practice</label>
                  <select
                    value={courseForm.linkedServiceId}
                    onChange={(e) => setCourseForm({ ...courseForm, linkedServiceId: e.target.value })}
                    className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white"
                  >
                    {SERVICE_PRACTICES.map((s) => (
                      <option className="bg-[#061e33]" key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-[#041221]/75 p-3.5 rounded-xl border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 uppercase">Syllabus Modules ({courseForm.modules.length})</span>
                    <button
                      type="button"
                      onClick={addCourseModule}
                      className="px-2 py-1 rounded bg-[#C68A2B]/20 text-[#e0a648] font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Module
                    </button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {courseForm.modules.map((mod, idx) => (
                      <div key={mod.id || idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Module ${idx + 1} title`}
                          value={mod.title}
                          onChange={(e) => updateCourseModule(idx, 'title', e.target.value)}
                          className="flex-1 px-2.5 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white"
                        />
                        <input
                          type="number"
                          min="10"
                          value={mod.hours}
                          onChange={(e) => updateCourseModule(idx, 'hours', e.target.value)}
                          className="w-16 px-2 py-1.5 bg-[#071c30] border border-white/15 rounded-lg text-white text-center font-mono"
                        />
                        {courseForm.modules.length > 1 && (
                          <button type="button" onClick={() => removeCourseModule(idx)} className="p-1 rounded text-red-300 hover:bg-red-500/15">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#041221]/75 p-3.5 rounded-xl border border-white/10 space-y-2.5">
                  <div className="font-bold text-slate-200 uppercase flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Interconnect Prerequisite Courses
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {courses.filter((c) => c.id !== editingCourseId).map((c) => {
                      const active = (courseForm.prerequisiteCourseIds || []).includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCourseConnection('prerequisiteCourseIds', c.id)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                            active ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]' : 'bg-white/5 text-slate-300 border-white/15'
                          }`}
                        >
                          ← {c.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="font-bold text-[#e0a648] uppercase pt-1 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#C68A2B]" /> Interconnect Next / Advanced Courses
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {courses.filter((c) => c.id !== editingCourseId).map((c) => {
                      const active = (courseForm.nextCourseIds || []).includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCourseConnection('nextCourseIds', c.id)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                            active ? 'bg-[#1F4E5F] text-white border-[#C68A2B]/60' : 'bg-white/5 text-slate-300 border-white/15'
                          }`}
                        >
                          → {c.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center gap-2 font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={courseForm.isActive}
                    onChange={(e) => setCourseForm({ ...courseForm, isActive: e.target.checked })}
                    className="rounded border-white/30 bg-[#041221]"
                  />
                  Course Active &amp; Open for Student Enrollment
                </label>

                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition shadow"
                >
                  {editingCourseId ? 'Update Course & Interconnections' : 'Publish New Course'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {courses.map((c) => {
                const teachersCount = usersList.filter(
                  (u) => u.role === 'ROLE_TEACHER' && Array.isArray(u.assignedCourseIds) && u.assignedCourseIds.includes(c.id)
                ).length;
                return (
                  <div key={c.id} className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-lg space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                          {c.curriculumCode}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.isActive !== false ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'
                        }`}>
                          {c.isActive !== false ? 'ACTIVE' : 'ARCHIVED'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCourseVideosModal(c)}
                          className="px-2.5 py-1 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-bold inline-flex items-center gap-1"
                        >
                          <Video className="w-3.5 h-3.5" /> Videos ({c.videosCount || 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCourse(c)}
                          className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200 font-bold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c.id)}
                          className="px-2.5 py-1 rounded-lg border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 text-red-200 font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-white">{c.title}</h3>
                    <div className="text-slate-300">
                      {c.technology} • {c.duration} • {(c.modules || []).length} Modules • Videos: <strong className="text-sky-300">{c.videosCount || 0}</strong> • Teachers: <strong className="text-sky-300">{teachersCount}</strong> • Students: <strong className="text-emerald-300">{c.enrolledCount || 0}/{c.maxSeats}</strong>
                    </div>

                    <div className="bg-[#041221]/75 p-3 rounded-xl border border-white/10 space-y-1 text-[11px] text-slate-300">
                      <div>
                        <strong className="text-white">Prerequisites:</strong>{' '}
                        {(c.interconnections?.prerequisites || []).map((p) => p.title).join(', ') || c.prerequisites || 'None'}
                      </div>
                      <div>
                        <strong className="text-white">Next Courses:</strong>{' '}
                        {(c.interconnections?.nextTracks || []).map((n) => n.title).join(', ') || 'Terminal Capstone'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: DAILY LOGS REVIEW & COHORT ENROLLMENTS */}
        {activeTab === 'logs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Student Technical Work Logs</h2>
                <div className="inline-flex rounded-xl bg-[#071c30] border border-white/15 p-1 text-xs">
                  {['PENDING', 'ALL'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setLogViewMode(mode)}
                      className={`px-3 py-1 rounded-lg font-bold transition ${
                        logViewMode === mode ? 'bg-[#C68A2B] text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {mode === 'PENDING' ? `Pending (${pendingLogs.length})` : `All Logs (${allLogs.length})`}
                    </button>
                  ))}
                </div>
              </div>

              {displayedLogs.length === 0 ? (
                <div className="bg-[#071c30]/75 backdrop-blur-xl p-12 text-center rounded-2xl border border-white/15 text-slate-300 text-xs">
                  {logViewMode === 'PENDING'
                    ? 'All pending daily intern work logs have been reviewed.'
                    : 'No daily technical logs submitted by students yet.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {displayedLogs.map((log) => {
                    const studentName = log.studentName || log.enrollment?.user?.name || 'Student Intern';
                    const internshipTitle = log.internship || log.enrollment?.internship?.title || 'Technical Track';
                    const proofUrl = log.gitCommit || log.gitCommitOrPrLink;
                    const isPending = log.approvalStatus === 'PENDING';
                    return (
                      <div key={log.id} className="bg-[#071c30]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-lg space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                          <div>
                            <strong className="text-sm text-white block">{studentName}</strong>
                            <span className="text-xs text-slate-300">{internshipTitle} • Date: {log.logDate}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              log.approvalStatus === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : log.approvalStatus === 'REJECTED'
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-amber-500/20 text-amber-200'
                            }`}>
                              {hyphenateCode(log.approvalStatus)}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#e0a648] bg-white/10 border border-white/15 px-3 py-1 rounded">
                              {log.hoursLogged} hrs
                            </span>
                          </div>
                        </div>

                        <div className="text-xs space-y-2 text-slate-300">
                          <p className="bg-[#041221]/75 p-3 rounded-xl border border-white/10">{log.taskDescription}</p>
                          {proofUrl && (
                            <a href={proofUrl} target="_blank" rel="noreferrer" className="text-[#e0a648] font-mono hover:underline inline-flex items-center gap-1">
                              <GitCommit className="w-3.5 h-3.5" /> {proofUrl}
                            </a>
                          )}
                        </div>

                        {isPending && (
                          <div className="pt-3 border-t border-white/10 space-y-3">
                            <input
                              type="text"
                              placeholder="Optional mentor feedback / review note..."
                              value={logFeedbackMap[log.id] || ''}
                              onChange={(e) => setLogFeedbackMap({ ...logFeedbackMap, [log.id]: e.target.value })}
                              className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-xl text-xs text-white"
                            />
                            <div className="flex flex-wrap items-center justify-end gap-3">
                              <button
                                type="button"
                                onClick={() => handleRejectLog(log.id)}
                                className="px-4 py-2 rounded-xl border border-red-400/35 bg-red-500/10 text-red-200 text-xs font-bold"
                              >
                                Request Changes
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveLog(log.id)}
                                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow"
                              >
                                Approve &amp; Credit Hours
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Active Cohort Enrollments ({enrollments.length})</h3>
              </div>
              {enrollments.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">No students enrolled yet.</div>
              ) : (
                <div className="divide-y divide-white/10 max-h-[540px] overflow-y-auto">
                  {enrollments.map((enr) => (
                    <div key={enr.id} className="p-4 space-y-2 text-xs hover:bg-white/5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{enr.user?.name || 'Student'}</div>
                          <div className="text-[11px] text-slate-400">{enr.user?.email}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-200">
                          {enr.status}
                        </span>
                      </div>
                      <div className="text-slate-300 font-medium">{enr.internship?.title}</div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-400">
                          Attendance: <strong className="text-white">{enr.attendancePercentage ?? 100}%</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          {enr.user?.id && (
                            <button
                              type="button"
                              onClick={() => openUserProfileModal(enr.user.id)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-bold"
                            >
                              Profile
                            </button>
                          )}
                          {enr.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEnrollmentIdToCertify(String(enr.id));
                                setActiveTab('certificates');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] text-[11px] font-bold"
                            >
                              Certify →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: COMMERCIAL SERVICE LEADS CRM */}
        {activeTab === 'enquiries' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Commercial Service Enquiries &amp; Leads CRM</h2>
                <p className="text-xs text-slate-400">Triage incoming client enquiries and reply via Gmail SMTP.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', ...PIPELINE_STAGES].map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setEnquiryFilter(stage)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                      enquiryFilter === stage ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950' : 'bg-[#071c30]/80 border-white/15 text-slate-300'
                    }`}
                  >
                    {hyphenateCode(stage)}
                  </button>
                ))}
              </div>
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="bg-[#071c30]/75 p-12 text-center rounded-2xl border border-white/15 text-slate-300 text-xs">
                No commercial service enquiries in this pipeline stage yet.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredEnquiries.map((enq) => {
                  const draft = enquiryEdits[enq.id] || {};
                  const currentStage = draft.pipelineStatus || enq.pipelineStatus || 'NEW';
                  const currentNotes = draft.adminNotes !== undefined ? draft.adminNotes : (enq.adminNotes || '');
                  const currentReply = draft.replyMessage || '';
                  return (
                    <div key={enq.id} className="bg-[#071c30]/85 p-6 rounded-2xl border border-white/15 shadow-lg space-y-4 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#e0a648]">{enq.referenceId}</span>
                            <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 font-semibold">{enq.serviceTitle}</span>
                          </div>
                          <div className="text-sm font-bold text-white">{enq.name}</div>
                          <div className="text-slate-300">{enq.email} {enq.phone ? `• ${enq.phone}` : ''}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase ${PIPELINE_BADGE_STYLES[enq.pipelineStatus || 'NEW']}`}>
                            {hyphenateCode(enq.pipelineStatus || 'NEW')}
                          </span>
                          <button type="button" onClick={() => handleDeleteEnquiry(enq)} className="p-1.5 rounded-lg border border-red-400/30 bg-red-500/10 text-red-300">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="bg-[#041221]/80 p-3.5 rounded-xl border border-white/10 text-slate-200">{enq.message}</div>
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <select
                          value={currentStage}
                          onChange={(e) => setEnquiryEdits((prev) => ({ ...prev, [enq.id]: { ...prev[enq.id], pipelineStatus: e.target.value } }))}
                          className="md:col-span-3 px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white font-semibold"
                        >
                          {PIPELINE_STAGES.map((st) => <option className="bg-[#061e33]" key={st} value={st}>{hyphenateCode(st)}</option>)}
                        </select>
                        <input
                          type="text"
                          placeholder="Internal CRM notes..."
                          value={currentNotes}
                          onChange={(e) => setEnquiryEdits((prev) => ({ ...prev, [enq.id]: { ...prev[enq.id], adminNotes: e.target.value } }))}
                          className="md:col-span-4 px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white"
                        />
                        <div className="md:col-span-5 flex gap-2">
                          <input
                            type="text"
                            placeholder="Reply via SMTP email..."
                            value={currentReply}
                            onChange={(e) => setEnquiryEdits((prev) => ({ ...prev, [enq.id]: { ...prev[enq.id], replyMessage: e.target.value } }))}
                            className="flex-1 px-3 py-2 bg-[#041221] border border-white/15 rounded-xl text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateEnquiry(enq)}
                            className="btn-sheen px-4 py-2 rounded-xl bg-[#C68A2B] text-slate-950 font-bold inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" /> {currentReply.trim() ? 'Update & Email' : 'Save'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CERTIFICATES */}
        {activeTab === 'certificates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 p-7 rounded-2xl border border-white/15 shadow-xl space-y-5">
              <div>
                <h2 className="text-lg font-bold text-white">Issue Cryptographic Certificate</h2>
                <span className="text-xs text-slate-300">Publishes SHA-256 verifiable credential &amp; emails student</span>
              </div>
              <form onSubmit={handleIssueCertificate} className="space-y-4">
                {enrollments.length > 0 ? (
                  <select
                    value={enrollmentIdToCertify}
                    onChange={(e) => setEnrollmentIdToCertify(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white"
                  >
                    {enrollments.map((enr) => (
                      <option className="bg-[#061e33]" key={enr.id} value={String(enr.id)}>
                        #{enr.id} — {enr.user?.name || 'Student'} ({enr.internship?.title})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="Enter Enrollment ID"
                    value={enrollmentIdToCertify}
                    onChange={(e) => setEnrollmentIdToCertify(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white"
                  />
                )}
                <input
                  type="text"
                  required
                  placeholder="Capstone Project Title *"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white"
                />
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white"
                >
                  <option className="bg-[#061e33]" value="Distinction (A+)">Distinction (A+)</option>
                  <option className="bg-[#061e33]" value="First Class (A)">First Class (A)</option>
                  <option className="bg-[#061e33]" value="Second Class (B+)">Second Class (B+)</option>
                </select>
                <button type="submit" className="btn-sheen px-6 py-2.5 rounded-xl bg-[#C68A2B] text-slate-950 font-bold text-xs uppercase">
                  Publish Certificate
                </button>
              </form>
              {issuedCert && (
                <div className="bg-[#041221]/75 p-4 rounded-xl border border-emerald-400/35 text-xs space-y-2">
                  <div className="text-emerald-300 font-bold">✓ Published {issuedCert.certificateId}</div>
                  <div className="font-mono text-[10px] break-all text-slate-300">{issuedCert.uniqueHash}</div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#071c30]/85 rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-white">Issued Certificates Ledger ({certificates.length})</h3>
                <input
                  type="text"
                  placeholder="Search ID, student, hash..."
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#041221] border border-white/15 text-xs text-white"
                />
              </div>
              {filteredCertificates.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">No certificates found.</div>
              ) : (
                <div className="divide-y divide-white/10">
                  {filteredCertificates.map((c) => (
                    <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-white">{c.studentName} • <span className="font-mono text-[#e0a648]">{c.certificateId}</span></div>
                        <div className="text-slate-300">{c.internshipTitle} • {c.gradeOrEvaluation}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.isRevoked ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {c.isRevoked ? 'REVOKED' : 'VALID'}
                        </span>
                        <button type="button" onClick={() => handleCopyHash(c.uniqueHash)} className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 text-slate-200 text-[11px] inline-flex items-center gap-1">
                          <Copy className="w-3 h-3" /> {copiedHash === c.uniqueHash ? 'Copied' : 'Hash'}
                        </button>
                        <button type="button" onClick={() => handleToggleRevokeCert(c.id)} className="px-3 py-1 rounded-lg border border-white/15 bg-white/5 text-white font-bold text-[11px]">
                          {c.isRevoked ? 'Reinstate' : 'Revoke'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: COLLEGE MOUS */}
        {activeTab === 'mous' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 p-6 rounded-2xl border border-white/15 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white">{editingMouId ? `Edit MOU #${editingMouId}` : 'Register Institutional MOU'}</h2>
                {editingMouId && (
                  <button type="button" onClick={resetMouForm} className="text-xs text-[#e0a648] hover:underline">Cancel Edit</button>
                )}
              </div>
              <form onSubmit={handleSaveMou} className="space-y-3 text-xs">
                <input type="text" required placeholder="College / University Name *" value={mouForm.collegeName} onChange={(e) => setMouForm({ ...mouForm, collegeName: e.target.value })} className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" placeholder="Institution Code" value={mouForm.collegeCode} onChange={(e) => setMouForm({ ...mouForm, collegeCode: e.target.value })} className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white font-mono" />
                  <input type="number" placeholder="Active Interns" value={mouForm.activeInternsCount} onChange={(e) => setMouForm({ ...mouForm, activeInternsCount: e.target.value })} className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                </div>
                <input type="text" required placeholder="Faculty Coordinator / Dean *" value={mouForm.contactPerson} onChange={(e) => setMouForm({ ...mouForm, contactPerson: e.target.value })} className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                <input type="email" placeholder="Coordinator Email" value={mouForm.contactEmail} onChange={(e) => setMouForm({ ...mouForm, contactEmail: e.target.value })} className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={mouForm.mouSignDate} onChange={(e) => setMouForm({ ...mouForm, mouSignDate: e.target.value })} className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                  <input type="date" value={mouForm.validUntil} onChange={(e) => setMouForm({ ...mouForm, validUntil: e.target.value })} className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white" />
                </div>
                <button type="submit" className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] text-slate-950 font-bold uppercase">{editingMouId ? 'Update MOU' : 'Publish Institutional MOU'}</button>
              </form>
            </div>
            <div className="lg:col-span-7 space-y-4">
              {mous.length === 0 ? (
                <div className="bg-[#071c30]/75 p-10 rounded-2xl border border-white/15 text-center text-xs text-slate-400">No college MOUs recorded yet.</div>
              ) : (
                mous.map((m) => (
                  <div key={m.id} className="bg-[#071c30]/75 p-5 rounded-2xl border border-white/15 shadow-lg flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div>
                      <strong className="text-sm text-white block">{m.collegeName}</strong>
                      <div className="text-slate-300">{m.contactPerson} • {m.contactEmail}</div>
                      <div className="text-[11px] text-slate-400">Code: {m.collegeCode} • Interns: {m.activeInternsCount || 0} • Valid Until: {m.validUntil}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => { setEditingMouId(m.id); setMouForm(m); }} className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 font-bold text-slate-200">Edit</button>
                      <button type="button" onClick={() => handleDeleteMou(m.id)} className="px-3 py-1.5 rounded-lg border border-red-400/35 bg-red-500/10 font-bold text-red-200">Delete</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 7: GRIEVANCES */}
        {activeTab === 'grievances' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">Student Grievance Redressal</h2>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'SUBMITTED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'RESOLVED', 'REJECTED'].map((st) => (
                  <button key={st} type="button" onClick={() => setGrievanceFilter(st)} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border ${grievanceFilter === st ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950' : 'bg-[#071c30]/80 border-white/15 text-slate-300'}`}>{hyphenateCode(st)}</button>
                ))}
              </div>
            </div>
            {filteredGrievances.length === 0 ? (
              <div className="bg-[#071c30]/75 p-12 text-center rounded-2xl border border-white/15 text-slate-300 text-xs">No matching grievance tickets found.</div>
            ) : (
              filteredGrievances.map((g) => (
                <div key={g.id} className="bg-[#071c30]/75 p-6 rounded-2xl border border-white/15 shadow-lg space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#e0a648]">{g.ticketCode || `#${g.id}`}</span>
                      <span className="font-bold text-white">{g.studentName}</span>
                      {g.requesterEmail && <span className="text-[11px] text-slate-400">&bull; {g.requesterEmail}</span>}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${g.status === 'RESOLVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>{hyphenateCode(g.status)}</span>
                  </div>
                  <div className="text-slate-300"><strong>{hyphenateCode(g.category)}:</strong> {g.subject}</div>
                  <p className="text-slate-300 bg-[#041221]/75 p-2.5 rounded border border-white/10">{g.description}</p>
                  {g.status === 'RESOLVED' || g.status === 'REJECTED' || g.adminResponse ? (
                    <div className="bg-[#C68A2B]/15 p-3 rounded-lg border border-[#C68A2B]/35 text-slate-200 space-y-1">
                      <strong className="text-[#e0a648] block">Ombudsman Resolution ({hyphenateCode(g.status)}):</strong>
                      <div>{g.adminResponse}</div>
                      {g.requesterEmail && (
                        <div className="text-[11px] text-slate-400">Registered email notified: {g.requesterEmail}</div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-1 flex flex-col sm:flex-row gap-2">
                      <select
                        value={resolutionStatus[g.id] || 'RESOLVED'}
                        onChange={(e) => setResolutionStatus({ ...resolutionStatus, [g.id]: e.target.value })}
                        className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                      >
                        <option className="bg-[#061e33]" value="UNDER_REVIEW">UNDER-REVIEW</option>
                        <option className="bg-[#061e33]" value="ACTION_TAKEN">ACTION-TAKEN</option>
                        <option className="bg-[#061e33]" value="RESOLVED">RESOLVED</option>
                        <option className="bg-[#061e33]" value="REJECTED">REJECTED</option>
                      </select>
                      <input type="text" placeholder="Enter resolution notes (emailed to registered address)..." value={resolutionText[g.id] || ''} onChange={(e) => setResolutionText({ ...resolutionText, [g.id]: e.target.value })} className="flex-1 px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400" />
                      <button type="button" onClick={() => handleResolveGrievance(g.id)} className="btn-sheen px-4 py-2 rounded-lg bg-[#C68A2B] text-slate-950 font-bold shrink-0">Update &amp; Notify</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: ATTENDANCE (TEACHERS & STUDENTS) */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="bg-[#071c30]/85 p-6 rounded-2xl border border-white/15 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[#C68A2B]" />
                    Mark Teacher &amp; Student Attendance
                  </h2>
                  <p className="text-xs text-slate-400">Record daily attendance for faculty teachers and enrolled students.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <select
                    value={attendanceRoleFilter}
                    onChange={(e) => setAttendanceRoleFilter(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#041221] border border-white/15 text-white"
                  >
                    <option value="ALL">All Teachers &amp; Students</option>
                    <option value="ROLE_TEACHER">Teachers Only</option>
                    <option value="ROLE_STUDENT">Students Only</option>
                  </select>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="min-w-[860px] space-y-2.5">
                  <div className="grid grid-cols-[minmax(220px,1.2fr)_minmax(180px,1fr)_minmax(145px,0.85fr)_auto] items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span>Faculty / Student</span>
                    <span>Cohort / Duty</span>
                    <span>Remarks</span>
                    <span className="text-right">Status</span>
                  </div>
                  {usersList
                    .filter((u) => ['ROLE_TEACHER', 'ROLE_STUDENT'].includes(u.role))
                    .filter((u) => attendanceRoleFilter === 'ALL' || u.role === attendanceRoleFilter)
                    .map((u) => {
                      const dayRecord = attendanceRecords.find(
                        (a) => a.targetUserId === u.id && a.date === attendanceDate
                      );
                      return (
                      <div
                        key={u.id}
                        className="bg-[#041221]/80 rounded-xl border border-white/10 px-4 py-3 grid grid-cols-[minmax(220px,1.2fr)_minmax(180px,1fr)_minmax(145px,0.85fr)_auto] items-center gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <strong className="text-sm text-white truncate">{u.name}</strong>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${u.role === 'ROLE_TEACHER' ? 'bg-sky-500/20 text-sky-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                              {u.role === 'ROLE_TEACHER' ? 'TEACHER' : 'STUDENT'}
                            </span>
                            {dayRecord && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                dayRecord.status === 'PRESENT'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : dayRecord.status === 'ABSENT'
                                  ? 'bg-red-500/20 text-red-300'
                                  : dayRecord.status === 'LATE'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-sky-500/20 text-sky-300'
                              }`}>
                                {dayRecord.status}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-400 truncate mt-0.5">{u.email} • {u.organizationOrCollege || 'DIGIFOX'}</div>
                        </div>

                        <div className="min-w-0">
                          <select
                            value={attendanceCourseByUser[u.id] || ''}
                            onChange={(e) => setAttendanceCourseByUser({ ...attendanceCourseByUser, [u.id]: e.target.value })}
                            className="w-full h-9 px-2.5 rounded-lg bg-[#071c30] border border-white/15 text-white text-xs truncate"
                          >
                            <option value="">{u.role === 'ROLE_TEACHER' ? 'General Faculty Duty' : 'General Cohort'}</option>
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>{c.title}</option>
                            ))}
                          </select>
                        </div>

                        <div className="min-w-0">
                          <input
                            type="text"
                            placeholder="Remarks..."
                            value={attendanceRemarksByUser[u.id] || ''}
                            onChange={(e) => setAttendanceRemarksByUser({ ...attendanceRemarksByUser, [u.id]: e.target.value })}
                            className="w-full h-9 px-2.5 rounded-lg bg-[#071c30] border border-white/15 text-white text-xs placeholder-slate-400"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-1.5 flex-nowrap shrink-0">
                          {['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={markingAttendanceKey === `${u.id}-${st}`}
                              onClick={() => handleMarkAdminAttendance(u, st)}
                              className={`h-9 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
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
                    );})}
                </div>
              </div>
            </div>

            {(() => {
              const filteredLedger = attendanceRecords
                .filter((a) => !attendanceLedgerDateOnly || a.date === attendanceDate)
                .filter((a) => attendanceRoleFilter === 'ALL' || a.targetRole === attendanceRoleFilter);
              return (
                <div className="bg-[#071c30]/85 rounded-2xl border border-white/15 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Attendance Ledger {attendanceLedgerDateOnly ? `for ${attendanceDate}` : '(All Dates)'} ({filteredLedger.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAttendanceLedgerDateOnly(true)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                          attendanceLedgerDateOnly
                            ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                            : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                        }`}
                      >
                        Selected Date ({attendanceDate})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttendanceLedgerDateOnly(false)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                          !attendanceLedgerDateOnly
                            ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                            : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                        }`}
                      >
                        All Dates
                      </button>
                    </div>
                  </div>
                  {filteredLedger.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      {attendanceLedgerDateOnly
                        ? `No attendance records marked for ${attendanceDate}.`
                        : 'No attendance records marked yet.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#041221]/80 text-slate-400 uppercase border-b border-white/10">
                          <tr>
                            <th className="py-3 px-5">Date</th>
                            <th className="py-3 px-5">Person</th>
                            <th className="py-3 px-5">Role</th>
                            <th className="py-3 px-5">Course / Context</th>
                            <th className="py-3 px-5">Status</th>
                            <th className="py-3 px-5">Marked By</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {filteredLedger.slice(0, 60).map((a) => (
                            <tr key={a.id}>
                              <td className="py-2.5 px-5 font-mono text-slate-300">{a.date}</td>
                              <td className="py-2.5 px-5 font-semibold text-white">{a.targetName}</td>
                              <td className="py-2.5 px-5 text-slate-300">{a.targetRole}</td>
                              <td className="py-2.5 px-5 text-slate-300">{a.courseTitle}</td>
                              <td className="py-2.5 px-5 font-bold text-[#e0a648]">{a.status}</td>
                              <td className="py-2.5 px-5 text-slate-400">{a.markedByName}</td>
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

        {/* TAB 8: AUDIT & SMTP */}
        {activeTab === 'audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 p-6 rounded-2xl border border-white/15 shadow-xl space-y-5 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white">SMTP Gateway Diagnostics</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${smtpStatus?.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>{smtpStatus?.ok ? 'CONNECTED' : 'CHECK'}</span>
              </div>
              <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-1.5">
                <div><strong className="text-slate-400">Host:</strong> <span className="font-mono text-white">{smtpStatus?.host || 'smtp.gmail.com'}:{smtpStatus?.port || 587}</span></div>
                <div><strong className="text-slate-400">Sender:</strong> <span className="font-mono text-[#e0a648]">{smtpStatus?.user || 'digifoxneotech@gmail.com'}</span></div>
              </div>
              <button type="button" onClick={checkSmtpHealth} disabled={smtpChecking} className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold">
                {smtpChecking ? 'Verifying...' : 'Verify Live SMTP Connection'}
              </button>
              <form onSubmit={handleSendTestEmail} className="space-y-3 pt-2 border-t border-white/10">
                <label className="block font-bold text-slate-200 uppercase">Dispatch Test Email</label>
                <div className="flex gap-2">
                  <input type="email" required value={testEmailTo} onChange={(e) => setTestEmailTo(e.target.value)} className="flex-1 px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-xl text-white" />
                  <button type="submit" disabled={sendingTestMail} className="btn-sheen px-4 py-2 rounded-xl bg-[#C68A2B] text-slate-950 font-bold">{sendingTestMail ? 'Sending...' : 'Send Test'}</button>
                </div>
              </form>
            </div>
            <div className="lg:col-span-7 bg-[#071c30]/85 rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10"><h2 className="text-base font-bold text-white">Governance Audit Ledger ({auditLogs.length})</h2></div>
              <div className="divide-y divide-white/10 max-h-[520px] overflow-y-auto text-xs">
                {auditLogs.map((entry) => (
                  <div key={entry.id} className="p-4 flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#C68A2B]/20 border border-[#C68A2B]/35 font-mono text-[10px] font-bold text-[#e0a648]">{hyphenateCode(entry.action)}</span>
                        <span className="font-semibold text-white">{entry.performedBy}</span>
                      </div>
                      <p className="text-slate-300">{entry.details}</p>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL: DETAILED TEACHER / STUDENT PROFILE DOSSIER */}
        {profileModalData && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overscroll-contain"
            onClick={() => setProfileModalData(null)}
          >
            <div
              className="bg-[#071c30]/95 backdrop-blur-xl rounded-2xl border border-[#C68A2B]/45 max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl p-4 sm:p-5 space-y-4 text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase px-2.5 py-0.5 rounded bg-[#C68A2B]/20 text-[#e0a648] border border-[#C68A2B]/40">
                    {profileModalData.profileType === 'FACULTY' ? 'Teacher & Faculty Profile' : 'Student Profile Dossier'} • {profileModalData.profile?.role}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-2">
                    {profileModalData.profile?.name}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {profileModalData.profile?.email} • {profileModalData.profile?.phone || 'No phone'} • ID: {profileModalData.profile?.enrollmentNumber || 'N/A'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileModalData(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                  aria-label="Close profile"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {profileLoading ? (
                <div className="py-10 text-center text-xs text-slate-300">Loading profile details...</div>
              ) : profileModalData.profileType === 'FACULTY' ? (
                <div className="space-y-5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                    <div><span className="text-slate-400 block">Designation</span><strong className="text-white">{profileModalData.profile?.designation || 'Technical Faculty'}</strong></div>
                    <div><span className="text-slate-400 block">Qualification</span><strong className="text-white">{profileModalData.profile?.qualification || 'N/A'}</strong></div>
                    <div><span className="text-slate-400 block">Department / Specialization</span><strong className="text-white">{profileModalData.profile?.departmentName || 'General'}</strong></div>
                    <div><span className="text-slate-400 block">Experience &amp; Institution</span><strong className="text-white">{profileModalData.profile?.experienceYears || 0} yrs • {profileModalData.profile?.assignedCollege || profileModalData.profile?.organizationOrCollege}</strong></div>
                  </div>

                  {profileModalData.profile?.bio && (
                    <div className="bg-[#041221]/70 p-4 rounded-xl border border-white/10">
                      <strong className="text-[#e0a648] block mb-1">Faculty Bio</strong>
                      <p className="text-slate-300 leading-relaxed">{profileModalData.profile.bio}</p>
                    </div>
                  )}

                  {/* Assign / Unassign Courses */}
                  <div className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <strong className="text-white uppercase">Assigned Courses ({modalCourseIds.length})</strong>
                      <button
                        type="button"
                        disabled={savingModalCourses}
                        onClick={handleSaveTeacherAssignedCourses}
                        className="px-3.5 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold"
                      >
                        {savingModalCourses ? 'Saving...' : 'Save Course Assignments'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {courses.map((c) => {
                        const checked = modalCourseIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setModalCourseIds((prev) => checked ? prev.filter((id) => id !== c.id) : [...prev, c.id])}
                            className={`px-3 py-1.5 rounded-lg border font-bold transition ${
                              checked ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950' : 'bg-[#071c30] border-white/15 text-slate-300'
                            }`}
                          >
                            {checked ? '✓ ' : '+ '}{c.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Students Under This Teacher's Courses */}
                  <div className="space-y-2">
                    <strong className="text-white uppercase block">
                      Students Covered ({(profileModalData.studentsInAssignedCourses || []).length}) • Pending Logs: {profileModalData.pendingLogsCount || 0}
                    </strong>
                    {(profileModalData.studentsInAssignedCourses || []).length === 0 ? (
                      <div className="p-4 rounded-xl bg-[#041221]/60 border border-white/10 text-slate-400">
                        No students enrolled in this teacher&apos;s assigned courses yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#041221]/70">
                        {profileModalData.studentsInAssignedCourses.map((st) => (
                          <div key={st.enrollmentId} className="p-3 flex items-center justify-between gap-2">
                            <div>
                              <strong className="text-white">{st.studentName}</strong>
                              <span className="text-slate-400 block">{st.courseTitle} • Attendance: {st.attendancePercentage}%</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openUserProfileModal(st.studentId)}
                              className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-bold"
                            >
                              View Student
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                    <div><span className="text-slate-400 block">College / Institution</span><strong className="text-white">{profileModalData.profile?.organizationOrCollege || 'N/A'}</strong></div>
                    <div><span className="text-slate-400 block">Approved Work Hours</span><strong className="text-[#e0a648] text-base">{profileModalData.totalApprovedHours ?? 0} hrs</strong></div>
                    <div><span className="text-slate-400 block">Account Status</span><strong className="text-emerald-300">{profileModalData.profile?.status}</strong></div>
                  </div>

                  <div className="space-y-2">
                    <strong className="text-white uppercase block">Course Enrollments ({(profileModalData.enrollments || []).length})</strong>
                    {(profileModalData.enrollments || []).length === 0 ? (
                      <div className="p-4 rounded-xl bg-[#041221]/60 border border-white/10 text-slate-400">No course enrollments yet.</div>
                    ) : (
                      profileModalData.enrollments.map((enr) => (
                        <div key={enr.id} className="p-3.5 rounded-xl bg-[#041221]/80 border border-white/10 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <strong className="text-white block">{enr.internship?.title}</strong>
                              <span className="text-slate-400">Attendance: {enr.attendancePercentage}% • Modules: {enr.moduleCompletionPct ?? 0}% • Status: {enr.status}</span>
                            </div>
                            {enr.status !== 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEnrollmentIdToCertify(String(enr.id));
                                  setProfileModalData(null);
                                  setActiveTab('certificates');
                                }}
                                className="px-3 py-1 rounded-lg bg-[#C68A2B] text-slate-950 font-bold"
                              >
                                Issue Certificate
                              </button>
                            )}
                          </div>
                          {enr.registrationDetails && (
                            <div className="bg-[#071c30]/80 p-3 rounded-lg border border-white/10 text-[11px] space-y-1 text-slate-300">
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
                                <span>Year: <strong className="text-slate-200">{enr.registrationDetails.academicYear}</strong></span>
                                <span>Level: <strong className="text-slate-200">{enr.registrationDetails.priorSkillLevel}</strong></span>
                                <span>Schedule: <strong className="text-slate-200">{enr.registrationDetails.preferredSchedule}</strong></span>
                              </div>
                              <div>
                                <strong className="text-[#e0a648]">Why This Course:</strong> {enr.registrationDetails.whyThisCourse}
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-[#041221]/75 p-4 rounded-xl border border-white/10 space-y-2">
                      <strong className="text-white uppercase block">Recent Daily Logs ({(profileModalData.logs || []).length})</strong>
                      {(profileModalData.logs || []).slice(0, 5).map((l) => (
                        <div key={l.id} className="text-[11px] border-b border-white/10 pb-1.5">
                          <span className="font-mono text-[#e0a648]">{l.logDate}</span> • <strong>{l.approvalStatus}</strong> ({l.hoursLogged}h)
                          <div className="text-slate-300 truncate">{l.taskDescription}</div>
                        </div>
                      ))}
                      {(profileModalData.logs || []).length === 0 && <span className="text-slate-400">No daily logs submitted.</span>}
                    </div>

                    <div className="bg-[#041221]/75 p-4 rounded-xl border border-white/10 space-y-2">
                      <strong className="text-white uppercase block">Certificates ({(profileModalData.certificates || []).length}) &amp; Remarks ({(profileModalData.evaluatorRemarks || []).length})</strong>
                      {(profileModalData.certificates || []).map((c) => (
                        <div key={c.certificateId} className="text-[11px] text-emerald-300 font-mono">{c.certificateId} ({c.gradeOrEvaluation})</div>
                      ))}
                      {(profileModalData.evaluatorRemarks || []).map((r) => (
                        <div key={r.id} className="text-[11px] text-slate-300">{r.recommendation}: {r.remarkText}</div>
                      ))}
                      {(profileModalData.certificates || []).length === 0 && (profileModalData.evaluatorRemarks || []).length === 0 && (
                        <span className="text-slate-400">No certificates or evaluation remarks yet.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

        {/* COURSE LECTURE VIDEOS MANAGER MODAL (UPLOAD FILE OR URL PER COURSE) */}
        {videoModalCourse && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overscroll-contain"
            onClick={() => setVideoModalCourse(null)}
          >
            <div
              className="bg-[#071c30] rounded-2xl border border-white/15 shadow-2xl w-full max-w-4xl max-h-[88vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    Course Video Library • {videoModalCourse.curriculumCode || `Course #${videoModalCourse.id}`}
                  </span>
                  <h2 className="text-xl font-extrabold text-white">{videoModalCourse.title}</h2>
                  <p className="text-xs text-slate-300">
                    Videos uploaded here are strictly unlocked only for students enrolled/registered in this course.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVideoModalCourse(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Close course videos manager"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Upload / Link Form */}
                <div className="lg:col-span-5 bg-[#041221]/85 p-5 rounded-2xl border border-white/10 space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Upload className="w-4 h-4 text-[#C68A2B]" />
                      {editingVideoId ? `Edit Lecture #${editingVideoId}` : 'Upload / Add Lecture Video'}
                    </h3>
                    {editingVideoId && (
                      <button type="button" onClick={resetVideoForm} className="text-[#e0a648] font-bold hover:underline">
                        Cancel
                      </button>
                    )}
                  </div>

                  {!editingVideoId && (
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#071c30] border border-white/10">
                      <button
                        type="button"
                        onClick={() => setVideoUploadMode('FILE')}
                        className={`py-2 px-3 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition ${
                          videoUploadMode === 'FILE' ? 'bg-[#C68A2B] text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" /> Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setVideoUploadMode('URL')}
                        className={`py-2 px-3 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition ${
                          videoUploadMode === 'URL' ? 'bg-[#C68A2B] text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <LinkIcon className="w-3.5 h-3.5" /> Video URL
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleSaveCourseVideo} className="space-y-3">
                    {(!editingVideoId && videoUploadMode === 'FILE') ? (
                      <div>
                        <label className="block font-bold text-slate-200 uppercase mb-1">
                          Select Video File (MP4 / WebM / MOV, up to 250 MB) *
                        </label>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.mov,.m4v,.mkv"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setVideoFile(f);
                            if (f && !videoForm.title.trim()) {
                              setVideoForm((prev) => ({
                                ...prev,
                                title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
                              }));
                            }
                          }}
                          className="w-full px-3 py-2 bg-[#071c30] border border-dashed border-[#C68A2B]/50 rounded-xl text-slate-200 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-[#C68A2B] file:text-slate-950 file:font-bold"
                        />
                        {videoFile && (
                          <div className="mt-1 text-[11px] text-emerald-300 font-mono">
                            Selected: {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block font-bold text-slate-200 uppercase mb-1">
                          Lecture Video URL (YouTube / Vimeo / Drive / MP4) *
                        </label>
                        <input
                          type="url"
                          required={!editingVideoId && videoUploadMode === 'URL'}
                          disabled={Boolean(editingVideoId && previewVideo?.sourceType === 'UPLOAD')}
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={videoForm.videoUrl}
                          onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                          className="w-full px-3 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white placeholder-slate-400 disabled:opacity-50"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Lecture Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Lesson 1: Architecture & Project Setup"
                        value={videoForm.title}
                        onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                        className="w-full px-3 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white placeholder-slate-400"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-bold text-slate-200 uppercase mb-1">Syllabus Module</label>
                        <select
                          value={videoForm.moduleId}
                          onChange={(e) => setVideoForm({ ...videoForm, moduleId: e.target.value })}
                          className="w-full px-2.5 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white"
                        >
                          <option value="">General Course Lecture</option>
                          {(videoModalCourse.modules || []).map((m) => (
                            <option key={m.id} value={m.id}>{m.title}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-200 uppercase mb-1">Duration</label>
                        <input
                          type="text"
                          placeholder="e.g., 28 mins"
                          value={videoForm.durationLabel}
                          onChange={(e) => setVideoForm({ ...videoForm, durationLabel: e.target.value })}
                          className="w-full px-2.5 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white placeholder-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-200 uppercase mb-1">Lesson Notes / Overview</label>
                      <textarea
                        rows={2}
                        placeholder="Topics covered in this video lecture..."
                        value={videoForm.description}
                        onChange={(e) => setVideoForm({ ...videoForm, description: e.target.value })}
                        className="w-full px-3 py-2 bg-[#071c30] border border-white/15 rounded-lg text-white placeholder-slate-400"
                      />
                    </div>

                    {uploadingVideo && uploadProgress > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-sky-300 font-bold">
                          <span>Uploading video...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-[#C68A2B] transition-all" style={{ width: `${uploadProgress}%` }} />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={uploadingVideo}
                      className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition disabled:opacity-60"
                    >
                      {uploadingVideo
                        ? 'Uploading Video...'
                        : editingVideoId
                          ? 'Update Video Details'
                          : videoUploadMode === 'FILE'
                            ? 'Upload Video to Course'
                            : 'Save Video Link'}
                    </button>
                  </form>
                </div>

                {/* Preview & Uploaded Videos List */}
                <div className="lg:col-span-7 space-y-4">
                  <CourseVideoPlayer
                    video={previewVideo}
                    emptyMessage="Upload or select a lecture video to preview playback here."
                  />

                  <div className="bg-[#041221]/80 rounded-2xl border border-white/10 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between text-xs">
                      <strong className="text-white uppercase tracking-wider">
                        Uploaded Course Lectures ({courseVideos.length})
                      </strong>
                      {videosLoading && <span className="text-sky-300">Refreshing...</span>}
                    </div>

                    {courseVideos.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No lecture videos uploaded for this course yet. Use the form on the left to upload your first lesson.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10 max-h-64 overflow-y-auto text-xs">
                        {courseVideos.map((v, idx) => {
                          const isSelected = previewVideo?.id === v.id;
                          return (
                            <div
                              key={v.id}
                              className={`p-3.5 flex flex-wrap items-center justify-between gap-3 transition ${
                                isSelected ? 'bg-[#C68A2B]/15' : 'hover:bg-white/5'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setPreviewVideo(v)}
                                className="flex-1 text-left flex items-start gap-2.5 min-w-[200px]"
                              >
                                <PlayCircle className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? 'text-[#e0a648]' : 'text-sky-300'}`} />
                                <div className="space-y-0.5">
                                  <div className="font-bold text-white">
                                    {idx + 1}. {v.title}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {v.moduleTitle || 'General Lecture'} • {v.durationLabel} •{' '}
                                    {v.sourceType === 'UPLOAD'
                                      ? `${v.originalFileName} (${(v.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB)`
                                      : 'External Video Link'}
                                  </div>
                                </div>
                              </button>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreviewVideo(v);
                                    setEditingVideoId(v.id);
                                    setVideoForm({
                                      title: v.title || '',
                                      description: v.description || '',
                                      durationLabel: v.durationLabel || '',
                                      moduleId: v.moduleId || '',
                                      videoUrl: v.videoUrl || ''
                                    });
                                  }}
                                  className="p-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200"
                                  title="Edit Video Details"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCourseVideo(v.id)}
                                  className="p-1.5 rounded-lg border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 text-red-200"
                                  title="Delete Video"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      </div>
    </div>
  );
};

export default AdminDashboardPage;
