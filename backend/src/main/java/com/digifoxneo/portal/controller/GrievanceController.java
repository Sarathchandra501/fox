package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.GrievanceRequest;
import com.digifoxneo.portal.entity.Grievance;
import com.digifoxneo.portal.entity.GrievanceStatus;
import com.digifoxneo.portal.entity.Role;
import com.digifoxneo.portal.entity.User;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.GrievanceRepository;
import com.digifoxneo.portal.repository.UserRepository;
import com.digifoxneo.portal.security.UserPrincipal;
import com.digifoxneo.portal.service.EmailService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/grievances")
@Tag(name = "6. Grievance Redressal", description = "Official ticketing and redressal pipeline for student concerns, ethics, and mentorship issues.")
public class GrievanceController {

    private final GrievanceRepository grievanceRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    public GrievanceController(GrievanceRepository grievanceRepository,
                               UserRepository userRepository,
                               EmailService emailService) {
        this.grievanceRepository = grievanceRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @PostMapping("/submit")
    @Operation(summary = "Submit Grievance Ticket", description = "Allows authenticated users to submit grievance tickets tied to their registered email.")
    public ResponseEntity<ApiResponse<Grievance>> submitGrievance(
            @Valid @RequestBody GrievanceRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        Grievance grievance = new Grievance();
        grievance.setUser(user);
        grievance.setRequesterEmail(user.getEmail());
        grievance.setCategory(request.getCategory());
        grievance.setSubject(request.getSubject());
        grievance.setDescription(request.getDescription());
        grievance.setPriority("MEDIUM");
        grievance.setStatus(GrievanceStatus.SUBMITTED);
        grievance.setAssignedDesk("Academic & Grievance Redressal Cell");
        grievance.setSlaHours(0);

        Grievance saved = grievanceRepository.save(grievance);
        String sequentialCode = String.format("DFX-TKT-%d-%04d", LocalDateTime.now().getYear(), saved.getId());
        saved.setTicketCode(sequentialCode);
        saved = grievanceRepository.save(saved);

        emailService.sendGrievanceNotification(
                saved.getId(),
                user.getName(),
                user.getEmail(),
                saved.getSubject(),
                saved.getPriority(),
                saved.getDescription()
        );
        return ResponseEntity.ok(ApiResponse.success(
                "Ticket " + sequentialCode + " logged for registered email " + user.getEmail(), saved));
    }

    @GetMapping("/my-tickets")
    @Operation(summary = "Get Student's Tickets", description = "Retrieves status and admin resolution remarks for tickets lodged by current student.")
    public ResponseEntity<ApiResponse<List<Grievance>>> getMyTickets(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<Grievance> tickets = grievanceRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(tickets));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Get All Grievance Tickets (Admin)", description = "Lists all redressal tickets across all students.")
    public ResponseEntity<ApiResponse<List<Grievance>>> getAllTickets() {
        List<Grievance> list = grievanceRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PatchMapping({"/admin/{id}/resolve", "/admin/resolve/{id}"})
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Resolve Grievance (Admin)", description = "Updates grievance status and logs official action taken.")
    public ResponseEntity<ApiResponse<Grievance>> resolveTicket(
            @PathVariable Long id,
            @RequestParam(required = false) GrievanceStatus status,
            @RequestParam(required = false) String resolutionNotes,
            @RequestBody(required = false) java.util.Map<String, Object> body) {

        Grievance grievance = grievanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grievance", "id", id));

        GrievanceStatus finalStatus = status != null ? status : GrievanceStatus.RESOLVED;
        if (body != null && body.get("status") != null && !body.get("status").toString().isBlank()) {
            finalStatus = GrievanceStatus.valueOf(body.get("status").toString().trim().toUpperCase());
        }
        String finalNotes = resolutionNotes;
        if ((finalNotes == null || finalNotes.isBlank()) && body != null && body.get("adminResponse") != null) {
            finalNotes = body.get("adminResponse").toString().trim();
        }
        if (finalNotes == null || finalNotes.isBlank()) {
            finalNotes = "Reviewed and resolved by Grievance Officer.";
        }

        grievance.setStatus(finalStatus);
        grievance.setAdminResponse(finalNotes);
        if (finalStatus == GrievanceStatus.RESOLVED || finalStatus == GrievanceStatus.ACTION_TAKEN) {
            grievance.setResolvedAt(LocalDateTime.now());
        }

        Grievance updated = grievanceRepository.save(grievance);
        if (updated.getUser() != null) {
            emailService.sendGrievanceResolutionEmail(
                    updated.getId(),
                    updated.getUser().getEmail(),
                    updated.getStatus().name(),
                    finalNotes
            );
        }
        return ResponseEntity.ok(ApiResponse.success("Grievance ticket updated", updated));
    }
}

