package com.digifoxneo.portal.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI digifoxOpenAPI() {
        final String securitySchemeName = "BearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("DIGIFOX NEO TECHNOLOGIES - Enterprise Solutions & Internship API")
                        .description("RESTful Backend Services for Corporate Operations, Internship & Training Management, Daily Verifiable Logs, Grievance Redressal, and Cryptographic Certificate Verification.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Digifox Academic & Compliance Cell")
                                .email("compliance@digifoxneo.com")
                                .url("https://digifoxneo.com"))
                        .license(new License()
                                .name("Proprietary - Digifox Neo Technologies")
                                .url("https://digifoxneo.com/terms")))
                .servers(List.of(
                        new Server().url("http://localhost:8080").description("Local Development Server"),
                        new Server().url("https://api.digifoxneo.com").description("Production Gateway")
                ))
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description("Enter your JWT token in the format: Bearer <your_token>")));
    }
}

