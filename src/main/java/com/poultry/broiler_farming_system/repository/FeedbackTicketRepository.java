package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.FeedbackTicket;
import com.poultry.broiler_farming_system.entity.enums.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeedbackTicketRepository extends JpaRepository<FeedbackTicket, Long> {

    // The admin feedback list, one page at a time. The unfiltered case uses the
    // inherited findAll(Pageable) instead of a second declaration here, and both
    // take their ordering from the Pageable's Sort (set in
    // FeedbackTicketServiceImpl) rather than from the method name -- naming it
    // ...OrderByCreatedDateDesc would collide with the existing List-returning
    // finder below, which Java cannot overload on return type alone.
    Page<FeedbackTicket> findAllByStatus(TicketStatus status, Pageable pageable);

    // Backs the admin dashboard's feedback panel, which shows only the newest
    // few tickets of a given status -- the Pageable is used purely as a LIMIT
    // so the dashboard never pulls the full ticket history every poll tick.
    List<FeedbackTicket> findByStatusOrderByCreatedDateDesc(TicketStatus status, Pageable pageable);

    long countByStatus(TicketStatus status);

    List<FeedbackTicket> findBySubmittedByIdOrderByCreatedDateDesc(Long submittedById);

    void deleteBySubmittedById(Long submittedById);
}
