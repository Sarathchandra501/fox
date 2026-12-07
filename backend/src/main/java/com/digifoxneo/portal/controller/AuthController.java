package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.AuthRequest;
import com.digifoxneo.portal.dto.AuthResponse;
import com.digifoxneo.portal.entity.Role;
import com.digifoxneo.portal.entity.User;
import com.digifoxneo.portal.entity.UserStatus;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.repository.UserRepository;
import com.digifoxneo.portal.security.JwtTokenProvider;
import com.digifoxneo.portal.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "1. Authentication & RBAC", description = "Endpoints for login, registration, and session verification across Admin, Student, and Evaluator roles.")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthController(AuthenticationManager authenticationManager,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and issue JWT", description = "Validates credentials and returns JWT with role-based claims.")
    public ResponseEntity<ApiResponse<AuthResponse>> authenticateUser(@Valid @RequestBody AuthRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()
                )
        );

        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        String expectedRole = loginRequest.getExpectedRole();
        if (expectedRole != null && !expectedRole.isBlank()
                && !userPrincipal.getRole().name().equalsIgnoreCase(expectedRole.trim())) {
            throw new AccessDeniedException(
                    "Authorization denied: Account holds role " + userPrincipal.getRole().name()
                            + " and is not authorized for " + expectedRole.trim() + " login."
            );
        }

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        AuthResponse response = new AuthResponse(
                jwt,
                userPrincipal.getId(),
                userPrincipal.getName(),
                userPrincipal.getUsername(),
                userPrincipal.getRole()
        );

        return ResponseEntity.ok(ApiResponse.success("Authentication successful", response));
    }

    @PostMapping("/register/student")
    @Operation(summary = "Student/Intern Self-Registration", description = "Registers an intern student under affiliated educational institutions.")
    public ResponseEntity<ApiResponse<String>> registerStudent(@Valid @RequestBody User registrationUser) {
        if (userRepository.existsByEmail(registrationUser.getEmail())) {
            throw new BadRequestException("Email is already registered in DIGIFOX portal.");
        }

        registrationUser.setPasswordHash(passwordEncoder.encode(registrationUser.getPasswordHash()));
        registrationUser.setRole(Role.ROLE_STUDENT);
        registrationUser.setStatus(UserStatus.ACTIVE); // Auto-activate or set to PENDING_VERIFICATION based on college validation

        userRepository.save(registrationUser);
        return ResponseEntity.ok(ApiResponse.success("Intern registration completed successfully. You may now log in.", registrationUser.getEmail()));
    }

    @GetMapping("/me")
    @Operation(summary = "Current User Profile", description = "Returns the authenticated user details from the JWT SecurityContext.")
    public ResponseEntity<ApiResponse<UserPrincipal>> getCurrentUser(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(ApiResponse.success(currentUser));
    }
}

