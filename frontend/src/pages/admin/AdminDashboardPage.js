import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  CheckCircle,
  AlertCircle,
  UserPlus,
  ShieldCheck,
  BookOpen,
  GitBranch,
  Edit3,
  Trash2,
  School,
  Award
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import RoleProfileBanner from '../../components/common/RoleProfileBanner';

const SERVICE_PRACTICES = [
  { id: 'web-software-dev', title: 'Website & Software Development' },
  { id: 'digital-marketing', title: 'Digital Marketing & Growth Campaigns' },
  { id: 'seo-visibility', title: 'SEO & Online Visibility Engineering' },
  { id: 'social-media', title: 'Social Media Management & Reputation' },
  { id: 'branding-identity', title: 'Branding & Graphic Design' },
  { id: 'automation-integration', title: 'Automation & Enterprise Integration' }
];

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('logs');
  const [pendingLogs, setPendingLogs] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [courses, setCourses] = useState([]);
  const [mous, setMous] = useState([]);
  const [certificates, setCertificates] = useState([]);

  const [resolutionText, setResolutionText] = useState({});
  const [resolutionStatus, setResolutionStatus] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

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

  // User Provisioning State
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ROLE_EVALUATOR',
    organizationOrCollege: '',
    enrollmentNumber: ''
  });

  useEffect(() => {
    Promise.allSettled([
      api.get('/admin/logs/pending'),
      api.get('/grievances/admin/all'),
      api.get('/admin/enrollments'),
      api.get('/admin/users'),
      api.get('/admin/internships'),
      api.get('/admin/mous'),
      api.get('/admin/certificates')
    ]).then(([logsRes, grievRes, enrRes, usersRes, coursesRes, mousRes, certsRes]) => {
      if (logsRes.status === 'fulfilled') setPendingLogs(logsRes.value.data.data || []);
      if (grievRes.status === 'fulfilled') setGrievances(grievRes.value.data.data || []);
      if (enrRes.status === 'fulfilled') {
        const list = enrRes.value.data.data || [];
        setEnrollments(list);
        if (list.length > 0) setEnrollmentIdToCertify(String(list[0].id));
      }
      if (usersRes.status === 'fulfilled') setUsersList(usersRes.value.data.data || []);
      if (coursesRes.status === 'fulfilled') setCourses(coursesRes.value.data.data || []);
      if (mousRes.status === 'fulfilled') setMous(mousRes.value.data.data || []);
      if (certsRes.status === 'fulfilled') setCertificates(certsRes.value.data.data || []);
    });
  }, []);

  // LOGS CRUD
  const handleApproveLog = async (id) => {
    setErrorMessage('');
    try {
      await api.patch(`/admin/logs/${id}/approve`, {});
      setPendingLogs(pendingLogs.filter((log) => log.id !== id));
      setStatusMessage(`Work log #${id} approved and hours credited to student ledger.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to approve work log #${id}.`);
    }
  };

  const handleRejectLog = async (id) => {
    setErrorMessage('');
    try {
      await api.patch(`/admin/logs/${id}/reject`, {});
      setPendingLogs(pendingLogs.filter((log) => log.id !== id));
      setStatusMessage(`Work log #${id} flagged for student revision.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to flag work log #${id}.`);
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
      isActive: c.isActive !== false
    });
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

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    const linkedSvc = SERVICE_PRACTICES.find((s) => s.id === courseForm.linkedServiceId);
    const payload = {
      ...courseForm,
      linkedServiceTitle: linkedSvc?.title || 'Enterprise Engineering'
    };
    try {
      if (editingCourseId) {
        const res = await api.put(`/admin/internships/${editingCourseId}`, payload);
        setCourses(courses.map((c) => (c.id === editingCourseId ? res.data.data : c)));
        setStatusMessage(`Course "${res.data.data.title}" & interconnections updated.`);
      } else {
        const res = await api.post('/admin/internships', payload);
        setCourses([...courses, res.data.data]);
        setStatusMessage(`New course "${res.data.data.title}" created.`);
      }
      resetCourseForm();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save course details.');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      await api.delete(`/admin/internships/${courseId}`);
      setCourses(courses.filter((c) => c.id !== courseId));
      setStatusMessage(`Course #${courseId} deleted.`);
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
      setCertificates([cert, ...certificates]);
      setStatusMessage(`Tamper-proof verifiable certificate ${cert.certificateId} generated and published!`);
      setProjectTitle('');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to issue certificate. Ensure the student enrollment ID exists.');
    }
  };

  const handleToggleRevokeCert = async (certIdNum) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.patch(`/admin/certificates/${certIdNum}/revoke`, {});
      const updated = res.data.data;
      setCertificates(certificates.map((c) => (c.id === certIdNum ? updated : c)));
      setStatusMessage(res.data.message);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to toggle certificate verification status.');
    }
  };

  // MOUS CRUD
  const handleSaveMou = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      if (editingMouId) {
        const res = await api.put(`/admin/mous/${editingMouId}`, mouForm);
        setMous(mous.map((m) => (m.id === editingMouId ? res.data.data : m)));
        setStatusMessage(`Institutional MOU updated for ${res.data.data.collegeName}.`);
      } else {
        const res = await api.post('/admin/mous', mouForm);
        setMous([res.data.data, ...mous]);
        setStatusMessage(`Institutional MOU created for ${res.data.data.collegeName}.`);
      }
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
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to save MOU.');
    }
  };

  const handleDeleteMou = async (mouId) => {
    setErrorMessage('');
    try {
      await api.delete(`/admin/mous/${mouId}`);
      setMous(mous.filter((m) => m.id !== mouId));
      setStatusMessage(`Institutional MOU #${mouId} removed.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to remove MOU.');
    }
  };

  // GRIEVANCES
  const handleResolveGrievance = async (ticketId) => {
    setErrorMessage('');
    const responseNote = resolutionText[ticketId] || 'Reviewed and updated by Grievance Officer.';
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
    } catch (err) {
      setErrorMessage(err.response?.data?.message || `Failed to update ticket #${ticketId}.`);
    }
  };

  // USERS & ROLE ACCESS CRUD
  const handleProvisionUser = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await api.post('/admin/users', newUserForm);
      const createdUser = res.data.data;
      setUsersList([...usersList, createdUser]);
      setStatusMessage(`Authorized ${createdUser.role} account created for ${createdUser.email}.`);
      setNewUserForm({
        name: '',
        email: '',
        password: '',
        role: 'ROLE_EVALUATOR',
        organizationOrCollege: '',
        enrollmentNumber: ''
      });
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to provision account. Check inputs.');
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    setErrorMessage('');
    const nextStatus = targetUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await api.patch(`/admin/users/${targetUser.id}/status`, { status: nextStatus });
      setUsersList(usersList.map((u) => (u.id === targetUser.id ? res.data.data : u)));
      setStatusMessage(`Account ${targetUser.email} updated to ${nextStatus}.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to update user status.');
    }
  };

  const handleRoleChange = async (targetUser, nextRole) => {
    setErrorMessage('');
    try {
      const res = await api.patch(`/admin/users/${targetUser.id}/role`, { role: nextRole });
      setUsersList(usersList.map((u) => (u.id === targetUser.id ? res.data.data : u)));
      setStatusMessage(`User ${targetUser.email} reassigned to ${nextRole}.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to change user role.');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    setErrorMessage('');
    try {
      await api.delete(`/admin/users/${targetUser.id}`);
      setUsersList(usersList.filter((u) => u.id !== targetUser.id));
      setStatusMessage(`Account ${targetUser.email} removed.`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to delete account.');
    }
  };

  return (
    <div className="min-h-screen bg-transparent py-10 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Header */}
        <div className="bg-[#071c30]/85 backdrop-blur-xl text-white rounded-2xl p-6 sm:p-8 shadow-xl flex items-center justify-between border border-white/[0.08]">
          <div>
            <div className="text-xs uppercase font-bold tracking-widest text-[#e0a648] mb-1">
              DIGIFOX Corporate Administration • ROLE_ADMIN Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading">
              Executive Governance, Courses & RBAC Console
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Full CRUD control over Courses & Interconnections, Daily Logs, SHA-256 Certificates, College MOUs, Grievances & User Roles
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-slate-200">
            <Briefcase className="w-4 h-4 text-[#C68A2B]" /> Role: Executive Admin
          </div>
        </div>

        {/* Role Identity, Responsibilities & Authorization Panel */}
        <RoleProfileBanner
          user={user}
          roleCode="ROLE_ADMIN"
          roleTitle="Corporate Executive & Technical Admin"
          department="Corporate Operations, Mentorship & Governance"
          responsibilities={[
            'Create, configure, interconnect, and retire technical courses and modular pathways',
            'Approve or request revisions on intern daily work logs and Git commit proofs',
            'Issue, audit, or revoke SHA-256 cryptographic completion certificates',
            'Execute institutional College MOUs, resolve grievance tickets, and provision role accounts'
          ]}
          permissions={[
            'COURSES_FULL_CRUD',
            'INTERCONNECTIONS_MANAGE',
            'LOGS_APPROVE_REJECT',
            'CERTIFICATES_ISSUE_REVOKE',
            'MOUS_FULL_CRUD',
            'GRIEVANCES_RESOLVE',
            'USERS_ROLE_PROVISIONING'
          ]}
        />

        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/15 gap-4 sm:gap-6 overflow-x-auto whitespace-nowrap">
          {[
            { id: 'logs', label: `Daily Logs (${pendingLogs.length})` },
            { id: 'courses', label: `Courses & Interconnections (${courses.length})` },
            { id: 'certificates', label: `Certificates (${certificates.length})` },
            { id: 'mous', label: `College MOUs (${mous.length})` },
            { id: 'grievances', label: `Grievances (${grievances.length})` },
            { id: 'users', label: `Users & Roles (${usersList.length})` }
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
                  layoutId="admin-tab-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#C68A2B]"
                />
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: DAILY LOGS REVIEW */}
        {activeTab === 'logs' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-white">Pending Student Technical Logs</h2>
            {pendingLogs.length === 0 ? (
              <div className="bg-[#071c30]/75 backdrop-blur-xl p-12 text-center rounded-2xl border border-white/15 text-slate-300 text-xs">
                All daily intern work logs have been reviewed and approved.
              </div>
            ) : (
              <div className="space-y-4">
                {pendingLogs.map((log) => {
                  const studentName = log.studentName || log.enrollment?.user?.name || 'Student Intern';
                  const internshipTitle = log.internship || log.enrollment?.internship?.title || 'Technical Track';
                  const proofUrl = log.gitCommit || log.gitCommitOrPrLink;
                  return (
                    <div key={log.id} className="bg-[#071c30]/75 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-lg space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <strong className="text-sm text-white block">{studentName}</strong>
                          <span className="text-xs text-slate-300">{internshipTitle} • Date: {log.logDate}</span>
                        </div>
                        <div className="font-mono text-xs font-bold text-[#e0a648] bg-white/10 border border-white/15 px-3 py-1 rounded">
                          {log.hoursLogged} Hours Claimed
                        </div>
                      </div>

                      <div className="text-xs space-y-2 text-slate-300">
                        <div>
                          <strong className="text-white block mb-0.5">Task Description:</strong>
                          <p className="bg-[#041221]/75 p-2.5 rounded border border-white/10">{log.taskDescription}</p>
                        </div>
                        {log.learningOutcomes && (
                          <div>
                            <strong className="text-white block mb-0.5">Learning Outcome:</strong>
                            <p className="text-slate-300">{log.learningOutcomes}</p>
                          </div>
                        )}
                        {proofUrl && (
                          <div className="break-all">
                            <strong className="text-white">Proof of Work: </strong>
                            <a href={proofUrl} target="_blank" rel="noreferrer" className="text-[#e0a648] font-mono hover:underline">
                              {proofUrl}
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => handleRejectLog(log.id)}
                          className="px-4 py-2 rounded-lg border border-red-400/35 bg-red-500/10 text-red-200 text-xs font-bold hover:bg-red-500/20 transition"
                        >
                          Request Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveLog(log.id)}
                          className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition shadow"
                        >
                          Approve & Credit Hours
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COURSES & INTERCONNECTIONS FULL CRUD */}
        {activeTab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Course Form */}
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#C68A2B]" />
                  <h2 className="text-base font-bold text-white">
                    {editingCourseId ? `Edit Course #${editingCourseId}` : 'Create Course & Pathways'}
                  </h2>
                </div>
                {editingCourseId && (
                  <button type="button" onClick={resetCourseForm} className="text-xs text-slate-300 hover:text-white hover:underline">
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
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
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
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Duration *</label>
                    <input
                      type="text"
                      required
                      value={courseForm.duration}
                      onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Curriculum Code</label>
                    <input
                      type="text"
                      placeholder="DFX-CSE-INT-2026-05"
                      value={courseForm.curriculumCode}
                      onChange={(e) => setCourseForm({ ...courseForm, curriculumCode: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 font-mono focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Max Cohort Seats</label>
                    <input
                      type="number"
                      min="5"
                      value={courseForm.maxSeats}
                      onChange={(e) => setCourseForm({ ...courseForm, maxSeats: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Course scope and project expectations..."
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Linked Enterprise Practice</label>
                  <select
                    value={courseForm.linkedServiceId}
                    onChange={(e) => setCourseForm({ ...courseForm, linkedServiceId: e.target.value })}
                    className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                  >
                    {SERVICE_PRACTICES.map((s) => (
                      <option className="bg-[#061e33] text-white" key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>

                {/* Course-to-Course Interconnections */}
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
                            active ? 'bg-[#C68A2B] text-slate-950 border-[#C68A2B]' : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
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
                            active ? 'bg-[#1F4E5F] text-white border-[#C68A2B]/60' : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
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
                  Course Active & Open for Student Enrollment
                </label>

                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition shadow"
                >
                  {editingCourseId ? 'Update Course & Interconnections' : 'Publish New Course'}
                </button>
              </form>
            </div>

            {/* Courses Directory */}
            <div className="lg:col-span-7 space-y-4">
              {courses.map((c) => (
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

                    <div className="flex items-center gap-2">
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
                  <div className="text-slate-300">{c.technology} • {c.duration} • Seats: {c.enrolledCount || 0}/{c.maxSeats}</div>

                  <div className="bg-[#041221]/75 p-3 rounded-xl border border-white/10 space-y-1 text-[11px] text-slate-300">
                    <div>
                      <strong className="text-white">Prerequisites:</strong>{' '}
                      {(c.interconnections?.prerequisites || []).map((p) => p.title).join(', ') || 'None (Foundation)'}
                    </div>
                    <div>
                      <strong className="text-white">Next Interconnected Courses:</strong>{' '}
                      {(c.interconnections?.nextTracks || []).map((n) => n.title).join(', ') || 'Terminal Capstone'}
                    </div>
                    {c.interconnections?.linkedService && (
                      <div><strong className="text-white">Linked Enterprise Service:</strong> {c.interconnections.linkedService.title}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CERTIFICATES ISSUANCE & LEDGER GOVERNANCE */}
        {activeTab === 'certificates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-7 rounded-2xl border border-white/15 shadow-xl space-y-5">
              <div>
                <h2 className="text-lg font-bold text-white">Issue Cryptographic Certificate</h2>
                <span className="text-xs text-slate-300">
                  Generates a unique Certificate ID and SHA-256 tamper-proof ledger record
                </span>
              </div>

              <form onSubmit={handleIssueCertificate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">
                    Intern Enrollment *
                  </label>
                  {enrollments.length > 0 ? (
                    <select
                      value={enrollmentIdToCertify}
                      onChange={(e) => setEnrollmentIdToCertify(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      {enrollments.map((enr) => (
                        <option className="bg-[#061e33] text-white" key={enr.id} value={String(enr.id)}>
                          #{enr.id} — {enr.user?.name || 'Student'} ({enr.internship?.title || 'Track'})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Enter Enrollment ID (students must enroll first)"
                      value={enrollmentIdToCertify}
                      onChange={(e) => setEnrollmentIdToCertify(e.target.value)}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">
                    Capstone Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Enterprise Microservices & React Analytics Platform"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase mb-1">
                    Evaluation Grade *
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#C68A2B]"
                  >
                    <option className="bg-[#061e33] text-white" value="Distinction (A+)">Distinction (A+)</option>
                    <option className="bg-[#061e33] text-white" value="First Class (A)">First Class (A)</option>
                    <option className="bg-[#061e33] text-white" value="Second Class (B+)">Second Class (B+)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn-sheen px-6 py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow"
                >
                  Publish Certificate
                </button>
              </form>

              {issuedCert && (
                <div className="bg-[#041221]/75 p-4 rounded-xl border border-emerald-400/35 text-xs space-y-2 mt-4">
                  <div className="text-emerald-300 font-bold">✓ Certificate Successfully Published</div>
                  <div>ID: <strong className="font-mono text-[#e0a648]">{issuedCert.certificateId}</strong></div>
                  <div>SHA-256 Hash: <span className="font-mono text-[10px] break-all text-slate-300">{issuedCert.uniqueHash}</span></div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#C68A2B]" />
                  <h3 className="text-base font-bold text-white">Issued Certificates Ledger ({certificates.length})</h3>
                </div>
              </div>
              {certificates.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  No certificates issued yet. Select an enrollment on the left to publish a SHA-256 certificate.
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {certificates.map((c) => (
                    <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="space-y-1">
                        <div className="font-bold text-white">
                          {c.studentName} • <span className="font-mono text-[#e0a648]">{c.certificateId}</span>
                        </div>
                        <div className="text-slate-300">{c.internshipTitle} • {c.gradeOrEvaluation}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.isRevoked ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {c.isRevoked ? 'REVOKED' : 'VALID'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleRevokeCert(c.id)}
                          className="px-3 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-white font-bold text-[11px]"
                        >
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

        {/* TAB 4: INSTITUTIONAL MOUS CRUD */}
        {activeTab === 'mous' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-6 rounded-2xl border border-white/15 shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <School className="w-5 h-5 text-[#C68A2B]" />
                <h2 className="text-base font-bold text-white">
                  {editingMouId ? `Edit MOU #${editingMouId}` : 'Register Institutional MOU'}
                </h2>
              </div>

              <form onSubmit={handleSaveMou} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="College / University Full Name *"
                  value={mouForm.collegeName}
                  onChange={(e) => setMouForm({ ...mouForm, collegeName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Institution Code"
                    value={mouForm.collegeCode}
                    onChange={(e) => setMouForm({ ...mouForm, collegeCode: e.target.value })}
                    className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 font-mono focus:outline-none focus:border-[#C68A2B]"
                  />
                  <input
                    type="number"
                    placeholder="Active Interns"
                    value={mouForm.activeInternsCount}
                    onChange={(e) => setMouForm({ ...mouForm, activeInternsCount: e.target.value })}
                    className="px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Faculty Coordinator / Dean *"
                  value={mouForm.contactPerson}
                  onChange={(e) => setMouForm({ ...mouForm, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
                <input
                  type="email"
                  placeholder="Coordinator Email"
                  value={mouForm.contactEmail}
                  onChange={(e) => setMouForm({ ...mouForm, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Sign Date</label>
                    <input
                      type="date"
                      value={mouForm.mouSignDate}
                      onChange={(e) => setMouForm({ ...mouForm, mouSignDate: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Valid Until</label>
                    <input
                      type="date"
                      value={mouForm.validUntil}
                      onChange={(e) => setMouForm({ ...mouForm, validUntil: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition"
                >
                  {editingMouId ? 'Update MOU' : 'Publish Institutional MOU'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {mous.length === 0 ? (
                <div className="bg-[#071c30]/75 backdrop-blur-xl p-10 rounded-2xl border border-white/15 text-center text-xs text-slate-400">
                  No college MOUs recorded yet. Add executed partner agreements using the form.
                </div>
              ) : (
                mous.map((m) => (
                  <div key={m.id} className="bg-[#071c30]/75 backdrop-blur-xl p-5 rounded-2xl border border-white/15 shadow-lg flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <strong className="text-sm text-white block">{m.collegeName}</strong>
                      <div className="text-slate-300">{m.contactPerson} • {m.contactEmail}</div>
                      <div className="text-[11px] text-slate-400">Code: {m.collegeCode} • Valid Until: {m.validUntil}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMouId(m.id);
                          setMouForm(m);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 font-bold text-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMou(m.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 font-bold text-red-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: GRIEVANCE REDRESSAL */}
        {activeTab === 'grievances' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Student Grievance Redressal</h2>
            {grievances.length === 0 ? (
              <div className="bg-[#071c30]/75 backdrop-blur-xl p-12 text-center rounded-2xl border border-white/15 text-slate-300 text-xs">
                No student grievance tickets submitted. All student matters and ombudsman pipelines are clear.
              </div>
            ) : (
              grievances.map((g) => (
                <div key={g.id} className="bg-[#081e34] p-6 rounded-2xl border border-white/10 shadow-lg space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#e0a648]">
                        {g.ticketCode || `#${g.id}`}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        g.priority === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-200 border-red-400/40'
                          : g.priority === 'HIGH'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                          : 'bg-slate-700/60 text-slate-200 border-slate-500/40'
                      }`}>
                        {g.priority} ({g.slaHours || 48}h SLA)
                      </span>
                      <span className="text-xs font-bold text-white">{g.studentName}</span>
                      {g.requesterEmail && (
                        <span className="text-[11px] text-slate-400">&bull; {g.requesterEmail}</span>
                      )}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      g.status === 'RESOLVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {g.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div className="flex flex-wrap gap-4">
                      <span><strong className="text-white">Category:</strong> {g.category}</span>
                      <span><strong className="text-white">Assigned Desk:</strong> {g.assignedDesk || 'Academic & Support Desk'}</span>
                    </div>
                    <div><strong className="text-white">Subject:</strong> {g.subject}</div>
                    <p className="text-slate-300 bg-[#041221] p-2.5 rounded border border-white/10">{g.description}</p>
                  </div>
                  {g.status === 'RESOLVED' || g.status === 'REJECTED' ? (
                    <div className="text-xs text-slate-200 bg-[#C68A2B]/15 p-3 rounded-lg border border-[#C68A2B]/35 space-y-1">
                      <strong className="text-[#e0a648] block">Ombudsman Resolution ({g.status}):</strong>
                      <div>{g.adminResponse}</div>
                      {g.requesterEmail && (
                        <div className="text-[11px] text-slate-400">
                          Registered email notified: {g.requesterEmail}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-2 flex flex-col sm:flex-row gap-2">
                      <select
                        value={resolutionStatus[g.id] || 'RESOLVED'}
                        onChange={(e) => setResolutionStatus({ ...resolutionStatus, [g.id]: e.target.value })}
                        className="px-3 py-2 bg-[#041221] border border-white/15 rounded-lg text-xs text-white focus:outline-none focus:border-[#C68A2B]"
                      >
                        <option className="bg-[#061e33]" value="UNDER_REVIEW">UNDER_REVIEW</option>
                        <option className="bg-[#061e33]" value="ACTION_TAKEN">ACTION_TAKEN</option>
                        <option className="bg-[#061e33]" value="RESOLVED">RESOLVED</option>
                        <option className="bg-[#061e33]" value="REJECTED">REJECTED</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Enter resolution notes (emailed to registered address)..."
                        value={resolutionText[g.id] || ''}
                        onChange={(e) => setResolutionText({ ...resolutionText, [g.id]: e.target.value })}
                        className="flex-1 px-3 py-2 bg-[#041221] border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                      />
                      <button
                        type="button"
                        onClick={() => handleResolveGrievance(g.id)}
                        className="btn-sheen px-4 py-2 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold transition shrink-0"
                      >
                        Update &amp; Notify
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 6: USERS & ROLE ACCESS CRUD */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#071c30]/85 backdrop-blur-xl p-6 sm:p-7 rounded-2xl border border-white/15 shadow-xl space-y-5">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <UserPlus className="w-5 h-5 text-[#C68A2B]" />
                <div>
                  <h2 className="text-base font-bold text-white">Provision Authorized Account</h2>
                  <span className="text-[11px] text-slate-300">Create Evaluator, Admin, or Student access</span>
                </div>
              </div>

              <form onSubmit={handleProvisionUser} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Prof. Anita Menon"
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-200 uppercase mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="evaluator@college.edu.in"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Assigned Role *</label>
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                      className="w-full px-3 py-2 border border-white/15 rounded-lg bg-[#041221]/85 text-white focus:outline-none focus:border-[#C68A2B]"
                    >
                      <option className="bg-[#061e33] text-white" value="ROLE_EVALUATOR">ROLE_EVALUATOR (Evaluator)</option>
                      <option className="bg-[#061e33] text-white" value="ROLE_ADMIN">ROLE_ADMIN (Admin)</option>
                      <option className="bg-[#061e33] text-white" value="ROLE_STUDENT">ROLE_STUDENT (Student)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Initial Password *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder="Min 8 characters"
                      value={newUserForm.password}
                      onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Institution / Unit</label>
                    <input
                      type="text"
                      placeholder="University or Dept"
                      value={newUserForm.organizationOrCollege}
                      onChange={(e) => setNewUserForm({ ...newUserForm, organizationOrCollege: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 uppercase mb-1">Staff / Roll ID</label>
                    <input
                      type="text"
                      placeholder="e.g., EVAL-2026-01"
                      value={newUserForm.enrollmentNumber}
                      onChange={(e) => setNewUserForm({ ...newUserForm, enrollmentNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-[#041221]/85 border border-white/15 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-[#C68A2B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-sheen w-full py-2.5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-bold uppercase tracking-wider transition shadow"
                >
                  Authorize & Create Account
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-[#071c30]/85 backdrop-blur-xl rounded-2xl border border-white/15 shadow-xl overflow-hidden">
              <div className="p-5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#C68A2B]" />
                  <h2 className="text-base font-bold text-white">Role Access Directory</h2>
                </div>
                <span className="text-xs text-slate-300">{usersList.length} Accounts</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#041221]/80 text-slate-300 uppercase border-b border-white/10 font-bold">
                    <tr>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role Assignment</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-white/5">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Role for ${u.email}`}
                            disabled={u.id === user?.id}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="px-2 py-1 rounded bg-[#041221] border border-white/15 font-mono text-[10px] font-bold text-slate-200 disabled:opacity-60"
                          >
                            <option className="bg-[#061e33] text-white" value="ROLE_STUDENT">ROLE_STUDENT</option>
                            <option className="bg-[#061e33] text-white" value="ROLE_EVALUATOR">ROLE_EVALUATOR</option>
                            <option className="bg-[#061e33] text-white" value="ROLE_ADMIN">ROLE_ADMIN</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                          }`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={u.id === user?.id}
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition disabled:opacity-40 ${
                                u.status === 'ACTIVE'
                                  ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                                  : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                            </button>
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

      </div>
    </div>
  );
};

export default AdminDashboardPage;
