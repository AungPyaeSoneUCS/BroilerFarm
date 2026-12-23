package com.poultry.broiler_farming_system.dto.user;

import com.poultry.broiler_farming_system.dto.farm.FarmResponse;
import com.poultry.broiler_farming_system.dto.feedback.FeedbackTicketResponse;
import com.poultry.broiler_farming_system.dto.license.LicenseResponse;
import com.poultry.broiler_farming_system.dto.payment.PaymentTransactionResponse;
import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.entity.enums.UserRole;

import java.time.LocalDateTime;
import java.util.List;

// Backs the full-page admin User Profile view (row-click from Users, or
// clicking a sender's name in Group Chat -- both just navigate to
// /admin/users/{id}).
//
// UN-TRIMMED: this response used to carry only posts + feedback -- everything
// else (farms, licenses, payments, warnings) was deliberately left off with
// the reasoning "an admin screen should not ship a user's full account
// history to a view that never renders it", on the theory that each had its
// own dedicated admin page already. That reasoning no longer holds: this page
// is now explicitly the one-stop comprehensive view of a single user, with
// each category as its own tab (user-profile-page.js). Each list reuses the
// SAME response type and mapping its own farmer-facing "listMine" endpoint
// already produces -- FarmService, LicenseService, PaymentTransactionService,
// FeedbackTicketService -- rather than re-deriving a parallel shape here.
//
// No separate `batches` field: a farm's batches are exposed through
// FarmResponse.batches (each FarmResponse already nests its own), which is
// all the Farms tab's per-farm detail modal needs. A flat, ungrouped batch
// list existed briefly for a since-removed "Batches" tab and was dropped
// with it -- add it back only if a caller needs batches independent of which
// farm they belong to.
//
// profileImageUrl is rendered at the top of the page; unlike the rest of this
// payload it is not sensitive -- the Users list this page is reached from
// already shows the same photo to the same admins.
//
// posts covers BOTH kinds of post a user can make: ရောင်းရန်ပို့စ် (SalesPost)
// and ဝယ်လိုမှု (BuyRequest), merged newest-first. The old "Paid Farmer only"
// gate is gone too -- it left this list empty for guests, who are exactly the
// users whose posts are buy requests.
//
// farms/licenses are empty lists for a Buyer/Guest account (they have none),
// not an error -- these services are simple farmer_id lookups with no role
// check, so calling them for a non-farmer just returns nothing.
public record AdminUserProfileResponse(
        Long id,
        String fullName,
        String username,
        String email,
        String phoneNumber,
        String profileImageUrl,
        // Added so the profile header can pick a role-appropriate default
        // photo (Avatar.resolveType() in avatar.js) when profileImageUrl is
        // null, the same way AdminUserSummaryResponse already lets the Users
        // list do it -- this response just never carried either field before.
        UserRole role,
        AccountType accountType,
        List<AdminUserPostSummary> posts,
        List<FeedbackTicketResponse> feedback,
        List<FarmResponse> farms,
        List<LicenseResponse> licenses,
        List<PaymentTransactionResponse> payments,
        List<UserWarningResponse> warnings
) {
    // postType is "SALE" or "BUY" so the page can label which feed the post
    // belongs to; price is null for a buy request that named no target price.
    //
    // status/rejectionReason/description/quantity/location/photoUrl/
    // contactPhone were added so the profile page can render each post in the
    // exact same post-card format the admin Posts feed uses (posts-page.js),
    // rather than the bare title-and-price line it showed before -- including
    // the PENDING/APPROVED/REJECTED styling and, for a rejected post, the
    // reason attached to it.
    public record AdminUserPostSummary(
            Long id,
            String postType,
            String title,
            java.math.BigDecimal price,
            LocalDateTime createdDate,
            String status,
            String rejectionReason,
            String description,
            Integer quantity,
            String location,
            String photoUrl,
            String contactPhone
    ) {
    }
}
