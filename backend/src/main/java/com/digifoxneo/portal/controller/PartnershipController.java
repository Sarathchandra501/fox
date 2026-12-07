package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.entity.CollegeMou;
import com.digifoxneo.portal.repository.CollegeMouRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/partnerships")
@Tag(name = "7. College Accreditations & MOUs", description = "Institutional tie-ups with engineering and technical colleges.")
public class PartnershipController {

    private final CollegeMouRepository collegeMouRepository;

    public PartnershipController(CollegeMouRepository collegeMouRepository) {
        this.collegeMouRepository = collegeMouRepository;
    }

    @GetMapping("/mous")
    @Operation(summary = "Get Institutional MOUs", description = "Returns active institutional tie-ups and partner colleges.")
    public ResponseEntity<ApiResponse<List<CollegeMou>>> getActiveMous() {
        List<CollegeMou> list = collegeMouRepository.findByIsVerifiedTrueOrderByMouSignDateDesc();
        return ResponseEntity.ok(ApiResponse.success("Institutional MOUs retrieved", list));
    }
}

