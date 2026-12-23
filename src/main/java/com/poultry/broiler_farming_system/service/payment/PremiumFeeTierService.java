package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.BulkImportPremiumFeeTiersRequest;
import com.poultry.broiler_farming_system.dto.payment.PremiumFeeTierResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPremiumFeeTierRequest;

import java.math.BigDecimal;
import java.util.List;

public interface PremiumFeeTierService {

    List<PremiumFeeTierResponse> listAll();

    PremiumFeeTierResponse create(UpsertPremiumFeeTierRequest request);

    PremiumFeeTierResponse update(Long tierId, UpsertPremiumFeeTierRequest request);

    void delete(Long tierId);

    // Replaces the entire tier table with what's parsed from rawText -- see
    // the DTO's own Javadoc for why this is a replace, not an append.
    List<PremiumFeeTierResponse> bulkImport(BulkImportPremiumFeeTiersRequest request);

    // Used by PaymentTransactionServiceImpl when calculating the Premium
    // fee for a new submission. Null if no tier covers this chicken count
    // (including "no tiers configured yet at all") -- same "admin hasn't
    // set this fee yet" convention the rest of the payment fee lookups use,
    // so the submission itself is never blocked on this.
    BigDecimal findFeeForChickenCount(Integer chickenCount);
}
