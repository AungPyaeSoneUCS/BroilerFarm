package com.poultry.broiler_farming_system.service.location;

import com.poultry.broiler_farming_system.dto.location.LocationOwnerResponse;
import com.poultry.broiler_farming_system.dto.location.LocationSummaryResponse;
import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.repository.FarmRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.security.OpaqueIdCodec;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Confirmed against the real entities (User.java, Farm.java):
 *  - User.getAccountType() returns entity.enums.AccountType, with a FARMER
 *    value; getLocation() and getPhoneNumber() both exist as plain Strings.
 *  - Farm.getFarmer() returns the owning User (farmer_id FK). A farm is the
 *    physical shed the farmer registered ("ကြက်ခြံ"); it runs many Batch rows
 *    sequentially over its lifetime, so counting Batch rows here (as an
 *    earlier version of this class did) overcounted every farm running its
 *    second or later cycle -- the admin UI's "ခြံအရေအတွက်" column must count
 *    Farm rows, not Batch rows.
 * Deliberately only uses findAll() from each repository (rather than a
 * custom derived-query method like countByFarmerId) so this compiles
 * against a plain JpaRepository without needing new repository methods.
 * Fine at moderate scale; swap to a grouped COUNT query later if the
 * users/farms tables get large.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LocationSummaryServiceImpl implements LocationSummaryService {

    // The exact 15 Region/State option values register.jsp's location
    // <select> offers (7 Regions + 7 States + the Naypyidaw Union Territory),
    // copied verbatim -- including the zero-width space (U+200B) embedded in
    // the Naypyidaw option -- so this list matches real User.location values
    // byte-for-byte. A hand-retyped copy that dropped that invisible
    // character would silently create a 16th, never-matching "duplicate" of
    // Naypyidaw instead of aggregating onto the real one.
    //
    // Every farmer's location is chosen from this exact list at registration,
    // so it is the authoritative source for "every region/state that CAN
    // have farmers" -- not just the ones that currently do. Without it, the
    // admin Locations page (and its region <select>, populated straight from
    // this endpoint's response) only ever showed regions some farmer had
    // already registered under; a region with zero farmers simply never
    // appeared, instead of appearing with a 0.
    private static final List<String> MYANMAR_REGIONS_AND_STATES = List.of(
            "ကချင်ပြည်နယ်",
            "ကယားပြည်နယ်",
            "ကရင်ပြည်နယ်",
            "ချင်းပြည်နယ်",
            "စစ်ကိုင်းတိုင်းဒေသကြီး",
            "တနင်္သာရီတိုင်းဒေသကြီး",
            "ပဲခူးတိုင်းဒေသကြီး",
            "မကွေးတိုင်းဒေသကြီး",
            "မန္တလေးတိုင်း",
            "မွန်ပြည်နယ်",
            "ရခိုင်ပြည်နယ်",
            "ရန်ကုန်တိုင်းဒေသကြီး",
            "ရှမ်းပြည်နယ်",
            "ဧရာ၀တီတိုင်းဒေသကြီး",
            "နေပြည်တော်ပြည်ထောင်စုနယ်\u200Bမြေ"
    );

    private final UserRepository userRepository;
    private final FarmRepository farmRepository;
    private final OpaqueIdCodec opaqueIdCodec;

    @Override
    public List<LocationSummaryResponse> getLocationSummaries() {
        // Only a location drawn from the canonical Region/State list counts
        // here. User.location is a free-text database column -- nothing at
        // the DB level stops a non-UI path (a test/debug account, a direct
        // API call, a corrupted-encoding write) from storing a value that was
        // never actually one of register.jsp's own dropdown options. The old
        // filter only checked "non-blank", so that garbage was counted as its
        // own real "location": it showed up as a bogus row on this page and,
        // via the admin Locations pie chart's top-6-plus-remainder bucketing,
        // got folded into the "Other" slice -- reading as if farmers were
        // spread across more regions than they really are.
        List<User> farmers = userRepository.findAll().stream()
                .filter(u -> u.getAccountType() == AccountType.FARMER)
                .filter(u -> u.getLocation() != null && MYANMAR_REGIONS_AND_STATES.contains(u.getLocation()))
                .toList();

        Map<Long, Long> farmCountByFarmerId = farmRepository.findAll().stream()
                .filter(f -> f.getFarmer() != null)
                .collect(Collectors.groupingBy(f -> f.getFarmer().getId(), Collectors.counting()));

        Map<String, List<User>> farmersByLocation = farmers.stream()
                .collect(Collectors.groupingBy(User::getLocation));

        // Every key in farmersByLocation is now guaranteed to be one of
        // MYANMAR_REGIONS_AND_STATES (the filter above), so iterating the
        // canonical list directly -- rather than the old union with
        // farmersByLocation's own keys -- both drives the loop and fixes its
        // order; a region with 0 farmers still gets a 0 row instead of
        // disappearing.
        List<LocationSummaryResponse> summaries = new ArrayList<>();
        for (String location : MYANMAR_REGIONS_AND_STATES) {
            List<User> farmersHere = farmersByLocation.getOrDefault(location, List.of());

            List<LocationOwnerResponse> owners = farmersHere.stream()
                    .map(u -> new LocationOwnerResponse(
                            u.getId(),
                            opaqueIdCodec.encode(u.getId()),
                            u.getFullName(),
                            u.getUsername(),
                            u.getPhoneNumber(),
                            farmCountByFarmerId.getOrDefault(u.getId(), 0L)))
                    .sorted(Comparator.comparing(
                            LocationOwnerResponse::fullName, Comparator.nullsLast(String::compareTo)))
                    .toList();

            long totalFarmCount = owners.stream().mapToLong(LocationOwnerResponse::farmCount).sum();

            summaries.add(new LocationSummaryResponse(location, owners.size(), totalFarmCount, owners));
        }

        // Farmer count descending, same as before -- regions with 0 farmers
        // (a tie at the bottom) keep the canonical list's own order among
        // themselves, since List.sort is stable.
        summaries.sort(Comparator.comparingLong(LocationSummaryResponse::farmerCount).reversed());
        return summaries;
    }
}
