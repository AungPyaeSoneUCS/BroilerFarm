package com.poultry.broiler_farming_system.dto.license;

/**
 * How many licences are still PENDING_VERIFICATION, i.e. waiting for an admin
 * to look at them.
 *
 * <p>FILE LOCATION MATTERS: this must live at
 * {@code src/main/java/com/poultry/broiler_farming_system/dto/license/PendingLicenseCountResponse.java}
 * -- the folder path has to mirror the package declaration above, in the same
 * directory as CreateLicenseRequest.java and LicenseResponse.java. Maven
 * tolerates a mismatch; Eclipse flags it, then compiles anyway and defers the
 * failure to runtime as a ClassNotFoundException with no package name on it.
 *
 * <p>Wrapped in a record rather than returned as a bare JSON number so the
 * sidebar badge endpoint has room to grow (a breakdown by region, a "newest
 * pending" timestamp, the pending renewal/capacity counts) without breaking the
 * client that reads it. Same shape and same reasoning as
 * PendingPaymentCountResponse, whose badge this one mirrors.
 *
 * <p>The field name {@code pendingCount} is a contract with
 * admin-common.js: createBellBadge() reads {@code data.pendingCount} for both
 * this endpoint and the payments one. Renaming it here silently empties the
 * badge rather than breaking anything loudly.
 *
 * <p>Counts SUBMISSIONS only, not the renewal and capacity-change queues.
 * Those are reviewed on their own tabs and against different evidence; folding
 * all three into one number would tell an admin "7 things to do" and give them
 * no idea which screen to open. If the other two ever need a badge, add fields
 * here rather than summing into this one.
 */
public record PendingLicenseCountResponse(long pendingCount) {
}
