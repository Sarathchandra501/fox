package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.Internship;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InternshipRepository extends JpaRepository<Internship, Long> {
    List<Internship> findByIsActiveTrue();
    List<Internship> findByTechnologyContainingIgnoreCase(String technology);
}

