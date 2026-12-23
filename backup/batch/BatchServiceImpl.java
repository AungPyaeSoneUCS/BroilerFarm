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
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import com.poultry.broiler_farming_system.service.scheduling.MedicineAlarmSchedulerService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    private final MedicineAlarmSchedulerService schedulerService;
    private final BatchOwnershipGuard batchOwnershipGuard;
    private final NotificationService notificationService;
    private final MedicationTaskService medicationTaskService;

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

        // The farming cycle duration is computed from this moment, not from
        // whenever the admin approved the payment.
        batch.setIsStarted(true);
        batch.setStartDate(LocalDate.now());
        batch.setStatus(BatchStatus.ACTIVE);
        Batch saved = batchRepository.save(batch);

        // Requirement 2 -- the arrival-water reminder must exist the
        // instant the batch starts, not after the next cron firing.
        // Written synchronously in this same transaction so it only
        // persists if the start itself actually commits.
        notificationService.notifyBatchArrivalCareTask(saved);

        // Generate today's medication tasks/alarms for this batch right now,
        // in the same transaction, so a batch started AFTER the 07:00 sweep
        // isn't left with empty task/alarm pages until the next morning --
        // any medicine already due on the batch's day-1 window (e.g. a day
        // 1-5 medicine) shows up immediately. Idempotent per (alarm, date),
        // so tomorrow's 07:00 sweep won't duplicate what this created today.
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

        // Instantly evict every pending Quartz medicine alarm for this batch
        // before the status flips, so nothing can fire in the gap.
        schedulerService.cancelAllForBatch(batchId);

        batch.setStatus(finalStatus);
        Batch saved = batchRepository.save(batch);

        demoteFarmerIfNoActiveBatchesRemain(saved.getFarmer());

        return toResponse(saved);
    }

    private void demoteFarmerIfNoActiveBatchesRemain(User farmer) {
        // PAID is what unlocks chatbot/group-chat/calculator/alarm access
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
