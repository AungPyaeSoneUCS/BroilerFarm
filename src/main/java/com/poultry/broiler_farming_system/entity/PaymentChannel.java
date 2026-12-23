package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

// Admin-managed payment channel (e.g. "WaveMoney" -> a specific phone
// number). Drives the radio buttons on the farmer's payment request page --
// see PaymentChannelController for the read-only endpoint farmers hit, and
// AdminPaymentChannelController for the CRUD admins use to manage this list.
// A farmer's chosen channel is snapshotted (methodName + phoneNumber) onto
// PaymentTransaction at submission time rather than kept as a live foreign
// key -- see the migration SQL's comment for why.
@Entity
@Table(name = "payment_channels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class PaymentChannel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(name = "method_name", nullable = false, unique = true, length = 50)
    private String methodName;

    @Column(name = "phone_number", nullable = false, length = 30)
    private String phoneNumber;

    // Inactive channels are hidden from the farmer's radio buttons (see
    // PaymentChannelServiceImpl.listActive) but kept in the table so past
    // transactions that reference them by name remain meaningful, and so an
    // admin can reactivate one instead of re-creating it from scratch.
    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
