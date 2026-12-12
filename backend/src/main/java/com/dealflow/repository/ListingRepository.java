package com.dealflow.repository;

import com.dealflow.model.Listing;
import com.dealflow.model.ListingType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {
    List<Listing> findByBusinessIdOrderByCreatedAtDesc(Long businessId);

    /** Loads the business in the same query (avoids N+1 queries while matching). */
    @Query("select l from Listing l join fetch l.business where l.type = :type and l.active = true")
    List<Listing> findActiveWithBusiness(@Param("type") ListingType type);
}
