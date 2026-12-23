// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/profit/BatchProfitServiceImpl.java
//
//   NOTE: the package is service.profit, NOT service.report. My earlier patch
//   note guessed the latter; this file's own package declaration is the truth.
//
// CHANGES IN THIS REVISION:
//   P1  addOfflineSale now takes a PESSIMISTIC WRITE lock on the batch row
//       before reading sellableCount. The farm gate validated against an
//       unlocked snapshot and then inserted, so two gate sales -- or one gate
//       sale racing an online order -- could both pass the same check.
//   P2  deleteOfflineSale now refuses on a non-ACTIVE batch. Deleting a sale
//       ADDS birds back to every availability query, and on a COMPLETED batch
//       that produces a permanently contradictory state.
//   P2  LocalDate.now() replaced by the injected Clock, matching
//       BatchAvailabilityService, which this class already delegates its age
//       and availability decisions to.
//
// EVERYTHING ELSE IS UNCHANGED -- the profit analysis, the paged farm summary,
// the locked-summary mapper, manure revenue and both response mappers are
// byte-for-byte as they were.
// ============================================================================
package com.poultry.broiler_farming_system.service.profit;

import com.poultry.broiler_farming_system.dto.estimation.EstimationCalculationResult;
import com.poultry.broiler_farming_system.dto.profit.BatchProfitAnalysisResponse;
import com.poultry.broiler_farming_system.dto.profit.BatchProfitSummaryResponse;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueRequest;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueResponse;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleRequest;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleResponse;
import com.poultry.broiler_farming_system.dto.profit.OnlineSaleResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.BatchExpense;
import com.poultry.broiler_farming_system.entity.BatchManureRevenue;
import com.poultry.broiler_farming_system.entity.EstimationBatchFeedPrice;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.MarketplaceOrder;
import com.poultry.broiler_farming_system.entity.OfflineSale;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.PriceUnit;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.entity.enums.WeightUnit;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchExpenseRepository;
import com.poultry.broiler_farming_system.repository.BatchManureRevenueRepository;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchFeedPriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchMedicinePriceRepository;
import com.poultry.broiler_farming_system.repository.FarmRepository;
import com.poultry.broiler_farming_system.repository.MarketplaceOrderRepository;
import com.poultry.broiler_farming_system.repository.OfflineSaleRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.batch.BatchCompletionService;
import com.poultry.broiler_farming_system.service.batch.LiveStockResolver;
import com.poultry.broiler_farming_system.service.estimation.EstimationCalculationService;
import com.poultry.broiler_farming_system.service.marketplace.BatchAvailabilityService;
import com.poultry.broiler_farming_system.service.marketplace.MarketplacePricing;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BatchProfitServiceImpl implements BatchProfitService {

    private final BatchRepository batchRepository;
    private final FarmRepository farmRepository;
    private final UserRepository userRepository;
    private final OfflineSaleRepository offlineSaleRepository;
    private final BatchManureRevenueRepository manureRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final BatchExpenseRepository batchExpenseRepository;
    private final EstimationBatchFeedPriceRepository feedPriceRepository;
    private final EstimationBatchMedicinePriceRepository medicinePriceRepository;
    private final EstimationCalculationService estimationCalculationService;
    // The one source of truth for "how many birds can this batch still sell",
    // shared with every online route so the farm gate cannot disagree with it.
    private final BatchAvailabilityService batchAvailabilityService;
    // Ends the batch's run when a farm-gate sale takes its last bird.
    private final BatchCompletionService batchCompletionService;
    // The one source of truth for "how many birds are alive right now". Shared
    // with the medicine dosage calculation and the farm live-stock panel, which
    // is the point: this page used to answer that question on its own, from the
    // initial chicken count, and so contradicted every other screen that showed
    // a flock size for the same batch.
    private final LiveStockResolver liveStockResolver;
    // "Today" comes from here, not from a bare LocalDate.now(). This class asks
    // BatchAvailabilityService whether a batch is old enough to sell -- which is
    // a Clock-driven decision -- and then stamped the resulting sale with a
    // system-clock date. Under app.time.override those disagreed, so a sale the
    // age gate had just approved could be dated outside the window that
    // approved it.
    private final Clock clock;

    // ------------------------------------------------------------------
    // Analysis
    // ------------------------------------------------------------------

    // ------------------------------------------------------------------
    // အမြတ် တွက်ချက်နိုင်သည့် အခြေအနေ
    // ------------------------------------------------------------------

    /**
     * Whether a batch has run far enough for a profit figure to mean anything.
     *
     * <p>ALLOWED once the batch has actually started ({@code isStarted}), and
     * for any COMPLETED run. RESTRICTED while it has never started -- which is
     * exactly the window in which it is still waiting on the premium payment
     * or the admin's approval.
     *
     * <p>A batch that started and was then CANCELLED stays eligible on the
     * {@code isStarted} arm: real chicks were bought and real feed was spent,
     * and the farmer is entitled to see what that run cost them. Only a run
     * that never began has nothing to compute.
     */
    private boolean isProfitEligible(Batch batch) {
        return Boolean.TRUE.equals(batch.getIsStarted()) || batch.getStatus() == BatchStatus.COMPLETED;
    }

    /** Myanmar-language reason a batch is not eligible, or null when it is. */
    private String profitBlockedReason(Batch batch) {
        if (isProfitEligible(batch)) {
            return null;
        }
        // The two restricted cases read very differently to a farmer: one is
        // waiting on somebody else, the other is waiting on them.
        return batch.getAdminApprovedAt() == null
                ? "ဤ Batch သည် ငွေပေးချေမှု/အက်ဒမင် အတည်ပြုချက် စောင့်ဆိုင်းဆဲ ဖြစ်သဖြင့် "
                        + "အမြတ် မတွက်ချက်နိုင်သေးပါ။"
                : "ဤ Batch ကို မစတင်ရသေးသဖြင့် အမြတ် မတွက်ချက်နိုင်သေးပါ။ "
                        + "Batch စတင်ပြီးမှ အမြတ် တွက်ချက်နိုင်ပါမည်။";
    }

    @Override
    @Transactional(readOnly = true)
    public BatchProfitAnalysisResponse analyse(Long callerId, Long batchId) {
        Batch batch = requireOwnedBatch(callerId, batchId);

        // 409, not an empty analysis: a batch that never ran has no costs and
        // no revenue, so every figure would be a truthful-looking zero. A
        // farmer reading "အမြတ် ၀ ကျပ်" would take it as break-even rather
        // than as "not applicable yet", which is the whole point of the rule.
        String blocked = profitBlockedReason(batch);
        if (blocked != null) {
            throw new InvalidBatchStateException(blocked);
        }

        List<String> pending = new ArrayList<>();

        // ---- ကုန်ကျစရိတ် -------------------------------------------------
        // Chick/feed/medicine come from the batch's LOCKED estimate, so the
        // costs quoted here are the ones the farmer actually agreed to, not
        // whatever the admin's price table says today.
        BigDecimal chickCost = BigDecimal.ZERO;
        BigDecimal feedCost = BigDecimal.ZERO;
        BigDecimal medicineCost = BigDecimal.ZERO;

        EstimationBatchFeedPrice feedPrice = feedPriceRepository.findByBatchId(batchId).orElse(null);
        // purchasedCount, not "chickCount": this is what the farmer BOUGHT, and
        // naming it plainly is what keeps the next reader from reaching for it
        // when they want the current flock. It stays mortality-free on purpose
        // -- see the note on initialChickenCount in BatchProfitAnalysisResponse.
        int purchasedCount = batch.getInitialChickenCount() != null ? batch.getInitialChickenCount() : 0;

        if (feedPrice == null) {
            pending.add("ခန့်မှန်းချက် မသိမ်းဆည်းရသေးပါ — ကုန်ကျစရိတ် မပြည့်စုံပါ။");
        } else if (purchasedCount <= 0) {
            pending.add("ကြက်ကောင်ရေ မသတ်မှတ်ရသေးပါ။");
        } else {
            // Chicks priced at the batch's own ACTUAL per-chick price, not the
            // live admin config -- this is the "what did this batch really
            // cost" figure, and it has to move when the farmer corrects the
            // chick price against a real invoice, the same way feedCost
            // already does via feedPrice's own actual columns.
            BigDecimal actualPricePerChick = feedPrice.getPricePerChick() != null
                    ? feedPrice.getPricePerChick() : feedPrice.getEstimatedPricePerChick();
            EstimationCalculationResult breakdown = estimationCalculationService.calculateForBatch(
                    purchasedCount, feedPrice, medicinePriceRepository.findByBatchId(batchId),
                    actualPricePerChick);
            chickCost = nz(breakdown.chickCost());
            feedCost = nz(breakdown.totalFeedCost());
            medicineCost = nz(breakdown.totalMedicineCost());
        }

        BigDecimal generalExpense = BigDecimal.ZERO;
        for (BatchExpense expense : batchExpenseRepository.findByBatchIdOrderByExpenseDateDesc(batchId)) {
            generalExpense = generalExpense.add(nz(expense.getAmount()));
        }

        BigDecimal totalCost = chickCost.add(feedCost).add(medicineCost).add(generalExpense);

        // ---- ဝင်ငွေ ------------------------------------------------------
        BigDecimal onlineRevenue = nz(marketplaceOrderRepository.sumAcceptedRevenueByBatchId(batchId));
        BigDecimal offlineRevenue = nz(offlineSaleRepository.sumTotalAmountByBatchId(batchId));
        BigDecimal manureRevenue = manureRepository.findByBatchId(batchId)
                .map(BatchManureRevenue::getRevenue)   // already zero-safe
                .orElse(BigDecimal.ZERO);

        BigDecimal totalRevenue = onlineRevenue.add(offlineRevenue).add(manureRevenue);

        // ---- ကြက်အရေအတွက် ------------------------------------------------
        // tryResolve, not resolve: a batch with neither a daily log nor an
        // initial count must not 500 the whole cost page over a figure that is
        // display-only here (the medicine dosage is the caller that has to fail
        // loudly instead, and it uses resolve). Falling back to purchasedCount
        // reports zero mortality, which is the honest answer when there is no
        // log to say otherwise.
        int liveCount = liveStockResolver.tryResolve(batch)
                .map(LiveStockResolver.LiveStock::count)
                .orElse(purchasedCount);

        // Clamped at zero: a live count ABOVE the purchased figure means the
        // initial count was never recorded, or was edited down after the fact.
        // Report no mortality rather than a negative one.
        int mortalityCount = Math.max(0, purchasedCount - liveCount);

        int soldOnline = marketplaceOrderRepository.sumAcceptedQuantityByBatchId(batchId);
        int soldOffline = offlineSaleRepository.sumQuantityByBatchId(batchId);

        // THE FIX. Birds left to sell = ALIVE minus sold, not PURCHASED minus
        // sold. Counting down from the purchased figure left every dead bird
        // standing in the shed, which was wrong twice over: the ကျန်ရှိ tile
        // overstated the flock by exactly the death count, and -- worse -- a
        // batch that lost even one bird could never reach remaining == 0, so
        // soldOut never flipped, `complete` never flipped, and a run that had
        // been closed for weeks still rendered its profit as ယာယီ (provisional).
        int remaining = Math.max(0, liveCount - soldOnline - soldOffline);

        // Gated on purchasedCount rather than liveCount so a total wipeout
        // (liveCount == 0) still closes the run instead of hanging provisional
        // forever on a flock that no longer exists. The displayed counts still
        // reconcile exactly: purchased - mortality - online - offline = remaining.
        boolean soldOut = purchasedCount > 0 && remaining == 0;

        if (purchasedCount > 0 && !soldOut) {
            pending.add("ကြက် " + remaining + " ကောင် ရောင်းရန် ကျန်ရှိသေးသည်။");
        }

        // ---- အမြတ် -------------------------------------------------------
        BigDecimal netProfit = totalRevenue.subtract(totalCost).setScale(2, RoundingMode.HALF_UP);

        // Null, not zero: with no cost there is no margin to express, and a
        // "0%" would read as break-even rather than as unknown.
        BigDecimal margin = totalCost.signum() == 0
                ? null
                : netProfit.multiply(BigDecimal.valueOf(100))
                        .divide(totalCost, 2, RoundingMode.HALF_UP);

        boolean complete = feedPrice != null && purchasedCount > 0 && soldOut;

        return new BatchProfitAnalysisResponse(
                batch.getId(),
                StringUtils.hasText(batch.getBatchName()) ? batch.getBatchName() : ("ကြက်ခြံ #" + batch.getId()),
                scale(chickCost), scale(feedCost), scale(medicineCost),
                scale(generalExpense), scale(totalCost),
                scale(onlineRevenue), scale(offlineRevenue), scale(manureRevenue), scale(totalRevenue),
                netProfit, margin,
                purchasedCount, mortalityCount, liveCount,
                soldOnline, soldOffline, remaining, soldOut,
                complete, pending, batch.isCostFinalized());
    }

    // ------------------------------------------------------------------
    // စာရင်းချုပ်ရန် (finalize)
    // ------------------------------------------------------------------

    /**
     * One-way switch a farmer flips once they are done correcting prices and
     * recording sales for a batch. Requires the batch to already be
     * profit-eligible -- closing the books on a run that hasn't started yet
     * has nothing to close. Re-finalizing an already-finalized batch is a
     * no-op, not an error, so a retried click can't fail confusingly.
     */
    @Override
    public BatchProfitAnalysisResponse finalizeCost(Long callerId, Long batchId) {
        Batch batch = requireOwnedBatch(callerId, batchId);

        if (!batch.isCostFinalized()) {
            String blocked = profitBlockedReason(batch);
            if (blocked != null) {
                throw new InvalidBatchStateException(blocked);
            }
            batch.setCostFinalized(true);
            batchRepository.save(batch);
        }

        return analyse(callerId, batchId);
    }

    // ------------------------------------------------------------------
    // ကြက်ခြံ တစ်ခုအတွက် Batch အလိုက် အမြတ် (paged)
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public Page<BatchProfitSummaryResponse> listFarmBatchProfits(Long callerId, Long farmId, Pageable pageable) {
        // Authorise the FARM before touching its batches. analyse() below
        // re-checks each batch anyway, but that check happens too late to stop
        // this method from disclosing the total run count of a farm the caller
        // does not own -- Page.totalElements is computed from the count query,
        // not from the rows that survive an ownership filter.
        requireOwnedFarm(callerId, farmId);

        // map(), not a re-implementation: every cost and revenue figure below
        // is whatever analyse() produced, which is exactly what the
        // expense/cost management page renders for the same batch.
        //
        // Ineligible batches are checked FIRST and never reach analyse(),
        // which would throw for them -- one not-yet-started batch anywhere on
        // the page must not take out the whole grid. They are still returned,
        // as a locked row: hiding them would leave a farmer wondering where
        // the batch they just paid for went.
        return batchRepository.findByFarmId(farmId, pageable)
                .map(batch -> isProfitEligible(batch)
                        ? toSummary(batch, analyse(callerId, batch.getId()))
                        : toLockedSummary(batch));
    }

    private BatchProfitSummaryResponse toSummary(Batch batch, BatchProfitAnalysisResponse a) {
        return new BatchProfitSummaryResponse(
                a.batchId(),
                batch.getBatchNumber(),
                a.batchName(),
                batch.getStatus(),
                batch.getIsStarted(),
                a.chickCost(), a.feedCost(), a.medicineCost(),
                a.generalExpense(), a.totalCost(),
                a.totalRevenue(),
                a.netProfit(), a.profitMarginPercent(),
                a.initialChickenCount(), a.mortalityCount(), a.liveChickenCount(),
                a.remainingCount(), a.soldOut(),
                a.complete(), a.pendingNotes(),
                true, null,
                batch.isCostFinalized());
    }

    /**
     * A batch that has not started yet: identity and the reason it is locked,
     * and nulls for every money field.
     *
     * <p>Null rather than ZERO throughout, deliberately. This record's own
     * contract says the figures are non-null, and that holds for every batch
     * the calculation actually ran on -- but a batch it did NOT run on has no
     * figures at all, and zeros here would be indistinguishable from a real
     * break-even result. The frontend keys off {@code profitEligible} and
     * never reads the money fields when it is false.
     */
    private BatchProfitSummaryResponse toLockedSummary(Batch batch) {
        return new BatchProfitSummaryResponse(
                batch.getId(),
                batch.getBatchNumber(),
                StringUtils.hasText(batch.getBatchName()) ? batch.getBatchName() : ("ကြက်ခြံ #" + batch.getId()),
                batch.getStatus(),
                batch.getIsStarted(),
                null, null, null, null, null,
                null,
                null, null,
                // Mortality and live count are null for the same reason the
                // money fields are: a batch that never started has no flock to
                // have lost birds from, and a zero here would read as "nothing
                // has died yet" rather than "not applicable".
                batch.getInitialChickenCount(), null, null, null, false,
                false, List.of(),
                false, profitBlockedReason(batch),
                false);
    }

    // Farm-level twin of requireOwnedBatch below -- same ADMIN bypass, same
    // "not found" vs "not yours" split.
    private Farm requireOwnedFarm(Long callerId, Long farmId) {
        Farm farm = farmRepository.findById(farmId)
                .orElseThrow(() -> new ResourceNotFoundException("Farm " + farmId + " was not found."));
        if (farm.getFarmer().getId().equals(callerId)) {
            return farm;
        }
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        if (caller.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException("Farm " + farmId + " does not belong to you.");
        }
        return farm;
    }

    // ------------------------------------------------------------------
    // ခြံမှ တိုက်ရိုက် ရောင်းချမှု
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public List<OfflineSaleResponse> listOfflineSales(Long callerId, Long batchId) {
        requireOwnedBatch(callerId, batchId);
        return offlineSaleRepository.findByBatchIdOrderBySaleDateDescIdDesc(batchId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OnlineSaleResponse> listOnlineSales(Long callerId, Long batchId) {
        requireOwnedBatch(callerId, batchId);
        return marketplaceOrderRepository.findAcceptedByBatchId(batchId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public OfflineSaleResponse addOfflineSale(Long callerId, Long batchId, OfflineSaleRequest request) {
        // Ownership first -- it is cheap, and rejecting a stranger before
        // making them queue behind a row lock is the right order. Then the
        // LOCKED re-read of the same row.
        //
        // Recording a farm-gate sale is a read-then-write on exactly the shared
        // state every online sell route touches: it validates against
        // sellableCount(batch) below and then inserts a row that changes it.
        // Without the lock, a farmer could sell 100 birds at the gate while an
        // online order for the same 100 was being accepted in another request,
        // and BOTH checks would pass -- the two channels each staying under the
        // cap while together exceeding it, which is the precise failure the
        // shared availability service was introduced to prevent and which it
        // cannot prevent on its own.
        //
        // Lock the batch FIRST, always -- see BatchRepository.findByIdForUpdate
        // for why a consistent batch-then-post ordering is what keeps the
        // marketplace paths deadlock-free.
        requireOwnedBatch(callerId, batchId);
        Batch batch = batchRepository.findByIdForUpdate(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch " + batchId + " was not found."));
        requireNotFinalized(batch);

        if (request == null) {
            throw new IllegalArgumentException("A sale body is required.");
        }
        if (request.quantity() == null || request.quantity() <= 0) {
            throw new IllegalArgumentException("ရောင်းချသည့် အကောင်ရေ is required and must be greater than zero.");
        }
        if (request.unitPrice() == null || request.unitPrice().signum() <= 0) {
            throw new IllegalArgumentException("ဈေးနှုန်း is required and must be greater than zero.");
        }
        if (request.saleDate() != null && request.saleDate().isAfter(LocalDate.now(clock))) {
            throw new IllegalArgumentException("ရောင်းချသည့်ရက် cannot be in the future.");
        }

        // A batch cannot sell more birds than it physically has, and "has" has
        // to mean the same thing here as it does everywhere else a farmer
        // checks their stock -- BatchAvailabilityService.deliverableCount:
        // the mortality-adjusted physical flock minus birds ALREADY SOLD
        // (accepted online orders, checked-out offer orders, prior farm-gate
        // sales). Deliberately NOT sellableCount/availableCount, which also
        // subtracts this farmer's own live sell posts and open offers even
        // though neither has actually sold anything -- that would cap a
        // 1000-bird batch at 500 just because 500 of it sits in an unsold
        // online listing, when every one of those 1000 birds is still
        // physically on the farm and sellable at the gate.
        //
        // Safe because the online side has its OWN final gate: a buyer's
        // order against a stale post is only ever committed once the seller
        // accepts it, and MarketplaceOrderServiceImpl.accept() re-checks
        // fitsInBatch() under the same batch lock at that moment -- so an
        // order nobody can honour after a farm-gate sale fails cleanly there
        // instead of silently double-selling the same bird.
        //
        // This also used to do its own arithmetic -- initialChickenCount
        // minus accepted orders and offline sales -- which was wrong twice
        // over. It counted from the INITIAL flock, so birds lost to
        // mortality were still sellable at the gate; and it ignored every
        // online commitment entirely, so a farmer could list all 100 birds
        // online and then sell the same 100 at the farm gate, with both
        // checks passing. Delegating to BatchAvailabilityService is what
        // makes the farm gate obey the same physical-stock number every
        // other "how many do I actually have" display in the app does.
        // The farm gate obeys the age rule too. Leaving it out here would make
        // the restriction cosmetic: a farmer blocked online could record the
        // same early sale offline, and BatchAvailabilityService would then
        // deduct those birds from the online routes as though the sale were
        // legitimate.
        batchAvailabilityService.requireOldEnoughToSell(batch);

        int available = batchAvailabilityService.deliverableCount(batch);
        if (request.quantity() > available) {
            throw new InvalidRequestStateException(
                    "ကျန်ရှိသည့် ကြက်အရေအတွက် (" + available + ") ထက် ပိုမရောင်းနိုင်ပါ။");
        }

        PriceUnit priceUnit = request.priceUnit() != null ? request.priceUnit() : PriceUnit.PER_VISS;
        WeightUnit weightUnit = request.weightUnit() != null ? request.weightUnit() : WeightUnit.VISS;

        // The farmer's own figure wins when supplied -- a farm-gate deal is
        // often rounded. Otherwise price it exactly like an online order.
        BigDecimal total = request.totalAmount() != null && request.totalAmount().signum() > 0
                ? request.totalAmount().setScale(2, RoundingMode.HALF_UP)
                : MarketplacePricing.computeTotal(request.unitPrice(), priceUnit,
                        request.averageWeight(), weightUnit, request.quantity());

        OfflineSale sale = new OfflineSale();
        sale.setBatch(batch);
        sale.setBuyerName(trimToNull(request.buyerName()));
        sale.setBuyerPhone(trimToNull(request.buyerPhone()));
        sale.setQuantity(request.quantity());
        sale.setAverageWeight(request.averageWeight());
        sale.setWeightUnit(weightUnit);
        sale.setUnitPrice(request.unitPrice());
        sale.setPriceUnit(priceUnit);
        sale.setTotalAmount(total);
        sale.setSaleDate(request.saleDate() != null ? request.saleDate() : LocalDate.now(clock));
        sale.setNote(trimToNull(request.note()));

        OfflineSale saved = offlineSaleRepository.save(sale);

        // A farm-gate sale can empty the batch just as an online order can, and
        // when it does the birds are physically gone. Any sell post or open
        // offer still up is now advertising stock that walked off the farm, so
        // it comes down here too -- this is the half of the rule that was
        // missing entirely, since the offline path never touched the
        // marketplace at all.
        batchAvailabilityService.closeListingsIfSoldOut(batch);
        // A farm-gate sale ends the run exactly as an online one does. Without
        // this the offline path was the hole in the rule: a farmer who sold the
        // whole flock at the gate on day 43 stayed ACTIVE to day 50 and kept
        // getting medicine prompts and the 18:00 missing-log SMS on an empty
        // shed. Same ordering rule as the online path -- after the save, after
        // the listings come down.
        batchCompletionService.completeIfSoldOut(batch);

        return toResponse(saved);
    }

    /**
     * Deletes a farm-gate sale the farmer recorded in error.
     *
     * <h2>Why a completed batch refuses</h2>
     *
     * <p>Deleting a sale ADDS birds back to every availability query -- the
     * offline sum shrinks, so {@code sellableCount} and {@code deliverableCount}
     * both rise. On an ACTIVE batch that is correct and harmless: the birds
     * genuinely are still there, and the batch is still open to sell them.
     *
     * <p>On a COMPLETED batch it produces a state with no way out.
     * {@link BatchCompletionService} is explicit that completion is one-way --
     * it has already cancelled the Quartz alarms and may have demoted the
     * farmer PAID -> FREE -- so the batch stays closed while its bird count
     * climbs back up. Availability and status then contradict each other
     * permanently, and the farm cannot start its next run either, because that
     * requires the previous batch to be finished, which it still is.
     *
     * <p>Refusing is the recoverable direction. The farmer keeps a sale row
     * they believe is wrong, which an admin can correct with full context;
     * the alternative is a corrupted batch nobody can repair through the app.
     */
    @Override
    public void deleteOfflineSale(Long callerId, Long saleId) {
        OfflineSale sale = offlineSaleRepository.findById(saleId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale " + saleId + " was not found."));
        Batch batch = requireOwnedBatch(callerId, sale.getBatch().getId());
        requireNotFinalized(batch);

        if (batch.getStatus() != BatchStatus.ACTIVE) {
            throw new InvalidRequestStateException(
                    "'" + batchAvailabilityService.displayLabelOf(batch) + "' ၏ မွေးမြူမှုကာလ ပြီးဆုံးသွားပါပြီ။ "
                            + "ရောင်းချမှု မှတ်တမ်းကို ဖျက်၍ မရတော့ပါ။ အက်ဒမင်ထံ ဆက်သွယ်ပါ။");
        }

        offlineSaleRepository.delete(sale);
    }

    // ------------------------------------------------------------------
    // ကြက်ချေး ရောင်းရငွေ
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public ManureRevenueResponse getManureRevenue(Long callerId, Long batchId) {
        requireOwnedBatch(callerId, batchId);
        return manureRepository.findByBatchId(batchId)
                .map(this::toResponse)
                // Nothing saved yet: nulls for the inputs (so the form renders
                // blank, not "0"), zero for the revenue.
                .orElse(new ManureRevenueResponse(null, null, BigDecimal.ZERO, null));
    }

    @Override
    public ManureRevenueResponse saveManureRevenue(Long callerId, Long batchId, ManureRevenueRequest request) {
        Batch batch = requireOwnedBatch(callerId, batchId);
        requireNotFinalized(batch);
        if (request == null) {
            throw new IllegalArgumentException("A manure body is required.");
        }
        // Blank is allowed -- that is the whole point of these being nullable.
        // Only a value that is present and nonsensical is rejected.
        if (request.bagCount() != null && request.bagCount() < 0) {
            throw new IllegalArgumentException("ကြက်ချေးအိတ် အရေအတွက် cannot be negative.");
        }
        if (request.pricePerBag() != null && request.pricePerBag().signum() < 0) {
            throw new IllegalArgumentException("တစ်အိတ်ဈေး cannot be negative.");
        }

        BatchManureRevenue row = manureRepository.findByBatchId(batchId)
                .orElseGet(() -> {
                    BatchManureRevenue created = new BatchManureRevenue();
                    created.setBatch(batch);
                    return created;
                });

        row.setBagCount(request.bagCount());
        row.setPricePerBag(request.pricePerBag());
        row.setNote(trimToNull(request.note()));

        return toResponse(manureRepository.save(row));
    }

    // ------------------------------------------------------------------

    /** Null-to-zero. The single reason none of the arithmetic above needs a guard. */
    private BigDecimal nz(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal scale(BigDecimal value) {
        return nz(value).setScale(2, RoundingMode.HALF_UP);
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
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

    /** Refuses any write on a batch whose cost accounting is already closed. */
    private void requireNotFinalized(Batch batch) {
        if (batch.isCostFinalized()) {
            throw new InvalidBatchStateException(
                    "ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးဖြစ်သဖြင့် ပြင်ဆင်၍ မရတော့ပါ။");
        }
    }

    private OfflineSaleResponse toResponse(OfflineSale sale) {
        return new OfflineSaleResponse(
                sale.getId(),
                sale.getBatch().getId(),
                sale.getBuyerName(),
                sale.getBuyerPhone(),
                sale.getQuantity(),
                sale.getAverageWeight(),
                sale.getWeightUnit(),
                sale.getUnitPrice(),
                sale.getPriceUnit(),
                sale.getTotalAmount(),
                sale.getSaleDate(),
                sale.getNote());
    }

    private OnlineSaleResponse toResponse(MarketplaceOrder order) {
        return new OnlineSaleResponse(
                order.getId(),
                order.getBuyerName(),
                order.getQuantity(),
                order.getAverageWeight(),
                order.getWeightUnit(),
                order.getUnitPrice(),
                order.getPriceUnit(),
                order.getTotalAmount(),
                order.getRespondedAt());
    }

    private ManureRevenueResponse toResponse(BatchManureRevenue row) {
        return new ManureRevenueResponse(
                row.getBagCount(),
                row.getPricePerBag(),
                row.getRevenue().setScale(2, RoundingMode.HALF_UP),
                row.getNote());
    }
}
