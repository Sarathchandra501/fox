package com.digifoxneo.portal.repository;

import com.digifoxneo.portal.entity.CollegeMou;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CollegeMouRepository extends JpaRepository<CollegeMou, Long> {
    List<CollegeMou> findByIsVerifiedTrueOrderByMouSignDateDesc();
}

