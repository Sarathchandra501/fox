package com.digifoxneo.portal.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

/**
 * Transactional and security OTP SMTP email service (Gmail STARTTLS).
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${digifox.mail.from:digifoxneotech@gmail.com}")
    private String fromAddress;

    @Value("${digifox.mail.notify-to:digifoxneotech@gmail.com}")
    private String notifyToAddress;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean sendPlainEmail(String to, String replyTo, String subject, String body) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            log.warn("JavaMailSender bean unavailable; skipping email to {}", to);
            return false;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(to);
            if (replyTo != null && !replyTo.isBlank()) {
                message.setReplyTo(replyTo);
            }
            message.setSubject(subject);
            message.setText(body);
            sender.send(message);
            return true;
        } catch (Exception ex) {
            log.warn("Failed to send plain email to {}: {}", to, ex.getMessage());
            return false;
        }
    }

    public boolean sendHtmlEmail(String to, String replyTo, String subject, String textFallback, String htmlBody) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            log.warn("JavaMailSender bean unavailable; skipping HTML email to {}", to);
            return false;
        }
        try {
            MimeMessage mimeMessage = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress);
            helper.setTo(to);
            if (replyTo != null && !replyTo.isBlank()) {
                helper.setReplyTo(replyTo);
            }
            helper.setSubject(subject);
            helper.setText(textFallback != null ? textFallback : "", htmlBody);
            sender.send(mimeMessage);
            return true;
        } catch (Exception ex) {
            log.warn("Failed to send HTML email to {}: {}", to, ex.getMessage());
            return false;
        }
    }

    public boolean sendAccountVerificationOtpEmail(String name, String email, String role, String otp, String organization) {
        String displayName = safe(name, "Portal Member");
        String roleLabel = formatRole(role);
        String org = safe(organization, "DIGIFOX NEO Portal");

        String bodyHtml = "<p style=\"margin:0 0 14px 0;font-size:15px;color:#0f172a;\">Dear <strong>" + esc(displayName) + "</strong>,</p>"
                + "<p style=\"margin:0 0 16px 0;color:#334155;\">Welcome to <strong>DIGIFOX NEO TECHNOLOGIES</strong>. Enter the one-time verification code below to activate your account.</p>"
                + buildOtpVaultHtml(otp, "ACCOUNT ACTIVATION OTP")
                + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" width=\"100%\" style=\"background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;\">"
                + "<tr><td style=\"padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;width:36%;\">Registered Email</td><td style=\"padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;\">" + esc(email) + "</td></tr>"
                + "<tr><td style=\"padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;\">Assigned Role</td><td style=\"padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#8a5d14;\">" + esc(roleLabel) + "</td></tr>"
                + "<tr><td style=\"padding:12px 18px;font-size:12px;color:#64748b;\">Institution / Unit</td><td style=\"padding:12px 18px;font-size:13px;font-weight:600;color:#0f172a;\">" + esc(org) + "</td></tr>"
                + "</table>"
                + "<div style=\"background-color:#fffbeb;border-left:4px solid #C68A2B;padding:12px 16px;font-size:12.5px;color:#78350f;border-radius:6px;\"><strong>Security Notice:</strong> This passcode expires in 10 minutes. Never share it with anyone.</div>";

        String html = buildShell("DIGIFOX NEO TECHNOLOGIES • ACCOUNT VERIFICATION", "Verify Your Portal Account", "Complete your one-time security check to activate login.", "OTP REQUIRED", bodyHtml);
        String text = "Dear " + displayName + ",\n\nYour DIGIFOX NEO verification OTP is: " + otp + "\nRole: " + roleLabel + "\nValid for 10 minutes.\n\nDIGIFOX NEO TECHNOLOGIES";
        return sendHtmlEmail(email, null, otp + " is your DIGIFOX NEO verification code", text, html);
    }

    public boolean sendAccountActivatedEmail(String name, String email, String role, String organization) {
        String displayName = safe(name, "Portal Member");
        String roleLabel = formatRole(role);
        String bodyHtml = "<p style=\"margin:0 0 14px 0;font-size:15px;color:#0f172a;\">Dear <strong>" + esc(displayName) + "</strong>,</p>"
                + "<p style=\"margin:0 0 16px 0;color:#334155;\">Your email has been verified and your <strong>DIGIFOX NEO TECHNOLOGIES</strong> account is now <strong>ACTIVE</strong> under <strong>" + esc(roleLabel) + "</strong>.</p>"
                + "<p style=\"margin:0;color:#475569;font-size:13.5px;\">You may now sign in on the portal Sign In page.</p>";
        String html = buildShell("DIGIFOX NEO TECHNOLOGIES • PORTAL ACTIVATED", "Account Verified & Ready", "Role-based portal access is now active.", "ACTIVE", bodyHtml);
        String text = "Dear " + displayName + ",\n\nYour DIGIFOX NEO account (" + email + ") is now ACTIVE under " + roleLabel + ".\n\nDIGIFOX NEO TECHNOLOGIES";
        return sendHtmlEmail(email, null, "Welcome to DIGIFOX NEO — Account Activated", text, html);
    }

    public boolean sendPasswordResetOtpEmail(String name, String email, String role, String otp) {
        String displayName = safe(name, "Portal Member");
        String roleLabel = formatRole(role);
        String bodyHtml = "<p style=\"margin:0 0 14px 0;font-size:15px;color:#0f172a;\">Dear <strong>" + esc(displayName) + "</strong>,</p>"
                + "<p style=\"margin:0 0 16px 0;color:#334155;\">We received a request to reset your <strong>DIGIFOX NEO TECHNOLOGIES</strong> portal password for <strong>" + esc(roleLabel) + "</strong>.</p>"
                + buildOtpVaultHtml(otp, "PASSWORD RESET PASSCODE")
                + "<div style=\"background-color:#fef2f2;border-left:4px solid #dc2626;padding:12px 16px;font-size:12.5px;color:#7f1d1d;border-radius:6px;\"><strong>Did not request a reset?</strong> Ignore this email — your password will remain unchanged.</div>";

        String html = buildShell("DIGIFOX NEO TECHNOLOGIES • SECURITY RECOVERY", "Password Reset Verification", "Authorize password recovery using your one-time passcode.", "RECOVERY OTP", bodyHtml);
        String text = "Dear " + displayName + ",\n\nYour password reset OTP for DIGIFOX NEO is: " + otp + "\nValid for 10 minutes.\n\nDIGIFOX NEO TECHNOLOGIES";
        return sendHtmlEmail(email, null, otp + " — Password Reset Verification Code (DIGIFOX NEO)", text, html);
    }

    public boolean sendPasswordResetSuccessEmail(String name, String email, String role) {
        String displayName = safe(name, "Portal Member");
        String bodyHtml = "<p style=\"margin:0 0 14px 0;font-size:15px;color:#0f172a;\">Dear <strong>" + esc(displayName) + "</strong>,</p>"
                + "<p style=\"margin:0 0 14px 0;color:#334155;\">Your DIGIFOX NEO TECHNOLOGIES password for <strong>" + esc(email) + "</strong> (" + esc(formatRole(role)) + ") was updated successfully. You may now sign in with your new password.</p>";
        String html = buildShell("DIGIFOX NEO TECHNOLOGIES • SECURITY ALERT", "Password Successfully Updated", "Your updated credentials are now active.", "SECURED", bodyHtml);
        String text = "Dear " + displayName + ",\n\nYour password for DIGIFOX NEO (" + email + ") was updated successfully.\n\nDIGIFOX NEO TECHNOLOGIES";
        return sendHtmlEmail(email, null, "Security Notice: Password Updated — DIGIFOX NEO TECHNOLOGIES", text, html);
    }

    public void sendStudentRegistrationEmail(String studentName, String studentEmail, String collegeName) {
        if (studentEmail == null || studentEmail.isBlank()) {
            return;
        }
        sendAccountActivatedEmail(studentName, studentEmail, "ROLE_STUDENT", collegeName);
    }

    public void sendEnquiryNotification(String senderName, String senderEmail, String phone,
                                        String organization, String subject, String messageText) {
        String topic = safe(subject, "Website Enquiry");
        String body = "New portal enquiry received:\n\n"
                + "Name: " + safe(senderName, "N/A") + "\n"
                + "Email: " + safe(senderEmail, "N/A") + "\n"
                + "Phone: " + safe(phone, "N/A") + "\n"
                + "Organization: " + safe(organization, "N/A") + "\n"
                + "Subject: " + topic + "\n\n"
                + "Message:\n" + safe(messageText, "N/A") + "\n";
        sendPlainEmail(notifyToAddress, senderEmail, "[DIGIFOX Enquiry] " + topic, body);
    }

    public void sendGrievanceNotification(Long ticketId, String studentName, String studentEmail,
                                          String subject, String priority, String description) {
        String body = "Grievance ticket #" + ticketId + " submitted:\n\n"
                + "Submitted By: " + safe(studentName, "N/A") + " (" + safe(studentEmail, "N/A") + ")\n"
                + "Priority: " + safe(priority, "MEDIUM") + "\n"
                + "Subject: " + safe(subject, "N/A") + "\n\n"
                + "Details:\n" + safe(description, "N/A") + "\n";
        sendPlainEmail(notifyToAddress, studentEmail, "[DIGIFOX Grievance #" + ticketId + "] " + safe(subject, "Ticket"), body);
    }

    public void sendGrievanceResolutionEmail(Long ticketId, String studentEmail, String status, String resolutionNotes) {
        if (studentEmail == null || studentEmail.isBlank()) {
            return;
        }
        String body = "Your grievance ticket #" + ticketId + " has been updated.\n\n"
                + "Status: " + safe(status, "RESOLVED") + "\n"
                + "Resolution Notes:\n" + safe(resolutionNotes, "N/A") + "\n\n"
                + "DIGIFOX NEO TECHNOLOGIES\n";
        sendPlainEmail(studentEmail, null, "[DIGIFOX Grievance #" + ticketId + "] Status: " + safe(status, "RESOLVED"), body);
    }

    private String buildShell(String eyebrow, String title, String subtitle, String badge, String bodyHtml) {
        return "<!DOCTYPE html><html lang=\"en\"><body style=\"margin:0;padding:0;background-color:#0b1726;font-family:'Segoe UI',Arial,sans-serif;\">"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"padding:32px 14px;background-color:#0b1726;\"><tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"620\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:620px;width:100%;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #d4af37;\">"
                + "<tr><td style=\"height:5px;background-color:#C68A2B;font-size:0;line-height:0;\">&nbsp;</td></tr>"
                + "<tr><td style=\"background-color:#041221;padding:28px 32px;border-bottom:2px solid #C68A2B;\">"
                + "<div style=\"font-size:11px;font-weight:700;letter-spacing:2px;color:#e0a648;margin-bottom:6px;\">" + esc(eyebrow) + "</div>"
                + "<div style=\"font-size:23px;font-weight:800;color:#ffffff;\">" + esc(title) + " <span style=\"display:inline-block;margin-left:8px;padding:4px 10px;border-radius:999px;border:1px solid #C68A2B;color:#f3c873;font-size:10px;vertical-align:middle;\">" + esc(badge) + "</span></div>"
                + "<div style=\"font-size:13px;color:#cbd5e1;margin-top:6px;\">" + esc(subtitle) + "</div>"
                + "</td></tr>"
                + "<tr><td style=\"padding:30px 32px;background-color:#ffffff;\">" + bodyHtml + "</td></tr>"
                + "<tr><td style=\"background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;font-size:12px;color:#475569;\">"
                + "<strong style=\"color:#041221;\">DIGIFOX NEO TECHNOLOGIES</strong><br/>Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam 530029"
                + "</td></tr></table></td></tr></table></body></html>";
    }

    private String buildOtpVaultHtml(String otp, String label) {
        return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:22px 0;\"><tr><td align=\"center\" style=\"background-color:#fdfbf7;border:2px solid #C68A2B;border-radius:14px;padding:22px 18px;\">"
                + "<div style=\"font-size:11px;font-weight:800;letter-spacing:2px;color:#8a5d14;margin-bottom:10px;\">" + esc(label) + "</div>"
                + "<div style=\"display:inline-block;background-color:#041221;border-radius:12px;padding:14px 26px;\">"
                + "<span style=\"font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#f3c873;padding-left:10px;\">" + esc(otp) + "</span>"
                + "</div>"
                + "<div style=\"margin-top:10px;font-size:12px;color:#475569;\">Valid for <strong>10 minutes</strong> &bull; Single-use security code</div>"
                + "</td></tr></table>";
    }

    private String formatRole(String role) {
        if ("ROLE_ADMIN".equals(role)) return "Corporate Mentor & Admin (ROLE_ADMIN)";
        if ("ROLE_TEACHER".equals(role)) return "Technical Faculty & Instructor (ROLE_TEACHER)";
        if ("ROLE_EVALUATOR".equals(role)) return "Academic Evaluator & Auditor (ROLE_EVALUATOR)";
        if ("ROLE_STUDENT".equals(role)) return "Technical Engineering Intern (ROLE_STUDENT)";
        return safe(role, "Portal Member");
    }

    private String safe(String value, String fallback) {
        return value != null && !value.isBlank() ? value : fallback;
    }

    private String esc(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
