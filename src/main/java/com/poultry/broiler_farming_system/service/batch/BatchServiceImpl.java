// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/batch/BatchServiceImpl.java
//
// CHANGES:
//   P0  startBatch now calls LicenseGuard.requireUsableForNewBatch and
//       assertChickenCountFits -- a new flock is a NEW commitment, so an
//       expired/revoked licence stops it going in.
//   P0  createBatchForFarm now snapshots farm.getLicense() onto the batch, so
//       "was this flock legally placed?" stays answerable years later.
//   P2  batch.setStartDate now uses the injected Clock. It used to call a bare
//       LocalDate.now() while BatchAvailabilityService.ageInDays measured
//       against LocalDate.now(clock) -- so under app.time.override a batch was
//       born at the wrong age, and the "day 47 means the same thing everywhere"
//       guarantee did not hold.
// ============================================================================
package com.poultry.broiler_farming_system.service.batch;

import com.poultry.broiler_farming_system.dto.batch.BatchResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.service.estimation.BatchEstimationPriceService;
import com.poultry.broiler_farming_system.service.license.LicenseGuard;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class BatchServiceImpl implements BatchService {

    private static final Set<BatchStatus> VALID_FINAL_STATUSES = EnumSet.of(BatchStatus.COMPLETED, BatchStatus.CANCELLED);

    // Farming cycle length is fixed platform-wide -- see
    // CreateBatchRequest's Javadoc.
    private static final int FIXED_CYCLE_DURATION_DAYS = 50;

    // Read from the SAME property BatchAvailabilityService enforces against, so
    // the badge the farmer sees and the gate that refuses the sale can never
    // disagree. Duplicating the number in the frontend is exactly how they
    // drifted apart before (READY_TO_SELL_DAY = 42 vs a different backend gate).
    @Value("${app.batch.min-sell-age-days:40}")
    private int minSellAgeDays;

    private final BatchRepository batchRepository;
    private final BatchOwnershipGuard batchOwnershipGuard;
    private final NotificationService notificationService;
    private final BatchEstimationPriceService batchEstimationPriceService;
    // The licence gate for new commitments. See this class's startBatch().
    private final LicenseGuard licenseGuard;
    private final MedicationTaskService medicationTaskService;
    // Every date this class writes or compares must come from here, not from
    // LocalDate.now(), or a simulated date desynchronises the batch's birthday
    // from every age computed off it. See ClockConfig.
    private final Clock clock;

    @Override
    public List<BatchResponse> listMyBatches(Long farmerId) {
        return batchRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public Batch createBatchForFarm(Farm farm, int batchNumber) {
        Batch batch = new Batch();
        batch.setFarmer(farm.getFarmer());
        batch.setFarm(farm);
        // Snapshot, written once and never updated. This is what makes the
        // sell-after-expiry exception auditable: it records the licence in
        // force when the flock was PLACED, which is the question an audit
        // actually asks -- not today's licence state, which is a different one.
        // Nothing in the sell path reads it; see LicenseGuard's javadoc.
        batch.setLicense(farm.getLicense());
        batch.setBatchNumber(batchNumber);
        batch.setBatchName(farm.getFarmName());
        batch.setInitialChickenCount(farm.getInitialChickenCount());
        batch.setCycleDurationDays(FIXED_CYCLE_DURATION_DAYS);

        // isStarted=false, status=ACTIVE, adminApprovedAt=null via entity defaults --
        // "ACTIVE" here just means "not yet stopped", not "currently running";
        // startBatch() still gates on admin_approved_at before the cycle can begin.
        return batchRepository.save(batch);
    }

    @Override
    public BatchResponse startBatch(Long callerId, Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));

        // KEEP THIS ENABLED. Commenting it out does not fix a "permission
        // denied" on the first batch, because this is the SECOND of two
        // independent gates on POST /api/v1/batches/{id}/start and it is not
        // the one that rejects a newly-registered farmer:
        //
        //   Gate 1 -- SecurityConfig: .requestMatchers(HttpMethod.POST,
        //             "/api/v1/batches/*/start", ...).hasAnyRole("PAID","ADMIN")
        //             Runs in the filter chain, BEFORE this class is ever
        //             entered. A still-FREE farmer is rejected there with
        //             403 "You do not have permission to access this
        //             resource." (RestAccessDeniedHandler). Nothing in this
        //             method -- commented out or not -- can influence it.
        //
        //   Gate 2 -- this line: throws UnauthorizedActionException
        //             "User X does not own batch Y."
        //
        // The two produce different messages; read the actual response body
        // before concluding which one fired. Only the first is role-dependent,
        // and role is exactly what differs between a farmer's first batch
        // (FREE until admin approves the BATCH_REGISTRATION payment, see
        // PaymentTransactionServiceImpl.applyApprovalEffect) and every batch
        // after it (already PAID).
        //
        // Ownership itself cannot fail during onboarding: createBatchForFarm()
        // always sets batch.farmer = farm.farmer, on both the first-batch path
        // (FarmServiceImpl.create) and the next-batch path
        // (FarmServiceImpl.startNextBatch), so there is no gap in the mapping
        // for this guard to catch.
        batchOwnershipGuard.requireOwnership(callerId, batch);

        if (Boolean.TRUE.equals(batch.getIsStarted())) {
            throw new InvalidBatchStateException("Batch " + batchId + " has already been started.");
        }
        if (batch.getAdminApprovedAt() == null) {
            throw new InvalidBatchStateException(
                    "Batch " + batchId + " has not been approved by an admin yet; cannot start.");
        }
        if (batch.getStatus() != BatchStatus.ACTIVE) {
            throw new InvalidBatchStateException(
                    "Batch " + batchId + " is " + batch.getStatus() + " and cannot be started.");
        }

        // GATE 3 -- the licence.
        //
        // Placing birds is the archetypal NEW commitment, so it is blocked on a
        // licence that is expired, revoked, rejected or still unverified. This
        // is checked HERE, at start, and deliberately nowhere else afterwards:
        // re-checking it on each read of a running batch would kill the flock's
        // sellability the moment the licence lapsed, which is exactly the
        // outcome the day-40 sale exception exists to prevent.
        //
        // Note this also runs on a batch whose premium was approved BEFORE the
        // licence lapsed. That is correct and not a refund trap -- approval is
        // separately gated in PaymentTransactionServiceImpl, so the only way to
        // reach this branch is for the licence to have expired in the window
        // between approval and the farmer clicking Start.
        Farm farm = batch.getFarm();
        if (farm == null) {
            throw new InvalidBatchStateException(
                    "Batch " + batchId + " is not attached to a farm, so its licence cannot be checked.");
        }
        licenseGuard.requireUsableForNewBatch(farm);
        // The hard cap: birds placed must fit the shed's licensed allocation.
        if (batch.getInitialChickenCount() != null) {
            licenseGuard.assertChickenCountFits(farm, batch.getInitialChickenCount());
        }

        // The farming cycle duration is computed from this moment, not from
        // whenever the admin approved the payment. Clock-driven so the batch's
        // birthday and every age derived from it read the same "today".
        batch.setIsStarted(true);
        batch.setStartDate(LocalDate.now(clock));
        batch.setStatus(BatchStatus.ACTIVE);
        Batch saved = batchRepository.save(batch);

        // Same freeze-at-start treatment for the batch's ESTIMATED COST (feed
        // bag / chick / medicine prices), not just its medicine dosages: from
        // this instant on, an admin editing estimation_base_config or the
        // medicine price list has no effect on THIS batch's saved estimate,
        // only on batches that start after the change. This replaces the
        // farmer manually opening the Estimate page and clicking "Save
        // Estimated Cost" -- that button/endpoint still exists (as a safety
        // net for a batch that somehow reaches its estimate page without a
        // snapshot yet) but now finds one already here in the ordinary case.
        // See BatchEstimationPriceServiceImpl.snapshotPriceConfigForBatch().
        batchEstimationPriceService.snapshotPriceConfigForBatch(saved);

        // Requirement 2 -- the arrival-water reminder must exist the
        // instant the batch starts, not after the next cron firing.
        // Written synchronously in this same transaction so it only
        // persists if the start itself actually commits.
        notificationService.notifyBatchArrivalCareTask(saved);

        // Generate today's medication tasks for this batch right now, in the
        // same transaction, so a batch started AFTER the 07:00 sweep isn't
        // left with an empty task list until the next morning -- any medicine
        // already due on the batch's day-1 window shows up immediately.
        // Idempotent per (alarm, date), so tomorrow's 07:00 sweep won't
        // duplicate what this created today.
        medicationTaskService.generateAndNotifyTasksForBatch(saved);

        return toResponse(saved);
    }

    @Override
    public BatchResponse stopBatch(Long callerId, Long batchId, BatchStatus finalStatus) {
        if (finalStatus == null || !VALID_FINAL_STATUSES.contains(finalStatus)) {
            throw new IllegalArgumentException("finalStatus must be COMPLETED or CANCELLED.");
        }

        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        batchOwnershipGuard.requireOwnership(callerId, batch);

        if (!Boolean.TRUE.equals(batch.getIsStarted())) {
            throw new InvalidBatchStateException(
                    "Batch " + batchId + " has not been started yet; there is nothing to stop.");
        }
        if (batch.getStatus() != BatchStatus.ACTIVE) {
            throw new InvalidBatchStateException(
                    "Batch " + batchId + " is already " + batch.getStatus() + " and cannot be stopped again.");
        }

        batch.setStatus(finalStatus);
        Batch saved = batchRepository.save(batch);

        demoteFarmerIfNoActiveBatchesRemain(saved.getFarmer());

        return toResponse(saved);
    }

    private void demoteFarmerIfNoActiveBatchesRemain(User farmer) {
        // PAID is what unlocks group-chat/calculator/alarm access
        // under the pay-per-batch model; once every batch's cycle has ended
        // there's nothing left to justify keeping it. Never touches ADMIN.
        if (farmer.getRole() != UserRole.PAID) {
            return;
        }
        // Counts a batch as "still in use" if it's ACTIVE and has been
        // admin-approved -- covers both a currently-running batch AND one
        // that's approved but the farmer just hasn't clicked Start yet.
        // Only using the "started" check here would demote a farmer who
        // still has a legitimate approved-and-waiting batch, then block
        // them from starting it (see this method's call site history for
        // the exact bug this was fixed from).
        boolean hasRemainingEligibleBatch = batchRepository
                .existsByFarmerIdAndStatusAndAdminApprovedAtIsNotNull(farmer.getId(), BatchStatus.ACTIVE);
        if (!hasRemainingEligibleBatch) {
            farmer.setRole(UserRole.FREE);
        }
    }

    @Override
    public BatchResponse toResponse(Batch batch) {
        return new BatchResponse(
                batch.getId(),
                batch.getFarmer().getId(),
                batch.getFarm() != null ? batch.getFarm().getId() : null,
                batch.getBatchNumber(),
                batch.getBatchName(),
                batch.getInitialChickenCount(),
                batch.getCycleDurationDays(),
                batch.getIsStarted(),
                batch.getStartDate(),
                batch.getStatus(),
                batch.getCreatedDate(),
                minSellAgeDays
        );
    }
}
