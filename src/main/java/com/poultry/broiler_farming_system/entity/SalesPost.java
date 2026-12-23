package com.poultry.broiler_farming_system.entity;

import com.poultry.broiler_farming_system.entity.enums.PostStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "sales_posts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class SalesPost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    @ToString.Exclude
    private User creator;

    @Column(nullable = false, length = 200)
    private String title;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String description;

    // Unit price -- interpreted per `priceUnit` (per viss / per bird).
    @Column(precision = 12, scale = 2)
    private BigDecimal price;

    // NEW: what `price` is quoted per (PER_VISS default keeps legacy meaning).
    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", length = 20)
    @Builder.Default
    private PriceUnit priceUnit = PriceUnit.PER_VISS;

    // Live remaining bird count for this post. Decremented as orders are
    // accepted; the public feed hides a post once this reaches 0.
    @Column
    private Integer quantity;

    // NEW: the batch this post sells from. Nullable for legacy posts created
    // before batch linkage; new posts always have one (validated in service).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    @ToString.Exclude
    private Batch batch;

    // NEW: exact farm address (ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ).
    @Column(name = "farm_address", length = 500)
    private String farmAddress;

    // NEW: average bird weight + its unit (ပျမ်းမျှ ပိဿာ / kg).
    @Column(name = "average_weight", precision = 10, scale = 2)
    private BigDecimal averageWeight;

    @Enumerated(EnumType.STRING)
    @Column(name = "weight_unit", length = 10)
    @Builder.Default
    private WeightUnit weightUnit = WeightUnit.VISS;

    @Column(length = 255)
    private String location;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "contact_phone", length = 30)
    private String contactPhone;

    // NEW: admin-approval workflow -- replaces the old pay-to-post gate.
    // Only APPROVED posts appear in the public marketplace listing (see
    // SalesPostRepository.findByStatusOrderByCreatedDateDesc).
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private PostStatus status = PostStatus.PENDING;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_admin_id")
    @ToString.Exclude
    private User reviewedByAdmin;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
