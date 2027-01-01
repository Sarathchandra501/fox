import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import PageSkeleton from '../../components/common/PageSkeleton';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DashboardToast from '../../components/common/DashboardToast';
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
  Link as LinkIcon,
  Calendar,
  FileText,
  Download,
  Save,
  Bell,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';
import CourseVideoPlayer from '../../components/common/CourseVideoPlayer';
import { hyphenateCode, validateSafeDocumentFile } from '../../utils/formatters';

const TeacherDashboardPage = () => {
  const { user, setFeatureLock } = useAuth();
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
  const [editingVideoSourceType, setEditingVideoSourceType] = useState('EXTERNAL_URL');
  const [videoForm, setVideoForm] = useState({
    title: '',
    videoUrl: '',
    durationLabel: 'Recorded Session',
    moduleId: '',
    description: ''
  });
  const [videoFile, setVideoFile] = useState(null);
  const [videoFileInputKey, setVideoFileInputKey] = useState(0);
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);

  // Student Profile & Progress Editor state
  const [studentProfileData, setStudentProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [studentProfileForm, setStudentProfileForm] = useState({
    name: '',
    phone: '',
    organizationOrCollege: '',
    enrollmentNumber: '',
    githubUrl: '',
    linkedinUrl: '',
    bio: '',
    mentorNotes: ''
  });
  const [savingStudentProfile, setSavingStudentProfile] = useState(false);
  const [savingProgressId, setSavingProgressId] = useState(null);

  // Exam Scheduling state
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState({
    courseId: '',
    title: '',
    examType: 'Assessment',
    examDate: '',
    startTime: '10:00',
    durationMinutes: 60,
    maxMarks: 100,
    venueOrLink: 'Online Proctored Portal',
    instructions: '',
    status: 'SCHEDULED'
  });
  const [savingExam, setSavingExam] = useState(false);
  const [examSyllabusFile, setExamSyllabusFile] = useState(null);
  const [examSyllabusInputKey, setExamSyllabusInputKey] = useState(0);
  const [editingExamSyllabusName, setEditingExamSyllabusName] = useState('');
  const [removeExamSyllabus, setRemoveExamSyllabus] = useState(false);
  const [downloadingExamId, setDownloadingExamId] = useState(null);

  // Document & Note Sharing state
  const [noteMode, setNoteMode] = useState('TEXT');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteFileName, setEditingNoteFileName] = useState('');
  const [noteForm, setNoteForm] = useState({
    courseId: '',
    title: '',
    category: 'Lecture Notes',
    resourceUrl: '',
    content: ''
  });
  const [noteFile, setNoteFile] = useState(null);
  const [noteFileInputKey, setNoteFileInputKey] = useState(0);
  const [savingNote, setSavingNote] = useState(false);
  const [noteUploadProgress, setNoteUploadProgress] = useState(0);
  const [confirmAction, setConfirmAction] = useState(null);
  const [downloadingNoteId, setDownloadingNoteId] = useState(null);

  // Attendance Marking state
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attendanceLedgerDateOnly, setAttendanceLedgerDateOnly] = useState(true);
  const [attendanceRemarks, setAttendanceRemarks] = useState({});
  const [markingAttendanceId, setMarkingAttendanceId] = useState(null);
  const [sendingAlertId, setSendingAlertId] = useState(null);
  const [lastDeletedStudent, setLastDeletedStudent] = useState(null);
  const [undoingStudentDelete, setUndoingStudentDelete] = useState(false);

  const activeFeatureLock = videoCourse
    ? 'Manage Videos'
    : editingCourse
    ? 'Manage Course'
    : studentProfileData
    ? 'Student Profile & Progress'
    : null;

  useEffect(() => {
    setFeatureLock(activeFeatureLock);
    return () => setFeatureLock(null);
  }, [activeFeatureLock, setFeatureLock]);

  const loadTeacherDashboard = useCallback(async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setDashboardData(res.data?.data || {});
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load faculty workspace.');
    } finally {
      setInitialLoading(false);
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
    setEditingVideoSourceType('EXTERNAL_URL');
    setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
    setVideoFile(null);
    setVideoFileInputKey((k) => k + 1);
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
        if (videoFile) {
          const fd = new FormData();
          fd.append('title', videoForm.title);
          fd.append('durationLabel', videoForm.durationLabel);
          fd.append('moduleId', videoForm.moduleId);
          fd.append('description', videoForm.description);
          fd.append('video', videoFile);
          await api.put(`/admin/internships/${videoCourse.id}/videos/${editingVideoId}`, fd);
        } else {
          const payload = {
            title: videoForm.title,
            durationLabel: videoForm.durationLabel,
            moduleId: videoForm.moduleId,
            description: videoForm.description
          };
          if (editingVideoSourceType === 'EXTERNAL_URL') {
            payload.videoUrl = videoForm.videoUrl;
          }
          await api.put(`/admin/internships/${videoCourse.id}/videos/${editingVideoId}`, payload);
        }
        setStatusMessage(`Video "${videoForm.title}" updated.`);
      } else if (videoUploadMode === 'FILE' && videoFile) {
        const fd = new FormData();
        fd.append('title', videoForm.title);
        fd.append('description', videoForm.description);
        fd.append('durationLabel', videoForm.durationLabel);
        fd.append('moduleId', videoForm.moduleId);
        fd.append('video', videoFile);
        setVideoUploadProgress(0);
        await api.post(`/admin/internships/${videoCourse.id}/videos/upload`, fd, {
          onUploadProgress: (evt) => {
            if (evt.total) setVideoUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        });
        setStatusMessage(`Video "${videoForm.title}" uploaded.`);
      } else {
        await api.post(`/admin/internships/${videoCourse.id}/videos`, videoForm);
        setStatusMessage(`Video "${videoForm.title}" added.`);
      }
      setEditingVideoId(null);
      setEditingVideoSourceType('EXTERNAL_URL');
      setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
      setVideoFile(null);
      setVideoFileInputKey((k) => k + 1);
      await loadCourseVideos(videoCourse);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save course video.');
    } finally {
      setSavingVideo(false);
      setVideoUploadProgress(0);
    }
  };

  const handleEditVideo = (v) => {
    setEditingVideoId(v.id);
    setEditingVideoSourceType(v.sourceType || 'EXTERNAL_URL');
    setVideoUploadMode('URL');
    setVideoForm({
      title: v.title || '',
      videoUrl: v.sourceType === 'EXTERNAL_URL' ? (v.videoUrl || '') : '',
      durationLabel: v.durationLabel || 'Recorded Session',
      moduleId: v.moduleId || '',
      description: v.description || ''
    });
  };

  const handleDeleteVideo = (videoId) => {
    if (!videoCourse) return;
    setConfirmAction({
      title: 'Remove Course Video',
      message: 'Remove this lecture video from the course library? Enrolled students will no longer see it.',
      confirmLabel: 'Remove Video',
      onConfirm: async () => {
        setConfirmAction(null);
        setErrorMessage('');
        setStatusMessage('');
        try {
          await api.delete(`/admin/internships/${videoCourse.id}/videos/${videoId}`);
          setStatusMessage('Course video removed.');
          if (editingVideoId === videoId) {
            setEditingVideoId(null);
            setEditingVideoSourceType('EXTERNAL_URL');
            setVideoForm({ title: '', videoUrl: '', durationLabel: 'Recorded Session', moduleId: '', description: '' });
          }
          if (previewVideo?.id === videoId) {
            setPreviewVideo(null);
          }
          await loadCourseVideos(videoCourse);
          await loadTeacherDashboard();
        } catch (err) {
          setErrorMessage(err.response?.data?.message || 'Unable to delete video.');
        }
      }
    });
  };

  // Student Profile & Progress Handlers
  const handleViewStudentProfile = async (studentId) => {
    if (!studentId) return;
    setProfileLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get(`/teacher/students/${studentId}/profile`);
      const data = res.data?.data || null;
      setStudentProfileData(data);
      if (data?.profile) {
        setStudentProfileForm({
          name: data.profile.name || '',
          phone: data.profile.phone || '',
          organizationOrCollege: data.profile.organizationOrCollege || '',
          enrollmentNumber: data.profile.enrollmentNumber || '',
          githubUrl: data.profile.githubUrl || '',
          linkedinUrl: data.profile.linkedinUrl || '',
          bio: data.profile.bio || '',
          mentorNotes: data.profile.mentorNotes || ''
        });
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to load student profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveStudentProfile = async (e) => {
    e.preventDefault();
    if (!studentProfileData?.profile?.id) return;
    setSavingStudentProfile(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.put(`/teacher/students/${studentProfileData.profile.id}/profile`, studentProfileForm);
      setStatusMessage(`Student profile updated for ${studentProfileForm.name}.`);
      await handleViewStudentProfile(studentProfileData.profile.id);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update student profile.');
    } finally {
      setSavingStudentProfile(false);
    }
  };

  const handleToggleStudentModule = async (enrollment, moduleId) => {
    if (!enrollment) return;
    setSavingProgressId(enrollment.id);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const current = Array.isArray(enrollment.completedModuleIds) ? enrollment.completedModuleIds : [];
      const next = current.includes(moduleId)
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId];
      await api.patch(`/teacher/enrollments/${enrollment.id}/progress`, {
        completedModuleIds: next
      });
      setStatusMessage(`Updated module progress for ${enrollment.internship?.title || 'course'}.`);
      await handleViewStudentProfile(studentProfileData?.profile?.id);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update student module progress.');
    } finally {
      setSavingProgressId(null);
    }
  };

  const handleUpdateEnrollmentStatus = async (enrollment, newStatus) => {
    if (!enrollment) return;
    setSavingProgressId(enrollment.id);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.patch(`/teacher/enrollments/${enrollment.id}/progress`, {
        status: newStatus
      });
      setStatusMessage(`Updated enrollment status to ${newStatus}.`);
      await handleViewStudentProfile(studentProfileData?.profile?.id);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update enrollment status.');
    } finally {
      setSavingProgressId(null);
    }
  };

  // Exam Scheduling Handlers
  const handleExamSyllabusChange = (file) => {
    setErrorMessage('');
    if (!file) {
      setExamSyllabusFile(null);
      return;
    }
    const safety = validateSafeDocumentFile(file);
    if (!safety.valid) {
      setExamSyllabusFile(null);
      setExamSyllabusInputKey((k) => k + 1);
      setErrorMessage(safety.error);
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setExamSyllabusFile(null);
      setExamSyllabusInputKey((k) => k + 1);
      setErrorMessage('Syllabus document size must not exceed 25 MB.');
      return;
    }
    setRemoveExamSyllabus(false);
    setExamSyllabusFile(file);
  };

  const handleDownloadExamSyllabus = async (ex) => {
    if (!ex?.id) return;
    setDownloadingExamId(ex.id);
    setErrorMessage('');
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
      setErrorMessage(err.response?.data?.message || 'Unable to download exam syllabus.');
    } finally {
      setDownloadingExamId(null);
    }
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    const trimmedTitle = String(examForm.title || '').trim();
    const durationNum = Number(examForm.durationMinutes);
    const marksNum = Number(examForm.maxMarks);
    if (trimmedTitle.length < 2 || trimmedTitle.length > 160) {
      setErrorMessage('Exam title must be between 2 and 160 characters.');
      return;
    }
    if (!examForm.examDate) {
      setErrorMessage('Please select an exam date.');
      return;
    }
    if (!Number.isFinite(durationNum) || durationNum < 10 || durationNum > 480) {
      setErrorMessage('Exam duration must be between 10 and 480 minutes.');
      return;
    }
    if (!Number.isFinite(marksNum) || marksNum < 1 || marksNum > 1000) {
      setErrorMessage('Exam max marks must be between 1 and 1000.');
      return;
    }
    if (String(examForm.venueOrLink || '').trim().length > 300) {
      setErrorMessage('Venue / Assessment Link must not exceed 300 characters.');
      return;
    }
    if (String(examForm.instructions || '').trim().length > 4000) {
      setErrorMessage('Instructions must not exceed 4000 characters.');
      return;
    }
    setSavingExam(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const targetCourseId = examForm.courseId || assignedCourses[0]?.id;
      let requestPayload;
      if (examSyllabusFile || removeExamSyllabus) {
        const fd = new FormData();
        fd.append('courseId', String(Number(targetCourseId)));
        fd.append('title', trimmedTitle);
        fd.append('examType', examForm.examType);
        fd.append('examDate', examForm.examDate);
        fd.append('startTime', examForm.startTime);
        fd.append('durationMinutes', String(durationNum));
        fd.append('maxMarks', String(marksNum));
        fd.append('venueOrLink', examForm.venueOrLink);
        fd.append('instructions', examForm.instructions);
        fd.append('status', examForm.status);
        if (examSyllabusFile) {
          fd.append('syllabus', examSyllabusFile);
        } else if (removeExamSyllabus) {
          fd.append('removeSyllabus', 'true');
        }
        requestPayload = fd;
      } else {
        requestPayload = { ...examForm, title: trimmedTitle, courseId: Number(targetCourseId) };
      }

      if (editingExamId) {
        await api.put(`/teacher/exams/${editingExamId}`, requestPayload);
        setStatusMessage(`Exam "${trimmedTitle}" updated.`);
      } else {
        await api.post('/teacher/exams', requestPayload);
        setStatusMessage(`Exam "${trimmedTitle}" scheduled.`);
      }
      setEditingExamId(null);
      setExamSyllabusFile(null);
      setExamSyllabusInputKey((k) => k + 1);
      setEditingExamSyllabusName('');
      setRemoveExamSyllabus(false);
      setExamForm({
        courseId: assignedCourses[0]?.id ? String(assignedCourses[0].id) : '',
        title: '',
        examType: 'Assessment',
        examDate: '',
        startTime: '10:00',
        durationMinutes: 60,
        maxMarks: 100,
        venueOrLink: 'Online Proctored Portal',
        instructions: '',
        status: 'SCHEDULED'
      });
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save exam schedule.');
    } finally {
      setSavingExam(false);
    }
  };

  const handleDeleteExam = (examId) => {
    setConfirmAction({
      title: 'Remove Scheduled Exam',
      message: 'Remove this scheduled exam? Students will no longer see it in their exam schedule.',
      confirmLabel: 'Remove Exam',
      onConfirm: async () => {
        setConfirmAction(null);
        setErrorMessage('');
        setStatusMessage('');
        try {
          await api.delete(`/teacher/exams/${examId}`);
          setStatusMessage('Scheduled exam removed.');
          if (editingExamId === examId) setEditingExamId(null);
          await loadTeacherDashboard();
        } catch (err) {
          setErrorMessage(err.response?.data?.message || 'Unable to remove exam.');
        }
      }
    });
  };

  const BLOCKED_NOTE_EXTENSIONS = useMemo(
    () =>
      new Set([
        '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.vbs', '.vbe', '.jse',
        '.wsf', '.wsh', '.ps1', '.psm1', '.psd1', '.dll', '.sys', '.reg', '.hta',
        '.jar', '.apk', '.dmg', '.pkg', '.deb', '.rpm', '.app', '.sh'
      ]),
    []
  );

  const formatBytesLabel = (bytes) => {
    const n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleNoteFileChange = (file) => {
    setErrorMessage('');
    if (!file) {
      setNoteFile(null);
      return;
    }
    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx !== -1 ? file.name.slice(dotIdx).toLowerCase() : '';
    const safety = validateSafeDocumentFile(file);
    if (!safety.valid) {
      setNoteFile(null);
      setNoteFileInputKey((k) => k + 1);
      setErrorMessage(safety.error);
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setNoteFile(null);
      setNoteFileInputKey((k) => k + 1);
      setErrorMessage('Document size must not exceed 25 MB.');
      return;
    }
    setNoteFile(file);
    const baseTitle = (dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name).replace(/[-_]+/g, ' ').trim();
    if (baseTitle) {
      const prevDerivedTitle = editingNoteFileName
        ? editingNoteFileName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim()
        : '';
      setNoteForm((prev) => {
        const cur = prev.title.trim();
        if (!cur || (editingNoteId && prevDerivedTitle && cur === prevDerivedTitle)) {
          return { ...prev, title: baseTitle };
        }
        return prev;
      });
    }
  };

  const handleDownloadNote = async (note) => {
    if (!note?.id) return;
    setDownloadingNoteId(note.id);
    setErrorMessage('');
    try {
      const res = await api.get(`/notes/${note.id}/download`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = note.originalFileName || note.fileName || `document-${note.id}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to download document file.');
    } finally {
      setDownloadingNoteId(null);
    }
  };

  // Document & Note Sharing Handlers
  const handleSaveNote = async (e) => {
    e.preventDefault();
    setSavingNote(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const targetCourseId = noteForm.courseId || assignedCourses[0]?.id;
      const effectiveTitle = (noteForm.title || '').trim() || (noteFile ? noteFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() : '');
      if (editingNoteId) {
        if (noteMode === 'FILE' && noteFile) {
          const fd = new FormData();
          fd.append('courseId', String(targetCourseId));
          fd.append('title', effectiveTitle);
          fd.append('category', noteForm.category);
          fd.append('content', noteForm.content);
          fd.append('file', noteFile);
          await api.put(`/teacher/notes/${editingNoteId}`, fd);
        } else {
          await api.put(`/teacher/notes/${editingNoteId}`, { ...noteForm, courseId: Number(targetCourseId), title: effectiveTitle || noteForm.title });
        }
        setStatusMessage(`Note "${effectiveTitle || noteForm.title}" updated.`);
      } else if (noteMode === 'FILE') {
        if (!noteFile) {
          setErrorMessage('Please select a document file to upload.');
          setSavingNote(false);
          return;
        }
        const fd = new FormData();
        fd.append('courseId', String(targetCourseId));
        fd.append('title', effectiveTitle);
        fd.append('category', noteForm.category);
        fd.append('content', noteForm.content);
        fd.append('file', noteFile);
        setNoteUploadProgress(0);
        await api.post('/teacher/notes/upload', fd, {
          onUploadProgress: (evt) => {
            if (evt.total) setNoteUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        });
        setStatusMessage(`Document "${effectiveTitle || noteFile.name}" shared.`);
      } else {
        await api.post('/teacher/notes', { ...noteForm, title: effectiveTitle, courseId: Number(targetCourseId) });
        setStatusMessage(`Note "${effectiveTitle}" shared.`);
      }
      setEditingNoteId(null);
      setEditingNoteFileName('');
      setNoteForm({
        courseId: assignedCourses[0]?.id ? String(assignedCourses[0].id) : '',
        title: '',
        category: 'Lecture Notes',
        resourceUrl: '',
        content: ''
      });
      setNoteFile(null);
      setNoteFileInputKey((k) => k + 1);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to share document or note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = (noteId) => {
    setConfirmAction({
      title: 'Remove Shared Note / Document',
      message: 'Remove this shared study note or syllabus document? Students will no longer be able to download it.',
      confirmLabel: 'Remove Document',
      onConfirm: async () => {
        setConfirmAction(null);
        setErrorMessage('');
        setStatusMessage('');
        try {
          await api.delete(`/teacher/notes/${noteId}`);
          setStatusMessage('Shared note removed.');
          if (editingNoteId === noteId) {
            setEditingNoteId(null);
            setEditingNoteFileName('');
          }
          await loadTeacherDashboard();
        } catch (err) {
          setErrorMessage(err.response?.data?.message || 'Unable to remove note.');
        }
      }
    });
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

  const handleSendAttendanceAlert = async (enrollment = null) => {
    const key = enrollment ? String(enrollment.id) : 'ALL';
    setSendingAlertId(key);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const payload = enrollment
        ? { targetUserId: enrollment.user?.id, courseId: enrollment.internship?.id }
        : { sendToAllLowAttendance: true };
      const res = await api.post('/teacher/attendance/alert', payload);
      setStatusMessage(res.data?.message || 'Low-attendance alert dispatched.');
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to dispatch low-attendance alert.');
    } finally {
      setSendingAlertId(null);
    }
  };

  const handleDeleteStudent = async (studentUser) => {
    if (!studentUser?.id) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/teacher/students/${studentUser.id}`);
      setLastDeletedStudent({
        id: studentUser.id,
        name: studentUser.name,
        email: studentUser.email
      });
      setStatusMessage(`Student account ${studentUser.email} removed.`);
      if (studentProfileData?.profile?.id === studentUser.id) {
        setStudentProfileData(null);
      }
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to remove student account.');
    }
  };

  const handleUndoDeleteStudent = async () => {
    if (!lastDeletedStudent?.id) return;
    setUndoingStudentDelete(true);
    setErrorMessage('');
    try {
      await api.post(`/teacher/students/${lastDeletedStudent.id}/restore`);
      setStatusMessage(`Restored student account ${lastDeletedStudent.email}.`);
      setLastDeletedStudent(null);
      await loadTeacherDashboard();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to undo student account deletion.');
    } finally {
      setUndoingStudentDelete(false);
    }
  };

  const profile = dashboardData?.profile || user || {};
  const assignedCourses = dashboardData?.assignedCourses || [];
  const cohortEnrollments = dashboardData?.enrollments || [];
  const cohortLogs = dashboardData?.logs || [];
  const attendanceLedger = dashboardData?.attendance || [];
  const attendanceAlerts = dashboardData?.attendanceAlerts || [];
  const lowAttendanceEnrollments = cohortEnrollments.filter((e) => Number(e.attendancePercentage ?? 100) < 75);
  const scheduledExams = dashboardData?.exams || [];
  const sharedNotes = dashboardData?.notes || [];
  const pendingLogs = cohortLogs.filter((l) => l.approvalStatus === 'PENDING');

  if (initialLoading) {
    return <PageSkeleton variant="workspace" />;
  }

  return (
    <div className="min-h-screen bg-transparent py-8 sm:py-10 text-slate-100 portal-workspace">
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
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
          <div className="bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            {lastDeletedStudent ? (
              <button
                type="button"
                disabled={undoingStudentDelete}
                onClick={handleUndoDeleteStudent}
                className="px-3 py-1 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center gap-1.5 transition shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {undoingStudentDelete ? 'Restoring...' : 'Undo'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStatusMessage('')}
                className="font-bold hover:underline shrink-0"
              >
                Undo
              </button>
            )}
          </div>
        )}
        {errorMessage && (
          <div className="bg-red-500/15 border border-red-400/35 text-red-200 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Navigation Pill Tabs (locked while focused modal feature is active) */}
        <div className="w-full overflow-x-auto pb-1">
          <div className="inline-flex flex-nowrap sm:flex-wrap p-1.5 rounded-2xl bg-[#071c30]/85 backdrop-blur-xl border border-white/10 gap-1 min-w-max sm:min-w-0">
            {[
              { id: 'courses', label: `Assigned Courses (${assignedCourses.length})`, icon: BookOpen },
              { id: 'students', label: `Students & Progress (${cohortEnrollments.length})`, icon: Users },
              { id: 'attendance', label: `Attendance${lowAttendanceEnrollments.length > 0 ? ` (${lowAttendanceEnrollments.length} Alert${lowAttendanceEnrollments.length > 1 ? 's' : ''})` : ` (${attendanceLedger.length})`}`, icon: CalendarCheck },
              { id: 'exams', label: `Exams (${scheduledExams.length})`, icon: Calendar },
              { id: 'notes', label: `Notes & Docs (${sharedNotes.length})`, icon: FileText },
              { id: 'logs', label: `Log Verification (${pendingLogs.length})`, icon: Clock }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={Boolean(activeFeatureLock)}
                  onClick={() => !activeFeatureLock && setActiveTab(tab.id)}
                  className={`liquid-swap-item relative whitespace-nowrap px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition inline-flex items-center gap-2 ${
                    active ? 'text-[#fef3c7]' : 'text-slate-300 hover:text-white'
                  } ${activeFeatureLock ? 'opacity-45 cursor-not-allowed' : ''}`}
                >
                  {active && (
                    <motion.span
                      layoutId="teacher-tab-pill"
                      transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                      className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                    />
                  )}
                  <Icon className={`relative z-10 w-3.5 h-3.5 ${active ? 'text-[#38bdf8]' : 'text-[#e0a648]'}`} />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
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
                  <div key={c.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-6 space-y-3 shadow-lg flex flex-col justify-between overflow-hidden min-w-0">
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/35">
                          {c.curriculumCode}
                        </span>
                        <span className="text-xs font-semibold text-emerald-300">{enrolledHere} Students • {c.videosCount || 0} Videos</span>
                      </div>
                      <h3 className="text-base font-bold text-white break-words">{c.title}</h3>
                      <p className="text-xs text-slate-300 break-words">{c.technology} • {c.duration} • {(c.modules || []).length} Modules</p>
                      <p className="text-xs text-slate-400 leading-relaxed break-words">{c.description}</p>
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
                            <div className="text-[11px] text-slate-400 break-anywhere">{enr.user?.email}</div>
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
                          <td className="py-3.5 px-5 font-mono font-bold">
                            <span className={Number(enr.attendancePercentage ?? 100) < 75 ? 'text-red-300' : 'text-[#e0a648]'}>
                              {enr.attendancePercentage ?? 100}%
                            </span>
                            {Number(enr.attendancePercentage ?? 100) < 75 && (
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">
                                &lt;75% Alert
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                              {enr.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={profileLoading}
                                onClick={() => handleViewStudentProfile(enr.user?.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#163858] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#e0a648]" />
                                View Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(enr.user)}
                                className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-xs font-semibold text-red-300 inline-flex items-center gap-1"
                                title="Remove Student Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            </div>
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

        {/* TAB 3: MARK STUDENT ATTENDANCE & <75% ALERTS */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            {lowAttendanceEnrollments.length > 0 && (
              <div className="bg-red-500/10 backdrop-blur-xl rounded-2xl border border-red-400/35 p-5 space-y-3 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-red-200">
                        Low Attendance Alert: {lowAttendanceEnrollments.length} Student{lowAttendanceEnrollments.length > 1 ? 's' : ''} Below 75% Threshold
                      </h3>
                      <p className="text-xs text-red-200/80">
                        Notify flagged students directly in their Student Portal and via registered email alert.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sendingAlertId === 'ALL'}
                    onClick={() => handleSendAttendanceAlert(null)}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {sendingAlertId === 'ALL' ? 'Sending...' : 'Alert All (<75%)'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                  {lowAttendanceEnrollments.map((enr) => (
                    <div key={enr.id} className="bg-[#041221]/85 rounded-xl border border-red-400/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-white">{enr.user?.name}</div>
                        <div className="text-red-300 font-semibold">
                          {enr.internship?.title} • {enr.attendancePercentage ?? 0}%
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={sendingAlertId === String(enr.id)}
                        onClick={() => handleSendAttendanceAlert(enr)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold inline-flex items-center gap-1"
                      >
                        <Bell className="w-3 h-3" />
                        {sendingAlertId === String(enr.id) ? 'Sending...' : 'Send Alert'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[820px] space-y-2.5">
                    <div className="grid grid-cols-[minmax(240px,1.35fr)_minmax(170px,0.9fr)_auto] items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Student &amp; Cohort</span>
                      <span>Remarks</span>
                      <span className="text-right">Mark Status</span>
                    </div>
                    {cohortEnrollments.map((enr) => {
                      const attPct = Number(enr.attendancePercentage ?? 100);
                      const isLow = attPct < 75;
                      const dayRecord = attendanceLedger.find(
                        (a) => a.targetUserId === enr.user?.id && a.courseId === enr.internship?.id && a.date === attendanceDate
                      );
                      return (
                      <div
                        key={enr.id}
                        className={`bg-[#041221]/80 rounded-xl border px-4 py-3 grid grid-cols-[minmax(240px,1.35fr)_minmax(170px,0.9fr)_auto] items-center gap-3 ${isLow ? 'border-red-400/35' : 'border-white/10'}`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                            <span className="break-words">{enr.user?.name}</span>
                            <span className="text-xs font-normal text-slate-400 break-anywhere">({enr.user?.email})</span>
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
                            {isLow && (
                              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold shrink-0">
                                &lt;75%
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-300 truncate mt-0.5">
                            {enr.internship?.title} • Attendance:{' '}
                            <strong className={isLow ? 'text-red-300' : 'text-[#e0a648]'}>{attPct}%</strong>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <input
                            type="text"
                            placeholder="Remarks (optional)..."
                            value={attendanceRemarks[enr.id] || ''}
                            onChange={(e) => setAttendanceRemarks({ ...attendanceRemarks, [enr.id]: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg bg-[#071c30] border border-white/15 text-xs text-white placeholder-slate-400"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-1.5 flex-nowrap shrink-0">
                          {['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={markingAttendanceId === `${enr.id}-${st}`}
                              onClick={() => handleMarkAttendance(enr, st)}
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
                          {isLow && (
                            <button
                              type="button"
                              disabled={sendingAlertId === String(enr.id)}
                              onClick={() => handleSendAttendanceAlert(enr)}
                              className="h-9 px-2.5 rounded-lg bg-amber-500/20 border border-amber-400/40 hover:bg-amber-500/30 text-amber-200 text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1"
                            >
                              <Bell className="w-3 h-3" /> Alert
                            </button>
                          )}
                        </div>
                      </div>
                    );})}
                  </div>
                </div>
              )}
            </div>

            {attendanceAlerts.length > 0 && (
              <div className="bg-[#071c30]/85 rounded-2xl border border-white/15 p-5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> Dispatched &lt;75% Attendance Alerts ({attendanceAlerts.length})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  {attendanceAlerts.slice(0, 10).map((al) => (
                    <div key={al.id} className="bg-[#041221]/80 p-3 rounded-xl border border-white/10 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-white">{al.studentName}</strong>
                        <span className="text-red-300 font-mono font-bold">{al.attendancePercentage}%</span>
                      </div>
                      <div className="text-[11px] text-slate-400">{al.courseTitle} • {new Date(al.createdAt).toLocaleDateString()}</div>
                      <p className="text-slate-300">{al.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(() => {
              const filteredTeacherLedger = attendanceLedgerDateOnly
                ? attendanceLedger.filter((a) => a.date === attendanceDate)
                : attendanceLedger;
              return (
                <div className="bg-[#071c30]/85 rounded-2xl border border-white/15 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Student Attendance Ledger {attendanceLedgerDateOnly ? `for ${attendanceDate}` : '(All Dates)'} ({filteredTeacherLedger.length})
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
                  {filteredTeacherLedger.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      {attendanceLedgerDateOnly
                        ? `No attendance marks recorded for ${attendanceDate}.`
                        : 'No student attendance marks recorded yet.'}
                    </div>
                  ) : (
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
                          {filteredTeacherLedger.slice(0, 40).map((a) => (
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
                  )}
                </div>
              );
            })()}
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
                      {hyphenateCode(log.approvalStatus)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 break-words">{log.taskDescription}</p>
                  {log.gitCommitOrPrLink && (
                    <div className="text-[11px] font-mono text-sky-300 flex items-start gap-1.5 min-w-0 max-w-full">
                      <GitCommit className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="break-all min-w-0">{log.gitCommitOrPrLink}</span>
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

        {/* TAB 5: EXAM SCHEDULING */}
        {activeTab === 'exams' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveExam} className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 space-y-3.5 text-xs shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#C68A2B]" />
                  {editingExamId ? 'Update Exam Schedule' : 'Schedule Course Exam'}
                </h2>
                {editingExamId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExamId(null);
                      setExamForm({
                        courseId: assignedCourses[0]?.id ? String(assignedCourses[0].id) : '',
                        title: '',
                        examType: 'Assessment',
                        examDate: '',
                        startTime: '10:00',
                        durationMinutes: 60,
                        maxMarks: 100,
                        venueOrLink: 'Online Proctored Portal',
                        instructions: '',
                        status: 'SCHEDULED'
                      });
                    }}
                    className="text-slate-400 hover:text-white"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Course Track *</label>
                <select
                  required
                  value={examForm.courseId || assignedCourses[0]?.id || ''}
                  onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                >
                  {assignedCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Exam Title *</label>
                <input
                  type="text"
                  required
                  value={examForm.title}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                  placeholder="e.g., Module 3 Practical Evaluation"
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Exam Type</label>
                  <select
                    value={examForm.examType}
                    onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  >
                    <option value="Assessment">Assessment</option>
                    <option value="Midterm">Midterm</option>
                    <option value="Practical">Practical Lab</option>
                    <option value="Viva">Technical Viva</option>
                    <option value="Final">Final Capstone Exam</option>
                    <option value="Quiz">Module Quiz</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Exam Date *</label>
                  <input
                    type="date"
                    required
                    value={examForm.examDate}
                    onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={examForm.startTime}
                    onChange={(e) => setExamForm({ ...examForm, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    min={10}
                    value={examForm.durationMinutes}
                    onChange={(e) => setExamForm({ ...examForm, durationMinutes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Max Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={examForm.maxMarks}
                    onChange={(e) => setExamForm({ ...examForm, maxMarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Venue / Assessment Link</label>
                <input
                  type="text"
                  value={examForm.venueOrLink}
                  onChange={(e) => setExamForm({ ...examForm, venueOrLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>

              {editingExamId && (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Status</label>
                  <select
                    value={examForm.status}
                    onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  >
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-300 mb-1">Instructions</label>
                <textarea
                  rows={2}
                  value={examForm.instructions}
                  onChange={(e) => setExamForm({ ...examForm, instructions: e.target.value })}
                  placeholder="Syllabus scope, submission rules, or proctoring notes..."
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Syllabus Document (Optional, Sanitized)
                </label>
                {editingExamId && editingExamSyllabusName && !removeExamSyllabus && !examSyllabusFile && (
                  <div className="mb-2 px-3 py-2 rounded-lg bg-[#041221] border border-white/10 text-[11px] text-slate-200 flex items-center justify-between gap-2">
                    <span className="truncate">
                      Current: <strong>{editingExamSyllabusName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setRemoveExamSyllabus(true)}
                      className="text-red-300 hover:underline font-semibold shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {removeExamSyllabus && !examSyllabusFile && (
                  <div className="mb-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 flex items-center justify-between gap-2">
                    <span>Existing syllabus will be removed on save.</span>
                    <button
                      type="button"
                      onClick={() => setRemoveExamSyllabus(false)}
                      className="text-[#e0a648] hover:underline font-semibold shrink-0"
                    >
                      Undo
                    </button>
                  </div>
                )}
                <input
                  key={examSyllabusInputKey}
                  type="file"
                  accept=".pdf,.doc,.docx,.dotx,.odt,.rtf,.pages,.ppt,.pptx,.pps,.ppsx,.potx,.odp,.key,.xls,.xlsx,.ods,.numbers,.csv,.tsv,.txt,.md,.json,.xml,.yaml,.yml,.sql,.epub,.zip,.png,.jpg,.jpeg,.webp,.gif"
                  onChange={(e) => handleExamSyllabusChange(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-xs text-slate-200 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:bg-[#C68A2B] file:text-slate-950 file:font-bold"
                />
                {examSyllabusFile && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate font-semibold">{examSyllabusFile.name}</span>
                    <span className="shrink-0 font-mono text-slate-300">{formatBytesLabel(examSyllabusFile.size)}</span>
                  </div>
                )}
                <p className="mt-1 text-[10px] text-slate-400 leading-relaxed">
                  Accepts sanitized documents of any safe format (.pdf, .docx, .pptx, .xlsx, .csv, .txt, .md, .zip, images). Executables, scripts, HTML/SVG &amp; macros are blocked (max 25 MB).
                </p>
              </div>

              <button
                type="submit"
                disabled={savingExam || assignedCourses.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Calendar className="w-4 h-4" />
                {savingExam ? 'Saving...' : editingExamId ? 'Update Exam Schedule' : 'Schedule Exam'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {scheduledExams.length === 0 ? (
                <div className="bg-[#071c30]/75 p-10 text-center rounded-2xl border border-white/15 text-xs text-slate-400">
                  No exams scheduled for your assigned courses yet.
                </div>
              ) : (
                scheduledExams.map((ex) => (
                  <div key={ex.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 space-y-2.5 text-xs shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/30 mr-2">
                          {ex.examType}
                        </span>
                        <span className="font-bold text-white text-sm">{ex.title}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ex.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300'
                          : ex.status === 'CANCELLED' ? 'bg-red-500/20 text-red-300'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}>
                        {ex.status}
                      </span>
                    </div>
                    <div className="text-slate-300">
                      {ex.courseTitle} • <strong>{ex.examDate}</strong> at {ex.startTime} ({ex.durationMinutes} mins, {ex.maxMarks} marks)
                    </div>
                    <div className="text-slate-400">Venue/Link: {ex.venueOrLink}</div>
                    {ex.instructions && <p className="text-slate-300 bg-[#041221]/70 p-2.5 rounded-lg border border-white/10">{ex.instructions}</p>}
                    {ex.syllabusFileName && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#041221]/70 px-3 py-2 rounded-lg border border-white/10">
                        <span className="text-slate-200 truncate min-w-0">
                          Syllabus: <strong>{ex.syllabusOriginalFileName || ex.syllabusFileName}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadExamSyllabus(ex)}
                          disabled={downloadingExamId === ex.id}
                          className="px-2.5 py-1 rounded-md bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-[11px] inline-flex items-center gap-1 shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          {downloadingExamId === ex.id ? 'Downloading...' : 'Download Syllabus'}
                        </button>
                      </div>
                    )}
                    <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExamId(ex.id);
                          setExamSyllabusFile(null);
                          setExamSyllabusInputKey((k) => k + 1);
                          setEditingExamSyllabusName(ex.syllabusOriginalFileName || ex.syllabusFileName || '');
                          setRemoveExamSyllabus(false);
                          setExamForm({
                            courseId: String(ex.courseId),
                            title: ex.title || '',
                            examType: ex.examType || 'Assessment',
                            examDate: ex.examDate || '',
                            startTime: ex.startTime || '10:00',
                            durationMinutes: ex.durationMinutes || 60,
                            maxMarks: ex.maxMarks || 100,
                            venueOrLink: ex.venueOrLink || '',
                            instructions: ex.instructions || '',
                            status: ex.status || 'SCHEDULED'
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-slate-100 font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#e0a648]" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExam(ex.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 6: DOCUMENT & NOTE SHARING */}
        {activeTab === 'notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveNote} className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 space-y-3.5 text-xs shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C68A2B]" />
                  {editingNoteId ? 'Update Shared Note' : 'Share Notes & Documents'}
                </h2>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setNoteMode('TEXT')}
                    className={`px-2 py-1 rounded ${noteMode === 'TEXT' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}
                  >
                    Note / Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteMode('FILE')}
                    className={`px-2 py-1 rounded ${noteMode === 'FILE' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}
                  >
                    Upload File
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Course Track *</label>
                <select
                  required
                  value={noteForm.courseId || assignedCourses[0]?.id || ''}
                  onChange={(e) => setNoteForm({ ...noteForm, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                >
                  {assignedCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={noteForm.title}
                    onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                    placeholder="e.g., Week 2 REST API Guide"
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Category</label>
                  <select
                    value={noteForm.category}
                    onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  >
                    <option value="Lecture Notes">Lecture Notes</option>
                    <option value="Syllabus">Syllabus</option>
                    <option value="Assignment">Assignment</option>
                    <option value="Lab Manual">Lab Manual</option>
                    <option value="Reference Doc">Reference Doc</option>
                    <option value="PPT">PPT</option>
                  </select>
                </div>
              </div>

              {noteMode === 'FILE' ? (
                <div className="space-y-2">
                  <label className="block font-bold text-slate-300">
                    Document File (PPT, Word, PDF, Excel, Images &amp; Other Formats) {editingNoteId ? '(Optional replacement)' : '*'}
                  </label>
                  {editingNoteId && editingNoteFileName && (
                    <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-lg px-2.5 py-1.5">
                      Current File: <strong>{editingNoteFileName}</strong>
                    </div>
                  )}
                  <div className="p-3 rounded-xl bg-[#041221] border border-dashed border-white/25 space-y-2">
                    <input
                      key={noteFileInputKey}
                      type="file"
                      required={!editingNoteId}
                      onChange={(e) => handleNoteFileChange(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-200 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#C68A2B] file:text-slate-950 file:font-bold hover:file:bg-[#d89935] cursor-pointer"
                    />
                    {noteFile && (
                      <div className="text-[11px] text-emerald-300 flex items-center justify-between gap-2">
                        <span className="truncate font-semibold">{noteFile.name}</span>
                        <span className="shrink-0 font-mono text-slate-300">{formatBytesLabel(noteFile.size)}</span>
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400">
                      Syllabus, Notes &amp; Documents: accepts any safe format (.pdf, .ppt, .pptx, .doc, .docx, .xls, .xlsx, .csv, .txt, .md, .zip, images, code). Executables, scripts, HTML/SVG &amp; macros are blocked (max 25 MB).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {editingNoteId && editingNoteFileName && (
                    <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-lg px-2.5 py-1.5">
                      Attached Document: <strong>{editingNoteFileName}</strong>
                    </div>
                  )}
                  <label className="block font-bold text-slate-300 mb-1">External Reference URL (Optional)</label>
                  <input
                    type="url"
                    value={noteForm.resourceUrl}
                    onChange={(e) => setNoteForm({ ...noteForm, resourceUrl: e.target.value })}
                    placeholder="https://docs.example.com/..."
                    className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Summary / Notes Content {noteMode === 'TEXT' && !noteForm.resourceUrl && !editingNoteFileName ? '*' : ''}
                </label>
                <textarea
                  rows={4}
                  required={noteMode === 'TEXT' && !noteForm.resourceUrl && !editingNoteFileName}
                  value={noteForm.content}
                  onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                  placeholder="Key takeaways, assignment prompts, or study instructions..."
                  className="w-full px-3 py-2 rounded-lg bg-[#041221] border border-white/15 text-white"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingNote || assignedCourses.length === 0}
                  title={assignedCourses.length === 0 ? 'No courses assigned to your faculty profile yet' : ''}
                  className="flex-1 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {savingNote ? (noteUploadProgress > 0 ? `Uploading ${noteUploadProgress}%...` : 'Sharing...') : editingNoteId ? 'Update Note' : 'Share with Students'}
                </button>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(null);
                      setEditingNoteFileName('');
                      setNoteFile(null);
                      setNoteFileInputKey((k) => k + 1);
                      setNoteForm({
                        courseId: assignedCourses[0]?.id ? String(assignedCourses[0].id) : '',
                        title: '',
                        category: 'Lecture Notes',
                        resourceUrl: '',
                        content: ''
                      });
                    }}
                    className="px-3 py-2 rounded-xl border border-white/15 text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {sharedNotes.length === 0 ? (
                <div className="bg-[#071c30]/75 p-10 text-center rounded-2xl border border-white/15 text-xs text-slate-400">
                  No documents or lecture notes shared yet.
                </div>
              ) : (
                sharedNotes.map((n) => (
                  <div key={n.id} className="bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 p-5 space-y-2.5 text-xs shadow-lg overflow-hidden min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 mr-2">
                          {n.category === 'Slide Deck' || n.category === 'Sliding Deck' ? 'PPT' : n.category}
                        </span>
                        <span className="font-bold text-white text-sm break-words">{n.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 break-words">
                        {n.courseTitle}
                        {n.fileSizeBytes > 0 ? ` • ${formatBytesLabel(n.fileSizeBytes)}` : ''}
                      </span>
                    </div>
                    {n.content && <p className="text-slate-300 whitespace-pre-line break-words">{n.content}</p>}
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10 min-w-0">
                      {n.fileName && (
                        <button
                          type="button"
                          disabled={downloadingNoteId === n.id}
                          onClick={() => handleDownloadNote(n)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-400/30 text-emerald-300 font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-600/30 disabled:opacity-50 max-w-full min-w-0"
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{downloadingNoteId === n.id ? 'Downloading...' : (n.originalFileName || 'Download File')}</span>
                        </button>
                      )}
                      {n.resourceUrl && (
                        <a
                          href={n.resourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#0d2740] border border-white/15 text-[#e0a648] font-semibold inline-flex items-center gap-1.5"
                        >
                          <LinkIcon className="w-3.5 h-3.5" /> Open Resource
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(n.id);
                          setEditingNoteFileName(n.originalFileName || n.fileName || '');
                          setNoteMode(n.fileName ? 'FILE' : 'TEXT');
                          setNoteFile(null);
                          setNoteFileInputKey((k) => k + 1);
                          setNoteForm({
                            courseId: String(n.courseId),
                            title: n.title || '',
                            category:
                              n.category === 'Slide Deck' || n.category === 'Sliding Deck'
                                ? 'PPT'
                                : (n.category || 'Lecture Notes'),
                            resourceUrl: n.resourceUrl || '',
                            content: n.content || ''
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0d2740] hover:bg-[#143757] border border-white/15 text-slate-100 font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#e0a648]" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(n.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* EDIT ASSIGNED COURSE MODAL */}
      {editingCourse && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain">
          <div className="modal-panel-fullscreen modal-scroll-body bg-[#071c30] border-0 sm:border sm:border-white/20 sm:rounded-2xl sm:max-w-lg w-full p-4 sm:p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2.5">
              <h3 className="text-base font-bold text-white">Manage Course: {editingCourse.curriculumCode}</h3>
              <button type="button" onClick={() => setEditingCourse(null)} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1">
                <X className="w-3.5 h-3.5" /> Close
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
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain">
          <div className="modal-panel-fullscreen modal-scroll-body bg-[#071c30] border-0 sm:border sm:border-white/20 sm:rounded-2xl sm:max-w-4xl w-full p-4 sm:p-5 space-y-4 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-2.5">
              <div>
                <h3 className="text-base font-bold text-white">Course Video Manager: {videoCourse.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setVideoCourse(null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>

            {statusMessage && (
              <div className="bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="bg-red-500/15 border border-red-400/35 text-red-200 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleSaveVideo} className="lg:col-span-5 space-y-3 text-xs bg-[#041221]/80 p-4 rounded-xl border border-white/10">
                <div className="flex items-center justify-between">
                  <strong className="text-white uppercase tracking-wider">{editingVideoId ? 'Update Video' : 'Add Lecture Video'}</strong>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => { setVideoUploadMode('URL'); setVideoFile(null); }} className={`px-2 py-1 rounded ${videoUploadMode === 'URL' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}>
                      <LinkIcon className="w-3 h-3 inline mr-1" />URL
                    </button>
                    <button type="button" onClick={() => setVideoUploadMode('FILE')} className={`px-2 py-1 rounded ${videoUploadMode === 'FILE' ? 'bg-[#C68A2B] text-slate-950 font-bold' : 'text-slate-300'}`}>
                      <Upload className="w-3 h-3 inline mr-1" />Upload
                    </button>
                  </div>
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

                {editingVideoId ? (
                  videoUploadMode === 'FILE' || editingVideoSourceType !== 'EXTERNAL_URL' ? (
                    <div className="space-y-2">
                      <div className="px-3 py-2 rounded-lg bg-[#071c30] border border-white/10 text-[11px] text-slate-400">
                        Uploaded lecture file: update metadata or optionally replace the video file below.
                      </div>
                      <div>
                        <label className="block font-bold text-slate-300 mb-1">Replace Video File (Optional, .mp4/.webm/.mov)</label>
                        <input
                          key={videoFileInputKey}
                          type="file"
                          accept="video/*"
                          onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                          className="w-full text-xs text-slate-300"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">Video URL (YouTube / MP4) *</label>
                      <input
                        type="url"
                        required
                        value={videoForm.videoUrl}
                        onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                      />
                    </div>
                  )
                ) : videoUploadMode === 'URL' ? (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Video URL (YouTube / MP4) *</label>
                    <input
                      type="url"
                      required
                      value={videoForm.videoUrl}
                      onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Video File (.mp4/.webm/.mov) *</label>
                    <input
                      key={videoFileInputKey}
                      type="file"
                      accept="video/*"
                      required
                      onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-300"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                  <button type="submit" disabled={savingVideo} className="flex-1 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
                    <Plus className="w-3.5 h-3.5" />
                    {savingVideo ? (videoUploadProgress > 0 ? `Uploading ${videoUploadProgress}%...` : 'Saving...') : editingVideoId ? 'Update Video' : 'Add Video'}
                  </button>
                  {editingVideoId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVideoId(null);
                        setEditingVideoSourceType('EXTERNAL_URL');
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

      {/* STUDENT PROFILE & PROGRESS CONTROL MODAL */}
      {studentProfileData && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-4 overscroll-contain">
          <div className="modal-panel-fullscreen modal-scroll-body bg-[#071c30] border-0 sm:border sm:border-white/20 sm:rounded-2xl sm:max-w-2xl w-full p-4 sm:p-5 space-y-4 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">{studentProfileData.profile?.name}</h3>
                <p className="text-xs text-slate-400">{studentProfileData.profile?.email} • {studentProfileData.profile?.organizationOrCollege || 'Student Member'}</p>
              </div>
              <button
                type="button"
                onClick={() => setStudentProfileData(null)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <X className="w-4 h-4" /> Close Profile
              </button>
            </div>

            {statusMessage && (
              <div className="bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-xs">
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

            <form onSubmit={handleSaveStudentProfile} className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-3 text-xs">
              <div className="font-bold text-[#e0a648] uppercase tracking-wider">Edit Student Details</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={studentProfileForm.name}
                    onChange={(e) => setStudentProfileForm({ ...studentProfileForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={studentProfileForm.phone}
                    onChange={(e) => setStudentProfileForm({ ...studentProfileForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">College / Organization</label>
                  <input
                    type="text"
                    value={studentProfileForm.organizationOrCollege}
                    onChange={(e) => setStudentProfileForm({ ...studentProfileForm, organizationOrCollege: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Enrollment / USN</label>
                  <input
                    type="text"
                    value={studentProfileForm.enrollmentNumber}
                    onChange={(e) => setStudentProfileForm({ ...studentProfileForm, enrollmentNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Faculty Mentor Notes</label>
                <textarea
                  rows={2}
                  value={studentProfileForm.mentorNotes}
                  onChange={(e) => setStudentProfileForm({ ...studentProfileForm, mentorNotes: e.target.value })}
                  placeholder="Performance observations, strengths, or action items..."
                  className="w-full px-3 py-2 rounded-lg bg-[#071c30] border border-white/15 text-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingStudentProfile}
                  className="px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingStudentProfile ? 'Saving...' : 'Save Student Profile'}
                </button>
              </div>
            </form>

            <div className="space-y-3 text-xs">
              <div className="font-bold text-slate-300 uppercase">Enrolled Courses &amp; Direct Progress Control</div>
              {(studentProfileData.enrollments || []).map((e) => (
                <div key={e.id} className="bg-[#041221]/80 p-4 rounded-xl border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">{e.internship?.title}</div>
                      <div className="text-slate-400">{e.modulesCompleted}/{e.totalModules} modules ({e.progressPercent}%) • Attendance: {e.attendancePercentage ?? 100}%</div>
                    </div>
                    <select
                      disabled={savingProgressId === e.id}
                      value={e.status}
                      onChange={(ev) => handleUpdateEnrollmentStatus(e, ev.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#071c30] border border-white/15 text-emerald-300 font-bold text-[11px]"
                    >
                      <option value="ENROLLED">ENROLLED</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                  {(e.internship?.modules || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                      {(e.internship?.modules || []).map((mod) => {
                        const completed = (e.completedModuleIds || []).includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            disabled={savingProgressId === e.id}
                            onClick={() => handleToggleStudentModule(e, mod.id)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                              completed
                                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {completed ? '✓ ' : ''}{mod.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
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

export default TeacherDashboardPage;
