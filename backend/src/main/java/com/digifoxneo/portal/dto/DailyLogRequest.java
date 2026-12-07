package com.digifoxneo.portal.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public class DailyLogRequest {

    @NotNull(message = "Enrollment ID is required")
    private Long enrollmentId;

    @NotNull(message = "Log date is required")
    private LocalDate logDate;

    @NotBlank(message = "Task description is mandatory to document technical activity")
    private String taskDescription;

    private String learningOutcomes;

    @NotNull(message = "Hours logged is required")
    @DecimalMin(value = "0.5", message = "Minimum 0.5 hours required")
    private BigDecimal hoursLogged;

    private String gitCommitOrPrLink;

    public DailyLogRequest() {
    }

    // Getters and Setters
    public Long getEnrollmentId() {
        return enrollmentId;
    }

    public void setEnrollmentId(Long enrollmentId) {
        this.enrollmentId = enrollmentId;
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

    public String getGitCommitOrPrLink() {
        return gitCommitOrPrLink;
    }

    public void setGitCommitOrPrLink(String gitCommitOrPrLink) {
        this.gitCommitOrPrLink = gitCommitOrPrLink;
    }
}

