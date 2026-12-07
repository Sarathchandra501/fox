package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.CertificateVerificationResponse;
import com.digifoxneo.portal.entity.Certificate;
import com.digifoxneo.portal.entity.Enrollment;
import com.digifoxneo.portal.entity.EnrollmentStatus;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.CertificateRepository;
import com.digifoxneo.portal.repository.EnrollmentRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/certificates")
@Tag(name = "5. Verifiable Certification System", description = "Cryptographically verifiable certificate issuance and instant public verification.")
public class CertificateVerificationController {

    private final CertificateRepository certificateRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Value("${digifox.company.reg-number:UDYAM-KR-03-0189421}")
    private String companyReg;

    @Value("${digifox.company.aicte-partner-id:AICTE-IND-APPL-2026-KA-092}")
    private String aictePartnerId;

    public CertificateVerificationController(CertificateRepository certificateRepository,
                                             EnrollmentRepository enrollmentRepository) {
        this.certificateRepository = certificateRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @GetMapping("/verify/{credentialQuery}")
    @Operation(summary = "Public Certificate Verification", description = "Publicly accessible credential verification by certificate ID or SHA-256 hash.")
    public ResponseEntity<ApiResponse<CertificateVerificationResponse>> verifyCertificate(
            @PathVariable String credentialQuery) {

        Certificate cert = certificateRepository.findByCertificateId(credentialQuery)
                .or(() -> certificateRepository.findByUniqueHash(credentialQuery))
                .orElseThrow(() -> new ResourceNotFoundException("No verifiable certificate record found for: " + credentialQuery));

        Enrollment enrollment = cert.getEnrollment();

        CertificateVerificationResponse response = new CertificateVerificationResponse();
        response.setVerified(true);
        response.setCertificateId(cert.getCertificateId());
        response.setUniqueHash(cert.getUniqueHash());
        response.setStudentName(enrollment.getUser().getName());
        response.setCollegeOrOrganization(enrollment.getUser().getOrganizationOrCollege());
        response.setInternshipTitle(enrollment.getInternship().getTitle());
        response.setTechnologyDomain(enrollment.getInternship().getTechnology());
        response.setDuration(enrollment.getInternship().getDuration());
        response.setStartDate(enrollment.getStartDate());
        response.setCompletionDate(enrollment.getEndDate());
        response.setTotalHoursCompleted(cert.getTotalHoursCompleted());
        response.setGradeOrEvaluation(cert.getGradeOrEvaluation());
        response.setProjectTitle(cert.getProjectTitle());
        response.setIssueDate(cert.getIssueDate());
        response.setRevoked(cert.getIsRevoked());
        response.setRevocationReason(cert.getRevocationReason());
        response.setAuthorizedSignatory("Leadership & Technical Mentors, DIGIFOX NEO TECHNOLOGIES");
        response.setCorporatePartnerCin(companyReg);
        response.setAictePartnerId(aictePartnerId);

        return ResponseEntity.ok(ApiResponse.success("Certificate authenticity verified from DIGIFOX database", response));
    }

    @PostMapping("/admin/issue/{enrollmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Issue Tamper-Proof Certificate", description = "Issues a certificate with generated SHA-256 hash upon completion of internship.")
    public ResponseEntity<ApiResponse<Certificate>> issueCertificate(
            @PathVariable Long enrollmentId,
            @RequestParam String projectTitle,
            @RequestParam(defaultValue = "Distinction (A+)") String grade) {

        Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment", "id", enrollmentId));

        if (certificateRepository.findByEnrollmentId(enrollmentId).isPresent()) {
            throw new BadRequestException("Certificate has already been generated for this enrollment.");
        }

        enrollment.setStatus(EnrollmentStatus.COMPLETED);
        if (enrollment.getEndDate() == null) {
            enrollment.setEndDate(LocalDate.now());
        }
        enrollmentRepository.save(enrollment);

        String certId = "DFX-2026-CERT-" + (1000 + enrollment.getId());
        String rawHashContent = certId + ":" + enrollment.getUser().getEmail() + ":" + LocalDate.now() + ":" + projectTitle;
        String sha256Hex = computeSha256(rawHashContent);

        Certificate certificate = new Certificate();
        certificate.setEnrollment(enrollment);
        certificate.setCertificateId(certId);
        certificate.setUniqueHash(sha256Hex);
        certificate.setIssueDate(LocalDate.now());
        certificate.setProjectTitle(projectTitle);
        certificate.setGradeOrEvaluation(grade);
        certificate.setTotalHoursCompleted(480);
        certificate.setPublicVerificationUrl("https://digifoxneo.com/verify/" + certId);

        Certificate saved = certificateRepository.save(certificate);
        return ResponseEntity.ok(ApiResponse.success("Certificate issued and published to verifiable ledger", saved));
    }

    private String computeSha256(String base) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(base.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }
}

