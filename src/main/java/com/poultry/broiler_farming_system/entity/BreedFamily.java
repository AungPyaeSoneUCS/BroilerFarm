package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * A chicken breed family (မျိုးရင်း) (ကြက်မဲ, ဉစားကြက်, အလှမွေးကြက်, တိုက်ကြက်, ...).
 *
 * <p>A table rather than an enum on purpose: the admin adds families from the
 * Breeds page and the new one has to show up as a filter tab straight away. An
 * enum would need a code change, a rebuild and a redeploy for every new
 * family, which is exactly what this is meant to avoid.
 *
 * <p>The name is the display label and is stored in Burmese -- there is no
 * separate code column, because a code would only be useful to code that
 * hard-codes a family, and nothing may do that.
 */
@Entity
@Table(
        name = "breed_families",
        uniqueConstraints = @UniqueConstraint(name = "uk_breed_families_name", columnNames = "name")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class BreedFamily {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    /** Unique so the tab strip can never show the same family twice. */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * Left-to-right position in the filter tab strip. Ties break on name, so
     * leaving every family at 0 still gives a stable (alphabetical) order
     * rather than whatever the database happens to return.
     */
    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private Integer displayOrder = 0;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;
}
