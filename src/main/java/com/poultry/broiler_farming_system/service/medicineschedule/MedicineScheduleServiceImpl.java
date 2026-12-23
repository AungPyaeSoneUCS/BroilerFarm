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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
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
    // Only used for the no-medicine-due case, where there is no 07:00
    // snapshot to read a flock size from.
    private final LiveStockResolver liveStockResolver;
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
    // OR medicine is due today but the farmer hasn't tapped Done.
    private boolean isPending(Long callerId, Batch batch) {
        LocalDate today = LocalDate.now(clock);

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
    // Overrides the class-level readOnly=true: recalculateOpenTaskDoses()
    // below writes (it re-saves each open task's rescaled dose), and a
    // write attempted inside a read-only transaction either silently loses
    // its effect or throws, depending on the driver -- so this method needs
    // its own read-write transaction rather than joining a read-only one.
    @Transactional
    public TodayMedicineResponse getToday(Long callerId, Long batchId) {
        Batch batch = loadOwnedBatch(callerId, batchId);
        LocalDate today = LocalDate.now(clock);

        // Re-scale every still-open task against the CURRENT live bird count
        // (LiveStockResolver's most-recent-mortality-log rule) before reading
        // anything below. Without this, "today's" dose stays pinned to
        // whatever the 07:00 generation snapshot happened to see, and only
        // refreshes when the farmer submits a NEW mortality log through one
        // of the two submission routes -- so simply opening/reloading this
        // page never picks up a mortality figure someone else (or an earlier
        // session) already recorded, nor a same-day admin dosage-config edit.
        // Cheap and idempotent when nothing has actually changed: skips
        // COMPLETED tasks, and re-writing an unchanged dose is a no-op cost,
        // not a correctness risk.
        medicationTaskService.recalculateOpenTaskDoses(batch);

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
        LocalDate today = LocalDate.now(clock);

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

        if (batch.getStartDate() == null) {
            return List.of();
        }
        Map<LocalDate, Boolean> doneByDate = new HashMap<>();
        for (MedicineScheduleAck a : ackRepository.findByBatchIdOrderByAckDateDesc(batchId)) {
            doneByDate.put(a.getAckDate(), Boolean.TRUE.equals(a.getIsDone()));
        }

        List<MedicineAckHistoryRow> rows = new ArrayList<>();
        LocalDate today = LocalDate.now(clock);
        for (LocalDate d = today; !d.isBefore(batch.getStartDate()); d = d.minusDays(1)) {
            rows.add(new MedicineAckHistoryRow(d, doneByDate.getOrDefault(d, false)));
        }
        return rows;
    }

    // ---- dose basis -------------------------------------------------------

    /** The flock size every dose on this screen was scaled by, and where it came from. */
    private record DoseBasis(Integer liveBirdCount, LocalDate sourceDate, boolean dailyLogMissingToday) {
    }

    private DoseBasis resolveDoseBasis(Batch batch, List<MedicationTaskResponse> tasks, LocalDate today) {
        if (!tasks.isEmpty()) {
            MedicationTaskResponse first = tasks.get(0);
            boolean missingToday = first.dailyLogMissingToday();
            return new DoseBasis(
                    first.liveBirdCountAtTrigger(),
                    snapshotSourceDate(batch, missingToday, today),
                    missingToday);
        }

        return liveStockResolver.tryResolvePresent(batch)
                .map(ls -> new DoseBasis(ls.count(), ls.sourceDate(), ls.logMissingToday()))
                .orElse(new DoseBasis(null, null, true));
    }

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

    private Integer presentChickenCount(Batch batch) {
        return liveStockResolver.tryResolvePresent(batch)
                .map(LiveStockResolver.LiveStock::count)
                .orElseGet(() -> currentChickenCount(batch));
    }

    private Integer currentChickenCount(Batch batch) {
        Optional<Integer> latestRemaining = dailyLogRepository
                .findTopByBatchIdOrderByLogDateDesc(batch.getId())
                .map(DailyLog::getTotalRemainingChickenCount);
        return latestRemaining.orElse(batch.getInitialChickenCount());
    }

    private Integer batchAgeDays(Batch batch) {
        if (batch.getStartDate() == null) {
            return null;
        }
        return (int) ChronoUnit.DAYS.between(batch.getStartDate(), LocalDate.now(clock)) + 1;
    }
}
