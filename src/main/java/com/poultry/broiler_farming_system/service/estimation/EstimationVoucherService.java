package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.EstimationCalculationResult;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import com.poultry.broiler_farming_system.entity.EstimationBatchMedicinePrice;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchFeedPriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchMedicinePriceRepository;
import com.poultry.broiler_farming_system.util.MyanmarNumberUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Builds the view model for the farmer's per-batch cost estimate voucher.
 *
 * <h2>Locked vs. pre-start batches</h2>
 *
 * <p>A batch is only locked (EstimationBatchFeedPrice / EstimationBatchMedicinePrice
 * rows exist) from BatchServiceImpl.startBatch() onward -- NOT from batch
 * creation. A farmer routinely wants this voucher BEFORE that point too: the
 * whole reason to check the estimate tab pre-start is to know what to buy
 * before committing to Start. So this builds the voucher either way --
 * {@link #buildVoucherModel} prices a locked batch off its frozen snapshot
 * (unchanged from before) and an unlocked one off the CURRENT admin config,
 * exactly like the estimate tab's own live calculator does on screen for the
 * same batch. The "locked" model flag tells the JSP which one it is looking
 * at, so the footer disclaimer can say the right thing -- a pre-start voucher
 * is not yet a record of what the farmer committed to, since nothing has been
 * frozen for it yet.
 *
 * <h2>Why this no longer produces a PDF itself</h2>
 *
 * <p>It used to hand this model to PdfGenerationService, which rendered a
 * Thymeleaf template through openhtmltopdf. That path is gone, for a reason
 * PdfGenerationService's own javadoc spells out at length: openhtmltopdf does
 * not perform OpenType complex-script shaping, and Myanmar script needs it for
 * essentially any real text -- the vowel sign for "e" is stored after its
 * consonant but must render before it, medial consonants stack vertically.
 * Embedding a Myanmar font gets the right glyphs in the wrong order. This
 * voucher is almost entirely Myanmar, so that path could never have produced a
 * correct document, only a plausible-looking broken one.
 *
 * <p>The javadoc names the fix as headless Chromium, which ships HarfBuzz and
 * shapes Myanmar correctly. Rendering to a JSP the farmer prints from their own
 * browser IS that fix, minus the server-side dependency: Chrome's Save-as-PDF
 * runs the same shaping engine. So the switch away from Thymeleaf here is not a
 * preference, it is the only route to a readable Myanmar voucher.
 *
 * <p>Thymeleaf remains a dependency of this project for the ASCII-labelled
 * admin/audit reports that still go through PdfGenerationService. Nothing here
 * touches those.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EstimationVoucherService {

    private final BatchRepository batchRepository;
    private final EstimationBatchFeedPriceRepository feedPriceRepository;
    private final EstimationBatchMedicinePriceRepository medicinePriceRepository;
    private final EstimationCalculationService estimationCalculationService;

    // Short Myanmar labels for feed types -- kept short deliberately (see
    // PdfGenerationService Javadoc: unshaped Myanmar renders acceptably for
    // single short words/phrases, not for long sentences).
    private static final Map<String, String> FEED_LABELS_MY = Map.of(
            "CHICK_FEED", "ကြက်ငယ်စာ",
            "GROWER_FEED", "ကြီးထွားစာ",
            "BROILER_LAYER_FEED", "ကြက်ကြီးစာ"
    );

    // Row label for the day-old-chick line. A constant rather than a literal in
    // the JSP so it sits beside the feed labels above, which is where anyone
    // retitling the voucher's line items will look.
    private static final String CHICK_LABEL_MY = "ကြက်ငယ် (တစ်ရက်သား)";

    /**
     * @return model keys consumed directly by
     *         WEB-INF/jsp/farmer/estimation-voucher.jsp via JSTL/EL. Every
     *         value is a pre-formatted String in Myanmar digits -- formatting
     *         stays here rather than in the JSP because MyanmarNumberUtils is
     *         the one place that knows how this app renders numerals, and a
     *         voucher that disagreed with the rest of the UI about digit shapes
     *         would look like a bug to the farmer.
     */
    public Map<String, Object> buildVoucherModel(Long batchId, Long farmerId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + batchId));
        if (!batch.getFarmer().getId().equals(farmerId)) {
            throw new AccessDeniedException("This batch does not belong to the current user.");
        }
        if (batch.getInitialChickenCount() == null || batch.getInitialChickenCount() <= 0) {
            throw new IllegalStateException("This batch has no chicken count set.");
        }

        Optional<EstimationBatchFeedPrice> lockedFeedPrice = feedPriceRepository.findByBatchId(batchId);
        boolean locked = lockedFeedPrice.isPresent();

        EstimationCalculationResult result;
        if (locked) {
            EstimationBatchFeedPrice feedPrice = lockedFeedPrice.get();
            List<EstimationBatchMedicinePrice> medicinePrices = medicinePriceRepository.findByBatchId(batchId);

            // Price chicks at the rate FROZEN when this batch was locked, not at
            // whatever estimation_base_config says today. A voucher is a record
            // of what the farmer committed to; if an admin re-prices day-old
            // chicks next month, reprinting this document must not quietly
            // produce different numbers than the copy already pinned to the
            // farmer's wall.
            //
            // getEstimatedPricePerChick() is null only for batches locked before
            // that column existed, and the overload treats null as "fall back to
            // the live price" -- the previous behaviour, unchanged for those rows.
            result = estimationCalculationService.calculateForBatch(
                    batch.getInitialChickenCount(), feedPrice, medicinePrices,
                    feedPrice.getEstimatedPricePerChick());
        } else {
            // Pre-start batch: nothing frozen yet, so price it off the live
            // admin config -- identical to what estimate-page.js's
            // showCalculator() renders on screen for this same, unlocked batch.
            result = estimationCalculationService.calculate(batch.getInitialChickenCount());
        }

        Map<String, Object> model = new HashMap<>();
        model.put("locked", locked);
        model.put("farmName", batch.getBatchName());
        // Farms accumulate several batches over time under the same batch name,
        // so the printed voucher needs this alongside the name to identify which
        // cycle it is a record of -- otherwise two vouchers for the same farm are
        // visually indistinguishable.
        model.put("batchNumberMy", batch.getBatchNumber() != null
                ? MyanmarNumberUtils.formatCount(batch.getBatchNumber())
                : "-");
        model.put("farmerName", batch.getFarmer().getFullName());
        model.put("generatedAtMy", MyanmarNumberUtils.formatDateTime(LocalDateTime.now()));

        // ---- ကြက်ငယ် ----------------------------------------------------
        // Unit price and total, so the chick line reads the same way the feed
        // and medicine lines do: quantity x unit price = cost. The unit price
        // is taken from the RESULT rather than re-read from the entity, which
        // guarantees the printed figures multiply out -- the record exposes the
        // price the cost was actually derived from.
        model.put("chickLabelMy", CHICK_LABEL_MY);
        model.put("chickCountMy", MyanmarNumberUtils.formatCount(result.chickCount()));
        model.put("pricePerChickMy", MyanmarNumberUtils.formatCurrencyMMK(result.pricePerChick()));
        model.put("chickCostMy", MyanmarNumberUtils.formatCurrencyMMK(result.chickCost()));

        model.put("feedRows", result.feedLineItems().stream().map(item -> {
            Map<String, String> row = new LinkedHashMap<>();
            row.put("nameMy", FEED_LABELS_MY.getOrDefault(item.feedType(), item.feedType()));
            row.put("bagsMy", MyanmarNumberUtils.formatDecimal(item.bagsNeeded()));
            row.put("pricePerBagMy", MyanmarNumberUtils.formatCurrencyMMK(item.pricePerBag()));
            row.put("lineCostMy", MyanmarNumberUtils.formatCurrencyMMK(item.lineCost()));
            return row;
        }).toList());
        model.put("feedTotalMy", MyanmarNumberUtils.formatCurrencyMMK(result.totalFeedCost()));

        model.put("medicineRows", result.medicineLineItems().stream().map(item -> {
            Map<String, String> row = new LinkedHashMap<>();
            row.put("nameMy", item.medicineName()); // admin-entered; keep as-is
            row.put("bottlesMy", MyanmarNumberUtils.formatDecimal(item.bottlesNeeded()));
            row.put("pricePerUnitMy", MyanmarNumberUtils.formatCurrencyMMK(item.pricePerUnit()));
            row.put("lineCostMy", MyanmarNumberUtils.formatCurrencyMMK(item.lineCost()));
            return row;
        }).toList());
        model.put("medicineTotalMy", MyanmarNumberUtils.formatCurrencyMMK(result.totalMedicineCost()));

        model.put("grandTotalMy", MyanmarNumberUtils.formatCurrencyMMK(result.grandTotal()));

        return model;
    }
}
