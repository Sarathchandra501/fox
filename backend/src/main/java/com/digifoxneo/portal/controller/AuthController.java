package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.dto.AuthRequest;
import com.digifoxneo.portal.dto.AuthResponse;
import com.digifoxneo.portal.entity.Role;
import com.digifoxneo.portal.entity.User;
import com.digifoxneo.portal.entity.UserStatus;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.exception.ResourceNotFoundException;
import com.digifoxneo.portal.repository.UserRepository;
import com.digifoxneo.portal.security.JwtTokenProvider;
import com.digifoxneo.portal.security.UserPrincipal;
import com.digifoxneo.portal.service.EmailService;
import com.digifoxneo.portal.service.OtpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "1. Authentication & RBAC", description = "Endpoints for login, registration, and session verification across Admin, Student, and Evaluator roles.")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final EmailService emailService;
    private final OtpService otpService;

    public AuthController(AuthenticationManager authenticationManager,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtTokenProvider tokenProvider,
                          EmailService emailService,
                          OtpService otpService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.emailService = emailService;
        this.otpService = otpService;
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

    @PostMapping({"/register/student", "/register"})
    @Operation(summary = "Multi-Role Account Registration with Email OTP", description = "Registers an account in PENDING_VERIFICATION state and sends an exclusive 6-digit OTP email.")
    public ResponseEntity<ApiResponse<Map<String, Object>>> registerStudent(@Valid @RequestBody User registrationUser) {
        User existing = userRepository.findByEmail(registrationUser.getEmail()).orElse(null);
        if (existing != null && existing.getStatus() != UserStatus.PENDING_VERIFICATION) {
            throw new BadRequestException("Email is already registered in DIGIFOX portal.");
        }

        if (registrationUser.getRole() != null && registrationUser.getRole() != Role.ROLE_STUDENT) {
            throw new AccessDeniedException(
                    "Public self-registration is restricted to Student Intern accounts. Privileged roles must be provisioned by a Corporate Administrator."
            );
        }
        Role assignedRole = Role.ROLE_STUDENT;
        User target = existing != null ? existing : registrationUser;
        if (existing != null) {
            target.setName(registrationUser.getName());
            target.setPhone(registrationUser.getPhone());
            target.setOrganizationOrCollege(registrationUser.getOrganizationOrCollege());
            target.setEnrollmentNumber(registrationUser.getEnrollmentNumber());
        }
        target.setPasswordHash(passwordEncoder.encode(registrationUser.getPasswordHash()));
        target.setRole(assignedRole);
        target.setStatus(UserStatus.PENDING_VERIFICATION);

        userRepository.save(target);
        OtpService.IssueResult otpResult = otpService.issueOtp(target.getEmail(), OtpService.PURPOSE_ACCOUNT_VERIFY, false);
        boolean sent = emailService.sendAccountVerificationOtpEmail(
                target.getName(),
                target.getEmail(),
                assignedRole.name(),
                otpResult.otp(),
                target.getOrganizationOrCollege()
        );

        Map<String, Object> payload = new HashMap<>();
        payload.put("email", target.getEmail());
        payload.put("role", assignedRole.name());
        payload.put("requiresOtpVerification", true);
        payload.put("emailDispatched", sent);
        return ResponseEntity.status(sent ? HttpStatus.CREATED : HttpStatus.BAD_GATEWAY)
                .body(sent
                        ? ApiResponse.success("Verification OTP sent to " + target.getEmail(), payload)
                        : new ApiResponse<>(false, "Account created, but SMTP email delivery failed.", payload));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> verifyRegistrationOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        String otp = body.getOrDefault("otp", "").trim();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        if (user.getStatus() == UserStatus.ACTIVE) {
            return ResponseEntity.ok(ApiResponse.success("Account is already verified.", Map.of("email", user.getEmail())));
        }

        OtpService.VerifyResult result = otpService.verifyOtp(email, OtpService.PURPOSE_ACCOUNT_VERIFY, otp);
        if (!result.valid()) {
            return ResponseEntity.status(result.statusCode()).body(ApiResponse.error(result.message()));
        }

        user.setStatus(UserStatus.ACTIVE);
        userRepository.save(user);
        emailService.sendAccountActivatedEmail(user.getName(), user.getEmail(), user.getRole().name(), user.getOrganizationOrCollege());

        return ResponseEntity.ok(ApiResponse.success("Email verified successfully! Your account is now active.",
                Map.of("email", user.getEmail(), "role", user.getRole().name())));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> resendOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        String purpose = body.getOrDefault("purpose", OtpService.PURPOSE_ACCOUNT_VERIFY).trim().toUpperCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        OtpService.IssueResult issue = otpService.issueOtp(email, purpose, true);
        if (issue.cooldown()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(ApiResponse.error("Please wait " + issue.waitSeconds() + "s before requesting another OTP."));
        }

        boolean sent = OtpService.PURPOSE_PASSWORD_RESET.equals(purpose)
                ? emailService.sendPasswordResetOtpEmail(user.getName(), user.getEmail(), user.getRole().name(), issue.otp())
                : emailService.sendAccountVerificationOtpEmail(user.getName(), user.getEmail(), user.getRole().name(), issue.otp(), user.getOrganizationOrCollege());

        return ResponseEntity.status(sent ? HttpStatus.OK : HttpStatus.BAD_GATEWAY)
                .body(sent
                        ? ApiResponse.success("A fresh 6-digit OTP has been sent to " + user.getEmail(), Map.of("email", user.getEmail()))
                        : ApiResponse.error("Unable to deliver OTP via SMTP."));
    }

    @PostMapping("/forgot-password/initiate")
    public ResponseEntity<ApiResponse<Map<String, Object>>> forgotPasswordInitiate(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new AccessDeniedException("This account is suspended.");
        }

        OtpService.IssueResult issue = otpService.issueOtp(user.getEmail(), OtpService.PURPOSE_PASSWORD_RESET, false);
        boolean sent = emailService.sendPasswordResetOtpEmail(user.getName(), user.getEmail(), user.getRole().name(), issue.otp());
        Map<String, Object> data = Map.of("exists", true, "email", user.getEmail(), "role", user.getRole().name(), "emailDispatched", sent);
        return ResponseEntity.status(sent ? HttpStatus.OK : HttpStatus.BAD_GATEWAY)
                .body(sent
                        ? ApiResponse.success("Account confirmed. Password reset OTP sent to " + user.getEmail(), data)
                        : new ApiResponse<>(false, "SMTP failed to deliver password reset OTP.", data));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> forgotPasswordVerifyOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        String otp = body.getOrDefault("otp", "").trim();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        OtpService.VerifyResult result = otpService.verifyOtp(email, OtpService.PURPOSE_PASSWORD_RESET, otp);
        if (!result.valid()) {
            return ResponseEntity.status(result.statusCode()).body(ApiResponse.error(result.message()));
        }

        String resetToken = otpService.createResetToken(user.getEmail());
        return ResponseEntity.ok(ApiResponse.success("OTP verified.", Map.of("verified", true, "resetToken", resetToken, "email", user.getEmail())));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<ApiResponse<Map<String, Object>>> forgotPasswordReset(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        String resetToken = body.getOrDefault("resetToken", "");
        String newPassword = body.getOrDefault("newPassword", "");
        String confirmPassword = body.getOrDefault("confirmPassword", "");

        if (newPassword.length() < 8 || !newPassword.equals(confirmPassword)) {
            throw new BadRequestException("Password must be at least 8 characters and match confirmation.");
        }
        if (!otpService.consumeResetToken(email, resetToken)) {
            throw new BadRequestException("Invalid or expired password reset session.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        if (user.getStatus() == UserStatus.PENDING_VERIFICATION) {
            user.setStatus(UserStatus.ACTIVE);
        }
        userRepository.save(user);
        emailService.sendPasswordResetSuccessEmail(user.getName(), user.getEmail(), user.getRole().name());

        return ResponseEntity.ok(ApiResponse.success("Password updated successfully.", Map.of("email", user.getEmail())));
    }

    @GetMapping("/me")
    @Operation(summary = "Current User Profile", description = "Returns the authenticated user details from the JWT SecurityContext.")
    public ResponseEntity<ApiResponse<UserPrincipal>> getCurrentUser(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(ApiResponse.success(currentUser));
    }

    @PutMapping("/me")
    @Operation(summary = "Update Current User Profile", description = "Allows authenticated users/students to update name, phone, college/organization, and enrollment ID.")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateCurrentUser(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        Object nameObj = body.get("name");
        if (nameObj != null && !nameObj.toString().trim().isEmpty()) {
            String trimmedName = nameObj.toString().trim();
            if (trimmedName.length() < 2) {
                throw new BadRequestException("Full name must be at least 2 characters.");
            }
            user.setName(trimmedName);
        }
        if (body.containsKey("phone")) {
            user.setPhone(body.get("phone") != null ? body.get("phone").toString().trim() : "");
        }
        if (body.containsKey("organizationOrCollege")) {
            user.setOrganizationOrCollege(
                    body.get("organizationOrCollege") != null ? body.get("organizationOrCollege").toString().trim() : ""
            );
        }
        if (body.containsKey("enrollmentNumber")) {
            user.setEnrollmentNumber(
                    body.get("enrollmentNumber") != null ? body.get("enrollmentNumber").toString().trim().toUpperCase() : ""
            );
        }

        User saved = userRepository.save(user);
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", saved.getId());
        profile.put("name", saved.getName());
        profile.put("email", saved.getEmail());
        profile.put("role", saved.getRole().name());
        profile.put("status", saved.getStatus().name());
        profile.put("phone", saved.getPhone());
        profile.put("organizationOrCollege", saved.getOrganizationOrCollege());
        profile.put("enrollmentNumber", saved.getEnrollmentNumber());

        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", profile));
    }
}

