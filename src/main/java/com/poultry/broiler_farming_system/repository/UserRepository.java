package com.poultry.broiler_farming_system.repository;

import com.poultry.broiler_farming_system.dto.analytics.LocationUserCountRow;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// JpaSpecificationExecutor backs AdminUserServiceImpl's dynamic filtering
// (role/accountType/isFlaggedForReview/isBanned/location, any combination of
// which may be absent) -- the first pagination/dynamic-query use case in
// this codebase, see AdminUserServiceImpl.buildSpecification.
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    List<User> findByPostingExtensionExpiryIsNotNull();

    // Used by PostingExtensionExpiryNotifier's daily job to find users
    // whose posting privilege expires on a specific target date -- pass
    // that date's start-of-day (inclusive) and the next day's
    // start-of-day (exclusive) as the range, since
    // postingExtensionExpiry is a LocalDateTime, not a plain date.
    List<User> findByPostingExtensionExpiryBetween(LocalDateTime start, LocalDateTime end);

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    // Case-insensitive twin of the above. Registration checks with this so a
    // pre-existing mixed-case row still blocks a lowercase re-registration --
    // the users.email UNIQUE index alone would not, being case-sensitive.
    boolean existsByEmailIgnoreCase(String email);

    boolean existsByRole(UserRole role);

    // Used to pick an owner for the single, system-wide group chat when it's
    // auto-provisioned on first access -- see GroupChatServiceImpl.
    Optional<User> findFirstByRole(UserRole role);

    // Every currently-eligible group chat member (PAID Farmer or Admin, not
    // banned) -- see GroupChatServiceImpl.syncEligibleMembers. Live, not
    // cached: a user who was PAID and joined, then dropped back to FREE (or
    // got banned), is naturally excluded on the next sync without needing an
    // explicit removal step anywhere else in the app.
    //
    // "u.isBanned = false" alone would silently exclude a legacy row where
    // the column is NULL (a derived findByRoleInAndIsBannedFalse method
    // would have exactly that bug) -- every other isBanned check in this
    // codebase treats null the same as false, so this query does too.
    @Query("SELECT u FROM User u WHERE u.role IN :roles AND (u.isBanned = false OR u.isBanned IS NULL)")
    List<User> findEligibleGroupChatMembers(@Param("roles") List<UserRole> roles);

    // location is free text captured at registration -- normalized
    // (UPPER+TRIM, blank/null -> 'UNSPECIFIED') at the query level so
    // "Yangon", "yangon ", and null all bucket together instead of
    // fragmenting the breakdown. DTO projection, no full-entity load.
    @Query("SELECT new com.poultry.broiler_farming_system.dto.analytics.LocationUserCountRow(" +
            "COALESCE(NULLIF(UPPER(TRIM(u.location)), ''), 'UNSPECIFIED'), u.accountType, u.role, COUNT(u)) " +
            "FROM User u " +
            "GROUP BY COALESCE(NULLIF(UPPER(TRIM(u.location)), ''), 'UNSPECIFIED'), u.accountType, u.role")
    List<LocationUserCountRow> countUsersByLocationAccountTypeAndRole();
}
