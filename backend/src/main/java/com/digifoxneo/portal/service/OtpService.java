package com.digifoxneo.portal.service;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory timed OTP and password-reset token manager for account verification and recovery.
 */
@Service
public class OtpService {

    public static final String PURPOSE_ACCOUNT_VERIFY = "ACCOUNT_VERIFY";
    public static final String PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";

    private static final long OTP_TTL_MILLIS = 10 * 60 * 1000L;
    private static final long RESEND_COOLDOWN_MILLIS = 30 * 1000L;
    private static final int MAX_ATTEMPTS = 5;

    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final Map<String, ResetTokenEntry> resetTokenStore = new ConcurrentHashMap<>();

    public IssueResult issueOtp(String email, String purpose, boolean enforceCooldown) {
        String normalizedEmail = email.trim().toLowerCase();
        String key = purpose + ":" + normalizedEmail;
        long now = Instant.now().toEpochMilli();

        OtpEntry existing = otpStore.get(key);
        if (enforceCooldown && existing != null && now < existing.resendAvailableAt) {
            long waitSec = (long) Math.ceil((existing.resendAvailableAt - now) / 1000.0);
            return new IssueResult(true, waitSec, null);
        }

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        String salt = UUID.randomUUID().toString();
        OtpEntry entry = new OtpEntry(
                salt,
                hashOtp(salt, otp),
                now + OTP_TTL_MILLIS,
                now + RESEND_COOLDOWN_MILLIS
        );
        otpStore.put(key, entry);
        return new IssueResult(false, 0, otp);
    }

    public VerifyResult verifyOtp(String email, String purpose, String code) {
        String normalizedEmail = email.trim().toLowerCase();
        String key = purpose + ":" + normalizedEmail;
        OtpEntry entry = otpStore.get(key);
        long now = Instant.now().toEpochMilli();

        if (entry == null) {
            return new VerifyResult(false, 400, "No active OTP found for this email. Please request a new code.");
        }
        if (now > entry.expiresAt) {
            otpStore.remove(key);
            return new VerifyResult(false, 400, "OTP has expired (10-minute limit). Please request a new code.");
        }

        String cleanCode = code == null ? "" : code.replaceAll("\\s+", "");
        if (!cleanCode.matches("\\d{6}")) {
            return new VerifyResult(false, 400, "Please enter a valid 6-digit numeric OTP.");
        }

        String candidateHash = hashOtp(entry.salt, cleanCode);
        if (!MessageDigest.isEqual(candidateHash.getBytes(StandardCharsets.UTF_8),
                entry.codeHash.getBytes(StandardCharsets.UTF_8))) {
            entry.attempts++;
            if (entry.attempts >= MAX_ATTEMPTS) {
                otpStore.remove(key);
                return new VerifyResult(false, 429, "Too many invalid OTP attempts. Please request a fresh code.");
            }
            int remaining = MAX_ATTEMPTS - entry.attempts;
            return new VerifyResult(false, 400, "Invalid OTP. " + remaining + " attempts remaining.");
        }

        otpStore.remove(key);
        return new VerifyResult(true, 200, "Verified");
    }

    public String createResetToken(String email) {
        String token = UUID.randomUUID().toString();
        resetTokenStore.put(token, new ResetTokenEntry(email.trim().toLowerCase(),
                Instant.now().toEpochMilli() + OTP_TTL_MILLIS));
        return token;
    }

    public boolean consumeResetToken(String email, String token) {
        if (token == null || token.isBlank()) return false;
        ResetTokenEntry entry = resetTokenStore.get(token);
        if (entry == null) return false;
        if (Instant.now().toEpochMilli() > entry.expiresAt) {
            resetTokenStore.remove(token);
            return false;
        }
        if (!entry.email.equalsIgnoreCase(email.trim())) {
            return false;
        }
        resetTokenStore.remove(token);
        return true;
    }

    private String hashOtp(String salt, String otp) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((salt + ":" + otp).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    public record IssueResult(boolean cooldown, long waitSeconds, String otp) {}

    public record VerifyResult(boolean valid, int statusCode, String message) {}

    private static class OtpEntry {
        final String salt;
        final String codeHash;
        final long expiresAt;
        final long resendAvailableAt;
        int attempts = 0;

        OtpEntry(String salt, String codeHash, long expiresAt, long resendAvailableAt) {
            this.salt = salt;
            this.codeHash = codeHash;
            this.expiresAt = expiresAt;
            this.resendAvailableAt = resendAvailableAt;
        }
    }

    private record ResetTokenEntry(String email, long expiresAt) {}
}
