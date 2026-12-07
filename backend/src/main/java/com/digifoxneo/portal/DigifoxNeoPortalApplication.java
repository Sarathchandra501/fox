package com.digifoxneo.portal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DigifoxNeoPortalApplication {

    public static void main(String[] args) {
        SpringApplication.run(DigifoxNeoPortalApplication.class, args);
        System.out.println("==================================================================");
        System.out.println("  DIGIFOX NEO TECHNOLOGIES - ENTERPRISE PORTAL ONLINE            ");
        System.out.println("  Corporate Gateway: http://localhost:8080                       ");
        System.out.println("  Swagger OpenAPI:   http://localhost:8080/swagger-ui/index.html ");
        System.out.println("==================================================================");
    }
}

