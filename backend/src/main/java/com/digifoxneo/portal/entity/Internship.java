package com.digifoxneo.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

@Entity
@Table(name = "internships", indexes = {
    @Index(name = "idx_internship_tech", columnList = "technology"),
    @Index(name = "idx_internship_active", columnList = "is_active")
})
public class Internship {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Title is required")
    @Size(max = 200)
    @Column(nullable = false, length = 200)
    private String title;

    @NotBlank(message = "Technology domain is required")
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String technology;

    @NotBlank(message = "Duration is required")
    @Size(max = 50)
    @Column(nullable = false, length = 50)
    private String duration;

    @NotBlank(message = "Description is required")
    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(length = 255)
    private String prerequisites;

    @Column(name = "syllabus_summary", columnDefinition = "TEXT")
    private String syllabusSummary;

    @Column(name = "max_seats")
    private Integer maxSeats = 50;

    @Column(name = "aicte_curriculum_code", length = 50)
    private String aicteCurriculumCode;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.isActive == null) {
            this.isActive = true;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Internship() {
    }

    public Internship(Long id, String title, String technology, String duration, String description) {
        this.id = id;
        this.title = title;
        this.technology = technology;
        this.duration = duration;
        this.description = description;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getTechnology() {
        return technology;
    }

    public void setTechnology(String technology) {
        this.technology = technology;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getPrerequisites() {
        return prerequisites;
    }

    public void setPrerequisites(String prerequisites) {
        this.prerequisites = prerequisites;
    }

    public String getSyllabusSummary() {
        return syllabusSummary;
    }

    public void setSyllabusSummary(String syllabusSummary) {
        this.syllabusSummary = syllabusSummary;
    }

    public Integer getMaxSeats() {
        return maxSeats;
    }

    public void setMaxSeats(Integer maxSeats) {
        this.maxSeats = maxSeats;
    }

    public String getAicteCurriculumCode() {
        return aicteCurriculumCode;
    }

    public void setAicteCurriculumCode(String aicteCurriculumCode) {
        this.aicteCurriculumCode = aicteCurriculumCode;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

