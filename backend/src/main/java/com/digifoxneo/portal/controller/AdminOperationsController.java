package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.entity.*;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.*;
import com.digifoxneo.portal.security.UserPrincipal;
import com.digifoxneo.portal.service.EmailService;
import com.digifoxneo.portal.service.OtpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "4. Corporate Admin Operations", description = "Full CRUD governance across courses, logs, certificates, MOUs, commercial leads CRM, users/RBAC, SMTP, and audit logs.")
public class AdminOperationsController {

    private final InternshipRepository internshipRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DailyLogRepository dailyLogRepository;
    private final CertificateRepository certificateRepository;
    private final CollegeMouRepository collegeMouRepository;
    private final UserRepository userRepository;
    private final ServiceEnquiryRepository serviceEnquiryRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final OtpService otpService;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    public AdminOperationsController(InternshipRepository internshipRepository,
                                     EnrollmentRepository enrollmentRepository,
                                     DailyLogRepository dailyLogRepository,
                                     CertificateRepository certificateRepository,
                                     CollegeMouRepository collegeMouRepository,
                                     UserRepository userRepository,
                                     ServiceEnquiryRepository serviceEnquiryRepository,
                                     AuditLogRepository auditLogRepository,
                                     PasswordEncoder passwordEncoder,
                                     EmailService emailService,
                                     OtpService otpService,
                                     ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.internshipRepository = internshipRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.dailyLogRepository = dailyLogRepository;
        this.certificateRepository = certificateRepository;
        this.collegeMouRepository = collegeMouRepository;
        this.userRepository = userRepository;
        this.serviceEnquiryRepository = serviceEnquiryRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.otpService = otpService;
        this.mailSenderProvider = mailSenderProvider;
    }

    @GetMapping("/overview")
    @Operation(summary = "Whole Application Overview & Course-wise Counts")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getApplicationOverview(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false, defaultValue = "ALL") String status,
            @RequestParam(required = false, defaultValue = "") String q) {

        List<User> allUsers = userRepository.findAll();
        List<Internship> allCourses = internshipRepository.findAll();
        List<Enrollment> allEnrollments = enrollmentRepository.findAll();
        List<DailyLog> allLogs = dailyLogRepository.findAll();
        List<Certificate> allCerts = certificateRepository.findAll();

        List<User> allTeachers = allUsers.stream().filter(u -> u.getRole() == Role.ROLE_TEACHER).toList();
        List<User> allStudents = allUsers.stream().filter(u -> u.getRole() == Role.ROLE_STUDENT).toList();

        String query = q.trim().toLowerCase();
        String normStatus = status.trim().toUpperCase();

        List<User> filteredTeachers = allTeachers.stream().filter(t -> {
            if (!"ALL".equals(normStatus) && !t.getStatus().name().equals(normStatus)) return false;
            if (courseId != null && !t.getAssignedCourseIds().contains(courseId)) return false;
            if (!query.isEmpty()) {
                String blob = (t.getName() + " " + t.getEmail() + " " + safeStr(t.getDesignation()) + " " + safeStr(t.getDepartmentName())).toLowerCase();
                if (!blob.contains(query)) return false;
            }
            return true;
        }).toList();

        List<User> filteredStudents = allStudents.stream().filter(s -> {
            if (!"ALL".equals(normStatus) && !s.getStatus().name().equals(normStatus)) return false;
            if (courseId != null && allEnrollments.stream().noneMatch(e -> e.getUser().getId().equals(s.getId()) && e.getInternship().getId().equals(courseId))) {
                return false;
            }
            if (!query.isEmpty()) {
                String blob = (s.getName() + " " + s.getEmail() + " " + safeStr(s.getOrganizationOrCollege()) + " " + safeStr(s.getEnrollmentNumber())).toLowerCase();
                if (!blob.contains(query)) return false;
            }
            return true;
        }).toList();

        List<Map<String, Object>> courseBreakdown = new ArrayList<>();
        for (Internship course : allCourses) {
            long tCount = allTeachers.stream().filter(t -> t.getAssignedCourseIds().contains(course.getId())).count();
            long sCount = allEnrollments.stream().filter(e -> e.getInternship().getId().equals(course.getId())).count();
            Map<String, Object> row = new HashMap<>();
            row.put("id", course.getId());
            row.put("title", course.getTitle());
            row.put("curriculumCode", course.getAicteCurriculumCode());
            row.put("technology", course.getTechnology());
            row.put("duration", course.getDuration());
            row.put("isActive", course.getIsActive());
            row.put("maxSeats", course.getMaxSeats());
            row.put("teachersCount", tCount);
            row.put("studentsCount", sCount);
            courseBreakdown.add(row);
        }

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalTeachers", allTeachers.size());
        summary.put("filteredTeachersCount", filteredTeachers.size());
        summary.put("totalStudents", allStudents.size());
        summary.put("filteredStudentsCount", filteredStudents.size());
        summary.put("totalCourses", allCourses.size());
        summary.put("totalEnrollments", allEnrollments.size());
        summary.put("pendingLogsCount", allLogs.stream().filter(l -> l.getApprovalStatus() == LogApprovalStatus.PENDING).count());
        summary.put("validCertificatesCount", allCerts.stream().filter(c -> !Boolean.TRUE.equals(c.getIsRevoked())).count());
        summary.put("totalLeadsCount", serviceEnquiryRepository.count());

        return ResponseEntity.ok(ApiResponse.success("Admin overview compiled", Map.of(
                "summary", summary,
                "courseBreakdown", courseBreakdown,
                "filteredTeachers", filteredTeachers,
                "filteredStudents", filteredStudents
        )));
    }

    // -------------------------------------------------------------------------
    // 1. COURSES CRUD (BR-03 Parity)
    // -------------------------------------------------------------------------
    @GetMapping("/internships")
    @Operation(summary = "List All Internships (Admin)")
    public ResponseEntity<ApiResponse<List<Internship>>> getAllCourses() {
        return ResponseEntity.ok(ApiResponse.success("All courses retrieved", internshipRepository.findAll()));
    }

    @PostMapping("/internships")
    @Operation(summary = "Create Internship Track")
    public ResponseEntity<ApiResponse<Internship>> createCourse(
            @RequestBody Internship course,
            @AuthenticationPrincipal UserPrincipal actor) {
        Internship saved = internshipRepository.save(course);
        recordAudit("COURSE_CREATED", actor, "Created course: " + saved.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Course created", saved));
    }

    @PutMapping("/internships/{id}")
    @Operation(summary = "Update Internship Track")
    public ResponseEntity<ApiResponse<Internship>> updateCourse(
            @PathVariable Long id,
            @RequestBody Internship patch,
            @AuthenticationPrincipal UserPrincipal actor) {
        Internship existing = internshipRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Internship", "id", id));
        if (patch.getTitle() != null) existing.setTitle(patch.getTitle());
        if (patch.getTechnology() != null) existing.setTechnology(patch.getTechnology());
        if (patch.getDuration() != null) existing.setDuration(patch.getDuration());
        if (patch.getDescription() != null) existing.setDescription(patch.getDescription());
        if (patch.getPrerequisites() != null) existing.setPrerequisites(patch.getPrerequisites());
        if (patch.getSyllabusSummary() != null) existing.setSyllabusSummary(patch.getSyllabusSummary());
        if (patch.getMaxSeats() != null) existing.setMaxSeats(patch.getMaxSeats());
        if (patch.getAicteCurriculumCode() != null) existing.setAicteCurriculumCode(patch.getAicteCurriculumCode());
        if (patch.getIsActive() != null) existing.setIsActive(patch.getIsActive());

        Internship saved = internshipRepository.save(existing);
        recordAudit("COURSE_UPDATED", actor, "Updated course #" + id + ": " + saved.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Course updated", saved));
    }

    @DeleteMapping("/internships/{id}")
    @Operation(summary = "Delete Internship Track")
    public ResponseEntity<ApiResponse<String>> deleteCourse(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        Internship existing = internshipRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Internship", "id", id));
        internshipRepository.delete(existing);
        recordAudit("COURSE_DELETED", actor, "Deleted course #" + id);
        return ResponseEntity.ok(ApiResponse.success("Course track #" + id + " deleted", String.valueOf(id)));
    }

    // -------------------------------------------------------------------------
    // 2. ENROLLMENTS & DAILY LOGS REVIEW
    // -------------------------------------------------------------------------
    @GetMapping("/enrollments")
    public ResponseEntity<ApiResponse<List<Enrollment>>> getAllEnrollments() {
        return ResponseEntity.ok(ApiResponse.success("All enrollments retrieved", enrollmentRepository.findAll()));
    }

    @GetMapping("/logs/pending")
    public ResponseEntity<ApiResponse<List<DailyLog>>> getPendingLogs() {
        return ResponseEntity.ok(ApiResponse.success("Pending logs retrieved",
                dailyLogRepository.findByApprovalStatus(LogApprovalStatus.PENDING)));
    }

    @GetMapping("/logs/all")
    public ResponseEntity<ApiResponse<List<DailyLog>>> getAllLogs() {
        return ResponseEntity.ok(ApiResponse.success("All student work logs retrieved", dailyLogRepository.findAll()));
    }

    @PatchMapping("/logs/{logId}/{action}")
    public ResponseEntity<ApiResponse<DailyLog>> reviewLog(
            @PathVariable Long logId,
            @PathVariable String action,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        DailyLog log = dailyLogRepository.findById(logId)
                .orElseThrow(() -> new ResourceNotFoundException("DailyLog", "id", logId));
        String feedback = body != null ? body.get("feedback") : null;

        if ("approve".equalsIgnoreCase(action)) {
            log.setApprovalStatus(LogApprovalStatus.APPROVED);
            log.setMentorFeedback(feedback != null && !feedback.isBlank() ? feedback : "Verified & approved by Technical Mentor");
            log.setVerifiedAt(LocalDateTime.now());
        } else if ("reject".equalsIgnoreCase(action)) {
            log.setApprovalStatus(LogApprovalStatus.REJECTED);
            log.setMentorFeedback(feedback != null && !feedback.isBlank() ? feedback : "Revision requested by Mentor");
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
        recordAudit("approve".equalsIgnoreCase(action) ? "LOG_APPROVED" : "LOG_REJECTED", actor, "Work log #" + logId);
        return ResponseEntity.ok(ApiResponse.success("Work log updated", updated));
    }

    // -------------------------------------------------------------------------
    // 3. CERTIFICATES LEDGER & REVOCATION (BR-07 Parity)
    // -------------------------------------------------------------------------
    @GetMapping("/certificates")
    public ResponseEntity<ApiResponse<List<Certificate>>> getAllCertificates() {
        return ResponseEntity.ok(ApiResponse.success("Issued certificates retrieved", certificateRepository.findAll()));
    }

    @PatchMapping("/certificates/{id}/revoke")
    public ResponseEntity<ApiResponse<Certificate>> toggleCertificateRevocation(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        Certificate cert = certificateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate", "id", id));
        cert.setIsRevoked(!Boolean.TRUE.equals(cert.getIsRevoked()));
        Certificate saved = certificateRepository.save(cert);
        recordAudit("CERTIFICATE_STATUS_TOGGLED", actor, saved.getCertificateId() + " revoked=" + saved.getIsRevoked());
        return ResponseEntity.ok(ApiResponse.success("Certificate status updated", saved));
    }

    // -------------------------------------------------------------------------
    // 4. INSTITUTIONAL MOUS CRUD (BR-08 Parity)
    // -------------------------------------------------------------------------
    @GetMapping("/mous")
    public ResponseEntity<ApiResponse<List<CollegeMou>>> getAllMous() {
        return ResponseEntity.ok(ApiResponse.success("All institutional MOUs retrieved", collegeMouRepository.findAll()));
    }

    @PostMapping("/mous")
    public ResponseEntity<ApiResponse<CollegeMou>> createMou(
            @RequestBody CollegeMou mou,
            @AuthenticationPrincipal UserPrincipal actor) {
        if (mou.getMouSignDate() == null) mou.setMouSignDate(LocalDate.now());
        if (mou.getValidUntil() == null) mou.setValidUntil(LocalDate.of(2029, 12, 31));
        CollegeMou saved = collegeMouRepository.save(mou);
        recordAudit("MOU_CREATED", actor, "Published MOU for " + saved.getCollegeName());
        return ResponseEntity.ok(ApiResponse.success("Institutional MOU created", saved));
    }

    @PutMapping("/mous/{id}")
    public ResponseEntity<ApiResponse<CollegeMou>> updateMou(
            @PathVariable Long id,
            @RequestBody CollegeMou patch,
            @AuthenticationPrincipal UserPrincipal actor) {
        CollegeMou existing = collegeMouRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("CollegeMou", "id", id));
        if (patch.getCollegeName() != null) existing.setCollegeName(patch.getCollegeName());
        if (patch.getAicteCollegeCode() != null) existing.setAicteCollegeCode(patch.getAicteCollegeCode());
        if (patch.getContactPerson() != null) existing.setContactPerson(patch.getContactPerson());
        if (patch.getContactEmail() != null) existing.setContactEmail(patch.getContactEmail());
        if (patch.getMouSignDate() != null) existing.setMouSignDate(patch.getMouSignDate());
        if (patch.getValidUntil() != null) existing.setValidUntil(patch.getValidUntil());
        if (patch.getActiveInternsCount() != null) existing.setActiveInternsCount(patch.getActiveInternsCount());
        CollegeMou saved = collegeMouRepository.save(existing);
        recordAudit("MOU_UPDATED", actor, "Updated MOU #" + id);
        return ResponseEntity.ok(ApiResponse.success("Institutional MOU updated", saved));
    }

    @DeleteMapping("/mous/{id}")
    public ResponseEntity<ApiResponse<String>> deleteMou(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        CollegeMou existing = collegeMouRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("CollegeMou", "id", id));
        collegeMouRepository.delete(existing);
        recordAudit("MOU_DELETED", actor, "Deleted MOU #" + id);
        return ResponseEntity.ok(ApiResponse.success("Institutional MOU #" + id + " deleted", String.valueOf(id)));
    }

    // -------------------------------------------------------------------------
    // 5. USERS & RBAC PROVISIONING CRUD (BR-04 Parity)
    // -------------------------------------------------------------------------
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<User>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.success("User registry retrieved", userRepository.findAll()));
    }

    @PostMapping("/users")
    public ResponseEntity<ApiResponse<Map<String, Object>>> provisionUser(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        String name = strVal(body.get("name")).trim();
        String email = strVal(body.get("email")).trim().toLowerCase();
        String password = strVal(body.get("password"));
        String roleStr = strVal(body.get("role")).trim().toUpperCase();
        if (roleStr.isEmpty()) roleStr = "ROLE_EVALUATOR";

        if (name.isEmpty() || email.isEmpty() || password.length() < 8) {
            throw new BadRequestException("Valid name, email, and 8+ character password are required.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists.");
        }

        Role role = Role.valueOf(roleStr);
        User created = new User();
        created.setName(name);
        created.setEmail(email);
        created.setPasswordHash(passwordEncoder.encode(password));
        created.setRole(role);
        created.setStatus(UserStatus.PENDING_VERIFICATION);
        created.setPhone(strVal(body.get("phone")).trim());
        created.setOrganizationOrCollege(strVal(body.get("organizationOrCollege"), "DIGIFOX NEO TECHNOLOGIES"));
        created.setEnrollmentNumber(strVal(body.get("enrollmentNumber"), role == Role.ROLE_TEACHER ? "FAC-DFX" : "USR-DFX"));
        created.setDesignation(strVal(body.get("designation")).trim());
        created.setQualification(strVal(body.get("qualification")).trim());
        created.setDepartmentName(strVal(body.get("departmentName")).trim());
        created.setBio(strVal(body.get("bio")).trim());
        if (body.get("experienceYears") != null) {
            try {
                created.setExperienceYears(Integer.parseInt(body.get("experienceYears").toString()));
            } catch (NumberFormatException ignored) {}
        }
        if (body.get("assignedCourseIds") instanceof List<?> rawList) {
            List<Long> courseIds = new ArrayList<>();
            for (Object item : rawList) {
                try {
                    courseIds.add(Long.parseLong(item.toString()));
                } catch (NumberFormatException ignored) {}
            }
            created.setAssignedCourseIds(courseIds);
        }

        User saved = userRepository.save(created);
        OtpService.IssueResult otp = otpService.issueOtp(saved.getEmail(), OtpService.PURPOSE_ACCOUNT_VERIFY, false);
        boolean sent = emailService.sendAccountVerificationOtpEmail(
                saved.getName(), saved.getEmail(), saved.getRole().name(), otp.otp(), saved.getOrganizationOrCollege());
        recordAudit("USER_PROVISIONED", actor, "Created " + role + " for " + email);

        Map<String, Object> result = new HashMap<>();
        result.put("id", saved.getId());
        result.put("name", saved.getName());
        result.put("email", saved.getEmail());
        result.put("role", saved.getRole().name());
        result.put("status", saved.getStatus().name());
        result.put("designation", saved.getDesignation());
        result.put("qualification", saved.getQualification());
        result.put("departmentName", saved.getDepartmentName());
        result.put("assignedCourseIds", saved.getAssignedCourseIds());
        result.put("requiresOtpVerification", true);
        result.put("emailDispatched", sent);
        return ResponseEntity.ok(ApiResponse.success("Authorized " + role + " account created for " + email, result));
    }

    @GetMapping("/users/{id}/profile")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserProfileDossier(@PathVariable Long id) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        Map<String, Object> dossier = new HashMap<>();
        dossier.put("profile", target);

        if (target.getRole() == Role.ROLE_TEACHER || target.getRole() == Role.ROLE_EVALUATOR) {
            dossier.put("profileType", "FACULTY");
            List<Internship> assignedCourses = target.getAssignedCourseIds().isEmpty()
                    ? List.of()
                    : internshipRepository.findAllById(target.getAssignedCourseIds());
            dossier.put("assignedCourses", assignedCourses);
        } else {
            dossier.put("profileType", "STUDENT");
            List<Enrollment> enrs = enrollmentRepository.findByUserId(target.getId());
            dossier.put("enrollments", enrs);
        }
        return ResponseEntity.ok(ApiResponse.success("User profile retrieved", dossier));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<ApiResponse<User>> updateUserProfileDetails(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        if (body.get("name") != null && !body.get("name").toString().trim().isEmpty()) {
            target.setName(body.get("name").toString().trim());
        }
        if (body.containsKey("phone")) target.setPhone(strVal(body.get("phone")));
        if (body.containsKey("organizationOrCollege")) target.setOrganizationOrCollege(strVal(body.get("organizationOrCollege")));
        if (body.containsKey("enrollmentNumber")) target.setEnrollmentNumber(strVal(body.get("enrollmentNumber")));
        if (body.containsKey("designation")) target.setDesignation(strVal(body.get("designation")));
        if (body.containsKey("qualification")) target.setQualification(strVal(body.get("qualification")));
        if (body.containsKey("departmentName")) target.setDepartmentName(strVal(body.get("departmentName")));
        if (body.containsKey("bio")) target.setBio(strVal(body.get("bio")));
        if (body.get("experienceYears") != null) {
            try {
                target.setExperienceYears(Integer.parseInt(body.get("experienceYears").toString()));
            } catch (NumberFormatException ignored) {}
        }
        if (body.get("assignedCourseIds") instanceof List<?> rawList) {
            List<Long> courseIds = new ArrayList<>();
            for (Object item : rawList) {
                try {
                    courseIds.add(Long.parseLong(item.toString()));
                } catch (NumberFormatException ignored) {}
            }
            target.setAssignedCourseIds(courseIds);
        }
        User saved = userRepository.save(target);
        recordAudit("USER_PROFILE_UPDATED", actor, "Updated profile for " + saved.getEmail());
        return ResponseEntity.ok(ApiResponse.success("Profile updated", saved));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<User>> updateUserStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        if (Objects.equals(id, actor.getId())) {
            throw new BadRequestException("Administrators cannot suspend their own active session.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        target.setStatus(UserStatus.valueOf(body.getOrDefault("status", "ACTIVE").toUpperCase()));
        User saved = userRepository.save(target);
        recordAudit("USER_STATUS_UPDATED", actor, saved.getEmail() + " -> " + saved.getStatus());
        return ResponseEntity.ok(ApiResponse.success("User status updated", saved));
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<ApiResponse<User>> updateUserRole(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        if (Objects.equals(id, actor.getId())) {
            throw new BadRequestException("Administrators cannot reassign their own active role.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        target.setRole(Role.valueOf(body.getOrDefault("role", "ROLE_STUDENT").toUpperCase()));
        User saved = userRepository.save(target);
        recordAudit("USER_ROLE_UPDATED", actor, saved.getEmail() + " -> " + saved.getRole());
        return ResponseEntity.ok(ApiResponse.success("User role updated", saved));
    }

    @PostMapping("/users/{id}/resend-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> resendUserActivationOtp(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        if (target.getStatus() == UserStatus.ACTIVE) {
            throw new BadRequestException("Account is already active.");
        }
        OtpService.IssueResult otp = otpService.issueOtp(target.getEmail(), OtpService.PURPOSE_ACCOUNT_VERIFY, false);
        boolean sent = emailService.sendAccountVerificationOtpEmail(
                target.getName(), target.getEmail(), target.getRole().name(), otp.otp(), target.getOrganizationOrCollege());
        recordAudit("USER_OTP_RESENT", actor, "Resent activation OTP to " + target.getEmail());
        return ResponseEntity.ok(ApiResponse.success("OTP dispatch attempted", Map.of("emailDispatched", sent)));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<ApiResponse<String>> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        if (Objects.equals(id, actor.getId())) {
            throw new BadRequestException("Administrators cannot delete their own active account.");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        userRepository.delete(target);
        recordAudit("USER_DELETED", actor, "Deleted user #" + id + " (" + target.getEmail() + ")");
        return ResponseEntity.ok(ApiResponse.success("User account #" + id + " removed", String.valueOf(id)));
    }

    // -------------------------------------------------------------------------
    // 6. COMMERCIAL SERVICE LEADS CRM & AUDIT LOGS (BR-02 Parity)
    // -------------------------------------------------------------------------
    @GetMapping("/enquiries")
    public ResponseEntity<ApiResponse<List<ServiceEnquiry>>> getAllEnquiries() {
        return ResponseEntity.ok(ApiResponse.success("Commercial service enquiries retrieved",
                serviceEnquiryRepository.findAllByOrderByCreatedAtDesc()));
    }

    @PatchMapping("/enquiries/{id}/status")
    public ResponseEntity<ApiResponse<ServiceEnquiry>> updateEnquiryPipeline(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal actor) {
        ServiceEnquiry enquiry = serviceEnquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ServiceEnquiry", "id", id));
        String nextStatus = body.getOrDefault("pipelineStatus", enquiry.getPipelineStatus()).trim().toUpperCase();
        if (!List.of("NEW", "CONTACTED", "PROPOSAL_SENT", "WON", "ARCHIVED").contains(nextStatus)) {
            throw new BadRequestException("Invalid pipeline status.");
        }
        enquiry.setPipelineStatus(nextStatus);
        if (body.containsKey("adminNotes")) {
            enquiry.setAdminNotes(body.get("adminNotes"));
        }
        ServiceEnquiry saved = serviceEnquiryRepository.save(enquiry);

        String replyMessage = body.getOrDefault("replyMessage", "").trim();
        if (!replyMessage.isEmpty()) {
            emailService.sendPlainEmail(saved.getEmail(), null,
                    "Re: [" + saved.getReferenceId() + "] " + saved.getServiceTitle(), replyMessage);
        }
        recordAudit("ENQUIRY_PIPELINE_UPDATED", actor, saved.getReferenceId() + " -> " + nextStatus);
        return ResponseEntity.ok(ApiResponse.success("Enquiry pipeline updated", saved));
    }

    @DeleteMapping("/enquiries/{id}")
    public ResponseEntity<ApiResponse<String>> deleteEnquiry(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal actor) {
        ServiceEnquiry enquiry = serviceEnquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ServiceEnquiry", "id", id));
        serviceEnquiryRepository.delete(enquiry);
        recordAudit("ENQUIRY_DELETED", actor, "Deleted enquiry " + enquiry.getReferenceId());
        return ResponseEntity.ok(ApiResponse.success("Enquiry deleted", String.valueOf(id)));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getAuditLogs() {
        return ResponseEntity.ok(ApiResponse.success("Audit logs retrieved", auditLogRepository.findTop100ByOrderByTimestampDesc()));
    }

    @GetMapping("/smtp/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSmtpStatus() {
        boolean configured = mailSenderProvider.getIfAvailable() != null;
        return ResponseEntity.ok(ApiResponse.success("SMTP status checked", Map.of("ok", configured)));
    }

    @PostMapping("/smtp/test")
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendTestEmail(@RequestBody Map<String, String> body) {
        String recipient = body.getOrDefault("to", "digifoxneotech@gmail.com");
        boolean sent = emailService.sendPlainEmail(recipient, null,
                "DIGIFOX NEO TECHNOLOGIES — SMTP Verified",
                "Automated SMTP verification test from Admin Console.");
        return ResponseEntity.ok(ApiResponse.success(sent ? "Test email sent" : "SMTP send failed", Map.of("sent", sent)));
    }

    private void recordAudit(String action, UserPrincipal actor, String details) {
        AuditLog log = new AuditLog();
        log.setAction(action);
        log.setPerformedBy(actor != null ? actor.getUsername() : "SYSTEM");
        log.setUserRole(actor != null && actor.getRole() != null ? actor.getRole().name() : "ROLE_ADMIN");
        log.setIpAddress("127.0.0.1");
        log.setDetails(details);
        auditLogRepository.save(log);
    }

    private String strVal(Object obj) {
        return obj != null ? obj.toString() : "";
    }

    private String strVal(Object obj, String fallback) {
        String s = obj != null ? obj.toString().trim() : "";
        return s.isEmpty() ? fallback : s;
    }

    private String safeStr(String s) {
        return s != null ? s : "";
    }
}
