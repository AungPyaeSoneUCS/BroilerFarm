package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.Appeal;
import com.poultry.broiler_farming_system.entity.enums.AppealStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AppealRepository extends JpaRepository<Appeal, Long> {

    Optional<Appeal> findByWarningId(Long warningId);

    boolean existsByWarningId(Long warningId);

    List<Appeal> findByWarning_RecipientIdOrderByCreatedAtDesc(Long recipientId);

    Page<Appeal> findByStatusOrderByCreatedAtDesc(AppealStatus status, Pageable pageable);

    Page<Appeal> findAllByOrderByCreatedAtDesc(Pageable pageable);

    void deleteByWarning_RecipientId(Long recipientId);
}
