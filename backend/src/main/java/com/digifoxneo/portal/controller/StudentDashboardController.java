package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.DailyLogRequest;
import com.digifoxneo.portal.entity.*;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.*;
import com.digifoxneo.portal.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/v1/student")
@PreAuthorize("hasRole('STUDENT')")
@Tag(name = "3. Student Internship Dashboard", description = "Complete student lifecycle: self-enrollment, track switching, module completion, daily Git logbook CRUD, attendance tracking, and credentials.")
public class StudentDashboardController {

    private final EnrollmentRepository enrollmentRepository;
    private final DailyLogRepository dailyLogRepository;
    private final InternshipRepository internshipRepository;
    private final UserRepository userRepository;
    private final CertificateRepository certificateRepository;

    public StudentDashboardController(EnrollmentRepository enrollmentRepository,
                                      DailyLogRepository dailyLogRepository,
                                      InternshipRepository internshipRepository,
                                      UserRepository userRepository,
                                      CertificateRepository certificateRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.dailyLogRepository = dailyLogRepository;
        this.internshipRepository = internshipRepository;
        this.userRepository = userRepository;
        this.certificateRepository = certificateRepository;
    }

    @PostMapping("/enroll")
    @Operation(summary = "Enroll in Internship Track", description = "Self-enrolls the authenticated student into an active internship course track.")
    public ResponseEntity<ApiResponse<Enrollment>> enrollInTrack(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Object rawId = body.get("internshipId");
        if (rawId == null) {
            throw new BadRequestException("internshipId is required.");
        }
        Long internshipId;
        try {
            internshipId = Long.parseLong(rawId.toString());
        } catch (NumberFormatException ex) {
            throw new BadRequestException("Invalid internshipId format.");
        }

        Internship course = internshipRepository.findById(internshipId)
                .orElseThrow(() -> new ResourceNotFoundException("Internship", "id", internshipId));
        if (Boolean.FALSE.equals(course.getIsActive())) {
            throw new BadRequestException("Selected internship course track is currently inactive.");
        }

        Optional<Enrollment> existing = enrollmentRepository.findByUserIdAndInternshipId(currentUser.getId(), internshipId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(ApiResponse.success("Already enrolled in this internship track", existing.get()));
        }

        User student = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        Enrollment enrollment = new Enrollment();
        enrollment.setUser(student);
        enrollment.setInternship(course);
        enrollment.setStartDate(LocalDate.now());
        enrollment.setStatus(EnrollmentStatus.IN_PROGRESS);
        enrollment.setMentorName("Senior Technical Lead, DIGIFOX NEO TECHNOLOGIES");
        enrollment.setAttendancePercentage(new BigDecimal("100.00"));
        enrollment.setCompletedModuleIds(new ArrayList<>());

        Enrollment saved = enrollmentRepository.save(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Enrolled in " + course.getTitle(), saved));
    }

    @GetMapping("/enrollments")
    @Operation(summary = "Get Student Enrollments", description = "Retrieves all internships registered by the logged-in student.")
    public ResponseEntity<ApiResponse<List<Enrollment>>> getMyEnrollments(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<Enrollment> list = enrollmentRepository.findByUserId(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PatchMapping("/enrollments/{enrollmentId}/modules")
    @Operation(summary = "Toggle Module Completion", description = "Toggles completion state of a syllabus module within the student's enrolled track.")
    public ResponseEntity<ApiResponse<Enrollment>> toggleModuleCompletion(
            @PathVariable Long enrollmentId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = requireOwnedEnrollment(enrollmentId, currentUser.getId());
        String moduleId = body.getOrDefault("moduleId", "").trim();
        if (moduleId.isEmpty()) {
            throw new BadRequestException("moduleId is required.");
        }

        List<String> currentModules = new ArrayList<>(enrollment.getCompletedModuleIds());
        if (currentModules.contains(moduleId)) {
            currentModules.remove(moduleId);
        } else {
            currentModules.add(moduleId);
        }
        enrollment.setCompletedModuleIds(currentModules);
        Enrollment updated = enrollmentRepository.save(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Course module completion updated", updated));
    }

    @DeleteMapping("/enrollments/{enrollmentId}")
    @Transactional
    @Operation(summary = "Withdraw from Track", description = "Withdraws from an active enrollment (blocked if already completed/certified).")
    public ResponseEntity<ApiResponse<String>> withdrawEnrollment(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = requireOwnedEnrollment(enrollmentId, currentUser.getId());
        if (enrollment.getStatus() == EnrollmentStatus.COMPLETED) {
            throw new BadRequestException("Cannot withdraw from an already completed & certified course.");
        }

        List<DailyLog> logs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollmentId);
        if (!logs.isEmpty()) {
            dailyLogRepository.deleteAll(logs);
        }
        enrollmentRepository.delete(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Withdrawn from enrollment #" + enrollmentId, String.valueOf(enrollmentId)));
    }

    @GetMapping("/overview/{enrollmentId}")
    @Operation(summary = "Get Internship Progress Overview", description = "Returns hours logged, approved count, module completion, and attendance metrics.")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getEnrollmentOverview(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = requireOwnedEnrollment(enrollmentId, currentUser.getId());
        List<DailyLog> allLogs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollmentId);

        BigDecimal approvedHours = dailyLogRepository.sumApprovedHoursByEnrollmentId(enrollmentId);
        long totalLogs = allLogs.size();
        long approvedLogs = allLogs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.APPROVED).count();
        long pendingLogs = allLogs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.PENDING).count();
        long rejectedLogs = allLogs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.REJECTED || l.getApprovalStatus() == LogApprovalStatus.FLAGGED).count();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("enrollment", enrollment);
        metrics.put("totalHoursApproved", approvedHours);
        metrics.put("targetHours", 480);
        metrics.put("totalLogsSubmitted", totalLogs);
        metrics.put("approvedLogsCount", approvedLogs);
        metrics.put("pendingLogsCount", pendingLogs);
        metrics.put("rejectedLogsCount", rejectedLogs);
        metrics.put("completedModulesCount", enrollment.getCompletedModuleIds().size());
        metrics.put("attendancePercentage", enrollment.getAttendancePercentage());
        metrics.put("status", enrollment.getStatus());
        certificateRepository.findByEnrollmentId(enrollmentId).ifPresent(cert -> metrics.put("certificate", cert));

        return ResponseEntity.ok(ApiResponse.success("Overview retrieved", metrics));
    }

    @PostMapping("/logs")
    @Operation(summary = "Submit Daily Technical Log", description = "Logs daily practical technical tasks, learning outcomes, and git commit evidence for auditing.")
    public ResponseEntity<ApiResponse<DailyLog>> submitDailyLog(
            @Valid @RequestBody DailyLogRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        Enrollment enrollment = requireOwnedEnrollment(request.getEnrollmentId(), currentUser.getId());

        DailyLog log = new DailyLog();
        log.setEnrollment(enrollment);
        log.setLogDate(request.getLogDate());
        log.setTaskDescription(request.getTaskDescription());
        log.setLearningOutcomes(request.getLearningOutcomes());
        log.setHoursLogged(request.getHoursLogged());
        log.setGitCommitOrPrLink(request.getGitCommitOrPrLink());
        log.setApprovalStatus(LogApprovalStatus.PENDING);
        log.setMentorFeedback("Under review by Technical Lead");

        DailyLog saved = dailyLogRepository.save(log);
        recalculateEnrollmentAttendance(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Daily log submitted for mentor verification", saved));
    }

    @PutMapping("/logs/{logId}")
    @Operation(summary = "Update / Revise Daily Log", description = "Updates a non-approved daily log and resubmits it for mentor verification.")
    public ResponseEntity<ApiResponse<DailyLog>> updateDailyLog(
            @PathVariable Long logId,
            @Valid @RequestBody DailyLogRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        DailyLog log = dailyLogRepository.findById(logId)
                .orElseThrow(() -> new ResourceNotFoundException("DailyLog", "id", logId));
        Enrollment enrollment = requireOwnedEnrollment(log.getEnrollment().getId(), currentUser.getId());

        if (log.getApprovalStatus() == LogApprovalStatus.APPROVED) {
            throw new BadRequestException("Approved logs are locked for audit integrity and cannot be modified.");
        }

        log.setLogDate(request.getLogDate());
        log.setTaskDescription(request.getTaskDescription());
        log.setLearningOutcomes(request.getLearningOutcomes());
        log.setHoursLogged(request.getHoursLogged());
        log.setGitCommitOrPrLink(request.getGitCommitOrPrLink());
        log.setApprovalStatus(LogApprovalStatus.PENDING);
        log.setMentorFeedback("Revised by intern — pending mentor re-evaluation");

        DailyLog updated = dailyLogRepository.save(log);
        recalculateEnrollmentAttendance(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Daily log #" + logId + " updated and resubmitted", updated));
    }

    @DeleteMapping("/logs/{logId}")
    @Operation(summary = "Delete Daily Log", description = "Deletes an unapproved daily log owned by the authenticated student.")
    public ResponseEntity<ApiResponse<String>> deleteDailyLog(
            @PathVariable Long logId,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        DailyLog log = dailyLogRepository.findById(logId)
                .orElseThrow(() -> new ResourceNotFoundException("DailyLog", "id", logId));
        Enrollment enrollment = requireOwnedEnrollment(log.getEnrollment().getId(), currentUser.getId());

        if (log.getApprovalStatus() == LogApprovalStatus.APPROVED) {
            throw new BadRequestException("Approved logs cannot be deleted from the audit ledger.");
        }

        dailyLogRepository.delete(log);
        recalculateEnrollmentAttendance(enrollment);
        return ResponseEntity.ok(ApiResponse.success("Daily log #" + logId + " deleted", String.valueOf(logId)));
    }

    @GetMapping("/logs/{enrollmentId}")
    @Operation(summary = "Get Daily Log History", description = "Lists all daily logs submitted by the student with mentor approval status.")
    public ResponseEntity<ApiResponse<List<DailyLog>>> getLogHistory(
            @PathVariable Long enrollmentId,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        requireOwnedEnrollment(enrollmentId, currentUser.getId());
        List<DailyLog> logs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollmentId);
        return ResponseEntity.ok(ApiResponse.success("Logs retrieved", logs));
    }

    @GetMapping("/certificates")
    @Operation(summary = "Get My Issued Certificates", description = "Retrieves verifiable SHA-256 certificates issued across the student's enrollments.")
    public ResponseEntity<ApiResponse<List<Certificate>>> getMyCertificates(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<Enrollment> enrollments = enrollmentRepository.findByUserId(currentUser.getId());
        List<Certificate> myCertificates = new ArrayList<>();
        for (Enrollment enrollment : enrollments) {
            certificateRepository.findByEnrollmentId(enrollment.getId()).ifPresent(myCertificates::add);
        }
        return ResponseEntity.ok(ApiResponse.success("Certificates retrieved", myCertificates));
    }

    private Enrollment requireOwnedEnrollment(Long enrollmentId, Long userId) {
        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));
        if (!enrollment.getUser().getId().equals(userId)) {
            throw new BadRequestException("Unauthorized access to enrollment record");
        }
        return enrollment;
    }

    private void recalculateEnrollmentAttendance(Enrollment enrollment) {
        List<DailyLog> logs = dailyLogRepository.findByEnrollmentIdOrderByLogDateDesc(enrollment.getId());
        if (logs.isEmpty()) {
            enrollment.setAttendancePercentage(new BigDecimal("100.00"));
        } else {
            long approvedCount = logs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.APPROVED).count();
            BigDecimal pct = BigDecimal.valueOf(approvedCount * 100.0 / logs.size())
                    .setScale(2, RoundingMode.HALF_UP);
            enrollment.setAttendancePercentage(pct);
        }
        enrollmentRepository.save(enrollment);
    }
}
