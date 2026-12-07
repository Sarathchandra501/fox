package com.digifoxneo.portal.dto;

import java.util.List;

public class EvaluatorAuditDTO {
    private long totalRegisteredStudents;
    private long activeInternshipsCount;
    private long totalCompletedInternships;
    private double overallCompletionRate;
    private long verifiedCertificatesIssued;
    private long totalInstitutionalMous;
    private long pendingGrievances;
    private List<StudentAuditRecord> recentAudits;

    public static class StudentAuditRecord {
        private Long enrollmentId;
        private String studentName;
        private String college;
        private String internshipTitle;
        private String status;
        private int logsApprovedCount;
        private double totalHoursLogged;
        private double attendancePercentage;

        public StudentAuditRecord() {
        }

        public Long getEnrollmentId() {
            return enrollmentId;
        }

        public void setEnrollmentId(Long enrollmentId) {
            this.enrollmentId = enrollmentId;
        }

        public String getStudentName() {
            return studentName;
        }

        public void setStudentName(String studentName) {
            this.studentName = studentName;
        }

        public String getCollege() {
            return college;
        }

        public void setCollege(String college) {
            this.college = college;
        }

        public String getInternshipTitle() {
            return internshipTitle;
        }

        public void setInternshipTitle(String internshipTitle) {
            this.internshipTitle = internshipTitle;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public int getLogsApprovedCount() {
            return logsApprovedCount;
        }

        public void setLogsApprovedCount(int logsApprovedCount) {
            this.logsApprovedCount = logsApprovedCount;
        }

        public double getTotalHoursLogged() {
            return totalHoursLogged;
        }

        public void setTotalHoursLogged(double totalHoursLogged) {
            this.totalHoursLogged = totalHoursLogged;
        }

        public double getAttendancePercentage() {
            return attendancePercentage;
        }

        public void setAttendancePercentage(double attendancePercentage) {
            this.attendancePercentage = attendancePercentage;
        }
    }

    public EvaluatorAuditDTO() {
    }

    // Getters and Setters
    public long getTotalRegisteredStudents() {
        return totalRegisteredStudents;
    }

    public void setTotalRegisteredStudents(long totalRegisteredStudents) {
        this.totalRegisteredStudents = totalRegisteredStudents;
    }

    public long getActiveInternshipsCount() {
        return activeInternshipsCount;
    }

    public void setActiveInternshipsCount(long activeInternshipsCount) {
        this.activeInternshipsCount = activeInternshipsCount;
    }

    public long getTotalCompletedInternships() {
        return totalCompletedInternships;
    }

    public void setTotalCompletedInternships(long totalCompletedInternships) {
        this.totalCompletedInternships = totalCompletedInternships;
    }

    public double getOverallCompletionRate() {
        return overallCompletionRate;
    }

    public void setOverallCompletionRate(double overallCompletionRate) {
        this.overallCompletionRate = overallCompletionRate;
    }

    public long getVerifiedCertificatesIssued() {
        return verifiedCertificatesIssued;
    }

    public void setVerifiedCertificatesIssued(long verifiedCertificatesIssued) {
        this.verifiedCertificatesIssued = verifiedCertificatesIssued;
    }

    public long getTotalInstitutionalMous() {
        return totalInstitutionalMous;
    }

    public void setTotalInstitutionalMous(long totalInstitutionalMous) {
        this.totalInstitutionalMous = totalInstitutionalMous;
    }

    public long getPendingGrievances() {
        return pendingGrievances;
    }

    public void setPendingGrievances(long pendingGrievances) {
        this.pendingGrievances = pendingGrievances;
    }

    public List<StudentAuditRecord> getRecentAudits() {
        return recentAudits;
    }

    public void setRecentAudits(List<StudentAuditRecord> recentAudits) {
        this.recentAudits = recentAudits;
    }
}

