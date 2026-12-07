package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.Grievance;
import com.digifoxneo.portal.entity.GrievanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GrievanceRepository extends JpaRepository<Grievance, Long> {
    List<Grievance> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Grievance> findByStatus(GrievanceStatus status);
    long countByStatus(GrievanceStatus status);
}

