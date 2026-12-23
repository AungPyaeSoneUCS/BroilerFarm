package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.BatchEstimationResponse;
import com.poultry.broiler_farming_system.dto.estimation.BatchMedicinePriceItem;
import com.poultry.broiler_farming_system.dto.estimation.BatchMedicinePriceResponse;
import com.poultry.broiler_farming_system.dto.estimation.SaveBatchEstimationRequest;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.EstimationBaseConfig;
import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import com.poultry.broiler_farming_system.entity.EstimationBatchMedicinePrice;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.EstimationBaseConfigRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchFeedPriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchMedicinePriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class BatchEstimationPriceServiceImpl implements BatchEstimationPriceService {

    private static final Logger log = LoggerFactory.getLogger(BatchEstimationPriceServiceImpl.class);

    private static final Long BASE_CONFIG_ID = 1L;

    // ASSUMPTION: BatchRepository already exists at
    // com.poultry.broiler_farming_system.repository.BatchRepository
    private final BatchRepository batchRepository;
    private final EstimationBaseConfigRepository baseConfigRepository;
    private final EstimationMedicineConfigRepository medicineConfigRepository;
    private final EstimationBatchFeedPriceRepository feedPriceRepository;
    private final EstimationBatchMedicinePriceRepository medicinePriceRepository;

    @Override
    @Transactional(readOnly = true)
    public BatchEstimationResponse getEstimation(Long batchId, Long farmerId) {
        Batch batch = getOwnedBatchOrThrow(batchId, farmerId);

        return feedPriceRepository.findByBatchId(batch.getId())
                .map(feedPrice -> new BatchEstimationResponse(
                        true,
                        // The FROZEN price, deliberately -- not
                        // base.getPricePerChick(). Reading the live config here
                        // would make a locked batch's unit price drift every
                        // time an admin re-prices day-old chicks, and disagree
                        // with the voucher, which prints the frozen figure.
                        // Null for rows locked before this column existed; the
                        // client falls back to the live price for those.
                        feedPrice.getEstimatedPricePerChick(),
                        // The ACTUAL price, editable on the cost page. Falls
                        // back to the frozen estimate for a batch locked before
                        // price_per_chick existed, so the input starts
                        // populated rather than blank.
                        firstNonNull(feedPrice.getPricePerChick(), feedPrice.getEstimatedPricePerChick()),
                        feedPrice.getChickFeedPricePerBag(),
                        feedPrice.getGrowerFeedPricePerBag(),
                        feedPrice.getFinisherFeedPricePerBag(),
                        feedPrice.getEstimatedChickFeedPricePerBag(),
                        feedPrice.getEstimatedGrowerFeedPricePerBag(),
                        feedPrice.getEstimatedFinisherFeedPricePerBag(),
                        toMedicineResponses(batch.getId())))
                // Not locked: no frozen prices of any kind exist yet, so every
                // price field is null and the client prices the batch off the
                // live admin config.
                .orElseGet(() -> new BatchEstimationResponse(
                        false, null, null, null, null, null, null, null, null, List.of()));
    }

    @Override
    public BatchEstimationResponse lockEstimation(Long batchId, Long farmerId) {
        Batch batch = getOwnedBatchOrThrow(batchId, farmerId);

        if (feedPriceRepository.existsByBatchId(batch.getId())) {
            throw new IllegalStateException(
                    "An estimation has already been saved for this batch.");
        }

        createSnapshotRows(batch);
        return getEstimation(batchId, farmerId);
    }

    @Override
    public void snapshotPriceConfigForBatch(Batch batch) {
        // Idempotent -- see this method's interface javadoc for the two
        // callers this guards: a retried startBatch(), and a batch a farmer
        // already manually locked before auto-snapshotting existed.
        if (feedPriceRepository.existsByBatchId(batch.getId())) {
            return;
        }
        createSnapshotRows(batch);
    }

    @Override
    public void backfillPriceSnapshotsForActiveBatches() {
        List<Batch> activeBatches = batchRepository.findByStatusAndIsStartedTrue(BatchStatus.ACTIVE);
        int backfilled = 0;
        for (Batch batch : activeBatches) {
            try {
                if (!feedPriceRepository.existsByBatchId(batch.getId())) {
                    createSnapshotRows(batch);
                    backfilled++;
                }
            } catch (RuntimeException ex) {
                // One batch's failure (e.g. no base config row yet) must not
                // stop every other already-running batch from being
                // protected from live-config drift.
                log.error("Could not backfill estimation-price snapshot for batch {}: {}",
                        batch.getId(), ex.getMessage());
            }
        }
        log.info("Estimation-price snapshot backfill: {} of {} active batch(es) processed.",
                backfilled, activeBatches.size());
    }

    /**
     * The actual copy: admin's current feed/chick/medicine prices into new
     * EstimationBatchFeedPrice / EstimationBatchMedicinePrice rows for one
     * batch. Callers are responsible for the existsByBatchId guard --
     * {@link #lockEstimation} turns a hit into a rejection (a farmer trying
     * to lock twice), while {@link #snapshotPriceConfigForBatch} and
     * {@link #backfillPriceSnapshotsForActiveBatches} treat it as "nothing to
     * do here".
     *
     * <p>Actual and estimate start life identical -- they diverge only when
     * the farmer adjusts the actuals on the cost page. The estimate half is
     * never written again after this moment.
     */
    private void createSnapshotRows(Batch batch) {
        EstimationBaseConfig base = baseConfigRepository.findById(BASE_CONFIG_ID)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Base pricing config has not been set up by an admin yet."));

        EstimationBatchFeedPrice feedPrice = EstimationBatchFeedPrice.builder()
                .batch(batch)
                .chickFeedPricePerBag(base.getChickFeedPricePerBag())
                .growerFeedPricePerBag(base.getGrowerFeedPricePerBag())
                .finisherFeedPricePerBag(base.getBroilerLayerFeedPricePerBag())
                .pricePerChick(base.getPricePerChick())
                .estimatedChickFeedPricePerBag(base.getChickFeedPricePerBag())
                .estimatedGrowerFeedPricePerBag(base.getGrowerFeedPricePerBag())
                .estimatedFinisherFeedPricePerBag(base.getBroilerLayerFeedPricePerBag())
                .estimatedPricePerChick(base.getPricePerChick())
                .build();
        feedPriceRepository.save(feedPrice);

        List<EstimationMedicineConfig> allMedicines = medicineConfigRepository.findAll();
        for (EstimationMedicineConfig medicine : allMedicines) {
            EstimationBatchMedicinePrice priceRow = EstimationBatchMedicinePrice.builder()
                    .batch(batch)
                    .medicineConfig(medicine)
                    .retailPricePerBottle(medicine.getPricePerUnit())
                    .estimatedPricePerBottle(medicine.getPricePerUnit())
                    .build();
            medicinePriceRepository.save(priceRow);
        }
    }

    /**
     * Adjusts the prices already locked against a batch -- the feed bag prices
     * and the per-bottle medicine prices the farmer actually paid.
     *
     * <p>This is deliberately an update of an existing estimate, never a
     * creation: it requires the batch to already be locked. That keeps the
     * "one estimate per batch" rule intact (see {@link #lockEstimation}) while
     * still letting the farmer correct the numbers as real invoices come in,
     * which is the entire point of the actual-cost page.
     *
     * <p>Medicine rows are matched by config id and updated in place; ids not
     * already locked against this batch are ignored rather than inserted, so a
     * client cannot widen the batch's medicine set after the fact.
     */
    @Override
    public BatchEstimationResponse updateEstimation(Long batchId, Long farmerId,
                                                    SaveBatchEstimationRequest request) {
        Batch batch = getOwnedBatchOrThrow(batchId, farmerId);
        if (batch.isCostFinalized()) {
            throw new InvalidBatchStateException(
                    "ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးဖြစ်သဖြင့် ပြင်ဆင်၍ မရတော့ပါ။");
        }
        if (request == null) {
            throw new IllegalArgumentException("An estimation body is required.");
        }

        EstimationBatchFeedPrice feedPrice = feedPriceRepository.findByBatchId(batch.getId())
                .orElseThrow(() -> new InvalidBatchStateException(
                        "This batch has no saved estimate yet, so there is nothing to adjust."));

        requirePositive(request.pricePerChick(), "price per chick");
        requirePositive(request.chickFeedPricePerBag(), "chick feed price per bag");
        requirePositive(request.growerFeedPricePerBag(), "grower feed price per bag");
        requirePositive(request.finisherFeedPricePerBag(), "finisher feed price per bag");

        // Back-fill the frozen estimate from the values about to be replaced,
        // for rows locked before those columns existed. Done BEFORE the
        // overwrite, and only when empty, so the original figures are captured
        // rather than lost -- once set, the estimate half is immutable.
        if (feedPrice.getEstimatedChickFeedPricePerBag() == null) {
            feedPrice.setEstimatedChickFeedPricePerBag(feedPrice.getChickFeedPricePerBag());
        }
        if (feedPrice.getEstimatedGrowerFeedPricePerBag() == null) {
            feedPrice.setEstimatedGrowerFeedPricePerBag(feedPrice.getGrowerFeedPricePerBag());
        }
        if (feedPrice.getEstimatedFinisherFeedPricePerBag() == null) {
            feedPrice.setEstimatedFinisherFeedPricePerBag(feedPrice.getFinisherFeedPricePerBag());
        }
        if (feedPrice.getEstimatedPricePerChick() == null) {
            // Prefer the batch's own actual price (set at snapshot time) over
            // the live admin config -- it is closer to what this batch was
            // actually locked at than whatever the admin has since changed.
            BigDecimal fallback = feedPrice.getPricePerChick() != null
                    ? feedPrice.getPricePerChick()
                    : baseConfigRepository.findById(BASE_CONFIG_ID)
                            .map(EstimationBaseConfig::getPricePerChick).orElse(null);
            feedPrice.setEstimatedPricePerChick(fallback);
        }

        feedPrice.setPricePerChick(request.pricePerChick());
        feedPrice.setChickFeedPricePerBag(request.chickFeedPricePerBag());
        feedPrice.setGrowerFeedPricePerBag(request.growerFeedPricePerBag());
        feedPrice.setFinisherFeedPricePerBag(request.finisherFeedPricePerBag());
        feedPriceRepository.save(feedPrice);

        if (request.medicinePrices() != null && !request.medicinePrices().isEmpty()) {
            Map<Long, EstimationBatchMedicinePrice> locked = medicinePriceRepository
                    .findByBatchId(batch.getId()).stream()
                    .collect(Collectors.toMap(p -> p.getMedicineConfig().getId(), p -> p));

            for (BatchMedicinePriceItem item : request.medicinePrices()) {
                if (item == null || item.medicineConfigId() == null) continue;
                EstimationBatchMedicinePrice row = locked.get(item.medicineConfigId());
                if (row == null) continue; // not part of this batch's estimate
                requirePositive(item.retailPricePerBottle(), "medicine price per bottle");
                // Same back-fill-before-overwrite rule as the feed prices.
                if (row.getEstimatedPricePerBottle() == null) {
                    row.setEstimatedPricePerBottle(row.getRetailPricePerBottle());
                }
                row.setRetailPricePerBottle(item.retailPricePerBottle());
                medicinePriceRepository.save(row);
            }
        }

        return getEstimation(batchId, farmerId);
    }

    // ------------------------------------------------------------------

    private void requirePositive(BigDecimal value, String label) {
        if (value == null || value.signum() <= 0) {
            throw new IllegalArgumentException(label + " is required and must be greater than zero.");
        }
    }

    private Batch getOwnedBatchOrThrow(Long batchId, Long farmerId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + batchId));

        // NOTE: adjust this line to match your real Batch entity. The batches
        // table has a `farmer_id` FK column, which in JPA is typically mapped
        // as a @ManyToOne field (e.g. `private User farmer;`) rather than a
        // raw Long. If your Batch instead exposes a plain farmerId field,
        // replace the line below with: if (!batch.getFarmerId().equals(farmerId))
        if (!batch.getFarmer().getId().equals(farmerId)) {
            throw new AccessDeniedException("This batch does not belong to the current user.");
        }
        return batch;
    }

    private List<BatchMedicinePriceResponse> toMedicineResponses(Long batchId) {
        return medicinePriceRepository.findByBatchId(batchId).stream()
                .map(p -> new BatchMedicinePriceResponse(
                        p.getMedicineConfig().getId(),
                        p.getMedicineConfig().getMedicineName(),
                        p.getRetailPricePerBottle(),
                        p.getEstimatedPricePerBottle(),
                        p.getUpdatedAt()))
                .toList();
    }

    private BigDecimal firstNonNull(BigDecimal preferred, BigDecimal fallback) {
        return preferred != null ? preferred : fallback;
    }
}
