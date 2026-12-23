package com.poultry.broiler_farming_system.dto.payment;

// Raw textarea paste, one tier per line: "minChickens-maxChickens=fee".
// See PremiumFeeTierServiceImpl.bulkImport -- this REPLACES the entire
// tier table in one transaction (not an append), matching the paste-a-
// whole-table UX on the admin Payment Rules page.
public record BulkImportPremiumFeeTiersRequest(String rawText) {
}
