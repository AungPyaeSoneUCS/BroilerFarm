package com.poultry.broiler_farming_system.service.notification;

import com.poultry.broiler_farming_system.dto.notification.NotificationResponse;
import com.poultry.broiler_farming_system.entity.Appeal;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BuyRequest;
import com.poultry.broiler_farming_system.entity.BuyRequestOffer;
import com.poultry.broiler_farming_system.entity.FeedbackTicket;
import com.poultry.broiler_farming_system.entity.License;
import com.poultry.broiler_farming_system.entity.MarketplaceOrder;
import com.poultry.broiler_farming_system.entity.MedicationTaskLog;
import com.poultry.broiler_farming_system.entity.PaymentTransaction;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserWarning;
import com.poultry.broiler_farming_system.entity.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.Collection;

/**
 * Persisted, EN+MY localized in-app notifications. Every notify* method
 * writes a row synchronously, in the caller's own ambient transaction: a
 * notification should only exist if the action it describes actually
 * committed, and a single local DB insert is cheap enough to not need
 * decoupling.
 *
 * notifyDailyLogMissing() is the one exception: it's the sole trigger the
 * original spec requires an SMS for. It still persists its row the same
 * synchronous way, but additionally publishes a SmsRequestedEvent so the
 * actual SMS gateway call happens off-thread, after commit -- see
 * SmsRequestedEventListener for why.
 *
 * When adding a new notify* method, follow the shape of
 * notifyFeedbackTicketResolved: build an EN+MY title/message pair keyed off a
 * NotificationType constant, set recipient to the user the event happened TO,
 * and save through the private save() helper in NotificationServiceImpl.
 *
 * REMOVED: notifyAccountUpgradeApproved / notifyAccountUpgradeRejected, with
 * the Buyer -> Farmer upgrade feature. An account's type is fixed at
 * registration now, so there is no transition to announce. The two
 * NotificationType constants went with them -- which is a data migration, not
 * just a code change; see db/migration/remove_account_upgrade_feature.sql.
 */
public interface NotificationService {

    void notifyPaymentApproved(PaymentTransaction transaction);

    void notifyPaymentRejected(PaymentTransaction transaction);

    void notifyBatchAutoCompleted(Batch batch);

    /**
     * Fired when a batch is completed because it ran out of birds, not because
     * it ran out of days. Separate from {@link #notifyBatchAutoCompleted(Batch)}
     * purely for the wording: a farmer who sold out on day 43 must not be told
     * their batch "reached the end of its cycle". Shares
     * NotificationType.BATCH_AUTO_COMPLETED, so no enum or schema change.
     */
    void notifyBatchSoldOutCompleted(Batch batch);

    void notifyBatchCycleEndingSoon(Batch batch, LocalDate cycleEndDate, int daysAhead);

    /**
     * Fired synchronously, in the same transaction as
     * BatchServiceImpl.startBatch(), the instant a farmer starts a batch --
     * "water the chicks 1 hour after arrival" must be visible immediately,
     * not after the next cron firing. Persisted like every other
     * notification (see this interface's class-level javadoc), which is
     * what makes it survive as a task the farmer can still see later if
     * they miss the popup.
     */
    void notifyBatchArrivalCareTask(Batch batch);

    void notifyPostingExtensionExpiringSoon(User user, LocalDate expiryDate, int daysAhead);

    /**
     * Fired by LicenseExpiryReminderCronJob's daily sweep, once per licence
     * per threshold (30 / 7 / 3 days out -- see that class). daysAhead is
     * carried into the message so the farmer sees the actual countdown rather
     * than a generic "expiring soon".
     */
    void notifyLicenseExpiringSoon(License license, int daysAhead);

    void notifyDailyLogMissing(Batch batch, LocalDate date);

    /**
     * Fired by MedicationTaskServiceImpl's 07:00 sweep the instant a
     * medicine's daily task is generated for a batch. Carries the task's own
     * snapshotted dose/unit/instruction note, never a freshly recomputed one.
     */
    void notifyMedicineAlarmDue(MedicationTaskLog task);

    void notifyFeedbackTicketResolved(FeedbackTicket ticket);

    void notifyAdminWarningIssued(UserWarning warning);

    // Fired once an admin accepts/rejects a user's appeal against a warning.
    void notifyAppealResolved(Appeal appeal);

    // NEW: marketplace moderation outcomes.
    void notifySalesPostApproved(SalesPost post);

    void notifySalesPostRejected(SalesPost post);

    void notifyBuyRequestApproved(BuyRequest request);

    void notifyBuyRequestRejected(BuyRequest request);

    // NEW: farmer offer/proposal lifecycle on a buyer's demand post.
    // Received -> the buyer; accepted/declined -> the offering farmer.
    void notifyBuyRequestOfferReceived(BuyRequestOffer offer);

    void notifyBuyRequestOfferAccepted(BuyRequestOffer offer);

    void notifyBuyRequestOfferDeclined(BuyRequestOffer offer);

    // NEW: buyer order lifecycle on a seller's sell post. Received -> the
    // seller (this is the row the sidebar bell counts); accepted/rejected ->
    // the buyer.
    void notifyOrderReceived(MarketplaceOrder order);

    void notifyOrderAccepted(MarketplaceOrder order);

    void notifyOrderRejected(MarketplaceOrder order);

    /**
     * ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက်. Idempotent per batch: the variance
     * report recomputes on every open, so this no-ops once a warning already
     * exists for that batch rather than piling up duplicates.
     */
    void notifyCostVarianceWarningOnce(Batch batch, java.math.BigDecimal variancePercent,
                                       java.math.BigDecimal thresholdPercent);

    // The caller's own notifications, most recent first.
    Page<NotificationResponse> listForUser(Long userId, Pageable pageable);

    long unreadCount(Long userId);

    // Ownership-checked: throws ResourceNotFoundException if notificationId
    // doesn't belong to userId.
    NotificationResponse markAsRead(Long userId, Long notificationId);

    // Unread count scoped to a caller-chosen subset of types -- for a bell
    // that should light up only for a specific slice of events (e.g. the
    // guest "ပိုစ့်နှင့်အော်ဒါများ" tab watching for
    // BUY_REQUEST_OFFER_RECEIVED / BUY_REQUEST_APPROVED / BUY_REQUEST_REJECTED)
    // rather than every notification type this user happens to also have.
    long countUnreadByTypes(Long userId, Collection<NotificationType> types);

    // Bulk-marks every unread notification of the given types read for this
    // user -- the "I've seen these" counterpart to countUnreadByTypes, fired
    // once the relevant UI (e.g. that same tab) is actually opened.
    void markReadByTypes(Long userId, Collection<NotificationType> types);
}
