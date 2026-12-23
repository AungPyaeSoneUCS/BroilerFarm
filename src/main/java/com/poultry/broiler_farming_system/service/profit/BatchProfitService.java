package com.poultry.broiler_farming_system.service.profit;

import com.poultry.broiler_farming_system.dto.profit.BatchProfitAnalysisResponse;
import com.poultry.broiler_farming_system.dto.profit.BatchProfitSummaryResponse;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueRequest;
import com.poultry.broiler_farming_system.dto.profit.ManureRevenueResponse;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleRequest;
import com.poultry.broiler_farming_system.dto.profit.OfflineSaleResponse;
import com.poultry.broiler_farming_system.dto.profit.OnlineSaleResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

/**
 * Revenue tracking and the profit line for one batch.
 *
 * <p>Revenue comes from three places, all optional and all null-safe: orders
 * taken through the marketplace, ခြံမှ တိုက်ရိုက် ရောင်းချမှု the farmer types
 * in, and ကြက်ချေး ရောင်းရငွေ. A batch with none of them yields zeros, not
 * nulls and not errors.
 *
 * <p>Every method verifies the caller owns the batch.
 */
public interface BatchProfitService {

    /** ကုန်ကျစရိတ်၊ ဝင်ငွေနှင့် အမြတ် -- the full analysis. */
    BatchProfitAnalysisResponse analyse(Long callerId, Long batchId);

    /**
     * One page of a farm's batch runs, each with its own profit line -- what
     * the inventory page's batch grid renders after a farm is picked.
     *
     * <p>Each entry is {@link #analyse} projected down to card size, so the
     * cost figures are identical to the ones the expense/cost management page
     * shows for that batch. This method contains no cost arithmetic of its
     * own; it only pages and projects.
     *
     * <p>Cost per call scales with the page size, not with how many runs the
     * farm has: only the batches on the requested page are analysed. callerId
     * must own the farm (ADMIN bypasses, same rule as everywhere else).
     */
    Page<BatchProfitSummaryResponse> listFarmBatchProfits(Long callerId, Long farmId, Pageable pageable);

    List<OfflineSaleResponse> listOfflineSales(Long callerId, Long batchId);

    /** The ACCEPTED marketplace orders behind this batch's online-sales figure. */
    List<OnlineSaleResponse> listOnlineSales(Long callerId, Long batchId);

    OfflineSaleResponse addOfflineSale(Long callerId, Long batchId, OfflineSaleRequest request);

    void deleteOfflineSale(Long callerId, Long saleId);

    ManureRevenueResponse getManureRevenue(Long callerId, Long batchId);

    /** Upserts the batch's single manure row; either field may be null. */
    ManureRevenueResponse saveManureRevenue(Long callerId, Long batchId, ManureRevenueRequest request);

    /**
     * "စာရင်းချုပ်ရန်" -- one-way. Marks the batch's cost accounting closed
     * and returns the fresh analysis (now carrying {@code costFinalized=true}).
     * Every price/expense/manure/offline-sale write on this batch is refused
     * from this point on. A no-op, not an error, if already finalized.
     */
    BatchProfitAnalysisResponse finalizeCost(Long callerId, Long batchId);
}
