package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.UserWarning;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserWarningRepository extends JpaRepository<UserWarning, Long> {

    List<UserWarning> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    void deleteByRecipientId(Long recipientId);

    // Drives the "ban requires a prior warning" gate in AdminUserServiceImpl.banUser().
    boolean existsByRecipientId(Long recipientId);

    // Single-row convenience for the summary responses returned by the
    // ban/unban/dismiss-flag/issue-warning actions, which each touch exactly
    // one user -- listUsers() uses the batched query below instead.
    long countByRecipientId(Long recipientId);

    // Batched warning counts for the admin Users list -- one query for the
    // whole page instead of one COUNT per row. Each row is [recipientId, count].
    @Query("select w.recipient.id as recipientId, count(w) as cnt from UserWarning w where w.recipient.id in :ids group by w.recipient.id")
    List<Object[]> countGroupedByRecipientIds(@Param("ids") List<Long> ids);
}
