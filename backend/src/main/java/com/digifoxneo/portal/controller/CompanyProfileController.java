package com.digifoxneo.portal.controller;

import com.digifoxneo.portal.dto.ApiResponse;
import com.digifoxneo.portal.entity.ServiceEnquiry;
import com.digifoxneo.portal.exception.BadRequestException;
import com.digifoxneo.portal.repository.ServiceEnquiryRepository;
import com.digifoxneo.portal.service.EmailService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/company")
@Tag(name = "8. Corporate Profile & Services Showcase", description = "Public enterprise services, corporate statutory credentials, and compliance disclosures.")
public class CompanyProfileController {

    private final EmailService emailService;
    private final ServiceEnquiryRepository serviceEnquiryRepository;

    public CompanyProfileController(EmailService emailService,
                                    ServiceEnquiryRepository serviceEnquiryRepository) {
        this.emailService = emailService;
        this.serviceEnquiryRepository = serviceEnquiryRepository;
    }

    @Value("${digifox.company.name:DIGIFOX NEO TECHNOLOGIES}")
    private String companyName;

    @Value("${digifox.company.reg-number:UDYAM-KR-03-0189421}")
    private String registrationId;

    @Value("${digifox.company.gst:29AAFCD1234F1Z8}")
    private String gst;

    @Value("${digifox.company.office-address:Sreemitra Heights, Block 1, RRV Puram, 530029, India}")
    private String officeAddress;

    @Value("${digifox.company.official-email:compliance@digifoxneo.com}")
    private String officialEmail;

    @Value("${digifox.company.aicte-partner-id:AICTE-IND-APPL-2026-KA-092}")
    private String aictePartnerId;

    @GetMapping("/info")
    @Operation(summary = "Get Corporate Legal & Statutory Data", description = "Statutory enterprise profile proving operational status for institutional inspection.")
    public ResponseEntity<ApiResponse<Map<String, String>>> getCompanyInfo() {
        Map<String, String> info = new HashMap<>();
        info.put("companyName", companyName);
        info.put("registrationId", registrationId);
        info.put("cin", registrationId);
        info.put("gstNumber", gst);
        info.put("officeAddress", officeAddress);
        info.put("officialEmail", officialEmail);
        info.put("aictePartnerId", aictePartnerId);
        info.put("aicteStatus", "APPLICATION_IN_REVIEW");
        info.put("startupStage", "Early-Stage Technology Startup (Remote-First Operations)");
        info.put("registrationJurisdiction", "Government of India, Ministry of Micro, Small & Medium Enterprises (UDYAM)");

        return ResponseEntity.ok(ApiResponse.success(info));
    }

    @GetMapping("/services")
    @Operation(summary = "Get Corporate Technology Services", description = "List of core technology and digital services delivered by DIGIFOX NEO TECHNOLOGIES.")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getServices() {
        List<Map<String, Object>> services = List.of(
                Map.of(
                        "id", "web-software-dev",
                        "title", "Website & Software Development",
                        "category", "Software Engineering",
                        "tagline", "Full-lifecycle enterprise software architecture, custom SaaS platforms, and secure APIs.",
                        "technologies", List.of("React", "Spring Boot", "Node.js", "MySQL", "AWS"),
                        "features", List.of("Cloud-native microservices", "High scalability & 99.99% uptime", "WCAG & ISO 27001 compliant security")
                ),
                Map.of(
                        "id", "digital-marketing",
                        "title", "Digital Marketing & Performance Campaigns",
                        "category", "Digital Growth",
                        "tagline", "ROI-driven performance marketing campaigns, conversion rate optimization, and multichannel reach.",
                        "technologies", List.of("Google Ads", "Meta Business", "LinkedIn Campaign Manager", "HubSpot"),
                        "features", List.of("Audience segmentation", "Data-driven ROI optimization", "Weekly performance analytics")
                ),
                Map.of(
                        "id", "seo-visibility",
                        "title", "SEO & Online Visibility Engineering",
                        "category", "Search Engineering",
                        "tagline", "Technical SEO audits, semantic keywords, page speed performance, and organic domination.",
                        "technologies", List.of("Ahrefs", "Semrush", "Google Search Console", "Schema.org"),
                        "features", List.of("Technical crawl audits", "High-authority backlink strategies", "Core Web Vitals optimization")
                ),
                Map.of(
                        "id", "social-media",
                        "title", "Social Media Management & Reputation",
                        "category", "Brand Presence",
                        "tagline", "Strategic content planning, community moderation, and enterprise corporate brand narrative.",
                        "technologies", List.of("Hootsuite", "Buffer", "Figma", "Canva Enterprise"),
                        "features", List.of("Brand voice cultivation", "Interactive engagement campaigns", "Crisis communication control")
                ),
                Map.of(
                        "id", "branding-identity",
                        "title", "Branding & Graphic Design",
                        "category", "Graphic Design",
                        "tagline", "End-to-end visual systems, graphic design, logo identities, and brand guidelines.",
                        "technologies", List.of("Figma", "Adobe CC", "Tailwind CSS Design Systems"),
                        "features", List.of("Enterprise design tokens", "Visual hierarchy & graphic systems", "Complete brand rulebooks")
                ),
                Map.of(
                        "id", "automation-integration",
                        "title", "Automation & Enterprise Integration",
                        "category", "Process Optimization",
                        "tagline", "Workflow automation, ERP/CRM cross-platform integrations, and AI workflow accelerators.",
                        "technologies", List.of("Python", "Zapier", "Apache Kafka", "Docker"),
                        "features", List.of("Zero-loss data synchronization", "Robotic process automation", "Custom webhook architectures")
                )
        );

        return ResponseEntity.ok(ApiResponse.success(services));
    }

    @PostMapping("/enquire")
    @Operation(summary = "Submit Corporate or Program Enquiry", description = "Dispatches a portal enquiry email notification via configured SMTP.")
    public ResponseEntity<ApiResponse<Map<String, Object>>> submitEnquiry(@RequestBody Map<String, Object> payload) {
        String name = firstNonBlank(payload.get("name"), payload.get("fullName"));
        String email = firstNonBlank(payload.get("email"));
        String phone = firstNonBlank(payload.get("phone"), payload.get("mobile"));
        String organization = firstNonBlank(payload.get("organization"), payload.get("collegeName"));
        String subject = firstNonBlank(payload.get("subject"));
        String message = firstNonBlank(payload.get("message"));

        String serviceTitle = firstNonBlank(payload.get("serviceTitle"), subject, "Our Services");

        if (name.isBlank() || email.isBlank() || message.isBlank()) {
            throw new BadRequestException("Name, email, and message are required for enquiry submission.");
        }

        ServiceEnquiry enquiry = new ServiceEnquiry();
        enquiry.setReferenceId("DFX-ENQ-" + (1000 + serviceEnquiryRepository.count() + 1));
        enquiry.setName(name);
        enquiry.setEmail(email);
        enquiry.setPhone(phone);
        enquiry.setServiceTitle(serviceTitle);
        enquiry.setMessage(message);
        enquiry.setPipelineStatus("NEW");
        ServiceEnquiry saved = serviceEnquiryRepository.save(enquiry);

        emailService.sendEnquiryNotification(name, email, phone, organization, serviceTitle, message);

        Map<String, Object> receipt = new HashMap<>();
        receipt.put("id", saved.getId());
        receipt.put("referenceId", saved.getReferenceId());
        receipt.put("name", saved.getName());
        receipt.put("email", saved.getEmail());
        receipt.put("serviceTitle", saved.getServiceTitle());
        receipt.put("pipelineStatus", saved.getPipelineStatus());
        receipt.put("status", "DISPATCHED");
        return ResponseEntity.ok(ApiResponse.success("Enquiry submitted successfully.", receipt));
    }

    private String firstNonBlank(Object... candidates) {
        for (Object candidate : candidates) {
            if (candidate != null) {
                String value = candidate.toString().trim();
                if (!value.isEmpty()) {
                    return value;
                }
            }
        }
        return "";
    }
}

