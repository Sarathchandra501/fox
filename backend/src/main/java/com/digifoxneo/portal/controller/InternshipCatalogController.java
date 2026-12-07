package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.entity.Internship;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.InternshipRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/internships")
@Tag(name = "2. Internship Catalog", description = "Industry-aligned technical training curriculum and internship listings.")
public class InternshipCatalogController {

    private final InternshipRepository internshipRepository;

    public InternshipCatalogController(InternshipRepository internshipRepository) {
        this.internshipRepository = internshipRepository;
    }

    @GetMapping("/catalog")
    @Operation(summary = "Get Public Internship Catalog", description = "Retrieves all active internship programs mapped to technical standards.")
    public ResponseEntity<ApiResponse<List<Internship>>> getAllActiveInternships() {
        List<Internship> programs = internshipRepository.findByIsActiveTrue();
        return ResponseEntity.ok(ApiResponse.success("Active programs fetched successfully", programs));
    }

    @GetMapping("/catalog/{id}")
    @Operation(summary = "Get Internship Program Details", description = "Retrieves full syllabus, prerequisites, and curriculum codes for a specific program.")
    public ResponseEntity<ApiResponse<Internship>> getInternshipById(@PathVariable Long id) {
        Internship internship = internshipRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Internship", "id", id));
        return ResponseEntity.ok(ApiResponse.success(internship));
    }

    @PostMapping("/admin/create")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create New Internship Program", description = "Admin-only endpoint to add new industry-partnered internship curricula.")
    public ResponseEntity<ApiResponse<Internship>> createInternship(@RequestBody Internship internship) {
        Internship saved = internshipRepository.save(internship);
        return ResponseEntity.ok(ApiResponse.success("Internship program created successfully", saved));
    }
}

