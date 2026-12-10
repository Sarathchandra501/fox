package com.digifoxneo.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "enrollments", indexes = {
    @Index(name = "idx_enrollment_user", columnList = "user_id"),
    @Index(name = "idx_enrollment_internship", columnList = "internship_id"),
    @Index(name = "idx_enrollment_status", columnList = "status")
})
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "User is required")
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull(message = "Internship is required")
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "internship_id", nullable = false)
    private Internship internship;

    @NotNull(message = "Start date is required")
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EnrollmentStatus status = EnrollmentStatus.APPLIED;

    @Column(name = "mentor_name", length = 150)
    private String mentorName;

    @Column(name = "mentor_email", length = 180)
    private String mentorEmail;

    @Column(name = "college_guide_name", length = 150)
    private String collegeGuideName;

    @Column(name = "college_guide_email", length = 180)
    private String collegeGuideEmail;

    @Column(name = "attendance_percentage", precision = 5, scale = 2)
    private BigDecimal attendancePercentage = BigDecimal.ZERO;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "enrollment_module_progress", joinColumns = @JoinColumn(name = "enrollment_id"))
    @Column(name = "module_id", length = 100)
    private List<String> completedModuleIds = new ArrayList<>();

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = EnrollmentStatus.APPLIED;
        }
        if (this.attendancePercentage == null) {
            this.attendancePercentage = BigDecimal.ZERO;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Enrollment() {
    }

    public Enrollment(Long id, User user, Internship internship, LocalDate startDate, EnrollmentStatus status) {
        this.id = id;
        this.user = user;
        this.internship = internship;
        this.startDate = startDate;
        this.status = status;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Internship getInternship() {
        return internship;
    }

    public void setInternship(Internship internship) {
        this.internship = internship;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public EnrollmentStatus getStatus() {
        return status;
    }

    public void setStatus(EnrollmentStatus status) {
        this.status = status;
    }

    public String getMentorName() {
        return mentorName;
    }

    public void setMentorName(String mentorName) {
        this.mentorName = mentorName;
    }

    public String getMentorEmail() {
        return mentorEmail;
    }

    public void setMentorEmail(String mentorEmail) {
        this.mentorEmail = mentorEmail;
    }

    public String getCollegeGuideName() {
        return collegeGuideName;
    }

    public void setCollegeGuideName(String collegeGuideName) {
        this.collegeGuideName = collegeGuideName;
    }

    public String getCollegeGuideEmail() {
        return collegeGuideEmail;
    }

    public void setCollegeGuideEmail(String collegeGuideEmail) {
        this.collegeGuideEmail = collegeGuideEmail;
    }

    public BigDecimal getAttendancePercentage() {
        return attendancePercentage;
    }

    public void setAttendancePercentage(BigDecimal attendancePercentage) {
        this.attendancePercentage = attendancePercentage;
    }

    public List<String> getCompletedModuleIds() {
        return completedModuleIds;
    }

    public void setCompletedModuleIds(List<String> completedModuleIds) {
        this.completedModuleIds = completedModuleIds != null ? completedModuleIds : new ArrayList<>();
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

