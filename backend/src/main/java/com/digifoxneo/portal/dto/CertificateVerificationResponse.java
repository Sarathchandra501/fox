package com.digifoxneo.portal.dto;

import java.time.LocalDate;

public class CertificateVerificationResponse {
    private boolean verified;
    private String certificateId;
    private String uniqueHash;
    private String studentName;
    private String collegeOrOrganization;
    private String internshipTitle;
    private String technologyDomain;
    private String duration;
    private LocalDate startDate;
    private LocalDate completionDate;
    private Integer totalHoursCompleted;
    private String gradeOrEvaluation;
    private String projectTitle;
    private LocalDate issueDate;
    private boolean isRevoked;
    private String revocationReason;
    private String authorizedSignatory;
    private String corporatePartnerCin;
    private String aictePartnerId;

    public CertificateVerificationResponse() {
    }

    // Getters and Setters
    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public String getCertificateId() {
        return certificateId;
    }

    public void setCertificateId(String certificateId) {
        this.certificateId = certificateId;
    }

    public String getUniqueHash() {
        return uniqueHash;
    }

    public void setUniqueHash(String uniqueHash) {
        this.uniqueHash = uniqueHash;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getCollegeOrOrganization() {
        return collegeOrOrganization;
    }

    public void setCollegeOrOrganization(String collegeOrOrganization) {
        this.collegeOrOrganization = collegeOrOrganization;
    }

    public String getInternshipTitle() {
        return internshipTitle;
    }

    public void setInternshipTitle(String internshipTitle) {
        this.internshipTitle = internshipTitle;
    }

    public String getTechnologyDomain() {
        return technologyDomain;
    }

    public void setTechnologyDomain(String technologyDomain) {
        this.technologyDomain = technologyDomain;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getCompletionDate() {
        return completionDate;
    }

    public void setCompletionDate(LocalDate completionDate) {
        this.completionDate = completionDate;
    }

    public Integer getTotalHoursCompleted() {
        return totalHoursCompleted;
    }

    public void setTotalHoursCompleted(Integer totalHoursCompleted) {
        this.totalHoursCompleted = totalHoursCompleted;
    }

    public String getGradeOrEvaluation() {
        return gradeOrEvaluation;
    }

    public void setGradeOrEvaluation(String gradeOrEvaluation) {
        this.gradeOrEvaluation = gradeOrEvaluation;
    }

    public String getProjectTitle() {
        return projectTitle;
    }

    public void setProjectTitle(String projectTitle) {
        this.projectTitle = projectTitle;
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }

    public boolean isRevoked() {
        return isRevoked;
    }

    public void setRevoked(boolean revoked) {
        isRevoked = revoked;
    }

    public String getRevocationReason() {
        return revocationReason;
    }

    public void setRevocationReason(String revocationReason) {
        this.revocationReason = revocationReason;
    }

    public String getAuthorizedSignatory() {
        return authorizedSignatory;
    }

    public void setAuthorizedSignatory(String authorizedSignatory) {
        this.authorizedSignatory = authorizedSignatory;
    }

    public String getCorporatePartnerCin() {
        return corporatePartnerCin;
    }

    public void setCorporatePartnerCin(String corporatePartnerCin) {
        this.corporatePartnerCin = corporatePartnerCin;
    }

    public String getAictePartnerId() {
        return aictePartnerId;
    }

    public void setAictePartnerId(String aictePartnerId) {
        this.aictePartnerId = aictePartnerId;
    }
}

