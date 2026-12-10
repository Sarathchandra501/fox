package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.ServiceEnquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServiceEnquiryRepository extends JpaRepository<ServiceEnquiry, Long> {
    List<ServiceEnquiry> findAllByOrderByCreatedAtDesc();
    long countByPipelineStatus(String pipelineStatus);
}
