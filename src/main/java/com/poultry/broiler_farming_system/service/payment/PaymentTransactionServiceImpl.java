// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/payment/PaymentTransactionServiceImpl.java
//
// CHANGES IN THIS REVISION:
//   P0  applyApprovalEffect now calls LicenseGuard.requireUsableForPremiumPayment
//       before approving a BATCH_REGISTRATION. Approving is what unlocks the
//       batch AND promotes the farmer FREE -> PAID; both are new commitments,
//       and neither may happen on a licence that is expired, revoked, rejected
//       or still unverified.
//   P0  createTransaction applies the same gate at SUBMISSION, so the farmer is
//       told immediately rather than after an admin queue.
//   P2  POSTING_EXTENSION now EXTENDS from the later of now / existing expiry
//       instead of overwriting it. A farmer with 2 months left who bought 3
//       more ended up with 3, not 5 -- and paid for the privilege.
//   P2  reviewedAt now comes from the injected Clock, matching every other
//       date-driven decision in the app.
//
// EVERYTHING ELSE IS UNCHANGED -- createTransaction's fee/channel/package
// resolution, requireNoBlockingRegistrationPayment, the list methods, the
// response mapper and normalizeLast6 are byte-for-byte as they were.
// ============================================================================
package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.CreatePaymentTransactionRequest;
import com.poultry.broiler_farming_system.dto.payment.PaymentTransactionResponse;
import com.poultry.broiler_farming_system.dto.payment.ReviewPaymentRequest;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.PaymentChannel;
import com.poultry.broiler_farming_system.entity.PaymentTransaction;
import com.poultry.broiler_farming_system.entity.PostFeePackage;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.PaymentStatus;
import com.poultry.broiler_farming_system.entity.enums.PaymentType;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.InvalidPaymentStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.PaymentChannelRepository;
import com.poultry.broiler_farming_system.repository.PaymentTransactionRepository;
import com.poultry.broiler_farming_system.repository.PostFeePackageRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.license.LicenseGuard;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.util.MyanmarNumberUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentTransactionServiceImpl implements PaymentTransactionService {

    private final PaymentTransactionRepository paymentTransactionRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final PaymentChannelRepository paymentChannelRepository;
    // Both fee lookups are now real relational tables instead of
    // SystemConfiguration text/scalar values -- see PremiumFeeTierService
    // (by chicken count) and PostFeePackageRepository (by farmer's chosen
    // package) below.
    private final PremiumFeeTierService premiumFeeTierService;
    private final PostFeePackageRepository postFeePackageRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    // The licence gate on the money path. Approving a BATCH_REGISTRATION
    // payment unlocks a batch and promotes the farmer to PAID -- both are new
    // commitments in every sense the licence rules care about.
    private final LicenseGuard licenseGuard;
    // Every timestamp this class writes comes from here rather than a bare
    // LocalDateTime.now(), so a licence expiry decision and the reviewedAt it
    // is stamped alongside always agree about what "now" is.
    private final Clock clock;

    @Override
    public PaymentTransactionResponse createTransaction(
            Long userId, CreatePaymentTransactionRequest request, MultipartFile screenshot) {
        if (request.paymentType() == null) {
            throw new IllegalArgumentException("paymentType is required.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));

        // batch is only required (and only exists) for BATCH_REGISTRATION --
        // POSTING_EXTENSION is account-wide, not tied to any specific batch,
        // so it's submitted and stored with batch left null throughout.
        Batch batch = null;
        if (request.paymentType() == PaymentType.BATCH_REGISTRATION) {
            if (request.batchId() == null) {
                throw new IllegalArgumentException("batchId is required for a Batch Registration request.");
            }
            batch = batchRepository.findById(request.batchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Batch " + request.batchId() + " was not found."));

            if (!batch.getFarmer().getId().equals(user.getId())) {
                throw new IllegalArgumentException(
                        "You are not the farmer on batch " + batch.getId() + "; payment rejected.");
            }

            requireNoBlockingRegistrationPayment(batch);

            // THE LICENCE GATE, at submission.
            //
            // Also enforced at approval (see applyApprovalEffect) and again at
            // batch start (BatchServiceImpl.startBatch). Three checks is not
            // redundancy for its own sake -- each closes a different window,
            // and the licence can lapse in any of them:
            //
            //   here      -> the farmer finds out BEFORE transferring money,
            //                which is the only point at which telling them
            //                costs nobody anything.
            //   approval  -> an admin queue can sit for weeks; a licence that
            //                was fine at submission may not be at review.
            //   start     -> the last line, and the one that actually places
            //                birds.
            //
            // Without this first check the farmer pays, waits, and is then
            // refused -- which is a refund conversation, and refunds are
            // exactly what LicenseGuard.requireUsableForPremiumPayment was
            // written to prevent.
            //
            // POSTING_EXTENSION deliberately does NOT come through here. That
            // fee keeps a sales post alive, which is part of selling the
            // CURRENT flock, and selling on an expired licence is allowed by
            // design. Gating it would block the sale of mature birds by an
            // indirect path -- the same outcome the day-40 exception forbids,
            // reached through a fee rather than a check. See LicenseGuard's
            // class javadoc.
            licenseGuard.requireUsableForPremiumPayment(batch);
        }

        // Snapshot the channel's methodName/phoneNumber onto the
        // transaction -- see PaymentTransaction.paymentMethod's Javadoc.
        String paymentMethod = null;
        String paymentPhoneNumber = null;
        if (request.paymentChannelId() != null) {
            PaymentChannel channel = paymentChannelRepository.findById(request.paymentChannelId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Payment channel " + request.paymentChannelId() + " was not found."));
            paymentMethod = channel.getMethodName();
            paymentPhoneNumber = channel.getPhoneNumber();
        }

        // Resolve the fee (and, for POSTING_EXTENSION, the duration to
        // snapshot) up front so both are stamped in the same save().
        BigDecimal amount;
        Integer postingExtensionDurationMonths = null;
        if (request.paymentType() == PaymentType.BATCH_REGISTRATION) {
            amount = premiumFeeTierService.findFeeForChickenCount(batch.getInitialChickenCount());
        } else {
            if (request.postFeePackageId() == null) {
                throw new IllegalArgumentException("postFeePackageId is required for a Posting Extension request.");
            }
            PostFeePackage pkg = postFeePackageRepository.findById(request.postFeePackageId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Post fee package " + request.postFeePackageId() + " was not found."));
            amount = pkg.getFeeAmount();
            postingExtensionDurationMonths = pkg.getDurationMonths();
        }

        // store() itself validates the file is present and is an image type.
        String screenshotUrl = fileStorageService.store(screenshot, "payment-screenshots", "payment");

        PaymentTransaction transaction = new PaymentTransaction();
        transaction.setUser(user);
        transaction.setBatch(batch);
        transaction.setPaymentType(request.paymentType());
        transaction.setPaymentMethod(paymentMethod);
        transaction.setPaymentPhoneNumber(paymentPhoneNumber);
        transaction.setPostingExtensionDurationMonths(postingExtensionDurationMonths);
        transaction.setScreenshotUrl(screenshotUrl);
        transaction.setTransactionLast6(normalizeLast6(request.transactionLast6()));
        transaction.setTransactionTimestamp(LocalDateTime.now(clock));
        // Left null (not blocked/rejected) if the admin hasn't configured a
        // fee/package yet -- same convention as before.
        transaction.setAmount(amount);
        // status starts PENDING via the entity's own field default.

        PaymentTransaction saved = paymentTransactionRepository.save(transaction);
        return toResponse(saved);
    }

    // Gating rule for a new BATCH_REGISTRATION submission on this batch:
    //  - BLOCKED if a PENDING request already exists for it (awaiting
    //    admin review), OR if an APPROVED one exists and the batch is
    //    still ACTIVE (covers both "approved but not started yet" and
    //    "currently running" -- neither has finished its lifecycle).
    //  - ALLOWED otherwise -- including a batch whose most recent request
    //    was REJECTED, or whose status has moved to COMPLETED/CANCELLED
    //    even if it once had an approved payment.
    private void requireNoBlockingRegistrationPayment(Batch batch) {
        boolean hasPendingPayment = paymentTransactionRepository.existsByBatchIdAndPaymentTypeAndStatus(
                batch.getId(), PaymentType.BATCH_REGISTRATION, PaymentStatus.PENDING);
        if (hasPendingPayment) {
            throw new InvalidPaymentStateException(
                    "Batch " + batch.getId() + " already has a pending payment request awaiting review.");
        }

        boolean hasApprovedAndStillActive = batch.getStatus() == BatchStatus.ACTIVE
                && paymentTransactionRepository.existsByBatchIdAndPaymentTypeAndStatus(
                batch.getId(), PaymentType.BATCH_REGISTRATION, PaymentStatus.APPROVED);
        if (hasApprovedAndStillActive) {
            throw new InvalidPaymentStateException(
                    "Batch " + batch.getId() + " already has an approved payment and is still active.");
        }
    }

    @Override
    public List<PaymentTransactionResponse> listMyTransactions(Long userId) {
        return paymentTransactionRepository.findByUserIdOrderByTransactionTimestampDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<PaymentTransactionResponse> listForAdmin() {
        return paymentTransactionRepository.findAllByOrderByTransactionTimestampDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long countPendingForAdmin() {
        return paymentTransactionRepository.countByStatus(PaymentStatus.PENDING);
    }

    @Override
    public PaymentTransactionResponse reviewPayment(
            Long paymentTransactionId, Long adminId, ReviewPaymentRequest request) {
        if (request.decision() != PaymentStatus.APPROVED && request.decision() != PaymentStatus.REJECTED) {
            throw new IllegalArgumentException("decision must be APPROVED or REJECTED.");
        }
        if (request.decision() == PaymentStatus.REJECTED && !StringUtils.hasText(request.reason())) {
            throw new IllegalArgumentException("reason is required when rejecting a payment.");
        }

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user " + adminId + " was not found."));
        if (admin.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + admin.getId() + " is not an Admin and cannot review payment transactions.");
        }

        PaymentTransaction transaction = paymentTransactionRepository.findById(paymentTransactionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment transaction " + paymentTransactionId + " was not found."));
        if (transaction.getStatus() != PaymentStatus.PENDING) {
            throw new InvalidPaymentStateException(
                    "Payment transaction " + paymentTransactionId + " has already been " + transaction.getStatus() + ".");
        }

        LocalDateTime reviewedAt = LocalDateTime.now(clock);
        transaction.setStatus(request.decision());
        transaction.setReviewedByAdmin(admin);
        transaction.setReviewedAt(reviewedAt);

        if (request.decision() == PaymentStatus.APPROVED) {
            applyApprovalEffect(transaction, reviewedAt);
        } else {
            transaction.setRejectionReason(request.reason().trim());
        }

        PaymentTransaction saved = paymentTransactionRepository.save(transaction);

        if (request.decision() == PaymentStatus.APPROVED) {
            notificationService.notifyPaymentApproved(saved);
        } else {
            notificationService.notifyPaymentRejected(saved);
        }

        return toResponse(saved);
    }

    private void applyApprovalEffect(PaymentTransaction transaction, LocalDateTime reviewedAt) {
        if (transaction.getPaymentType() == PaymentType.BATCH_REGISTRATION) {
            Batch batch = transaction.getBatch();
            // A BATCH_REGISTRATION payment with no batch attached used to NPE
            // here, which rolled the whole approval back: the transaction
            // stayed PENDING, adminApprovedAt was never written, and -- worst
            // of all -- the farmer was never promoted out of FREE. The farmer
            // then failed SecurityConfig's hasAnyRole("PAID","ADMIN") gate on
            // POST /batches/{id}/start and saw a bare 403, which reads exactly
            // like an ownership failure but is not one. Fail with a message
            // that names the real problem instead.
            if (batch == null) {
                throw new InvalidPaymentStateException(
                        "Payment transaction " + transaction.getId() + " is a BATCH_REGISTRATION payment but has "
                                + "no batch attached, so there is nothing to approve. The farmer would stay FREE and "
                                + "be unable to start any batch. Reject this payment and have it resubmitted from "
                                + "the batch it belongs to.");
            }

            // THE LICENCE GATE, at approval.
            //
            // Re-checked here and not only at submission because an admin queue
            // can sit for weeks, and a licence that was current when the farmer
            // paid may have lapsed by the time anyone looks at it.
            //
            // This is the check that stops the system taking money for
            // something it will then refuse to deliver. Approving writes
            // adminApprovedAt and promotes the farmer FREE -> PAID; the farmer
            // would then click Start and be refused by the identical guard in
            // BatchServiceImpl.startBatch, holding an approved, paid-for batch
            // they cannot use. Refusing at the door is how that never becomes a
            // refund conversation.
            //
            // The admin sees a Myanmar message naming the licence problem and
            // can reject the payment with that reason, which is the outcome the
            // farmer can actually act on -- renew, then resubmit.
            licenseGuard.requireUsableForPremiumPayment(batch);

            batch.setAdminApprovedAt(reviewedAt);
            // Tier level/slot assignment happens in BatchServiceImpl.startBatch,
            // not here -- approval alone doesn't grant a tier position, only
            // actually starting the batch does (event-driven "membership"
            // progression). See that method's Javadoc.

            // Promotion is what lets the farmer past the role gate on
            // /batches/*/start at all. It is intentionally one-way and
            // first-time-only: a farmer who is already PAID stays PAID, and a
            // farmer demoted back to FREE by
            // BatchServiceImpl.demoteFarmerIfNoActiveBatchesRemain() is
            // re-promoted by their next approved registration payment.
            User farmer = batch.getFarmer();
            if (farmer.getRole() == UserRole.FREE) {
                farmer.setRole(UserRole.PAID);
            }
        } else if (transaction.getPaymentType() == PaymentType.POSTING_EXTENSION) {
            // Duration now comes from the snapshot taken at submission time
            // (the package the farmer actually picked), not a global
            // SystemConfiguration value -- see this field's Javadoc on
            // PaymentTransaction. Falls back to 0 months only if somehow
            // missing (e.g. a pre-migration row), which is a no-op extension
            // rather than a hard failure blocking the approval.
            int durationMonths = transaction.getPostingExtensionDurationMonths() != null
                    ? transaction.getPostingExtensionDurationMonths()
                    : 0;
            User farmer = transaction.getUser();

            // EXTEND, do not overwrite.
            //
            // This used to be a flat `reviewedAt.plusMonths(durationMonths)`,
            // which silently ate the remaining balance of anyone who topped up
            // early: a farmer with 2 months left who bought 3 more ended up
            // with 3, not 5, and was charged for the two they lost. Renewing
            // ahead of expiry is the behaviour you WANT to encourage, and it
            // was the one being penalised.
            //
            // Base = the later of now and the existing expiry. An extension
            // that has ALREADY lapsed falls back to reviewedAt, so the farmer
            // is never billed for a gap in which they had no coverage -- the
            // new months start today, not from a date in the past.
            LocalDateTime existing = farmer.getPostingExtensionExpiry();
            LocalDateTime base = (existing != null && existing.isAfter(reviewedAt)) ? existing : reviewedAt;
            farmer.setPostingExtensionExpiry(base.plusMonths(durationMonths));
        }
    }

    private PaymentTransactionResponse toResponse(PaymentTransaction transaction) {
        return new PaymentTransactionResponse(
                transaction.getId(),
                transaction.getUser().getId(),
                transaction.getUser().getUsername(),
                transaction.getUser().getFullName(),        // NEW
                transaction.getUser().getProfileImageUrl(),  // NEW
                transaction.getBatch() != null ? transaction.getBatch().getId() : null,
                transaction.getBatch() != null ? transaction.getBatch().getBatchName() : null,
                transaction.getPaymentType(),
                transaction.getPaymentMethod(),
                transaction.getPaymentPhoneNumber(),
                transaction.getPostingExtensionDurationMonths(),
                transaction.getTransactionLast6(),
                transaction.getScreenshotUrl(),
                transaction.getStatus(),
                transaction.getTransactionTimestamp(),
                transaction.getReviewedByAdmin() != null ? transaction.getReviewedByAdmin().getId() : null,
                transaction.getReviewedAt(),
                transaction.getAmount(),
                transaction.getRejectionReason()
        );
    }

    /**
     * Validates and normalizes the last-6-digits transfer reference the farmer
     * typed in, mirroring MarketplaceOrderServiceImpl#normalizeLast6 so both
     * halves of the app enforce the same rule.
     *
     * Two differences from the marketplace version, both deliberate:
     *
     * 1. Myanmar digits are converted first. This value arrives as a
     *    multipart/form-data field bound via @ModelAttribute, so neither the
     *    Jackson MyanmarNumeralModule (JSON bodies only) nor
     *    MyanmarNumberConverterFactory (String -> Number only) can normalize a
     *    String field on this path. A farmer typing "၇၃၄၅၁၂" on a Myanmar
     *    keyboard would otherwise fail the ASCII-only \d{6} check below.
     *
     * 2. Blank is accepted and stored as null. The screenshot remains the
     *    required proof of payment, and rows predating this column are null, so
     *    making the field mandatory would reject an otherwise valid submission
     *    from an older client. Anything non-blank must be exactly six digits.
     *
     * As with the marketplace, the duplicate check here is what produces a
     * readable rejection; the UNIQUE index from the migration is what actually
     * makes duplicates impossible under concurrent submits.
     */
    private String normalizeLast6(String raw) {
        String normalized = MyanmarNumberUtils.toLatinDigits(raw);
        String trimmed = normalized == null ? "" : normalized.trim();

        if (trimmed.isEmpty()) {
            return null;
        }
        if (!trimmed.matches("\\d{6}")) {
            throw new IllegalArgumentException(
                    "ငွေလွှဲနံပါတ် နောက်ဆုံး ဂဏန်း ၆ လုံး ထည့်သွင်းပါ။ "
                            + "(the last 6 digits of the transaction number must be exactly 6 digits)");
        }
        if (paymentTransactionRepository.existsByTransactionLast6(trimmed)) {
            throw new DuplicateResourceException(
                    "ဤ ငွေလွှဲနံပါတ် (" + trimmed + ") ကို အခြား ပေးသွင်းမှုတစ်ခုတွင် အသုံးပြုပြီး ဖြစ်ပါသည်။ "
                            + "ငွေလွှဲနံပါတ် အမှန်ကို ထည့်သွင်းပါ။");
        }
        return trimmed;
    }
}
