package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.EvaluatorAuditDTO;
import com.digifoxneo.portal.entity.Enrollment;
import com.digifoxneo.portal.entity.Role;
import com.digifoxneo.portal.repository.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/v1/evaluator")
@PreAuthorize("hasAnyRole('EVALUATOR', 'ADMIN')")
@Tag(name = "4. Academic Evaluator & Audit System", description = "Read-only validation metrics for academic inspection committees and university training heads.")
public class EvaluatorAuditController {

    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DailyLogRepository dailyLogRepository;
    private final CertificateRepository certificateRepository;
    private final CollegeMouRepository collegeMouRepository;
    private final GrievanceRepository grievanceRepository;

    public EvaluatorAuditController(UserRepository userRepository,
                                    EnrollmentRepository enrollmentRepository,
                                    DailyLogRepository dailyLogRepository,
                                    CertificateRepository certificateRepository,
                                    CollegeMouRepository collegeMouRepository,
                                    GrievanceRepository grievanceRepository) {
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.dailyLogRepository = dailyLogRepository;
        this.certificateRepository = certificateRepository;
        this.collegeMouRepository = collegeMouRepository;
        this.grievanceRepository = grievanceRepository;
    }

    @GetMapping("/summary")
    @Operation(summary = "Get Academic Audit Summary", description = "Read-only summary of student numbers, completion rates, log approvals, and MOU records.")
    public ResponseEntity<ApiResponse<EvaluatorAuditDTO>> getAuditSummary() {
        long totalStudents = userRepository.countByRole(Role.ROLE_STUDENT);
        long activeInternships = enrollmentRepository.countActiveEnrollments();
        long completed = enrollmentRepository.countCompletedEnrollments();
        long totalCertificates = certificateRepository.count();
        long totalMous = collegeMouRepository.count();
        long pendingGrievances = grievanceRepository.count();

        double completionRate = (activeInternships + completed > 0)
                ? ((double) completed / (activeInternships + completed)) * 100.0
                : 0.0;

        List<Enrollment> enrollments = enrollmentRepository.findAll();
        List<EvaluatorAuditDTO.StudentAuditRecord> records = new ArrayList<>();

        for (Enrollment e : enrollments) {
            EvaluatorAuditDTO.StudentAuditRecord rec = new EvaluatorAuditDTO.StudentAuditRecord();
            rec.setEnrollmentId(e.getId());
            rec.setStudentName(e.getUser().getName());
            rec.setCollege(e.getUser().getOrganizationOrCollege());
            rec.setInternshipTitle(e.getInternship().getTitle());
            rec.setStatus(e.getStatus().name());
            
            long approvedCount = dailyLogRepository.countApprovedLogsByEnrollmentId(e.getId());
            BigDecimal approvedHours = dailyLogRepository.sumApprovedHoursByEnrollmentId(e.getId());

            rec.setLogsApprovedCount((int) approvedCount);
            rec.setTotalHoursLogged(approvedHours != null ? approvedHours.doubleValue() : 0.0);
            rec.setAttendancePercentage(e.getAttendancePercentage() != null ? e.getAttendancePercentage().doubleValue() : 0.0);

            records.add(rec);
        }

        EvaluatorAuditDTO dto = new EvaluatorAuditDTO();
        dto.setTotalRegisteredStudents(totalStudents);
        dto.setActiveInternshipsCount(activeInternships);
        dto.setTotalCompletedInternships(completed);
        dto.setOverallCompletionRate(Math.round(completionRate * 100.0) / 100.0);
        dto.setVerifiedCertificatesIssued(totalCertificates);
        dto.setTotalInstitutionalMous(totalMous);
        dto.setPendingGrievances(pendingGrievances);
        dto.setRecentAudits(records);

        return ResponseEntity.ok(ApiResponse.success("Audit metrics compiled successfully", dto));
    }
}

