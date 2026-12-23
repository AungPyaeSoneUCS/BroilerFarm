package com.poultry.broiler_farming_system.entity.enums;

// Status of a farmer's offer/proposal against a buyer's demand post
// (BuyRequestOffer). Starts PENDING; the buyer may ACCEPT it, which RESERVES
// it (creates a MarketplaceOrder, still PENDING) -- the request is not
// FULFILLED yet at this point, see BuyRequestOfferServiceImpl.acceptOffer's
// javadoc. Partial fulfillment means MORE THAN ONE offer can be ACCEPTED at
// once on the same request, as long as what they collectively ask for still
// fits under the request's target quantity (acceptOffer() enforces this with
// a capacity check, not an existence check). Rival offers are only
// auto-DECLINED once the request's CUMULATIVE confirmed quantity reaches its
// target -- that cascade runs from MarketplaceOrderServiceImpl.accept()
// (which also flips the request FULFILLED at that point) or from any other
// route that completes the request (e.g. BuyRequestServiceImpl.markFulfilled).
// A buyer may also DECLINE an offer individually, and a farmer may WITHDRAW
// their own still-PENDING offer.
public enum OfferStatus {
    PENDING,
    ACCEPTED,
    DECLINED,
    WITHDRAWN
}
