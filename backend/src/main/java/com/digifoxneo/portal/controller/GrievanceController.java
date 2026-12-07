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
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/grievances")
@Tag(name = "6. Grievance Redressal", description = "Official ticketing and redressal pipeline for student concerns, ethics, and mentorship issues.")
public class GrievanceController {

    private final GrievanceRepository grievanceRepository;
    private final UserRepository userRepository;

    public GrievanceController(GrievanceRepository grievanceRepository, UserRepository userRepository) {
        this.grievanceRepository = grievanceRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/submit")
    @Operation(summary = "Submit Grievance Ticket", description = "Allows registered students to submit concerns regarding mentorship, attendance, ethics, or infrastructure.")
    public ResponseEntity<ApiResponse<Grievance>> submitGrievance(
            @Valid @RequestBody GrievanceRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {

        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        Grievance grievance = new Grievance();
        grievance.setUser(user);
        grievance.setCategory(request.getCategory());
        grievance.setSubject(request.getSubject());
        grievance.setDescription(request.getDescription());
        grievance.setPriority(request.getPriority() != null ? request.getPriority() : "MEDIUM");
        grievance.setStatus(GrievanceStatus.SUBMITTED);

        Grievance saved = grievanceRepository.save(grievance);
        return ResponseEntity.ok(ApiResponse.success("Grievance ticket created with ID: #" + saved.getId(), saved));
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

    @PatchMapping("/admin/resolve/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Resolve Grievance (Admin)", description = "Updates grievance status and logs official action taken.")
    public ResponseEntity<ApiResponse<Grievance>> resolveTicket(
            @PathVariable Long id,
            @RequestParam GrievanceStatus status,
            @RequestParam String resolutionNotes) {

        Grievance grievance = grievanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Grievance", "id", id));

        grievance.setStatus(status);
        grievance.setAdminResponse(resolutionNotes);
        if (status == GrievanceStatus.RESOLVED || status == GrievanceStatus.ACTION_TAKEN) {
            grievance.setResolvedAt(LocalDateTime.now());
        }

        Grievance updated = grievanceRepository.save(grievance);
        return ResponseEntity.ok(ApiResponse.success("Grievance ticket updated", updated));
    }
}

