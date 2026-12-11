package com.digifoxneo.portal.config;

import com.digifoxneo.portal.entity.Role;
import com.digifoxneo.portal.entity.User;
import com.digifoxneo.portal.entity.UserStatus;
import com.digifoxneo.portal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Ensures the primary Corporate Administrator account exists without relying on dummy demo logins.
 */
@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${digifox.admin.email:digifoxneotech@gmail.com}")
    private String adminEmail;

    @Value("${digifox.admin.password:}")
    private String adminPassword;

    public AdminBootstrapRunner(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            return;
        }
        String normalized = adminEmail.trim().toLowerCase();
        userRepository.findByEmail(normalized).orElseGet(() -> {
            User admin = new User();
            admin.setName("DIGIFOX Executive Admin");
            admin.setEmail(normalized);
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ROLE_ADMIN);
            admin.setStatus(UserStatus.ACTIVE);
            admin.setPhone("+91 7780376984");
            admin.setOrganizationOrCollege("DIGIFOX NEO TECHNOLOGIES");
            admin.setEnrollmentNumber("EMP-DFX-001");
            return userRepository.save(admin);
        });
    }
}
