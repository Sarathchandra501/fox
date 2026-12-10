package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.entity.*;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.DailyLogRepository;
import com.digifoxneo.portal.repository.EnrollmentRepository;
import com.digifoxneo.portal.repository.InternshipRepository;
import com.digifoxneo.portal.repository.UserRepository;
import com.digifoxneo.portal.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/teacher")
@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
@Tag(name = "9. Teacher & Faculty Workspace", description = "Assigned course cohorts, student rosters, and daily log review for technical faculty.")
public class TeacherDashboardController {

    private final UserRepository userRepository;
    private final InternshipRepository internshipRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DailyLogRepository dailyLogRepository;

    public TeacherDashboardController(UserRepository userRepository,
                                      InternshipRepository internshipRepository,
                                      EnrollmentRepository enrollmentRepository,
                                      DailyLogRepository dailyLogRepository) {
        this.userRepository = userRepository;
        this.internshipRepository = internshipRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.dailyLogRepository = dailyLogRepository;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Get Teacher Faculty Dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboard(@AuthenticationPrincipal UserPrincipal currentUser) {
        User teacher = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        List<Internship> assignedCourses = teacher.getAssignedCourseIds().isEmpty()
                ? internshipRepository.findByIsActiveTrue()
                : internshipRepository.findAllById(teacher.getAssignedCourseIds());

        Set<Long> courseIds = new HashSet<>();
        assignedCourses.forEach(c -> courseIds.add(c.getId()));

        List<Enrollment> cohortEnrollments = enrollmentRepository.findAll().stream()
                .filter(e -> courseIds.contains(e.getInternship().getId()))
                .toList();

        Set<Long> enrollmentIds = new HashSet<>();
        cohortEnrollments.forEach(e -> enrollmentIds.add(e.getId()));

        List<DailyLog> cohortLogs = dailyLogRepository.findAll().stream()
                .filter(l -> enrollmentIds.contains(l.getEnrollment().getId()))
                .toList();

        Map<String, Object> payload = new HashMap<>();
        payload.put("profile", teacher);
        payload.put("assignedCourses", assignedCourses);
        payload.put("enrollments", cohortEnrollments);
        payload.put("logs", cohortLogs);
        return ResponseEntity.ok(ApiResponse.success("Teacher workspace retrieved", payload));
    }

    @PatchMapping("/logs/{logId}/{action}")
    @Operation(summary = "Faculty Log Verification")
    public ResponseEntity<ApiResponse<DailyLog>> reviewLog(
            @PathVariable Long logId,
            @PathVariable String action,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        DailyLog log = dailyLogRepository.findById(logId)
                .orElseThrow(() -> new ResourceNotFoundException("DailyLog", "id", logId));
        String feedback = body != null ? body.get("feedback") : null;

        if ("approve".equalsIgnoreCase(action)) {
            log.setApprovalStatus(LogApprovalStatus.APPROVED);
            log.setMentorFeedback(feedback != null && !feedback.isBlank() ? feedback : "Verified by Faculty (" + currentUser.getName() + ")");
            log.setVerifiedAt(LocalDateTime.now());
        } else if ("reject".equalsIgnoreCase(action)) {
            log.setApprovalStatus(LogApprovalStatus.REJECTED);
            log.setMentorFeedback(feedback != null && !feedback.isBlank() ? feedback : "Revision requested by Faculty (" + currentUser.getName() + ")");
        } else {
            throw new BadRequestException("Action must be approve or reject.");
        }

        DailyLog updated = dailyLogRepository.save(log);
        Enrollment enrollment = log.getEnrollment();
        if (enrollment != null) {
            List<DailyLog> enrLogs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollment.getId());
            long approved = enrLogs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.APPROVED).count();
            BigDecimal pct = enrLogs.isEmpty() ? new BigDecimal("100.00")
                    : BigDecimal.valueOf(approved * 100.0 / enrLogs.size()).setScale(2, RoundingMode.HALF_UP);
            enrollment.setAttendancePercentage(pct);
            enrollmentRepository.save(enrollment);
        }
        return ResponseEntity.ok(ApiResponse.success("Work log updated", updated));
    }
}
