// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/entity/Farm.java
//
// CHANGE (P0 -- compile fix + license enforcement):
//   Maps the columns license_management.sql has been creating in the database
//   since the migration was written, but which this entity never mapped:
//     - license      (ManyToOne)  the licence this farm is allocated against
//     - region / district / township / wardVillage / address
//     - farmCapacity (Integer)    this farm's allocation against the licence
//
//   Without these, LicenseGuard.getLicense() / getFarmCapacity() and
//   FarmRepository.sumFarmCapacityByLicenseId() do not compile -- which is the
//   root reason the whole licence layer was unreachable dead code.
// ============================================================================
package com.poultry.broiler_farming_system.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A physical chicken farm ("ကြက်ခြံ") owned by a farmer. A farm is created
 * once (name + intended chicken count) and then runs many {@link Batch} rows
 * sequentially -- batch 1, then batch 2, and so on -- each requiring its own
 * premium fee. The farm carries the stable identity (name, default chicken
 * count); the batches carry the per-run lifecycle (dates, status, payment).
 *
 * <h2>Licence allocation</h2>
 *
 * <p>License (1) -> Farm (Many). {@link #farmCapacity} is this farm's slice of
 * its licence's ceiling, and the sum of every sibling farm's slice may never
 * exceed that ceiling. That invariant is enforced by
 * {@code LicenseGuard.assertCapacityFits(...)} under a pessimistic row lock on
 * the licence, because "sum of children" is a read-then-write on shared state
 * that no column constraint can express.
 *
 * <p>{@code farmCapacity} is deliberately NOT the same thing as
 * {@link #initialChickenCount}. Capacity is what the shed is PERMITTED to hold;
 * the initial count is what the farmer actually intends to place in the next
 * run. Conflating them would mean a farmer running 800 birds in a
 * 1,000-capacity shed silently frees 200 birds of licence headroom, and the
 * sum-check would then let them register a farm they have no licensed room for.
 */
@Entity
@Table(name = "farms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Farm {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    @ToString.Exclude
    private User farmer;

    /**
     * The မွေးမြူရေး လိုင်စင် this farm is registered under.
     *
     * <p>NULLABLE at the column level only so the migration can run against a
     * populated database -- see step 2b of license_management.sql. Every farm
     * created through {@code FarmServiceImpl.createFarm} has one, and
     * {@code LicenseGuard.requireUsableForNewBatch} refuses to start a batch on
     * a farm without it. Make the column NOT NULL once the backfill is done.
     *
     * <p>Not cascaded: a licence outlives every farm registered under it, and
     * deleting a farm must never touch the document it was authorised by.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "license_id")
    @ToString.Exclude
    private License license;

    @Column(name = "farm_name", nullable = false, length = 150)
    private String farmName;

    /** တိုင်းဒေသကြီး / ပြည်နယ် */
    @Column(name = "region", length = 100)
    private String region;

    /** ခရိုင် */
    @Column(name = "district", length = 100)
    private String district;

    /** မြို့နယ် */
    @Column(name = "township", length = 100)
    private String township;

    /** ရပ်ကွက် / ကျေးရွာ */
    @Column(name = "ward_village", length = 150)
    private String wardVillage;

    @Column(name = "address", length = 300)
    private String address;

    /**
     * This farm's allocation against {@link #license}, in birds.
     *
     * <p>The hard cap a batch's bird count is checked against
     * ({@code LicenseGuard.assertChickenCountFits}). Nullable only for farms
     * predating the migration; the guard logs loudly and skips the check for
     * those rather than stranding them, so finish the backfill.
     */
    @Column(name = "farm_capacity")
    private Integer farmCapacity;

    // The intended flock size for this farm; copied onto each new batch at
    // creation (used for premium-fee tiering and dosage fallback). Must be
    // <= farmCapacity -- checked at farm creation and again at batch start.
    @Column(name = "initial_chicken_count")
    private Integer initialChickenCount;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @OneToMany(mappedBy = "farm", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    @Builder.Default
    private List<Batch> batches = new ArrayList<>();
}
