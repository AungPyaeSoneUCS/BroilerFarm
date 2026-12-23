package com.poultry.broiler_farming_system.config;

import com.poultry.broiler_farming_system.entity.BreedFamily;
import com.poultry.broiler_farming_system.repository.BreedFamilyRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Seeds the four chicken breed families (မျိုးရင်း) the system starts with, so a fresh install
 * opens the admin Breeds page with a working tab strip instead of an empty one.
 *
 * <p>Needed because this project has no Flyway: db/migration/*.sql is run by
 * hand, and ddl-auto=update creates the table but never puts rows in it.
 *
 * <p>Runs once and no-ops as soon as ANY family exists -- including the case
 * where an admin has deleted one of these four. Re-inserting a family the
 * admin deliberately removed on every restart would be worse than having none.
 */
@Component
@RequiredArgsConstructor
@Order(20)
public class BreedFamilyBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(BreedFamilyBootstrapRunner.class);

    // Order here is the left-to-right order of the filter tabs.
    private static final String[] DEFAULT_FAMILIES = {
            "ကြက်မဲ",
            "ဉစားကြက်",
            "အလှမွေးကြက်",
            "တိုက်ကြက်"
    };

    private final BreedFamilyRepository breedFamilyRepository;

    @Override
    public void run(String... args) {
        if (breedFamilyRepository.count() > 0) {
            return;
        }

        for (int i = 0; i < DEFAULT_FAMILIES.length; i++) {
            BreedFamily family = new BreedFamily();
            family.setName(DEFAULT_FAMILIES[i]);
            family.setDisplayOrder(i + 1);
            breedFamilyRepository.save(family);
        }

        log.info("Seeded {} default chicken breed families (မျိုးရင်း).", DEFAULT_FAMILIES.length);
    }
}
