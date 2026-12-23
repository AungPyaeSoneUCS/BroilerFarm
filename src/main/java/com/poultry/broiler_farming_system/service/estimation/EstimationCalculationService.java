package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.EstimationCalculationResult;
import com.poultry.broiler_farming_system.entity.EstimationBaseConfig;
import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import com.poultry.broiler_farming_system.entity.EstimationBatchMedicinePrice;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.EstimationBaseConfigRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EstimationCalculationService {

    private static final Long BASE_CONFIG_ID = 1L;
    private static final int SCALE = 4;

    private final EstimationBaseConfigRepository baseConfigRepository;
    private final EstimationMedicineConfigRepository medicineConfigRepository;

    public EstimationCalculationResult calculate(int chickCount) {
        if (chickCount <= 0) {
            throw new IllegalArgumentException("chickCount must be greater than zero.");
        }

        EstimationBaseConfig base = baseConfigRepository.findById(BASE_CONFIG_ID)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Base pricing config has not been set up by an admin yet."));

        BigDecimal chickCountBd = BigDecimal.valueOf(chickCount);

        BigDecimal pricePerChick = nvl(base.getPricePerChick());
        BigDecimal chickCost = pricePerChick.multiply(chickCountBd);

        List<EstimationCalculationResult.FeedLineItem> feedLineItems = new ArrayList<>();
        feedLineItems.add(feedLine("CHICK_FEED", chickCountBd,
                base.getChickFeedBagsPer1000(), base.getChickFeedPricePerBag()));
        feedLineItems.add(feedLine("GROWER_FEED", chickCountBd,
                base.getGrowerFeedBagsPer1000(), base.getGrowerFeedPricePerBag()));
        feedLineItems.add(feedLine("BROILER_LAYER_FEED", chickCountBd,
                base.getBroilerLayerFeedBagsPer1000(), base.getBroilerLayerFeedPricePerBag()));

        BigDecimal totalFeedCost = feedLineItems.stream()
                .map(EstimationCalculationResult.FeedLineItem::lineCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Long benchmarkBatchSize = base.getBenchmarkBatchSize();
        List<EstimationMedicineConfig> medicines = medicineConfigRepository.findAllByOrderByMedicineNameAsc();
        List<EstimationCalculationResult.MedicineLineItem> medicineLineItems = new ArrayList<>();

        for (EstimationMedicineConfig med : medicines) {
            medicineLineItems.add(medicineLine(med, chickCountBd, benchmarkBatchSize, med.getPricePerUnit()));
        }

        BigDecimal totalMedicineCost = medicineLineItems.stream()
                .map(EstimationCalculationResult.MedicineLineItem::lineCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal grandTotal = chickCost.add(totalFeedCost).add(totalMedicineCost)
                .setScale(2, RoundingMode.HALF_UP);

        return new EstimationCalculationResult(
                chickCount,
                pricePerChick.setScale(2, RoundingMode.HALF_UP),
                chickCost.setScale(2, RoundingMode.HALF_UP),
                feedLineItems,
                totalFeedCost.setScale(2, RoundingMode.HALF_UP),
                medicineLineItems,
                totalMedicineCost.setScale(2, RoundingMode.HALF_UP),
                grandTotal
        );
    }

    /**
     * Same math as calculate(), but using the LOCKED per-batch prices
     * (EstimationBatchFeedPrice / EstimationBatchMedicinePrice) instead of
     * whatever is currently in estimation_base_config /
     * estimation_medicine_config. Bag/bottle RATIOS still come from the
     * current base config (those are never locked) -- only the PRICES are
     * frozen.
     *
     * <p><b>Chicks are priced off the LIVE base config in this overload.</b>
     * That is not an oversight and must not be "fixed" here: CostVarianceService
     * calls this method twice, once with synthesised estimate-priced entities
     * and once with the real ones, and relies on the actual-side call returning
     * the current per-chick price so the chick variance line has something to
     * compare against. Callers that want the frozen price -- the voucher, which
     * must print what the farmer agreed to -- use the four-argument overload
     * below instead.
     */
    public EstimationCalculationResult calculateForBatch(
            int chickCount,
            EstimationBatchFeedPrice feedPrice,
            List<EstimationBatchMedicinePrice> medicinePrices) {

        return calculateForBatch(chickCount, feedPrice, medicinePrices, null);
    }

    /**
     * As above, but prices chicks at {@code pricePerChickOverride} when that is
     * non-null.
     *
     * <p>Intended for EstimationBatchFeedPrice.estimatedPricePerChick, the
     * per-chick price frozen at lock time. The live price lives in
     * estimation_base_config and an admin can change it at any moment; a
     * voucher reprinted after such a change must still show the figures the
     * farmer locked in, or the document silently contradicts itself between one
     * printing and the next.
     *
     * <p>Null is the documented "no frozen price recorded" case -- rows locked
     * before the column existed -- and falls back to the live price, which
     * reproduces the old behaviour exactly rather than inventing a zero.
     *
     * <p>Because the override feeds chickCost, which feeds grandTotal, the
     * whole document stays internally consistent: the printed unit price times
     * the printed bird count equals the printed chick subtotal, and that
     * subtotal is the one inside the grand total.
     */
    public EstimationCalculationResult calculateForBatch(
            int chickCount,
            EstimationBatchFeedPrice feedPrice,
            List<EstimationBatchMedicinePrice> medicinePrices,
            BigDecimal pricePerChickOverride) {

        if (chickCount <= 0) {
            throw new IllegalArgumentException("chickCount must be greater than zero.");
        }
        EstimationBaseConfig base = baseConfigRepository.findById(BASE_CONFIG_ID)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Base pricing config has not been set up by an admin yet."));

        BigDecimal chickCountBd = BigDecimal.valueOf(chickCount);
        BigDecimal pricePerChick = pricePerChickOverride != null
                ? pricePerChickOverride
                : nvl(base.getPricePerChick());
        BigDecimal chickCost = pricePerChick.multiply(chickCountBd);

        List<EstimationCalculationResult.FeedLineItem> feedLineItems = List.of(
                feedLine("CHICK_FEED", chickCountBd, base.getChickFeedBagsPer1000(), feedPrice.getChickFeedPricePerBag()),
                feedLine("GROWER_FEED", chickCountBd, base.getGrowerFeedBagsPer1000(), feedPrice.getGrowerFeedPricePerBag()),
                feedLine("BROILER_LAYER_FEED", chickCountBd, base.getBroilerLayerFeedBagsPer1000(), feedPrice.getFinisherFeedPricePerBag())
        );
        BigDecimal totalFeedCost = feedLineItems.stream()
                .map(EstimationCalculationResult.FeedLineItem::lineCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Long benchmarkBatchSize = base.getBenchmarkBatchSize();
        List<EstimationCalculationResult.MedicineLineItem> medicineLineItems = medicinePrices.stream()
                .map(mp -> medicineLine(mp.getMedicineConfig(), chickCountBd, benchmarkBatchSize, mp.getRetailPricePerBottle()))
                .toList();
        BigDecimal totalMedicineCost = medicineLineItems.stream()
                .map(EstimationCalculationResult.MedicineLineItem::lineCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal grandTotal = chickCost.add(totalFeedCost).add(totalMedicineCost)
                .setScale(2, RoundingMode.HALF_UP);

        return new EstimationCalculationResult(
                chickCount,
                pricePerChick.setScale(2, RoundingMode.HALF_UP),
                chickCost.setScale(2, RoundingMode.HALF_UP),
                feedLineItems, totalFeedCost.setScale(2, RoundingMode.HALF_UP),
                medicineLineItems, totalMedicineCost.setScale(2, RoundingMode.HALF_UP),
                grandTotal);
    }

    private EstimationCalculationResult.FeedLineItem feedLine(
            String feedType, BigDecimal chickCount, BigDecimal bagsPer1000, BigDecimal pricePerBag) {

        BigDecimal bagsNeeded = nvl(bagsPer1000)
                .multiply(chickCount)
                .divide(BigDecimal.valueOf(1000), SCALE, RoundingMode.CEILING);

        BigDecimal lineCost = bagsNeeded.multiply(nvl(pricePerBag));

        return new EstimationCalculationResult.FeedLineItem(
                feedType, bagsNeeded, nvl(pricePerBag), lineCost);
    }

    private EstimationCalculationResult.MedicineLineItem medicineLine(
            EstimationMedicineConfig med, BigDecimal chickCount, Long benchmarkBatchSize, BigDecimal overridePrice) {

        BigDecimal bottlesNeeded = BigDecimal.ZERO;

        boolean hasVolumeData = med.getAdminBaselineVolume() != null
                && med.getVolumePerBottle() != null
                && med.getVolumePerBottle().compareTo(BigDecimal.ZERO) > 0
                && benchmarkBatchSize != null
                && benchmarkBatchSize > 0;

        if (hasVolumeData) {
            BigDecimal volumeNeeded = med.getAdminBaselineVolume()
                    .multiply(chickCount)
                    .divide(BigDecimal.valueOf(benchmarkBatchSize), SCALE, RoundingMode.HALF_UP);

            bottlesNeeded = volumeNeeded
                    .divide(med.getVolumePerBottle(), 0, RoundingMode.CEILING);
        }

        BigDecimal price = nvl(overridePrice);
        BigDecimal lineCost = bottlesNeeded.multiply(price);

        return new EstimationCalculationResult.MedicineLineItem(
                med.getId(), med.getMedicineName(), bottlesNeeded, price, lineCost);
    }

    private BigDecimal nvl(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
