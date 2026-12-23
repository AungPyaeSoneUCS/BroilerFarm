package com.poultry.broiler_farming_system.service.medicineschedule;

import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.dto.medicineschedule.ActiveFarmCardResponse;
import com.poultry.broiler_farming_system.dto.medicineschedule.MedicineAckHistoryRow;
import com.poultry.broiler_farming_system.dto.medicineschedule.TodayMedicineItem;
import com.poultry.broiler_farming_system.dto.medicineschedule.TodayMedicineResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.MedicineScheduleAck;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.FarmRepository;
import com.poultry.broiler_farming_system.repository.MedicineScheduleAckRepository;
import com.poultry.broiler_farming_system.service.batch.BatchOwnershipGuard;
import com.poultry.broiler_farming_system.service.batch.LiveStockResolver;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MedicineScheduleServiceImpl implements MedicineScheduleService {

    private final FarmRepository farmRepository;
    private final BatchRepository batchRepository;
    private final DailyLogRepository dailyLogRepository;
    private final MedicineScheduleAckRepository ackRepository;
    private final BatchOwnershipGuard batchOwnershipGuard;
    private final MedicationTaskService medicationTaskService;
    // Only used for the no-medicine-due case, where there is no 07:00 snapshot
    // to read a flock size from. See resolveDoseBasis().
    private final LiveStockResolver liveStockResolver;
    // Batch age drives which dosage range applies, so it must be simulatable
    // alongside every other date in the app. See ClockConfig.
    private final Clock clock;

    @Override
    public List<ActiveFarmCardResponse> listActiveFarmCards(Long callerId) {
        List<ActiveFarmCardResponse> cards = new ArrayList<>();
        for (Farm farm : farmRepository.findByFarmerIdOrderByCreatedDateDesc(callerId)) {
            Batch latest = latestBatch(farm);
            if (latest == null || !isRunning(latest)) {
                continue;
            }
            cards.add(new ActiveFarmCardResponse(
                    farm.getId(),
                    farm.getFarmName(),
                    latest.getId(),
                    latest.getBatchNumber(),
                    currentChickenCount(latest),
                    presentChickenCount(latest),
                    latest.getStartDate(),
                    isPending(callerId, latest)));
        }
        return cards;
    }

    @Override
    public boolean hasAnyNotification(Long callerId) {
        for (Farm farm : farmRepository.findByFarmerIdOrderByCreatedDateDesc(callerId)) {
            Batch latest = latestBatch(farm);
            if (latest != null && isRunning(latest) && isPending(callerId, latest)) {
                return true;
            }
        }
        return false;
    }

    // A farm is "pending" today if today's mortality log isn't submitted yet,
    // OR medicine is due today but the farmer hasn't tapped Done. Mirrors the
    // two in-page bells exactly.
    private boolean isPending(Long callerId, Batch batch) {
        LocalDate today = LocalDate.now();

        boolean mortalityPending = dailyLogRepository
                .findByBatchIdAndLogDate(batch.getId(), today).isEmpty();
        if (mortalityPending) {
            return true;
        }

        boolean medicineDue = !medicationTaskService
                .listTodayTasksForBatch(callerId, batch.getId()).tasks().isEmpty();
        boolean medicineDone = ackRepository.findByBatchIdAndAckDate(batch.getId(), today)
                .map(a -> Boolean.TRUE.equals(a.getIsDone()))
                .orElse(false);
        return medicineDue && !medicineDone;
    }

    @Override
    public TodayMedicineResponse getToday(Long callerId, Long batchId) {
        Batch batch = loadOwnedBatch(callerId, batchId);
        LocalDate today = LocalDate.now();

        // Reuse the medication-task engine's "what's due today" -- no
        // duplicated due-date logic. It also handles ownership internally.
        TodayTasksResponse todayTasks = medicationTaskService.listTodayTasksForBatch(callerId, batchId);
        List<TodayMedicineItem> medicines = todayTasks.tasks().stream()
                .map(this::toItem)
                .toList();

        boolean done = ackRepository.findByBatchIdAndAckDate(batchId, today)
                .map(a -> Boolean.TRUE.equals(a.getIsDone()))
                .orElse(false);

        DoseBasis basis = resolveDoseBasis(batch, todayTasks.tasks(), today);

        return new TodayMedicineResponse(
                batchId,
                batchAgeDays(batch),
                medicines,
                !medicines.isEmpty(),
                done,
                basis.liveBirdCount(),
                basis.sourceDate(),
                basis.dailyLogMissingToday());
    }

    @Override
    @Transactional
    public void markDone(Long callerId, Long batchId) {
        Batch batch = loadOwnedBatch(callerId, batchId);
        LocalDate today = LocalDate.now();

        MedicineScheduleAck ack = ackRepository.findByBatchIdAndAckDate(batchId, today)
                .orElseGet(() -> {
                    MedicineScheduleAck created = new MedicineScheduleAck();
                    created.setBatch(batch);
                    created.setAckDate(today);
                    return created;
                });
        ack.setIsDone(true);
        ack.setCompletedAt(LocalDateTime.now());
        ackRepository.save(ack);
    }

    @Override
    public List<MedicineAckHistoryRow> getHistory(Long callerId, Long batchId) {
        Batch batch = loadOwnedBatch(callerId, batchId);

        // Full day range from batch start to today, so days that were NOT
        // done still appear (as Not-Done) -- an ack row only ever exists for
        // done days. Absent startDate (not started) -> empty history.
        if (batch.getStartDate() == null) {
            return List.of();
        }
        java.util.Map<LocalDate, Boolean> doneByDate = new java.util.HashMap<>();
        for (MedicineScheduleAck a : ackRepository.findByBatchIdOrderByAckDateDesc(batchId)) {
            doneByDate.put(a.getAckDate(), Boolean.TRUE.equals(a.getIsDone()));
        }

        List<MedicineAckHistoryRow> rows = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (LocalDate d = today; !d.isBefore(batch.getStartDate()); d = d.minusDays(1)) {
            rows.add(new MedicineAckHistoryRow(d, doneByDate.getOrDefault(d, false)));
        }
        return rows;
    }

    // ---- dose basis -------------------------------------------------------

    /** The flock size every dose on this screen was scaled by, and where it came from. */
    private record DoseBasis(Integer liveBirdCount, LocalDate sourceDate, boolean dailyLogMissingToday) {
    }

    /**
     * FROZEN, deliberately. When tasks exist we read the live bird count off
     * the 07:00 snapshot rather than re-resolving it now, because that is the
     * number the doses were actually computed from and the number the morning
     * push notification already quoted. Re-resolving would let the page show a
     * bird count that disagrees with the dose printed beside it -- exactly the
     * mismatch LiveStockResolver exists to prevent.
     *
     * <p>Every task generated for a batch on a given day comes out of the same
     * sweep and therefore the same count, so the first task speaks for all.
     */
    private DoseBasis resolveDoseBasis(Batch batch, List<MedicationTaskResponse> tasks, LocalDate today) {
        if (!tasks.isEmpty()) {
            MedicationTaskResponse first = tasks.get(0);
            boolean missingToday = first.dailyLogMissingToday();
            return new DoseBasis(
                    first.liveBirdCountAtTrigger(),
                    snapshotSourceDate(batch, missingToday, today),
                    missingToday);
        }

        // Nothing due today -> no snapshot exists. Resolve live purely so the
        // page can still state a flock size. tryResolvePresent (not resolve)
        // because a batch with no usable count must render "-" rather than 500
        // the whole screen over a figure that is only informational here -- and
        // *Present* so this number matches what the dose would actually be
        // scaled by tomorrow, sold birds subtracted.
        return liveStockResolver.tryResolvePresent(batch)
                .map(ls -> new DoseBasis(ls.count(), ls.sourceDate(), ls.logMissingToday()))
                .orElse(new DoseBasis(null, null, true));
    }

    /**
     * Reconstructs which daily log the 07:00 snapshot read.
     *
     * <p>If the snapshot did see today's log, the source is simply today.
     * Otherwise today's log did not exist at 07:00, so the resolver used the
     * newest log before today -- and asking for that with an explicit date
     * bound keeps the answer stable even after the farmer submits today's
     * mortality later in the day. Null means there was no earlier log at all
     * and the dose came off the batch's initial chicken count.
     */
    private LocalDate snapshotSourceDate(Batch batch, boolean dailyLogMissingToday, LocalDate taskDate) {
        if (!dailyLogMissingToday) {
            return taskDate;
        }
        return dailyLogRepository
                .findTopByBatchIdAndLogDateBeforeOrderByLogDateDesc(batch.getId(), taskDate)
                .map(DailyLog::getLogDate)
                .orElse(null);
    }

    // ---- helpers ----------------------------------------------------------

    private TodayMedicineItem toItem(MedicationTaskResponse task) {
        return new TodayMedicineItem(
                task.medicineName(),
                task.instructionNote(),
                task.calculatedDose(),
                task.unit(),
                task.liveBirdCountAtTrigger(),
                task.dailyLogMissingToday(),
                task.calculatedWaterVolume());
    }

    private Batch loadOwnedBatch(Long callerId, Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        batchOwnershipGuard.requireOwnership(callerId, batch);
        return batch;
    }

    private Batch latestBatch(Farm farm) {
        return farm.getBatches().stream()
                .max(Comparator.comparing(b -> b.getBatchNumber() != null ? b.getBatchNumber() : 0))
                .orElse(null);
    }

    private boolean isRunning(Batch batch) {
        return Boolean.TRUE.equals(batch.getIsStarted()) && batch.getStatus() == BatchStatus.ACTIVE;
    }

    /**
     * Birds physically present: alive minus everything already handed over.
     *
     * <p>Delegated to LiveStockResolver rather than recomputed here, because
     * this must be the SAME number the dose is scaled by -- MedicineEstimation-
     * ServiceImpl calls resolvePresent() for exactly that. Two independent
     * subtractions of "sold" would drift apart the first time either changed,
     * and the drift would show up as a card disagreeing with the dose line
     * printed directly beneath it, which is the bug this field exists to fix.
     *
     * <p>Falls back to currentChickenCount when the resolver has nothing to
     * report, so a batch with no usable count still renders a number rather
     * than blanking the card.
     */
    private Integer presentChickenCount(Batch batch) {
        return liveStockResolver.tryResolvePresent(batch)
                .map(LiveStockResolver.LiveStock::count)
                .orElseGet(() -> currentChickenCount(batch));
    }

    /**
     * Birds ALIVE per the farmer's daily log -- mortality-adjusted only.
     *
     * <p>Deliberately NOT sale-adjusted: this is the mortality form's baseline,
     * and the daily log it feeds is the flock's mortality ledger. Subtracting
     * sales here would post sold birds to the database as deaths.
     */
    private Integer currentChickenCount(Batch batch) {
        Optional<Integer> latestRemaining = dailyLogRepository
                .findTopByBatchIdOrderByLogDateDesc(batch.getId())
                .map(log -> log.getTotalRemainingChickenCount());
        return latestRemaining.orElse(batch.getInitialChickenCount());
    }

    private Integer batchAgeDays(Batch batch) {
        if (batch.getStartDate() == null) {
            return null;
        }
        return (int) ChronoUnit.DAYS.between(batch.getStartDate(), LocalDate.now(clock)) + 1;
    }
}
