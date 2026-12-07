package com.digifoxneo.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "certificates", indexes = {
    @Index(name = "idx_cert_id", columnList = "certificate_id"),
    @Index(name = "idx_cert_hash", columnList = "unique_hash")
})
public class Certificate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Enrollment is required")
    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "enrollment_id", nullable = false, unique = true)
    private Enrollment enrollment;

    @NotBlank(message = "Certificate ID is required")
    @Column(name = "certificate_id", nullable = false, unique = true, length = 60)
    private String certificateId; // Unique verifiable credential identifier

    @NotBlank(message = "Unique cryptographic hash is required")
    @Column(name = "unique_hash", nullable = false, unique = true, length = 128)
    private String uniqueHash; // SHA-256 tamper-proof hash

    @NotNull(message = "Issue date is required")
    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "grade_or_evaluation", length = 50)
    private String gradeOrEvaluation = "Distinction (A+)";

    @Column(name = "total_hours_completed", nullable = false)
    private Integer totalHoursCompleted = 480;

    @NotBlank(message = "Project title is required")
    @Column(name = "project_title", nullable = false, length = 255)
    private String projectTitle;

    @Column(name = "public_verification_url", length = 500)
    private String publicVerificationUrl;

    @Column(name = "is_revoked", nullable = false)
    private Boolean isRevoked = false;

    @Column(name = "revocation_reason", length = 255)
    private String revocationReason;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.isRevoked == null) {
            this.isRevoked = false;
        }
    }

    public Certificate() {
    }

    public Certificate(Long id, Enrollment enrollment, String certificateId, String uniqueHash, LocalDate issueDate, String projectTitle) {
        this.id = id;
        this.enrollment = enrollment;
        this.certificateId = certificateId;
        this.uniqueHash = uniqueHash;
        this.issueDate = issueDate;
        this.projectTitle = projectTitle;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public void setEnrollment(Enrollment enrollment) {
        this.enrollment = enrollment;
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

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public void setIssueDate(LocalDate issueDate) {
        this.issueDate = issueDate;
    }

    public String getGradeOrEvaluation() {
        return gradeOrEvaluation;
    }

    public void setGradeOrEvaluation(String gradeOrEvaluation) {
        this.gradeOrEvaluation = gradeOrEvaluation;
    }

    public Integer getTotalHoursCompleted() {
        return totalHoursCompleted;
    }

    public void setTotalHoursCompleted(Integer totalHoursCompleted) {
        this.totalHoursCompleted = totalHoursCompleted;
    }

    public String getProjectTitle() {
        return projectTitle;
    }

    public void setProjectTitle(String projectTitle) {
        this.projectTitle = projectTitle;
    }

    public String getPublicVerificationUrl() {
        return publicVerificationUrl;
    }

    public void setPublicVerificationUrl(String publicVerificationUrl) {
        this.publicVerificationUrl = publicVerificationUrl;
    }

    public Boolean getIsRevoked() {
        return isRevoked;
    }

    public void setIsRevoked(Boolean isRevoked) {
        this.isRevoked = isRevoked;
    }

    public String getRevocationReason() {
        return revocationReason;
    }

    public void setRevocationReason(String revocationReason) {
        this.revocationReason = revocationReason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

