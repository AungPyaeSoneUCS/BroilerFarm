package com.poultry.broiler_farming_system.dto.medicineschedule;

/**
 * Lightweight "does the caller have any pending medicine/mortality task across
 * all their active farms today" flag, polled by every farmer page to drive the
 * sidebar notification badge on the Medicine Schedule menu item.
 */
public record NotificationStatusResponse(
        boolean hasNotification
) {
}
