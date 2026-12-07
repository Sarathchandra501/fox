package com.digifoxneo.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "college_mous")
public class CollegeMou {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "College name is required")
    @Column(name = "college_name", nullable = false, length = 255)
    private String collegeName;

    @Column(name = "aicte_college_code", length = 100)
    private String aicteCollegeCode;

    @Column(name = "contact_person", length = 150)
    private String contactPerson;

    @Column(name = "contact_email", length = 180)
    private String contactEmail;

    @NotNull(message = "MOU sign date is required")
    @Column(name = "mou_sign_date", nullable = false)
    private LocalDate mouSignDate;

    @NotNull(message = "Validity end date is required")
    @Column(name = "valid_until", nullable = false)
    private LocalDate validUntil;

    @Column(name = "active_interns_count")
    private Integer activeInternsCount = 0;

    @Column(name = "mou_document_url", length = 500)
    private String mouDocumentUrl;

    @Column(name = "is_verified", nullable = false)
    private Boolean isVerified = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.isVerified == null) {
            this.isVerified = true;
        }
    }

    public CollegeMou() {
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCollegeName() {
        return collegeName;
    }

    public void setCollegeName(String collegeName) {
        this.collegeName = collegeName;
    }

    public String getAicteCollegeCode() {
        return aicteCollegeCode;
    }

    public void setAicteCollegeCode(String aicteCollegeCode) {
        this.aicteCollegeCode = aicteCollegeCode;
    }

    public String getContactPerson() {
        return contactPerson;
    }

    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public void setContactEmail(String contactEmail) {
        this.contactEmail = contactEmail;
    }

    public LocalDate getMouSignDate() {
        return mouSignDate;
    }

    public void setMouSignDate(LocalDate mouSignDate) {
        this.mouSignDate = mouSignDate;
    }

    public LocalDate getValidUntil() {
        return validUntil;
    }

    public void setValidUntil(LocalDate validUntil) {
        this.validUntil = validUntil;
    }

    public Integer getActiveInternsCount() {
        return activeInternsCount;
    }

    public void setActiveInternsCount(Integer activeInternsCount) {
        this.activeInternsCount = activeInternsCount;
    }

    public String getMouDocumentUrl() {
        return mouDocumentUrl;
    }

    public void setMouDocumentUrl(String mouDocumentUrl) {
        this.mouDocumentUrl = mouDocumentUrl;
    }

    public Boolean getIsVerified() {
        return isVerified;
    }

    public void setIsVerified(Boolean isVerified) {
        this.isVerified = isVerified;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}

