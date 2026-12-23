package com.poultry.broiler_farming_system.dto.marketplace;

// reason is optional but strongly recommended -- shown back to the
// creator so they understand why their post was rejected.
public record RejectPostRequest(String reason) {
}
