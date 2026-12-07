package com.digifoxneo.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_logs", indexes = {
    @Index(name = "idx_dailylog_enrollment", columnList = "enrollment_id"),
    @Index(name = "idx_dailylog_date", columnList = "log_date"),
    @Index(name = "idx_dailylog_approval", columnList = "approval_status")
})
public class DailyLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Enrollment reference is required")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @NotNull(message = "Log date is required")
    @Column(name = "log_date", nullable = false)
    private LocalDate logDate;

    @NotBlank(message = "Task description is required for verifiable tracking")
    @Column(name = "task_description", columnDefinition = "TEXT", nullable = false)
    private String taskDescription;

    @Column(name = "learning_outcomes", columnDefinition = "TEXT")
    private String learningOutcomes;

    @NotNull(message = "Hours logged is required")
    @DecimalMin(value = "0.5", message = "Minimum logged duration must be 0.5 hours")
    @Column(name = "hours_logged", precision = 4, scale = 2, nullable = false)
    private BigDecimal hoursLogged = new BigDecimal("8.00");

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false, length = 30)
    private LogApprovalStatus approvalStatus = LogApprovalStatus.PENDING;

    @Column(name = "mentor_feedback", columnDefinition = "TEXT")
    private String mentorFeedback;

    @Column(name = "git_commit_or_pr_link", length = 500)
    private String gitCommitOrPrLink;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.approvalStatus == null) {
            this.approvalStatus = LogApprovalStatus.PENDING;
        }
        if (this.hoursLogged == null) {
            this.hoursLogged = new BigDecimal("8.00");
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public DailyLog() {
    }

    public DailyLog(Long id, Enrollment enrollment, LocalDate logDate, String taskDescription, BigDecimal hoursLogged, LogApprovalStatus approvalStatus) {
        this.id = id;
        this.enrollment = enrollment;
        this.logDate = logDate;
        this.taskDescription = taskDescription;
        this.hoursLogged = hoursLogged;
        this.approvalStatus = approvalStatus;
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

    public LocalDate getLogDate() {
        return logDate;
    }

    public void setLogDate(LocalDate logDate) {
        this.logDate = logDate;
    }

    public String getTaskDescription() {
        return taskDescription;
    }

    public void setTaskDescription(String taskDescription) {
        this.taskDescription = taskDescription;
    }

    public String getLearningOutcomes() {
        return learningOutcomes;
    }

    public void setLearningOutcomes(String learningOutcomes) {
        this.learningOutcomes = learningOutcomes;
    }

    public BigDecimal getHoursLogged() {
        return hoursLogged;
    }

    public void setHoursLogged(BigDecimal hoursLogged) {
        this.hoursLogged = hoursLogged;
    }

    public LogApprovalStatus getApprovalStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(LogApprovalStatus approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public String getMentorFeedback() {
        return mentorFeedback;
    }

    public void setMentorFeedback(String mentorFeedback) {
        this.mentorFeedback = mentorFeedback;
    }

    public String getGitCommitOrPrLink() {
        return gitCommitOrPrLink;
    }

    public void setGitCommitOrPrLink(String gitCommitOrPrLink) {
        this.gitCommitOrPrLink = gitCommitOrPrLink;
    }

    public LocalDateTime getVerifiedAt() {
        return verifiedAt;
    }

    public void setVerifiedAt(LocalDateTime verifiedAt) {
        this.verifiedAt = verifiedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

