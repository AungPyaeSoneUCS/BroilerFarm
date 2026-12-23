package com.poultry.broiler_farming_system.service.dailylog;

import com.poultry.broiler_farming_system.dto.dailylog.CreateDailyLogRequest;
import com.poultry.broiler_farming_system.dto.dailylog.DailyLogResponse;
import com.poultry.broiler_farming_system.dto.dailylog.DailyLogTodayStatusResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class DailyLogServiceImpl implements DailyLogService {

    private final DailyLogRepository dailyLogRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final MedicationTaskService medicationTaskService;
    // Every "today" in this class. See ClockConfig -- with app.time.override set,
    // logs are dated in the simulated present, which is what makes day-40/day-50
    // milestone testing possible without moving the machine's clock.
    private final Clock clock;

    @Override
    public DailyLogResponse create(Long farmerId, CreateDailyLogRequest request) {
        if (request.batchId() == null) {
            throw new IllegalArgumentException("batchId is required.");
        }
        // A null mortality count means "nothing died today" -- accept it and
        // store it as 0 (the entity column is NOT NULL). Only a negative
        // count is a real error. History display turns 0 back into "-".
        int mortalityCount = request.dailyMortalityCount() == null ? 0 : request.dailyMortalityCount();
        if (mortalityCount < 0) {
            throw new IllegalArgumentException("dailyMortalityCount cannot be negative.");
        }
        if (request.totalRemainingChickenCount() == null || request.totalRemainingChickenCount() < 0) {
            throw new IllegalArgumentException("totalRemainingChickenCount is required and cannot be negative.");
        }

        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + farmerId + " was not found."));
        Batch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + request.batchId() + " was not found."));

        if (!batch.getFarmer().getId().equals(farmer.getId())) {
            throw new IllegalArgumentException(
                    "You are not the farmer on batch " + batch.getId() + "; daily log rejected.");
        }
        if (!Boolean.TRUE.equals(batch.getIsStarted()) || batch.getStatus() != BatchStatus.ACTIVE) {
            // Worth spelling out rather than falling through to a generic
            // "not active" string: since sold-out auto-completes a batch, the
            // overwhelmingly common way to land here is now a farmer with the
            // daily-log page still open from before their last sale went
            // through. They have done nothing wrong and there is nothing to
            // fix -- the shed is empty and the record is closed.
            if (batch.getStatus() == BatchStatus.COMPLETED) {
                throw new InvalidBatchStateException(
                        "'" + batch.getBatchName() + "' batch ပြီးဆုံးသွားပါပြီ။ "
                                + "နေ့စဉ်မှတ်တမ်း ထပ်မံ ဖြည့်သွင်းရန် မလိုတော့ပါ။");
            }
            throw new InvalidBatchStateException(
                    "Batch " + batch.getId() + " is not an active, started batch; daily logs cannot be recorded.");
        }

        LocalDate today = LocalDate.now(clock);
        LocalDate logDate = request.logDate() != null ? request.logDate() : today;
        if (logDate.isAfter(today)) {
            throw new IllegalArgumentException("logDate cannot be in the future.");
        }

        // A log already exists for this date. Two very different situations
        // share that fact, and collapsing them into one hard error was the
        // problem: a farmer correcting a typo in TODAY's figure got the same
        // blunt refusal as someone trying to rewrite last week.
        //
        // Today  -> allowed, as an update. The day is still open, nothing
        //           downstream has settled, and refusing means the farmer who
        //           typed 5 instead of 50 has no way to fix it at all.
        // Earlier-> still refused. Past logs are the flock's mortality record;
        //           LiveStockResolver, the profit page and every dose already
        //           computed all read from them, so a silent back-edit would
        //           change numbers the farmer has already acted on. That needs
        //           an admin and an audit trail, not a form.
        DailyLog existing = dailyLogRepository.findByBatchIdAndLogDate(batch.getId(), logDate).orElse(null);
        if (existing != null && !logDate.equals(today)) {
            throw new DuplicateResourceException(
                    logDate + " ရက်နေ့အတွက် မှတ်တမ်း ရှိပြီးသားဖြစ်ပါသည်။ "
                            + "ကုန်လွန်ပြီးသော ရက်များကို ပြင်ဆင်၍ မရပါ။");
        }

        // Validate against the latest recorded count (or the batch's
        // starting count if this is the first log and one was set) -- a
        // batch can only ever lose birds day over day, never gain them.
        // initialChickenCount is optional at batch creation, so there may be
        // no baseline to compare against yet.
        // Strictly BEFORE logDate, not "latest overall". When updating today's
        // own row, findTopByBatchIdOrderByLogDateDesc returns that very row, so
        // the ceiling would be today's already-reduced count -- and a farmer
        // correcting 500 down to 50 deaths could never raise the remaining
        // figure back up, because the check would compare it against itself.
        Integer previousCount = dailyLogRepository
                .findTopByBatchIdAndLogDateBeforeOrderByLogDateDesc(batch.getId(), logDate)
                .map(DailyLog::getTotalRemainingChickenCount)
                .orElse(batch.getInitialChickenCount());
        if (previousCount != null) {
            if (request.totalRemainingChickenCount() > previousCount) {
                throw new IllegalArgumentException(
                        "totalRemainingChickenCount cannot exceed the previous recorded count of " + previousCount + ".");
            }
            if (mortalityCount > previousCount) {
                throw new IllegalArgumentException(
                        "dailyMortalityCount cannot exceed the previous recorded count of " + previousCount + ".");
            }
        }

        // Update in place when today's row already exists, insert otherwise.
        // Keeping the same row id matters: the unique (batch_id, log_date)
        // constraint still guards the invariant at the database level, and
        // nothing downstream sees a delete-then-insert churn.
        DailyLog dailyLog;
        if (existing != null) {
            existing.setDailyMortalityCount(mortalityCount);
            existing.setTotalRemainingChickenCount(request.totalRemainingChickenCount());
            dailyLog = existing;
        } else {
            dailyLog = DailyLog.builder()
                    .batch(batch)
                    .logDate(logDate)
                    .dailyMortalityCount(mortalityCount)
                    .totalRemainingChickenCount(request.totalRemainingChickenCount())
                    .build();
        }

        DailyLogResponse response = toResponse(dailyLogRepository.save(dailyLog));

        // The flock just got smaller (or this log corrected an earlier
        // figure), so any medicine task still open today was scaled off a
        // now-stale live bird count. Re-run the same rescale the evening
        // confirmation form triggers, so a farmer who logs mortality here
        // instead of via the medication task page sees the same corrected dose.
        medicationTaskService.recalculateOpenTaskDoses(batch);

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DailyLogResponse> listByBatch(Long callerId, Long batchId) {
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));

        if (!batch.getFarmer().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + caller.getId() + " may not view daily logs for batch " + batch.getId() + ".");
        }

        return dailyLogRepository.findByBatchIdOrderByLogDateDesc(batchId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DailyLogTodayStatusResponse getTodayStatus(Long callerId, Long batchId) {
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));

        if (!batch.getFarmer().getId().equals(caller.getId()) && caller.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + caller.getId() + " may not view daily logs for batch " + batch.getId() + ".");
        }

        LocalDate today = LocalDate.now(clock);
        DailyLog todayLog = dailyLogRepository.findByBatchIdAndLogDate(batchId, today).orElse(null);

        // The exact number create() validates against below, resolved by the
        // same rule: newest log strictly BEFORE today, else the batch's initial
        // count. Deliberately not findTopByBatchIdOrderByLogDateDesc -- once
        // today's log exists that returns today's own row, and the form would
        // start subtracting today's mortality from a figure that already had it
        // taken off. Serving it from here is what stops the frontend guessing.
        Integer baselineCount = dailyLogRepository
                .findTopByBatchIdAndLogDateBeforeOrderByLogDateDesc(batchId, today)
                .map(DailyLog::getTotalRemainingChickenCount)
                .orElse(batch.getInitialChickenCount());

        return new DailyLogTodayStatusResponse(
                batchId, today, todayLog != null,
                todayLog != null ? toResponse(todayLog) : null,
                baselineCount);
    }

    private DailyLogResponse toResponse(DailyLog dailyLog) {
        Batch batch = dailyLog.getBatch();
        return new DailyLogResponse(
                dailyLog.getId(),
                batch.getId(),
                batch.getBatchName(),
                dailyLog.getLogDate(),
                dailyLog.getDailyMortalityCount(),
                dailyLog.getTotalRemainingChickenCount());
    }
}
