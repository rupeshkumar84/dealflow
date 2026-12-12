package com.dealflow.repository;

import com.dealflow.model.Meeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MeetingRepository extends JpaRepository<Meeting, Long> {
    /** Meetings I host or I am invited to. Loads both businesses in one query. */
    @Query("select m from Meeting m join fetch m.host left join fetch m.guest "
            + "where m.host.id = :bid or m.guest.id = :bid order by m.createdAt desc")
    List<Meeting> findMine(@Param("bid") Long businessId);
}
