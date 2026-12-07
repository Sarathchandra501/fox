package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.DailyLog;
import com.digifoxneo.portal.entity.LogApprovalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface DailyLogRepository extends JpaRepository<DailyLog, Long> {
    List<DailyLog> findByEnrollmentIdOrderByLogDateDesc(Long enrollmentId);
    List<DailyLog> findByApprovalStatus(LogApprovalStatus status);

    @Query("SELECT COALESCE(SUM(l.hoursLogged), 0) FROM DailyLog l WHERE l.enrollment.id = :enrollmentId AND l.approvalStatus = 'APPROVED'")
    BigDecimal sumApprovedHoursByEnrollmentId(@Param("enrollmentId") Long enrollmentId);

    @Query("SELECT COUNT(l) FROM DailyLog l WHERE l.enrollment.id = :enrollmentId")
    long countTotalLogsByEnrollmentId(@Param("enrollmentId") Long enrollmentId);

    @Query("SELECT COUNT(l) FROM DailyLog l WHERE l.enrollment.id = :enrollmentId AND l.approvalStatus = 'APPROVED'")
    long countApprovedLogsByEnrollmentId(@Param("enrollmentId") Long enrollmentId);
}

