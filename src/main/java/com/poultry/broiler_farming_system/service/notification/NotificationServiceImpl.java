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
import com.poultry.broiler_farming_system.entity.Notification;
import com.poultry.broiler_farming_system.entity.PaymentTransaction;
import com.poultry.broiler_farming_system.entity.SalesPost;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserWarning;
import com.poultry.broiler_farming_system.entity.enums.AppealStatus;
import com.poultry.broiler_farming_system.entity.enums.NotificationType;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Collection;

/**
 * RECONSTRUCTED FILE -- your original NotificationServiceImpl.java was
 * never uploaded in our conversation, so this was rebuilt from scratch
 * using: the NotificationService interface's own javadoc, the Notification
 * entity's fields, NotificationRepository's query methods,
 * NotificationSettingService's paid-farmer gating list, and
 * SmsRequestedEventListener's javadoc describing how notifyDailyLogMissing
 * must publish its SMS event. Diff this against your real file before
 * replacing it -- if your original had extra logic (e.g. different message
 * copy, additional gating, a shared text-building helper class), keep that
 * and just merge in the 4 new marketplace-moderation methods at the bottom.
 *
 * Every notify* method writes its Notification row synchronously, in the
 * caller's own ambient transaction -- see the interface's class-level
 * javadoc for why (a notification should only exist if the action it
 * describes actually committed).
 *
 * REMOVED: the "Notification Config" admin page and NotificationSettingService,
 * which used to let an admin toggle BATCH_CYCLE_ENDING_SOON,
 * POSTING_EXTENSION_EXPIRING_SOON and MEDICINE_ALARM_DUE off platform-wide.
 * All three now always send, same as every other NotificationType -- see
 * db/migration/remove_notification_settings_feature.sql.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final NotificationRepository notificationRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final SimpMessagingTemplate messagingTemplate;

    // ------------------------------------------------------------------
    // Payments
    // ------------------------------------------------------------------

    @Override
    public void notifyPaymentApproved(PaymentTransaction transaction) {
        save(Notification.builder()
                .recipient(transaction.getUser())
                .type(NotificationType.PAYMENT_APPROVED)
                .titleEn("Payment approved")
                .titleMy("ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ")
                .messageEn("Your " + transaction.getPaymentType() + " payment has been approved.")
                .messageMy("သင့်၏ ငွေပေးချေမှုကို အတည်ပြုပြီးပါပြီ။")
                .relatedEntityType("PAYMENT_TRANSACTION")
                .relatedEntityId(transaction.getId())
                .build());
    }

    @Override
    public void notifyPaymentRejected(PaymentTransaction transaction) {
        String reasonEn = transaction.getRejectionReason() != null
                ? " Reason: " + transaction.getRejectionReason() : "";
        String reasonMy = transaction.getRejectionReason() != null
                ? " အကြောင်းရင်း: " + transaction.getRejectionReason() : "";
        save(Notification.builder()
                .recipient(transaction.getUser())
                .type(NotificationType.PAYMENT_REJECTED)
                .titleEn("Payment rejected")
                .titleMy("ငွေပေးချေမှု ငြင်းပယ်ခံရသည်")
                .messageEn("Your " + transaction.getPaymentType() + " payment was rejected." + reasonEn)
                .messageMy("သင့်၏ ငွေပေးချေမှုကို ငြင်းပယ်လိုက်ပါသည်။" + reasonMy)
                .relatedEntityType("PAYMENT_TRANSACTION")
                .relatedEntityId(transaction.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Batches
    // ------------------------------------------------------------------

    @Override
    public void notifyBatchAutoCompleted(Batch batch) {
        save(Notification.builder()
                .recipient(batch.getFarmer())
                .type(NotificationType.BATCH_AUTO_COMPLETED)
                .titleEn("Batch completed")
                .titleMy("Batch ပြီးဆုံးပါပြီ")
                .messageEn("Batch '" + batch.getBatchName() + "' reached the end of its cycle and was automatically completed.")
                .messageMy("'" + batch.getBatchName() + "' batch သည် သက်တမ်းပြည့်၍ အလိုအလျောက် ပြီးဆုံးသွားပါပြီ။")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    @Override
    public void notifyBatchSoldOutCompleted(Batch batch) {
        save(Notification.builder()
                .recipient(batch.getFarmer())
                .type(NotificationType.BATCH_AUTO_COMPLETED)
                .titleEn("Batch completed — sold out")
                .titleMy("Batch ပြီးဆုံးပါပြီ — ကုန်သွားပါပြီ")
                .messageEn("Batch '" + batch.getBatchName() + "' has no birds left and was completed. "
                        + "Medicine and daily log reminders have stopped.")
                .messageMy("'" + batch.getBatchName() + "' batch တွင် ကြက်များ ကုန်သွားပြီဖြစ်၍ "
                        + "ပြီးဆုံးသွားပါပြီ။ ဆေးတိုက်ရန်နှင့် နေ့စဉ်မှတ်တမ်း သတိပေးချက်များ "
                        + "ရပ်တန့်သွားပါပြီ။")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    @Override
    public void notifyBatchCycleEndingSoon(Batch batch, LocalDate cycleEndDate, int daysAhead) {
        save(Notification.builder()
                .recipient(batch.getFarmer())
                .type(NotificationType.BATCH_CYCLE_ENDING_SOON)
                .titleEn("Batch cycle ending soon")
                .titleMy("Batch သက်တမ်း မကြာမီ ကုန်ဆုံးတော့မည်")
                .messageEn("Batch '" + batch.getBatchName() + "' will complete its cycle in " + daysAhead
                        + " day(s), on " + cycleEndDate.format(DATE_FMT) + ".")
                .messageMy("'" + batch.getBatchName() + "' batch သည် " + daysAhead
                        + " ရက်အတွင်း (" + cycleEndDate.format(DATE_FMT) + ") သက်တမ်းကုန်ဆုံးပါတော့မည်။")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    // Animal-welfare critical, one-time, day-1-only guidance.
    @Override
    public void notifyBatchArrivalCareTask(Batch batch) {
        save(Notification.builder()
                .recipient(batch.getFarmer())
                .type(NotificationType.BATCH_ARRIVAL_CARE_TASK)
                .titleEn("Water the chicks")
                .titleMy("ရေတိုက်ရန် သတိပေးချက်")
                .messageEn("Batch '" + batch.getBatchName()
                        + "' has started. Water the chickens 1 hour after arrival.")
                .messageMy("'" + batch.getBatchName()
                        + "' batch စတင်ပါပြီ။ ကြက်များအား ရောက်ပြီးပြီးချင်း ၁ နာရီ အကြာတွင် ရေတိုက်ပေးပါ။")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Posting extension expiry
    // ------------------------------------------------------------------

    @Override
    public void notifyPostingExtensionExpiringSoon(User user, LocalDate expiryDate, int daysAhead) {
        save(Notification.builder()
                .recipient(user)
                .type(NotificationType.POSTING_EXTENSION_EXPIRING_SOON)
                .titleEn("Posting privilege expiring soon")
                .titleMy("ပို့စ်တင်ခွင့် မကြာမီ သက်တမ်းကုန်ဆုံးတော့မည်")
                .messageEn("Your posting privilege expires in " + daysAhead + " day(s), on "
                        + expiryDate.format(DATE_FMT) + ".")
                .messageMy("သင့်ပို့စ်တင်ခွင့်သည် " + daysAhead + " ရက်အတွင်း ("
                        + expiryDate.format(DATE_FMT) + ") သက်တမ်းကုန်ဆုံးပါတော့မည်။")
                .relatedEntityType("USER")
                .relatedEntityId(user.getId())
                .build());
    }

    @Override
    public void notifyLicenseExpiringSoon(License license, int daysAhead) {
        save(Notification.builder()
                .recipient(license.getFarmer())
                .type(NotificationType.LICENSE_EXPIRING_SOON)
                .titleEn("License expiring soon")
                .titleMy("လိုင်စင် မကြာမီ သက်တမ်းကုန်ဆုံးတော့မည်")
                .messageEn("Your license " + license.getLicenseNo() + " expires in " + daysAhead
                        + " day(s), on " + license.getExpiryDate().format(DATE_FMT)
                        + ". Renew it to keep registering farms and starting new batches.")
                .messageMy("သင့်လိုင်စင် " + license.getLicenseNo() + " သည် " + daysAhead
                        + " ရက်အတွင်း (" + license.getExpiryDate().format(DATE_FMT)
                        + ") သက်တမ်းကုန်ဆုံးတော့မည်။ ကြက်ခြံအသစ် မှတ်ပုံတင်ခြင်း၊ ဘတ်ခ်အသစ် "
                        + "စတင်ခြင်းများ ဆက်လက်ပြုလုပ်နိုင်ရန် သက်တမ်းတိုးပေးပါ။")
                .relatedEntityType("LICENSE")
                .relatedEntityId(license.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Daily log missing -- the one trigger that also sends an SMS
    // ------------------------------------------------------------------

    @Override
    public void notifyDailyLogMissing(Batch batch, LocalDate date) {
        User farmer = batch.getFarmer();

        String messageEn = "Batch '" + batch.getBatchName() + "' has no daily log recorded for "
                + date.format(DATE_FMT) + " yet.";
        String messageMy = "'" + batch.getBatchName() + "' batch အတွက် " + date.format(DATE_FMT)
                + " ရက်စွဲ နေ့စဉ်မှတ်တမ်း မတင်ရသေးပါ။";

        save(Notification.builder()
                .recipient(farmer)
                .type(NotificationType.DAILY_LOG_MISSING)
                .titleEn("Daily log missing")
                .titleMy("နေ့စဉ်မှတ်တမ်း မတင်ရသေးပါ")
                .messageEn(messageEn)
                .messageMy(messageMy)
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());

        // Fired synchronously here (same transaction), but only actually
        // delivered by SmsRequestedEventListener AFTER_COMMIT, off-thread --
        // see that class's javadoc for the full rationale. Carries plain
        // values, not the Batch/User entities, since the listener runs
        // after this persistence context is closed.
        if (farmer.getPhoneNumber() != null) {
            eventPublisher.publishEvent(new SmsRequestedEvent(farmer.getPhoneNumber(), messageMy));
        }
    }

    // ------------------------------------------------------------------
    // Medication tasks
    // ------------------------------------------------------------------

    @Override
    public void notifyMedicineAlarmDue(MedicationTaskLog task) {
        Batch batch = task.getBatch();
        String doseEn = formatDose(task);
        save(Notification.builder()
                .recipient(batch.getFarmer())
                .type(NotificationType.MEDICINE_ALARM_DUE)
                .titleEn("Medicine due today")
                .titleMy("ဆေးတိုက်ချိန် ရောက်ရှိပါပြီ")
                .messageEn("Batch '" + batch.getBatchName() + "': give " + doseEn + " of "
                        + task.getMedicineName() + " today.")
                .messageMy("'" + batch.getBatchName() + "' batch အတွက် ယနေ့ " + task.getMedicineName()
                        + " (" + doseEn + ") ဆေးတိုက်ပေးရန် ရှိပါသည်။")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    private String formatDose(MedicationTaskLog task) {
        String amount = task.getCalculatedDose().stripTrailingZeros().toPlainString()
                + (task.getUnit() != null ? " " + task.getUnit() : "");
        if (task.getWaterVolumeAtTrigger() != null) {
            return amount + " (ရေ " + task.getWaterVolumeAtTrigger().stripTrailingZeros().toPlainString() + " လီတာဖြင့်)";
        }
        return amount;
    }

    // ------------------------------------------------------------------
    // Feedback tickets
    // ------------------------------------------------------------------

    @Override
    public void notifyFeedbackTicketResolved(FeedbackTicket ticket) {
        save(Notification.builder()
                .recipient(ticket.getSubmittedBy())
                .type(NotificationType.FEEDBACK_TICKET_RESOLVED)
                .titleEn("Your feedback was resolved")
                .titleMy("သင့်အကြံပြုချက် ဖြေရှင်းပြီးပါပြီ")
                .messageEn("Your feedback ticket has been marked as resolved.")
                .messageMy("သင့်အကြံပြုချက်ကို ဖြေရှင်းပြီးအဖြစ် သတ်မှတ်လိုက်ပါသည်။")
                .relatedEntityType("FEEDBACK_TICKET")
                .relatedEntityId(ticket.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Admin warnings
    // ------------------------------------------------------------------

    @Override
    public void notifyAdminWarningIssued(UserWarning warning) {
        save(Notification.builder()
                .recipient(warning.getRecipient())
                .type(NotificationType.ADMIN_WARNING_ISSUED)
                .titleEn("You have received a warning")
                .titleMy("သင့်အား သတိပေးချက် ထုတ်ပြန်လိုက်ပါသည်")
                .messageEn(warning.getReason())
                .messageMy(warning.getReason())
                .relatedEntityType("USER_WARNING")
                .relatedEntityId(warning.getId())
                .build());
    }

    @Override
    public void notifyAppealResolved(Appeal appeal) {
        boolean accepted = appeal.getStatus() == AppealStatus.ACCEPTED;
        String responseEn = accepted
                ? "Your appeal against a warning was accepted."
                : "Your appeal against a warning was rejected.";
        String responseMy = accepted
                ? "သတိပေးချက်အပေါ် သင့်အယူခံလွှာကို လက်ခံလိုက်ပါသည်။"
                : "သတိပေးချက်အပေါ် သင့်အယူခံလွှာကို ငြင်းပယ်လိုက်ပါသည်။";
        if (org.springframework.util.StringUtils.hasText(appeal.getAdminResponse())) {
            responseEn += " " + appeal.getAdminResponse();
            responseMy += " " + appeal.getAdminResponse();
        }
        save(Notification.builder()
                .recipient(appeal.getWarning().getRecipient())
                .type(NotificationType.USER_APPEAL_RESOLVED)
                .titleEn(accepted ? "Your appeal was accepted" : "Your appeal was rejected")
                .titleMy(accepted ? "သင့်အယူခံလွှာကို လက်ခံလိုက်ပါသည်" : "သင့်အယူခံလွှာကို ငြင်းပယ်လိုက်ပါသည်")
                .messageEn(responseEn)
                .messageMy(responseMy)
                .relatedEntityType("APPEAL")
                .relatedEntityId(appeal.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // REMOVED: Account upgrade requests
    //
    // notifyAccountUpgradeApproved / notifyAccountUpgradeRejected went with
    // the Buyer -> Farmer upgrade feature. An account's type is fixed at
    // registration now, so there is no transition left to announce.
    //
    // Their NotificationType constants were removed too. That is a DATA
    // migration, not just a code change: Notification.type is
    // @Enumerated(EnumType.STRING), so rows still holding
    // 'ACCOUNT_UPGRADE_APPROVED' fail to materialise once the constant is
    // gone -- and the failure takes out the caller's entire notification
    // page, not just the bad row. See
    // db/migration/remove_account_upgrade_feature.sql, which must run first.
    // ------------------------------------------------------------------

    // ------------------------------------------------------------------
    // NEW: marketplace moderation outcomes (post-approval workflow)
    // ------------------------------------------------------------------

    @Override
    public void notifySalesPostApproved(SalesPost post) {
        save(Notification.builder()
                .recipient(post.getCreator())
                .type(NotificationType.SALES_POST_APPROVED)
                .titleEn("Your sales post was approved")
                .titleMy("သင့်ရောင်းရန်ပို့စ်ကို အတည်ပြုပြီးပါပြီ")
                .messageEn("'" + post.getTitle() + "' is now live on the marketplace.")
                .messageMy("'" + post.getTitle() + "' ကို ဈေးကွက်တွင် ယခုကြည့်ရှုနိုင်ပါပြီ။")
                .relatedEntityType("SALES_POST")
                .relatedEntityId(post.getId())
                .build());
    }

    @Override
    public void notifySalesPostRejected(SalesPost post) {
        String reasonEn = post.getRejectionReason() != null ? " Reason: " + post.getRejectionReason() : "";
        String reasonMy = post.getRejectionReason() != null ? " အကြောင်းရင်း: " + post.getRejectionReason() : "";
        save(Notification.builder()
                .recipient(post.getCreator())
                .type(NotificationType.SALES_POST_REJECTED)
                .titleEn("Your sales post was rejected")
                .titleMy("သင့်ရောင်းရန်ပို့စ်ကို ငြင်းပယ်လိုက်ပါသည်")
                .messageEn("'" + post.getTitle() + "' was not approved." + reasonEn)
                .messageMy("'" + post.getTitle() + "' ကို အတည်မပြုပါ။" + reasonMy)
                .relatedEntityType("SALES_POST")
                .relatedEntityId(post.getId())
                .build());
    }

    @Override
    public void notifyBuyRequestApproved(BuyRequest request) {
        save(Notification.builder()
                .recipient(request.getCreator())
                .type(NotificationType.BUY_REQUEST_APPROVED)
                .titleEn("Your buy request was approved")
                .titleMy("သင့်ဝယ်လိုမှုကို အတည်ပြုပြီးပါပြီ")
                .messageEn("'" + request.getTitle() + "' is now live on the marketplace.")
                .messageMy("'" + request.getTitle() + "' ကို ဈေးကွက်တွင် ယခုကြည့်ရှုနိုင်ပါပြီ။")
                .relatedEntityType("BUY_REQUEST")
                .relatedEntityId(request.getId())
                .build());
    }

    @Override
    public void notifyBuyRequestRejected(BuyRequest request) {
        String reasonEn = request.getRejectionReason() != null ? " Reason: " + request.getRejectionReason() : "";
        String reasonMy = request.getRejectionReason() != null ? " အကြောင်းရင်း: " + request.getRejectionReason() : "";
        save(Notification.builder()
                .recipient(request.getCreator())
                .type(NotificationType.BUY_REQUEST_REJECTED)
                .titleEn("Your buy request was rejected")
                .titleMy("သင့်ဝယ်လိုမှုကို ငြင်းပယ်လိုက်ပါသည်")
                .messageEn("'" + request.getTitle() + "' was not approved." + reasonEn)
                .messageMy("'" + request.getTitle() + "' ကို အတည်မပြုပါ။" + reasonMy)
                .relatedEntityType("BUY_REQUEST")
                .relatedEntityId(request.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // NEW: buy-request offer / proposal lifecycle
    // ------------------------------------------------------------------

    @Override
    public void notifyBuyRequestOfferReceived(BuyRequestOffer offer) {
        BuyRequest request = offer.getBuyRequest();
        save(Notification.builder()
                .recipient(request.getCreator())
                .type(NotificationType.BUY_REQUEST_OFFER_RECEIVED)
                .titleEn("New offer on your buy post")
                .titleMy("သင့်ဝယ်လိုမှုအတွက် ကမ်းလှမ်းချက်အသစ်")
                .messageEn(offer.getFarmer().getUsername() + " sent an offer on '" + request.getTitle() + "'.")
                .messageMy(offer.getFarmer().getUsername() + " က '" + request.getTitle() + "' အတွက် ကမ်းလှမ်းချက် ပေးပို့ထားပါသည်။")
                .relatedEntityType("BUY_REQUEST")
                .relatedEntityId(request.getId())
                .build());
    }

    @Override
    public void notifyBuyRequestOfferAccepted(BuyRequestOffer offer) {
        BuyRequest request = offer.getBuyRequest();
        save(Notification.builder()
                .recipient(offer.getFarmer())
                .type(NotificationType.BUY_REQUEST_OFFER_ACCEPTED)
                .titleEn("Your offer was accepted")
                .titleMy("သင့်ကမ်းလှမ်းချက်ကို လက်ခံလိုက်ပါပြီ")
                .messageEn("Your offer on '" + request.getTitle() + "' was accepted. Contact the buyer at " + request.getContactPhone() + ".")
                .messageMy("'" + request.getTitle() + "' အတွက် သင့်ကမ်းလှမ်းချက်ကို လက်ခံလိုက်ပါပြီ။ ဝယ်ယူသူကို " + request.getContactPhone() + " တွင် ဆက်သွယ်ပါ။")
                .relatedEntityType("BUY_REQUEST")
                .relatedEntityId(request.getId())
                .build());
    }

    @Override
    public void notifyBuyRequestOfferDeclined(BuyRequestOffer offer) {
        BuyRequest request = offer.getBuyRequest();
        save(Notification.builder()
                .recipient(offer.getFarmer())
                .type(NotificationType.BUY_REQUEST_OFFER_DECLINED)
                .titleEn("Your offer was declined")
                .titleMy("သင့်ကမ်းလှမ်းချက်ကို ငြင်းပယ်လိုက်ပါသည်")
                .messageEn("Your offer on '" + request.getTitle() + "' was not accepted.")
                .messageMy("'" + request.getTitle() + "' အတွက် သင့်ကမ်းလှမ်းချက်ကို လက်မခံပါ။")
                .relatedEntityType("BUY_REQUEST")
                .relatedEntityId(request.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Marketplace orders (buyer -> seller)
    // ------------------------------------------------------------------

    @Override
    public void notifyOrderReceived(MarketplaceOrder order) {
        String postTitle = order.getSalesPost() != null ? order.getSalesPost().getTitle() : "-";
        save(Notification.builder()
                .recipient(order.getSeller())
                .type(NotificationType.ORDER_RECEIVED)
                .titleEn("New order received")
                .titleMy("အော်ဒါအသစ် ရောက်ရှိပါသည်")
                .messageEn(order.getBuyerName() + " ordered " + order.getQuantity()
                        + " bird(s) from '" + postTitle + "'.")
                .messageMy(order.getBuyerName() + " မှ '" + postTitle + "' မှ ကြက် "
                        + order.getQuantity() + " ကောင် အော်ဒါတင်ထားပါသည်။")
                .relatedEntityType("MARKETPLACE_ORDER")
                .relatedEntityId(order.getId())
                .build());
    }

    @Override
    public void notifyOrderAccepted(MarketplaceOrder order) {
        String postTitle = order.getSalesPost() != null ? order.getSalesPost().getTitle() : "-";
        save(Notification.builder()
                .recipient(order.getBuyer())
                .type(NotificationType.ORDER_ACCEPTED)
                .titleEn("Your order was accepted")
                .titleMy("သင့်အော်ဒါကို လက်ခံလိုက်ပါပြီ")
                .messageEn("Your order on '" + postTitle + "' was accepted by "
                        + order.getSeller().getUsername() + ".")
                .messageMy("'" + postTitle + "' အတွက် သင့်အော်ဒါကို "
                        + order.getSeller().getUsername() + " မှ လက်ခံလိုက်ပါပြီ။")
                .relatedEntityType("MARKETPLACE_ORDER")
                .relatedEntityId(order.getId())
                .build());
    }

    @Override
    public void notifyOrderRejected(MarketplaceOrder order) {
        String postTitle = order.getSalesPost() != null ? order.getSalesPost().getTitle() : "-";
        String reasonEn = order.getRejectionReason() != null ? " Reason: " + order.getRejectionReason() : "";
        String reasonMy = order.getRejectionReason() != null ? " အကြောင်းရင်း: " + order.getRejectionReason() : "";
        save(Notification.builder()
                .recipient(order.getBuyer())
                .type(NotificationType.ORDER_REJECTED)
                .titleEn("Your order was rejected")
                .titleMy("သင့်အော်ဒါကို ငြင်းပယ်လိုက်ပါသည်")
                .messageEn("Your order on '" + postTitle + "' was not accepted." + reasonEn)
                .messageMy("'" + postTitle + "' အတွက် သင့်အော်ဒါကို လက်မခံပါ။" + reasonMy)
                .relatedEntityType("MARKETPLACE_ORDER")
                .relatedEntityId(order.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက်
    // ------------------------------------------------------------------

    @Override
    public void notifyCostVarianceWarningOnce(Batch batch, java.math.BigDecimal variancePercent,
                                              java.math.BigDecimal thresholdPercent) {
        User farmer = batch.getFarmer();
        // The variance report recalculates on every open, so this would
        // otherwise write a row per page view. One warning per batch is the
        // useful signal; the report itself carries the live number.
        if (notificationRepository.existsByRecipientIdAndTypeAndRelatedEntityId(
                farmer.getId(), NotificationType.COST_VARIANCE_WARNING, batch.getId())) {
            return;
        }

        String batchName = batch.getBatchName() != null ? batch.getBatchName() : ("#" + batch.getId());
        String percent = variancePercent.stripTrailingZeros().toPlainString();
        String threshold = thresholdPercent.stripTrailingZeros().toPlainString();

        save(Notification.builder()
                .recipient(farmer)
                .type(NotificationType.COST_VARIANCE_WARNING)
                .titleEn("Costs are over budget")
                .titleMy("ကုန်ကျစရိတ် ကျော်လွန်နေပါသည်")
                .messageEn("Actual costs for '" + batchName + "' exceed the estimate by "
                        + percent + "% (threshold " + threshold + "%).")
                .messageMy("'" + batchName + "' ၏ အမှန်တကယ် ကုန်ကျစရိတ်သည် ခန့်မှန်းချက်ထက် "
                        + percent + "% ကျော်လွန်နေပါသည်။ (ကန့်သတ်ချက် " + threshold + "%)")
                .relatedEntityType("BATCH")
                .relatedEntityId(batch.getId())
                .build());
    }

    // ------------------------------------------------------------------
    // Read queries
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> listForUser(Long userId, Pageable pageable) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    @Override
    public NotificationResponse markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Notification " + notificationId + " was not found for this user."));
        notification.setIsRead(true);
        return toResponse(notificationRepository.save(notification));
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnreadByTypes(Long userId, Collection<NotificationType> types) {
        if (types == null || types.isEmpty()) {
            return 0;
        }
        return notificationRepository.countByRecipientIdAndTypeInAndIsReadFalse(userId, types);
    }

    @Override
    public void markReadByTypes(Long userId, Collection<NotificationType> types) {
        if (types == null || types.isEmpty()) {
            return;
        }
        notificationRepository.markReadByRecipientIdAndTypeIn(userId, types);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    // Persists the row, then pushes it over the same private STOMP queue
    // ChatWebSocketController uses for chat (/user/queue/notifications,
    // convertAndSendToUser keyed by username -- see StompAuthChannelInterceptor
    // for how that username gets bound to the session at CONNECT). A recipient
    // with no open WebSocket session simply drops the push; the row is still
    // there for /api/v1/notifications on their next page load or poll.
    //
    // Deferred to AFTER_COMMIT (when there is an active transaction) instead
    // of sent inline: every notify* method here runs in the caller's ambient
    // transaction (see class Javadoc), so a push sent before commit could
    // reach the browser for a row that a later failure in that same
    // transaction then rolls back. registerSynchronization is used directly
    // rather than a second ApplicationEvent/listener pair -- this push is a
    // fast, local, in-memory broker send, not the unreliable external
    // network call SmsRequestedEventListener exists to isolate.
    private void save(Notification notification) {
        Notification saved = notificationRepository.save(notification);
        String username = saved.getRecipient().getUsername();
        NotificationResponse response = toResponse(saved);

        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            messagingTemplate.convertAndSendToUser(username, "/queue/notifications", response);
                        }
                    });
        } else {
            messagingTemplate.convertAndSendToUser(username, "/queue/notifications", response);
        }
    }

    private NotificationResponse toResponse(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getTitleEn(),
                notification.getTitleMy(),
                notification.getMessageEn(),
                notification.getMessageMy(),
                notification.getIsRead(),
                notification.getRelatedEntityType(),
                notification.getRelatedEntityId(),
                notification.getCreatedAt()
        );
    }
}