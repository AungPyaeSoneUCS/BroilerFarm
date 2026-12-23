package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.entity.PremiumFeeTier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PremiumFeeTierRepository extends JpaRepository<PremiumFeeTier, Long> {

    List<PremiumFeeTier> findAllByOrderByMinChickenCountAsc();

    // Used by PremiumFeeTierServiceImpl.findFeeForChickenCount -- a plain
    // BETWEEN lookup instead of the old manual text-line parser.
    List<PremiumFeeTier> findByMinChickenCountLessThanEqualAndMaxChickenCountGreaterThanEqual(
            Integer chickenCount, Integer sameChickenCount);
}
