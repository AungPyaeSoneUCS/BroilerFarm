package com.poultry.broiler_farming_system.dto.marketplace;

// Optional reason the seller gives when rejecting an order; echoed verbatim
// into the buyer's rejection notification, same as RejectPostRequest.
public record RejectOrderRequest(String reason) {
}
