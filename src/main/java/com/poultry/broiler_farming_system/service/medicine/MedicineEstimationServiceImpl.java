package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.EstimationBaseConfig;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.entity.SystemConfiguration;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.MissingSystemConfigurationException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.EstimationBaseConfigRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import com.poultry.broiler_farming_system.repository.SystemConfigurationRepository;
import com.poultry.broiler_farming_system.service.batch.BatchOwnershipGuard;
import com.poultry.broiler_farming_system.service.batch.LiveStockResolver;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Pure dosage/schedule calculation -- no cost, no expense, no BatchAlarm
 * mutation. Reads the admin's per-medicine, per-age-range dosage config
 * (system_configurations keys medicine.<NORM>.R<n>.*) and scales it to the
 * batch's current live bird count.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MedicineEstimationServiceImpl implements MedicineEstimationService {

    private static final int QUANTITY_SCALE = 2;
    private static final Pattern NON_ALNUM = Pattern.compile("[^A-Z0-9]+");
    // Same row EstimationCalculationService reads benchmarkBatchSize from --
    // there is only ever one EstimationBaseConfig row, id 1.
    private static final Long BASE_CONFIG_ID = 1L;

    private final BatchRepository batchRepository;
    private final SystemConfigurationRepository systemConfigurationRepository;
    private final EstimationMedicineConfigRepository estimationMedicineConfigRepository;
    private final EstimationBaseConfigRepository estimationBaseConfigRepository;
    private final BatchOwnershipGuard batchOwnershipGuard;
    private final LiveStockResolver liveStockResolver;
    // Every date in this class comes from here, never from LocalDate.now().
    private final Clock clock;

    @Override
    public MedicineEstimateResponse estimate(Long callerId, MedicineEstimateRequest request) {
        requireMedicineName(request.medicineName());
        Batch batch = getBatch(request.batchId());
        batchOwnershipGuard.requireOwnership(callerId, batch);
        requireActiveBatch(batch);
        return buildEstimate(batch, request.medicineName());
    }

    // REQUIRES_NEW is deliberate, not the class's usual REQUIRED default:
    // this is called once per (active batch, admin-configured medicine) pair
    // inside MedicationTaskServiceImpl.generateAndNotifyMorningTasks()'s loop,
    // wrapped there in a per-iteration try/catch specifically so one pair's
    // failure (e.g. "this medicine isn't due today", the ORDINARY case on
    // most days for most pairs) doesn't stop the loop for every other farmer.
    // With the default REQUIRED propagation that per-iteration catch would be
    // an illusion -- see MedicationTaskServiceImpl's own comment at its call
    // site for the full explanation.
    @Override
    @Transactional(readOnly = true, propagation = Propagation.REQUIRES_NEW)
    public MedicineEstimateResponse estimateForBatchAndMedicine(Long batchId, String medicineName) {
        Batch batch = getBatch(batchId);
        requireActiveBatch(batch);
        return buildEstimate(batch, medicineName);
    }

    // ---- calculation core -------------------------------------------------

    private MedicineEstimateResponse buildEstimate(Batch batch, String medicineName) {
        // resolvePresent, NOT resolve. Birds already sold and collected will
        // not drink this dose -- resolvePresent subtracts everything already
        // handed over so the dose/water is sized for who is actually there.
        LiveStockResolver.LiveStock liveBirdCount = liveStockResolver.resolvePresent(batch);
        Integer batchAgeDays = computeBatchAgeDays(batch);
        AdminFormula formula = resolveFormula(medicineName, batchAgeDays);
        Long benchmarkBatchSize = getBenchmarkBatchSize();

        // Ratio-based scaling: formula.dailyTotalDosage() is the BASELINE
        // total dose for the whole flock at benchmarkBatchSize birds, scaled
        // by the batch's actual live bird count.
        BigDecimal remaining = BigDecimal.valueOf(liveBirdCount.count());
        BigDecimal calculatedQuantity = scaleToFlock(formula.dailyTotalDosage(), remaining, benchmarkBatchSize);

        // Water for dilution is scaled by the SAME ratio as the dose, so the
        // concentration the bird actually drinks stays constant. Null in,
        // null out -- a range with no configured water volume produces no
        // water figure rather than a zero.
        BigDecimal calculatedWaterVolume =
                scaleToFlock(formula.dailyTotalWaterVolume(), remaining, benchmarkBatchSize);

        return new MedicineEstimateResponse(
                batch.getId(),
                medicineName,
                liveBirdCount.sourceDate(),
                liveBirdCount.count(),
                formula.dailyTotalDosage(),
                formula.unit(),
                calculatedQuantity,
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
     */
    private BigDecimal scaleToFlock(BigDecimal baseline, BigDecimal remaining, Long benchmarkBatchSize) {
        if (baseline == null) {
            return null;
        }
        return baseline
                .multiply(remaining)
                .divide(BigDecimal.valueOf(benchmarkBatchSize), QUANTITY_SCALE, RoundingMode.HALF_UP);
    }

    private record AdminFormula(
            BigDecimal dailyTotalDosage, String unit,
            Integer startDay, Integer endDay, String instructionNote,
            BigDecimal dailyTotalWaterVolume) {
    }

    private AdminFormula resolveFormula(String medicineName, Integer batchAgeDays) {
        String normKey = normalizeKey(medicineName);
        RangeCandidate range = selectRange(medicineName, normKey, batchAgeDays);

        EstimationMedicineConfig medicineConfig = estimationMedicineConfigRepository
                .findByMedicineNameIgnoreCase(medicineName)
                .orElseThrow(() -> new MissingSystemConfigurationException(
                        "'" + medicineName + "' has no matching entry in the medicine list "
                                + "(estimation_medicine_config) -- add it there first so its unit can be looked up."));

        return new AdminFormula(range.dailyTotalDosage(), medicineConfig.getUnit(),
                range.startDay(), range.endDay(), range.note(), range.waterVolume());
    }

    // ---- multi-age-range selection -----------------------------------------
    //
    // Config keys: medicine.<NORM>.R<n>.<field> -- e.g.
    //   medicine.AMOXICILLIN.R1.start_day = 1
    //   medicine.AMOXICILLIN.R1.end_day = 5
    //   medicine.AMOXICILLIN.R1.daily_total_dosage = 500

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
            return candidates.stream()
                    .min(Comparator.comparing(c -> c.startDay() != null ? c.startDay() : Integer.MAX_VALUE))
                    .orElseThrow();
        }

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

        if (age < 1) {
            throw new MissingSystemConfigurationException(
                    "Batch " + batch.getId() + " has a start date of " + batch.getStartDate()
                            + ", which is in the future relative to the application clock ("
                            + LocalDate.now(clock) + "), giving an impossible age of day " + age + ".");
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
                    "Admin has not set a valid Benchmark Batch Size in Estimate Settings yet.");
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
                        "Admin has not configured '" + configKey + "' yet."));
    }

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

    private void requireActiveBatch(Batch batch) {
        if (batch.getStatus() != BatchStatus.ACTIVE) {
            throw new InvalidBatchStateException(
                    "Batch " + batch.getId() + " is " + batch.getStatus()
                            + " and is locked from further tracking.");
        }
    }

    private void requireMedicineName(String medicineName) {
        if (medicineName == null || medicineName.isBlank()) {
            throw new IllegalArgumentException("medicineName is required.");
        }
    }
}
