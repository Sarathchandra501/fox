package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.DailyLogRequest;
import com.digifoxneo.portal.entity.*;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.DailyLogRepository;
import com.digifoxneo.portal.repository.EnrollmentRepository;
import com.digifoxneo.portal.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/student")
@PreAuthorize("hasRole('STUDENT')")
@Tag(name = "3. Student Internship Dashboard", description = "Endpoints for students to track progress, submit daily logs, and review attendance.")
public class StudentDashboardController {

    private final EnrollmentRepository enrollmentRepository;
    private final DailyLogRepository dailyLogRepository;

    public StudentDashboardController(EnrollmentRepository enrollmentRepository, DailyLogRepository dailyLogRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.dailyLogRepository = dailyLogRepository;
    }

    @GetMapping("/enrollments")
    @Operation(summary = "Get Student Enrollments", description = "Retrieves all internships registered by the logged-in student.")
    public ResponseEntity<ApiResponse<List<Enrollment>>> getMyEnrollments(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<Enrollment> list = enrollmentRepository.findByUserId(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/overview/{enrollmentId}")
    @Operation(summary = "Get Internship Progress Overview", description = "Returns hours logged, approved count, and attendance metrics.")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getEnrollmentOverview(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));

        if (!enrollment.getUser().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Unauthorized access to enrollment record");
        }

        BigDecimal approvedHours = dailyLogRepository.sumApprovedHoursByEnrollmentId(enrollmentId);
        long totalLogs = dailyLogRepository.countTotalLogsByEnrollmentId(enrollmentId);
        long approvedLogs = dailyLogRepository.countApprovedLogsByEnrollmentId(enrollmentId);

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("enrollment", enrollment);
        metrics.put("totalHoursApproved", approvedHours);
        metrics.put("totalLogsSubmitted", totalLogs);
        metrics.put("approvedLogsCount", approvedLogs);
        metrics.put("attendancePercentage", enrollment.getAttendancePercentage());
        metrics.put("status", enrollment.getStatus());

        return ResponseEntity.ok(ApiResponse.success("Overview retrieved", metrics));
    }

    @PostMapping("/logs")
    @Operation(summary = "Submit Daily Technical Log", description = "Logs daily practical technical tasks, learning outcomes, and git commit evidence for auditing.")
    public ResponseEntity<ApiResponse<DailyLog>> submitDailyLog(
            @Valid @RequestBody DailyLogRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = enrollmentRepository.findById(request.getEnrollmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", request.getEnrollmentId()));

        if (!enrollment.getUser().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Unauthorized access to this enrollment record");
        }

        DailyLog log = new DailyLog();
        log.setEnrollment(enrollment);
        log.setLogDate(request.getLogDate());
        log.setTaskDescription(request.getTaskDescription());
        log.setLearningOutcomes(request.getLearningOutcomes());
        log.setHoursLogged(request.getHoursLogged());
        log.setGitCommitOrPrLink(request.getGitCommitOrPrLink());
        log.setApprovalStatus(LogApprovalStatus.PENDING);

        DailyLog saved = dailyLogRepository.save(log);
        return ResponseEntity.ok(ApiResponse.success("Daily log submitted for mentor verification", saved));
    }

    @GetMapping("/logs/{enrollmentId}")
    @Operation(summary = "Get Daily Log History", description = "Lists all daily logs submitted by the student with mentor approval status.")
    public ResponseEntity<ApiResponse<List<DailyLog>>> getLogHistory(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));

        if (!enrollment.getUser().getId().equals(currentUser.getId())) {
            throw new BadRequestException("Unauthorized access to this enrollment record");
        }

        List<DailyLog> logs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollmentId);
        return ResponseEntity.ok(ApiResponse.success("Logs retrieved", logs));
    }
}

