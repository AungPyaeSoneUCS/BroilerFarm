package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.PaymentChannel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentChannelRepository extends JpaRepository<PaymentChannel, Long> {

    List<PaymentChannel> findAllByOrderByDisplayOrderAsc();

    // Farmer-facing radio buttons only show active channels -- see
    // PaymentChannelServiceImpl.listActive / PaymentChannelController.
    List<PaymentChannel> findByIsActiveTrueOrderByDisplayOrderAsc();

    Optional<PaymentChannel> findByMethodNameIgnoreCase(String methodName);
}
