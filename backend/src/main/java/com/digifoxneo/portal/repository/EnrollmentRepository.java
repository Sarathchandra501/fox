package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.Enrollment;
import com.digifoxneo.portal.entity.EnrollmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    List<Enrollment> findByUserId(Long userId);
    List<Enrollment> findByInternshipId(Long internshipId);
    Optional<Enrollment> findByUserIdAndInternshipId(Long userId, Long internshipId);
    List<Enrollment> findByStatus(EnrollmentStatus status);
    long countByStatus(EnrollmentStatus status);

    @Query("SELECT COUNT(e) FROM Enrollment e WHERE e.status = 'COMPLETED'")
    long countCompletedEnrollments();

    @Query("SELECT COUNT(e) FROM Enrollment e WHERE e.status IN ('APPROVED', 'IN_PROGRESS')")
    long countActiveEnrollments();
}

