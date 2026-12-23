package com.poultry.broiler_farming_system.entity.enums;

/**
 * Stored on Notification.type as @Enumerated(EnumType.STRING), so every constant
 * name here is a literal value in the notifications table.
 *
 * <p><strong>Removing a constant is a data migration, not a code change.</strong>
 * Rows still holding the removed name can no longer be materialised, and the
 * failure lands on READ -- taking out the caller's whole notification page, not
 * just the offending row, because the entire result set fails. Delete or rewrite
 * the rows FIRST, deploy the enum change SECOND. Renaming has the same hazard for
 * the same reason.
 */
public enum NotificationType {
    PAYMENT_APPROVED,
    PAYMENT_REJECTED,
    BATCH_AUTO_COMPLETED,
    BATCH_CYCLE_ENDING_SOON,
    POSTING_EXTENSION_EXPIRING_SOON,
    DAILY_LOG_MISSING,
    // Fired by MedicationTaskServiceImpl's 07:00 sweep -- a medicine is due
    // today for a batch. Re-added after the Medicine Schedule/alarm feature
    // was rebuilt without financial expense tracking; safe to re-add because
    // every row that previously carried this name was deleted first (see
    // db/migration/remove_medicine_schedule_feature.sql).
    MEDICINE_ALARM_DUE,
    FEEDBACK_TICKET_RESOLVED,
    ADMIN_WARNING_ISSUED,
    // NEW: the outcome of a user's appeal against a warning -- see
    // NotificationServiceImpl.notifyAppealResolved().
    USER_APPEAL_RESOLVED,
    // REMOVED: ACCOUNT_UPGRADE_APPROVED / ACCOUNT_UPGRADE_REJECTED, with the
    // Buyer -> Farmer upgrade feature. An account's type is fixed at
    // registration now, so there is no transition left to notify anyone about.
    //
    // Do NOT re-add these names for an unrelated purpose: databases where the
    // migration was not run may still hold rows carrying them, and those rows
    // would silently deserialize into whatever new meaning the name was given.
    //
    // NEW: fired by SalesPostServiceImpl/BuyRequestServiceImpl.approve()/
    // reject() -- tell the creator their post's moderation outcome.
    SALES_POST_APPROVED,
    SALES_POST_REJECTED,
    BUY_REQUEST_APPROVED,
    BUY_REQUEST_REJECTED,
    // NEW: farmer offer/proposal lifecycle on a buyer's demand post.
    // OFFER_RECEIVED -> buyer; ACCEPTED/DECLINED -> the offering farmer.
    BUY_REQUEST_OFFER_RECEIVED,
    BUY_REQUEST_OFFER_ACCEPTED,
    BUY_REQUEST_OFFER_DECLINED,
    // NEW: marketplace order lifecycle. ORDER_RECEIVED goes to the seller the
    // moment a buyer places an order (and is what lights the sidebar bell on
    // "မိမိ၏အရောင်းမှတ်တမ်းနှင့် အော်ဒါများ"); ACCEPTED/REJECTED go back to
    // the buyer.
    ORDER_RECEIVED,
    ORDER_ACCEPTED,
    ORDER_REJECTED,
    // NEW: the batch's actual cost has run past its estimate by more than the
    // admin-configured threshold. Raised at most once per batch -- see
    // NotificationServiceImpl.notifyCostVarianceWarningOnce.
    COST_VARIANCE_WARNING,
    // NEW: fired synchronously by BatchServiceImpl.startBatch() the instant
    // a batch starts -- the arrival-water reminder must not wait for any
    // cron job. See NotificationServiceImpl.notifyBatchArrivalCareTask().
    BATCH_ARRIVAL_CARE_TASK,
    // NEW: daily scheduled check (LicenseExpiryReminderCronJob) firing at 30 /
    // 7 / 3 days before a licence's expiry_date. See
    // NotificationServiceImpl.notifyLicenseExpiringSoon().
    LICENSE_EXPIRING_SOON
}
