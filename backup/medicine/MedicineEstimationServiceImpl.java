package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicineTaskCompletionRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineTaskCompletionResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BatchAlarm;
import com.poultry.broiler_farming_system.entity.BatchExpense;
import com.poultry.broiler_farming_system.entity.DailyLog;
import com.poultry.broiler_farming_system.entity.EstimationBaseConfig;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.entity.SystemConfiguration;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.exception.InvalidAlarmStateException;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.MissingSystemConfigurationException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchAlarmRepository;
import com.poultry.broiler_farming_system.repository.BatchExpenseRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.DailyLogRepository;
import com.poultry.broiler_farming_system.repository.EstimationBaseConfigRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import com.poultry.broiler_farming_system.repository.SystemConfigurationRepository;
import com.poultry.broiler_farming_system.service.batch.BatchOwnershipGuard;
import com.poultry.broiler_farming_system.service.batch.LiveStockResolver;
import com.poultry.broiler_farming_system.service.inventory.InventoryService;
import com.poultry.broiler_farming_system.service.moderation.ContentModerationService;
import com.poultry.broiler_farming_system.service.scheduling.MedicineAlarmSchedulerService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MedicineEstimationServiceImpl implements MedicineEstimationService {

    private static final int QUANTITY_SCALE = 2;
    private static final int COST_SCALE = 2;
    private static final Pattern NON_ALNUM = Pattern.compile("[^A-Z0-9]+");
    // Same row EstimationCalculationService reads benchmarkBatchSize from --
    // there is only ever one EstimationBaseConfig row, id 1.
    private static final Long BASE_CONFIG_ID = 1L;

    private final BatchRepository batchRepository;
    private final BatchAlarmRepository batchAlarmRepository;
    private final BatchExpenseRepository batchExpenseRepository;
    private final DailyLogRepository dailyLogRepository;
    private final SystemConfigurationRepository systemConfigurationRepository;
    private final EstimationMedicineConfigRepository estimationMedicineConfigRepository;
    private final EstimationBaseConfigRepository estimationBaseConfigRepository;
    private final ContentModerationService contentModerationService;
    private final InventoryService inventoryService;
    private final MedicineAlarmSchedulerService schedulerService;
    private final BatchOwnershipGuard batchOwnershipGuard;
    private final LiveStockResolver liveStockResolver;
    // Every date in this class comes from here, never from LocalDate.now().
    // See ClockConfig: this is what makes day-40/day-50 milestones testable
    // without moving the machine's clock, which is what produced the
    // "no dosage range configured for day -46" errors.
    private final Clock clock;

    @Override
    public MedicineEstimateResponse estimate(Long callerId, MedicineEstimateRequest request) {
        requireMedicineName(request.medicineName());
        validatePositiveIfPresent(request.userPricePerUnit(), "userPricePerUnit");
        Batch batch = getBatch(request.batchId());
        batchOwnershipGuard.requireOwnership(callerId, batch);
        requireActiveBatch(batch);
        return buildEstimate(batch, null, request.medicineName(), request.userPricePerUnit());
    }

    @Override
    @Transactional
    public MedicineEstimateResponse estimateForAlarm(Long callerId, Long batchAlarmId, BigDecimal userPricePerUnit) {
        validatePositiveIfPresent(userPricePerUnit, "userPricePerUnit");
        BatchAlarm alarm = getAlarm(batchAlarmId);
        batchOwnershipGuard.requireOwnership(callerId, alarm.getBatch());
        ensureNotCompleted(alarm);
        requireActiveBatch(alarm.getBatch());

        MedicineEstimateResponse response =
                buildEstimate(alarm.getBatch(), alarm.getId(), alarm.getMedicineName(), userPricePerUnit);
        alarm.setCalculatedRequirement(response.calculatedQuantity());
        return response;
    }

    @Override
    @Transactional
    public MedicineTaskCompletionResponse completeTask(Long callerId, MedicineTaskCompletionRequest request) {
        BatchAlarm alarm = getAlarm(request.batchAlarmId());
        batchOwnershipGuard.requireOwnership(callerId, alarm.getBatch());
        ensureNotCompleted(alarm);
        requireActiveBatch(alarm.getBatch());

        BigDecimal overriddenQuantity = requirePositive(request.overriddenQuantity(), "overriddenQuantity");
        BigDecimal finalCost = requirePositive(request.finalCostIncurred(), "finalCostIncurred");

        if (alarm.getCalculatedRequirement() == null) {
            // The farmer jumped straight to "Mark as Done" without ever pulling
            // an estimate for this task; compute the system baseline now so
            // calculated_requirement still reflects the latest daily log at
            // completion time, for audit comparison against the override.
            MedicineEstimateResponse baseline =
                    buildEstimate(alarm.getBatch(), alarm.getId(), alarm.getMedicineName(), null);
            alarm.setCalculatedRequirement(baseline.calculatedQuantity());
        }

        String notes = request.notes();
        if (StringUtils.hasText(notes)) {
            contentModerationService.moderate(alarm.getBatch().getFarmer(), notes);
        }

        alarm.setOverriddenQuantity(overriddenQuantity);
        alarm.setFinalCostIncurred(finalCost);
        alarm.setIsCompleted(true);
        alarm.setCompletedAt(LocalDateTime.now());

        // Deduct exactly what the farmer confirmed was actually used -- not
        // the system's original calculated_requirement -- from that batch's
        // tracked stock for this medicine.
        inventoryService.deduct(alarm.getBatch().getId(), alarm.getMedicineName(), overriddenQuantity);

        // Task is done -- stop the recurring cron trigger from firing again.
        schedulerService.cancelAlarm(alarm.getId());

        BatchExpense expense = batchExpenseRepository.findByBatchAlarmId(alarm.getId())
                .orElseGet(() -> {
                    BatchExpense created = new BatchExpense();
                    created.setBatch(alarm.getBatch());
                    created.setBatchAlarm(alarm);
                    return created;
                });
        expense.setDescription(StringUtils.hasText(notes)
                ? alarm.getMedicineName() + " - " + notes.trim()
                : alarm.getMedicineName());
        expense.setAmount(finalCost);
        expense.setExpenseDate(LocalDateTime.now());
        BatchExpense savedExpense = batchExpenseRepository.save(expense);

        return new MedicineTaskCompletionResponse(
                alarm.getId(),
                savedExpense.getId(),
                alarm.getMedicineName(),
                alarm.getCalculatedRequirement(),
                alarm.getOverriddenQuantity(),
                alarm.getFinalCostIncurred(),
                alarm.getCompletedAt()
        );
    }

    // REQUIRES_NEW is deliberate, not the class's usual REQUIRED default:
    // this is called once per (active batch, admin-configured medicine)
    // pair inside MedicationTaskServiceImpl.generateAndNotifyMorningTasks()'s
    // loop over EVERY such pair in the system, wrapped there in a
    // per-iteration try/catch specifically so one pair's failure (e.g.
    // "this medicine isn't due today" -- MissingSystemConfigurationException
    // from selectRange(), which is the ORDINARY case on most days for most
    // batch/medicine combinations, not a rare edge case) doesn't stop the
    // loop for every other farmer.
    //
    // With the default REQUIRED propagation, that per-iteration try/catch
    // was an illusion: this method's own @Transactional proxy joins the
    // caller's already-open transaction, and Spring marks that WHOLE
    // shared transaction rollback-only the instant a RuntimeException
    // escapes this method -- BEFORE the caller's catch block ever runs.
    // Catching it there doesn't un-mark the flag; on the outer method's
    // normal return, Spring refuses to commit and throws
    // UnexpectedRollbackException instead, discarding every task already
    // generated for every OTHER pair earlier in the same run. In the real
    // @Scheduled cron path Spring's task scheduler just logs and swallows
    // that exception -- no crash, no visible symptom, just silent
    // whole-run data loss the moment any single pair isn't due yet.
    //
    // REQUIRES_NEW isolates each estimate attempt in its own transaction
    // (cheap here since it's read-only), so a failure only rolls back that
    // one attempt -- exactly what the per-iteration catch block already
    // assumed was happening.
    @Override
    @Transactional(readOnly = true, propagation = Propagation.REQUIRES_NEW)
    public MedicineEstimateResponse estimateForBatchAndMedicine(Long batchId, String medicineName) {
        Batch batch = getBatch(batchId);
        requireActiveBatch(batch);
        return buildEstimate(batch, null, medicineName, null);
    }

    // ---- calculation core -------------------------------------------------

    private MedicineEstimateResponse buildEstimate(
            Batch batch, Long batchAlarmId, String medicineName, BigDecimal userPricePerUnit) {
        // resolvePresent, NOT resolve. The daily log's remaining count is a
        // mortality record and cannot fall when birds are sold -- the farmer
        // never types it, the form auto-fills it as previous-minus-mortality.
        // Scaling a dose off it means a farmer who sold 2,000 of 3,000 birds
        // yesterday gets today's medicine sized for 3,000 and dissolved in
        // water for 3,000: a threefold overdose to the 1,000 birds actually
        // drinking it. resolvePresent subtracts everything already handed over.
        LiveStockResolver.LiveStock liveBirdCount = liveStockResolver.resolvePresent(batch);
        Integer batchAgeDays = computeBatchAgeDays(batch);
        AdminFormula formula = resolveFormula(medicineName, batchAgeDays);
        Long benchmarkBatchSize = getBenchmarkBatchSize();

        // Ratio-based scaling (Option B): formula.dailyTotalDosage() is the
        // BASELINE total dose for the whole flock at benchmarkBatchSize
        // birds -- not a per-bird rate. Scale it by the batch's actual live
        // bird count, exactly the way EstimationCalculationService.
        // medicineLine() already scales EstimationMedicineConfig.
        // adminBaselineVolume for the feed-cost calculator. A batch that's
        // lost birds to mortality gets a proportionally smaller dose, same
        // as the original "adjusts dynamically based on Current Live Birds"
        // requirement -- just scaled off a flock-wide baseline now instead
        // of a literal per-bird figure.
        BigDecimal remaining = BigDecimal.valueOf(liveBirdCount.count());
        BigDecimal calculatedQuantity = scaleToFlock(formula.dailyTotalDosage(), remaining, benchmarkBatchSize);

        // Water for dilution is scaled by the SAME ratio as the dose, and must
        // be: halving the flock halves both the medicine and the water it goes
        // into, which is what keeps the concentration the bird actually drinks
        // constant. Scaling one without the other would silently change the
        // strength of the mix. Null in, null out -- a range with no configured
        // water volume produces no water figure rather than a zero.
        BigDecimal calculatedWaterVolume =
                scaleToFlock(formula.dailyTotalWaterVolume(), remaining, benchmarkBatchSize);

        boolean userPriceOverridden = userPricePerUnit != null;
        BigDecimal effectivePrice = userPriceOverridden ? userPricePerUnit : formula.defaultPricePerUnit();

        BigDecimal estimatedCost = calculatedQuantity
                .multiply(effectivePrice)
                .setScale(COST_SCALE, RoundingMode.HALF_UP);

        return new MedicineEstimateResponse(
                batch.getId(),
                batchAlarmId,
                medicineName,
                liveBirdCount.sourceDate(),
                liveBirdCount.count(),
                // NOTE: this positional slot is still named dosagePerBird()
                // on the DTO for API-compatibility with every existing
                // caller/frontend field (MedicineEstimationController,
                // estimate-page.js, MedicationTaskServiceImpl, etc). Its
                // VALUE is now the baseline daily total, not a per-bird
                // rate -- see AdminFormula.dailyTotalDosage() above.
                formula.dailyTotalDosage(),
                formula.unit(),
                calculatedQuantity,
                effectivePrice,
                userPriceOverridden,
                estimatedCost,
                formula.startDay(),
                formula.endDay(),
                formula.instructionNote(),
                liveBirdCount.logMissingToday(),
                formula.dailyTotalWaterVolume(),
                calculatedWaterVolume
        );
    }

    /**
     * Ratio scaling shared by the dose and its dilution water:
     * {@code baseline x liveBirds / benchmarkBatchSize}.
     *
     * <p>Null-tolerant on purpose. The dose baseline is mandatory (readDecimal
     * Config throws when it's absent), but the water baseline is optional, and
     * "not configured" has to stay distinguishable from "zero litres" all the
     * way to the UI -- a 0 would render as a real instruction to use no water.
     */
    private BigDecimal scaleToFlock(BigDecimal baseline, BigDecimal remaining, Long benchmarkBatchSize) {
        if (baseline == null) {
            return null;
        }
        return baseline
                .multiply(remaining)
                .divide(BigDecimal.valueOf(benchmarkBatchSize), QUANTITY_SCALE, RoundingMode.HALF_UP);
    }

    // The live-bird count that dosage is scaled against now comes from
    // LiveStockResolver, which is where this method's body moved to -- the
    // farmer reads a dose and a live-stock figure on the same screen, so the
    // two must be produced by one implementation. resolve() (not tryResolve())
    // is deliberate here: a batch with no usable count must fail loudly rather
    // than let a guessed flock size become a confidently wrong dose.
    //
    // The fail-OPEN behaviour for a merely STALE count is unchanged and still
    // load-bearing: a missing daily log must never stop dosage calculation or
    // alarm generation (see MedicationTaskServiceImpl's 07:00 sweep), it
    // degrades to the best available number and flags it for the farmer.

    // dailyTotalDosage: baseline total dose for the whole flock at
    // benchmarkBatchSize birds (admin-entered, from medicine-config.jsp),
    // for WHICHEVER age-range config matches the batch's current age.
    // unit / defaultPricePerUnit: read from estimation_medicine_config, NOT
    // system_configurations -- see resolveFormula().
    // startDay / endDay / instructionNote: all specific to the
    // SELECTED range -- a medicine with multiple age-range configs (e.g.
    // "Amoxicillin days 1-5" and "Amoxicillin days 20-25") can have a
    // completely different dosage, schedule, and note per range; this
    // record only ever represents one of them at a time, chosen by
    // selectRange() below.
    private record AdminFormula(
            BigDecimal dailyTotalDosage, String unit, BigDecimal defaultPricePerUnit,
            Integer startDay, Integer endDay, String instructionNote,
            // Litres of water this medicine must be diluted into for a whole
            // flock of benchmarkBatchSize birds. Same baseline-not-per-bird
            // semantics as dailyTotalDosage, and scaled by the same ratio.
            // Null when the admin left it blank for this range.
            BigDecimal dailyTotalWaterVolume) {
    }

    private AdminFormula resolveFormula(String medicineName, Integer batchAgeDays) {
        String normKey = normalizeKey(medicineName);
        RangeCandidate range = selectRange(medicineName, normKey, batchAgeDays);

        EstimationMedicineConfig medicineConfig = estimationMedicineConfigRepository
                .findByMedicineNameIgnoreCase(medicineName)
                .orElseThrow(() -> new MissingSystemConfigurationException(
                        "'" + medicineName + "' has no matching entry in the medicine list "
                                + "(estimation_medicine_config) -- add it there first (Estimate Settings) "
                                + "so its unit and price can be looked up."));

        return new AdminFormula(range.dailyTotalDosage(), medicineConfig.getUnit(), medicineConfig.getPricePerUnit(),
                range.startDay(), range.endDay(), range.note(), range.waterVolume());
    }

    // ---- multi-age-range selection -----------------------------------------
    //
    // Config keys: medicine.<NORM>.R<n>.<field> -- e.g.
    //   medicine.AMOXICILLIN.R1.start_day = 1
    //   medicine.AMOXICILLIN.R1.end_day = 5
    //   medicine.AMOXICILLIN.R1.daily_total_dosage = 500
    //   medicine.AMOXICILLIN.R2.start_day = 20
    //   medicine.AMOXICILLIN.R2.end_day = 25
    //   medicine.AMOXICILLIN.R2.daily_total_dosage = 350
    //   medicine.AMOXICILLIN.R2.note = "Booster course -- mix with 30L water"
    // The R<n> tag is a stable per-medicine range index (medicine-config-
    // page.js assigns the next free number when a new range is added) that
    // does NOT change when start_day/end_day are edited -- only a medicine
    // NAME change triggers the existing create-new/delete-old key migration.

    private record RangeCandidate(
            String tag, Integer startDay, Integer endDay,
            BigDecimal dailyTotalDosage, BigDecimal waterVolume, String note) {
    }

    private static final Pattern RANGE_KEY_SUFFIX = Pattern.compile(
            "^(R\\d+)\\.(start_day|end_day|daily_total_dosage|water_volume|note)$");

    private List<String> findRangeTags(String normKey) {
        String prefix = "medicine." + normKey + ".";
        return systemConfigurationRepository.findByConfigKeyStartingWith(prefix).stream()
                .map(cfg -> cfg.getConfigKey().substring(prefix.length()))
                .map(RANGE_KEY_SUFFIX::matcher)
                .filter(Matcher::matches)
                .map(m -> m.group(1))
                .distinct()
                .toList();
    }

    private RangeCandidate loadRangeCandidate(String normKey, String tag) {
        String base = "medicine." + normKey + "." + tag + ".";
        Integer startDay = readOptionalIntConfig(base + "start_day");
        Integer endDay = readOptionalIntConfig(base + "end_day");
        BigDecimal dailyTotalDosage = readDecimalConfig(base + "daily_total_dosage");
        // OPTIONAL, unlike dailyTotalDosage: ranges configured before the
        // water-volume feature existed have no such key, and a medicine given
        // dry or by injection never will. Null flows through to a null
        // calculatedWaterVolume, and the farmer-facing line simply omits the
        // dilution clause rather than printing "0 litres".
        BigDecimal waterVolume = readOptionalDecimalConfig(base + "water_volume");
        String note = readOptionalStringConfig(base + "note");
        return new RangeCandidate(tag, startDay, endDay, dailyTotalDosage, waterVolume, note);
    }

    private RangeCandidate selectRange(String medicineName, String normKey, Integer batchAgeDays) {
        List<String> tags = findRangeTags(normKey);
        if (tags.isEmpty()) {
            throw new MissingSystemConfigurationException(
                    "'" + medicineName + "' has no age-range dosage configuration yet. "
                            + "Add one in Medicine Dosage Config before estimating this medicine.");
        }
        List<RangeCandidate> candidates = tags.stream().map(t -> loadRangeCandidate(normKey, t)).toList();

        if (batchAgeDays == null) {
            // Can't determine the batch's age (no start_date recorded) --
            // fail OPEN with the earliest-configured range rather than
            // refusing outright, same "don't silently go quiet" philosophy
            // used elsewhere (e.g. MedicationTaskServiceImpl.isDueToday()).
            return candidates.stream()
                    .min(Comparator.comparing(c -> c.startDay() != null ? c.startDay() : Integer.MAX_VALUE))
                    .orElseThrow();
        }

        // endDay == null means "Start Day only" (a single-day range) when
        // startDay IS set -- NOT open-ended forever. Only when startDay
        // itself is also null (no restriction configured at all) does a
        // null endDay stay fully unrestricted, same as before.
        List<RangeCandidate> matching = candidates.stream()
                .filter(c -> {
                    Integer effectiveEndDay = c.endDay() != null ? c.endDay() : c.startDay();
                    boolean afterStart = c.startDay() == null || batchAgeDays >= c.startDay();
                    boolean beforeEnd = effectiveEndDay == null || batchAgeDays <= effectiveEndDay;
                    return afterStart && beforeEnd;
                })
                .toList();

        if (matching.isEmpty()) {
            throw new MissingSystemConfigurationException(
                    "'" + medicineName + "' has no dosage range configured for day " + batchAgeDays
                            + " of this batch (configured ranges: " + describeRanges(candidates) + ").");
        }
        if (matching.size() == 1) {
            return matching.get(0);
        }
        // Overlapping ranges -- an admin configuration issue (e.g. Day 1-10
        // and Day 5-15 both defined). Deterministic tie-break so behavior
        // never depends on read order: earliest-starting range wins.
        return matching.stream()
                .min(Comparator.comparing(c -> c.startDay() != null ? c.startDay() : Integer.MIN_VALUE))
                .orElseThrow();
    }

    private String describeRanges(List<RangeCandidate> candidates) {
        return candidates.stream()
                .map(c -> (c.startDay() != null ? c.startDay() : "?") + "-" + (c.endDay() != null ? c.endDay() : "?"))
                .collect(Collectors.joining(", "));
    }

    private Integer computeBatchAgeDays(Batch batch) {
        if (batch.getStartDate() == null) return null;
        int age = (int) ChronoUnit.DAYS.between(batch.getStartDate(), LocalDate.now(clock)) + 1;

        // A batch cannot be a negative number of days old. When this happens the
        // start date is in the FUTURE relative to the clock, which in practice
        // means one thing: the batch was created under one system date and is
        // being read under an earlier one. Left alone, the age flows into
        // resolveFormula() and comes back as "'vitamin c' has no dosage range
        // configured for day -46" -- an error that reads like missing admin
        // config and sends you to the dosage-range screen, where there is
        // nothing to fix. Naming the real cause here saves that trip.
        if (age < 1) {
            throw new MissingSystemConfigurationException(
                    "Batch " + batch.getId() + " has a start date of " + batch.getStartDate()
                            + ", which is in the future relative to the application clock ("
                            + LocalDate.now(clock) + "), giving an impossible age of day " + age + ". "
                            + "This is a clock problem, not a dosage-range problem: set "
                            + "app.time.override to a date at or after the batch start date, "
                            + "or correct the batch's start date.");
        }
        return age;
    }

    private Long getBenchmarkBatchSize() {
        EstimationBaseConfig base = estimationBaseConfigRepository.findById(BASE_CONFIG_ID)
                .orElseThrow(() -> new MissingSystemConfigurationException(
                        "Base pricing config has not been set up by an admin yet."));
        Long benchmarkBatchSize = base.getBenchmarkBatchSize();
        if (benchmarkBatchSize == null || benchmarkBatchSize <= 0) {
            throw new MissingSystemConfigurationException(
                    "Admin has not set a valid Benchmark Batch Size in Estimate Settings yet -- "
                            + "dosage-config figures are scaled against it and can't be calculated without it.");
        }
        return benchmarkBatchSize;
    }

    private String normalizeKey(String medicineName) {
        return NON_ALNUM.matcher(medicineName.trim().toUpperCase(Locale.ROOT)).replaceAll("_");
    }

    private BigDecimal readDecimalConfig(String configKey) {
        String raw = readStringConfig(configKey);
        try {
            return new BigDecimal(raw.trim());
        } catch (NumberFormatException ex) {
            throw new MissingSystemConfigurationException(
                    "Configured value for '" + configKey + "' is not a valid number: '" + raw + "'.");
        }
    }

    private String readStringConfig(String configKey) {
        return systemConfigurationRepository.findByConfigKey(configKey)
                .map(SystemConfiguration::getConfigValue)
                .orElseThrow(() -> new MissingSystemConfigurationException(
                        "Admin has not configured '" + configKey
                                + "' yet. Set this value in System Configurations before estimating this medicine."));
    }

    // Unlike readDecimalConfig/readStringConfig (required -- dosage can't be
    // estimated without them), these return null on a missing key instead of
    // throwing. Used for the new optional start_day/end_day/interval_days/
    // note fields so medicines saved before this feature existed keep
    // working exactly as before (no restriction / fires every day / no note).
    private Integer readOptionalIntConfig(String configKey) {
        return systemConfigurationRepository.findByConfigKey(configKey)
                .map(SystemConfiguration::getConfigValue)
                .filter(raw -> !raw.isBlank())
                .map(raw -> {
                    try {
                        return Integer.valueOf(raw.trim());
                    } catch (NumberFormatException ex) {
                        throw new MissingSystemConfigurationException(
                                "Configured value for '" + configKey + "' is not a valid whole number: '" + raw + "'.");
                    }
                })
                .orElse(null);
    }

    private String readOptionalStringConfig(String configKey) {
        return systemConfigurationRepository.findByConfigKey(configKey)
                .map(SystemConfiguration::getConfigValue)
                .filter(raw -> !raw.isBlank())
                .orElse(null);
    }

    // Decimal counterpart of readOptionalIntConfig, for water_volume: absent
    // or blank -> null (feature simply not configured for this range), but a
    // present-and-unparseable value still throws rather than being silently
    // swallowed as null, which would look identical to "not configured" and
    // hide an admin typo.
    private BigDecimal readOptionalDecimalConfig(String configKey) {
        return systemConfigurationRepository.findByConfigKey(configKey)
                .map(SystemConfiguration::getConfigValue)
                .filter(raw -> !raw.isBlank())
                .map(raw -> {
                    try {
                        return new BigDecimal(raw.trim());
                    } catch (NumberFormatException ex) {
                        throw new MissingSystemConfigurationException(
                                "Configured value for '" + configKey + "' is not a valid number: '" + raw + "'.");
                    }
                })
                .orElse(null);
    }

    // ---- lookups & validation ----------------------------------------------

    private Batch getBatch(Long batchId) {
        return batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
    }

    private BatchAlarm getAlarm(Long batchAlarmId) {
        return batchAlarmRepository.findById(batchAlarmId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch alarm " + batchAlarmId + " was not found."));
    }

    private void requireActiveBatch(Batch batch) {
        if (batch.getStatus() != BatchStatus.ACTIVE) {
            throw new InvalidBatchStateException(
                    "Batch " + batch.getId() + " is " + batch.getStatus()
                            + " and is locked from further tracking.");
        }
    }

    private void ensureNotCompleted(BatchAlarm alarm) {
        if (Boolean.TRUE.equals(alarm.getIsCompleted())) {
            throw new InvalidAlarmStateException(
                    "Medicine task " + alarm.getId() + " has already been marked as done.");
        }
    }

    private void requireMedicineName(String medicineName) {
        if (!StringUtils.hasText(medicineName)) {
            throw new IllegalArgumentException("medicineName is required.");
        }
    }

    private void validatePositiveIfPresent(BigDecimal value, String fieldName) {
        if (value != null && value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(fieldName + " must be greater than zero when provided.");
        }
    }

    private BigDecimal requirePositive(BigDecimal value, String fieldName) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(fieldName + " must be greater than zero.");
        }
        return value;
    }
}
