package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

// A payment method a user (typically a Seller) accepts, e.g. "KPay" with an
// account name + number. Sell posts and seller offers auto-fill from the
// user's saved methods so the buyer knows where to transfer, then snapshots
// the chosen one onto the order (see MarketplaceOrder).
@Entity
@Table(name = "user_payment_methods")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class UserPaymentMethod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @ToString.Exclude
    private User user;

    // Payment provider label, e.g. "KPay", "Wave Money", "AYA Pay".
    @Column(name = "method_name", nullable = false, length = 50)
    private String methodName;

    // Name the account is registered under.
    @Column(name = "account_name", length = 100)
    private String accountName;

    // Account / phone number funds are sent to.
    @Column(name = "account_number", nullable = false, length = 50)
    private String accountNumber;

    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
