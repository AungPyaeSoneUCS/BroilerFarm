package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.UserPaymentMethod;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserPaymentMethodRepository extends JpaRepository<UserPaymentMethod, Long> {

    // A user's own methods, in display order then oldest-first.
    List<UserPaymentMethod> findByUserIdOrderByDisplayOrderAscIdAsc(Long userId);

    long countByUserId(Long userId);

    // User-deletion cleanup.
    void deleteByUserId(Long userId);
}
