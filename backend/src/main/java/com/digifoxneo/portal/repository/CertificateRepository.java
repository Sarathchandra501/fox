package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CertificateRepository extends JpaRepository<Certificate, Long> {
    Optional<Certificate> findByCertificateId(String certificateId);
    Optional<Certificate> findByUniqueHash(String uniqueHash);
    Optional<Certificate> findByEnrollmentId(Long enrollmentId);
    boolean existsByCertificateId(String certificateId);
    boolean existsByUniqueHash(String uniqueHash);
}

