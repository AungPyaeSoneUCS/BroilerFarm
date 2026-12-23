package com.poultry.broiler_farming_system.service.variance;

import com.poultry.broiler_farming_system.dto.estimation.EstimationCalculationResult;
import com.poultry.broiler_farming_system.dto.variance.VarianceLine;
import com.poultry.broiler_farming_system.dto.variance.VarianceReportResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BatchExpense;
import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import com.poultry.broiler_farming_system.entity.EstimationBatchMedicinePrice;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchExpenseRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchFeedPriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchMedicinePriceRepository;
import com.poultry.broiler_farming_system.repository.SystemConfigurationRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.estimation.EstimationCalculationService;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class CostVarianceServiceImpl implements CostVarianceService {

    /** Admin-tunable via system_configurations; 10% if absent or unparseable. */
    public static final String THRESHOLD_KEY = "COST_VARIANCE_WARNING_THRESHOLD_PERCENT";
    private static final BigDecimal DEFAULT_THRESHOLD = new BigDecimal("10");

    private static final String LABEL_CHICK = "ကြက်ပေါက်စ ဖိုး";
    private static final String LABEL_FEED = "အစာ";
    private static final String LABEL_MEDICINE = "ဆေးဝါး";
    private static final String LABEL_GENERAL = "အထွေထွေ ကုန်ကျစရိတ်";

    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final BatchExpenseRepository batchExpenseRepository;
    private final EstimationBatchFeedPriceRepository feedPriceRepository;
    private final EstimationBatchMedicinePriceRepository medicinePriceRepository;
    private final EstimationCalculationService estimationCalculationService;
    private final SystemConfigurationRepository systemConfigurationRepository;
    private final NotificationService notificationService;

    @Override
    public VarianceReportResponse report(Long callerId, Long batchId) {
        Batch batch = requireOwnedBatch(callerId, batchId);
        VarianceReportResponse report = buildReport(batch);

        // Persisted once per batch, so a farmer who never opens this page
        // still hears about an overrun through their notification list -- and
        // does not get told again on every refresh.
        if (report.warningTriggered()) {
            notificationService.notifyCostVarianceWarningOnce(
                    batch, report.totalVariancePercent(), report.warningThresholdPercent());
        }
        return report;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VarianceReportResponse> activeWarnings(Long callerId) {
        // Only live batches -- a finished cycle's overrun is history, and the
        // dashboard alert is meant to be actionable.
        return batchRepository.findByFarmerIdOrderByCreatedDateDesc(callerId).stream()
                .filter(b -> b.getStatus() == BatchStatus.ACTIVE)
                .map(this::buildReport)
                .filter(VarianceReportResponse::warningTriggered)
                .toList();
    }

    // ------------------------------------------------------------------

    private VarianceReportResponse buildReport(Batch batch) {
        String batchName = StringUtils.hasText(batch.getBatchName())
                ? batch.getBatchName() : ("ကြက်ခြံ #" + batch.getId());
        BigDecimal threshold = resolveThreshold();

        EstimationBatchFeedPrice feedPrice = feedPriceRepository.findByBatchId(batch.getId()).orElse(null);
        int chickCount = batch.getInitialChickenCount() != null ? batch.getInitialChickenCount() : 0;

        if (feedPrice == null || chickCount <= 0) {
            return new VarianceReportResponse(batch.getId(), batchName, false, List.of(),
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, null, false,
                    threshold, false, null);
        }

        List<EstimationBatchMedicinePrice> medicineRows = medicinePriceRepository.findByBatchId(batch.getId());

        // Cost the batch twice through the same engine: once at the frozen
        // estimate prices, once at the actual ones. Identical quantities both
        // times, so the difference is purely price movement. Both calls pass
        // an explicit per-chick override so neither side falls through to the
        // LIVE base config, which an admin may have changed since -- the
        // estimate side must stay pinned to what was frozen at lock, and the
        // actual side must reflect what the farmer has saved on the cost page.
        BigDecimal actualPricePerChick = feedPrice.getPricePerChick() != null
                ? feedPrice.getPricePerChick() : feedPrice.getEstimatedPricePerChick();
        EstimationCalculationResult estimated = estimationCalculationService.calculateForBatch(
                chickCount, asEstimatedFeed(feedPrice), asEstimatedMedicines(medicineRows),
                feedPrice.getEstimatedPricePerChick());
        EstimationCalculationResult actual = estimationCalculationService.calculateForBatch(
                chickCount, feedPrice, medicineRows, actualPricePerChick);

        BigDecimal estimatedChickCost = nz(estimated.chickCost());
        BigDecimal actualChickCost = nz(actual.chickCost());

        List<VarianceLine> lines = new ArrayList<>();
        lines.add(line(LABEL_CHICK, estimatedChickCost, actualChickCost, false));
        lines.add(line(LABEL_FEED, nz(estimated.totalFeedCost()), nz(actual.totalFeedCost()), false));
        lines.add(line(LABEL_MEDICINE, nz(estimated.totalMedicineCost()), nz(actual.totalMedicineCost()), false));

        // Costs the estimate never covered -- whatever the farmer logged on
        // the General Expenses list.
        BigDecimal generalExpense = BigDecimal.ZERO;
        for (BatchExpense expense : batchExpenseRepository.findByBatchIdOrderByExpenseDateDesc(batch.getId())) {
            generalExpense = generalExpense.add(nz(expense.getAmount()));
        }
        if (generalExpense.signum() > 0) {
            lines.add(line(LABEL_GENERAL, BigDecimal.ZERO, generalExpense, true));
        }

        BigDecimal totalEstimated = estimatedChickCost
                .add(nz(estimated.totalFeedCost()))
                .add(nz(estimated.totalMedicineCost()));
        BigDecimal totalActual = actualChickCost
                .add(nz(actual.totalFeedCost()))
                .add(nz(actual.totalMedicineCost()))
                .add(generalExpense);

        BigDecimal totalVariance = totalActual.subtract(totalEstimated);
        BigDecimal totalVariancePercent = percentOf(totalVariance, totalEstimated);
        boolean overBudget = totalVariance.signum() > 0;

        boolean warn = totalVariancePercent != null
                && totalVariancePercent.compareTo(threshold) >= 0;

        return new VarianceReportResponse(
                batch.getId(), batchName, true, lines,
                scale(totalEstimated), scale(totalActual), scale(totalVariance),
                totalVariancePercent, overBudget,
                threshold, warn, warn ? warningMessage(batchName, totalVariancePercent, threshold) : null);
    }

    private String warningMessage(String batchName, BigDecimal percent, BigDecimal threshold) {
        return "သတိပေးချက် — " + batchName + " ၏ အမှန်တကယ် ကုန်ကျစရိတ်သည် ခန့်မှန်းချက်ထက် "
                + percent.stripTrailingZeros().toPlainString() + "% ကျော်လွန်နေပါသည်။ "
                + "(သတ်မှတ်ထားသော ကန့်သတ်ချက် " + threshold.stripTrailingZeros().toPlainString() + "%)";
    }

    private VarianceLine line(String label, BigDecimal estimated, BigDecimal actual, boolean unbudgeted) {
        BigDecimal variance = actual.subtract(estimated);
        return new VarianceLine(
                label, scale(estimated), scale(actual), scale(variance),
                percentOf(variance, estimated),
                variance.signum() > 0,
                unbudgeted);
    }

    /**
     * Variance as a percentage of the estimate, or null when there is no
     * estimate to be a percentage of. Deliberately not zero and not 100:
     * money spent against a line that was never budgeted is infinitely over,
     * and any finite number there would be a lie the UI would then render.
     */
    private BigDecimal percentOf(BigDecimal variance, BigDecimal estimated) {
        if (estimated == null || estimated.signum() == 0) {
            return null;
        }
        return variance.multiply(BigDecimal.valueOf(100))
                .divide(estimated, 2, RoundingMode.HALF_UP);
    }

    // A detached stand-in carrying the frozen prices, so the same calculation
    // engine can cost the estimate side. Never saved.
    private EstimationBatchFeedPrice asEstimatedFeed(EstimationBatchFeedPrice actual) {
        EstimationBatchFeedPrice estimate = new EstimationBatchFeedPrice();
        // Fall back to the actual price when a row predates the frozen columns
        // -- that reads as zero variance, which is honest ("we don't know what
        // was budgeted"), rather than inventing a swing.
        estimate.setChickFeedPricePerBag(firstNonNull(
                actual.getEstimatedChickFeedPricePerBag(), actual.getChickFeedPricePerBag()));
        estimate.setGrowerFeedPricePerBag(firstNonNull(
                actual.getEstimatedGrowerFeedPricePerBag(), actual.getGrowerFeedPricePerBag()));
        estimate.setFinisherFeedPricePerBag(firstNonNull(
                actual.getEstimatedFinisherFeedPricePerBag(), actual.getFinisherFeedPricePerBag()));
        return estimate;
    }

    private List<EstimationBatchMedicinePrice> asEstimatedMedicines(List<EstimationBatchMedicinePrice> rows) {
        return rows.stream().map(row -> {
            EstimationBatchMedicinePrice estimate = new EstimationBatchMedicinePrice();
            estimate.setMedicineConfig(row.getMedicineConfig());
            estimate.setRetailPricePerBottle(firstNonNull(
                    row.getEstimatedPricePerBottle(), row.getRetailPricePerBottle()));
            return estimate;
        }).toList();
    }

    private BigDecimal resolveThreshold() {
        return systemConfigurationRepository.findByConfigKey(THRESHOLD_KEY)
                .map(config -> {
                    try {
                        BigDecimal parsed = new BigDecimal(config.getConfigValue().trim());
                        // A zero or negative threshold would fire on every
                        // batch forever; treat it as misconfiguration.
                        return parsed.signum() > 0 ? parsed : DEFAULT_THRESHOLD;
                    } catch (NumberFormatException ex) {
                        log.warn("{} is not a number ('{}') -- falling back to {}%",
                                THRESHOLD_KEY, config.getConfigValue(), DEFAULT_THRESHOLD);
                        return DEFAULT_THRESHOLD;
                    }
                })
                .orElse(DEFAULT_THRESHOLD);
    }

    private BigDecimal firstNonNull(BigDecimal preferred, BigDecimal fallback) {
        return preferred != null ? preferred : fallback;
    }

    private BigDecimal nz(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal scale(BigDecimal value) {
        return nz(value).setScale(2, RoundingMode.HALF_UP);
    }

    private Batch requireOwnedBatch(Long callerId, Long batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        if (batch.getFarmer().getId().equals(callerId)) {
            return batch;
        }
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        if (caller.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException("Batch " + batchId + " does not belong to you.");
        }
        return batch;
    }
}
