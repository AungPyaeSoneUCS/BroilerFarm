package com.poultry.broiler_farming_system.dto.license;

/**
 * Admin decision on a renewal or capacity-change request.
 *
 * <p>`approve` is a Boolean rather than a RequestStatus so a client cannot send
 * PENDING and leave the request in an unreviewed state through the review
 * endpoint.
 */
public record ReviewLicenseRequestRequest(
        Boolean approve,
        String adminNote
) {
}
