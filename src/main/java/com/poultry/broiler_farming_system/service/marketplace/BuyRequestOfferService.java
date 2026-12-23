package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestMatchBatchResponse;
import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestOfferResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SubmitOfferRequest;
import com.poultry.broiler_farming_system.entity.BuyRequest;

import java.util.List;

// Farmer <-> buyer offer/proposal workflow on a demand post (BuyRequest).
// Any authenticated account may act as the "farmer" here (roles are
// FREE/PAID/ADMIN); ownership and self-offer guards live in the impl.
public interface BuyRequestOfferService {

    // A farmer's own ACTIVE + started batches, as lightweight dropdown options
    // for the "match a batch" selector on the offer form.
    List<BuyRequestMatchBatchResponse> listMyActiveBatches(Long farmerId);

    // Submit an offer against an APPROVED + OPEN demand post. The farmer cannot
    // be the buyer, cannot stack a second PENDING offer on the same request,
    // and any linked batch must be one of their own ACTIVE + started batches.
    // Notifies the buyer.
    BuyRequestOfferResponse submitOffer(Long farmerId, Long requestId, SubmitOfferRequest request);

    // Offers on one demand post -- visible only to the post's owner (buyer) or
    // an admin.
    List<BuyRequestOfferResponse> listOffersForRequest(Long userId, Long requestId);

    // The caller's own submitted offers, newest first.
    List<BuyRequestOfferResponse> listMyOffers(Long farmerId);

    // Buyer accepts one offer: it becomes ACCEPTED, reserving it so a
    // MarketplaceOrder can be created (and paid for) from it in the same
    // transaction -- see MarketplaceOrderServiceImpl.placeOrderFromOffer.
    // Deliberately does NOT touch rival offers or the request's demandStatus:
    // the request only becomes FULFILLED, and every other live offer only gets
    // auto-DECLINED, once the farmer actually confirms the resulting order
    // (MarketplaceOrderServiceImpl.accept calls autoDeclineOtherOffers below).
    // Refuses if the request is already FULFILLED, or already has a different
    // offer ACCEPTED and awaiting that confirmation. Owner-only. Notifies the
    // farmer.
    BuyRequestOfferResponse acceptOffer(Long buyerId, Long offerId);

    // Buyer declines a single PENDING offer. Owner-only. Notifies the farmer.
    BuyRequestOfferResponse declineOffer(Long buyerId, Long offerId);

    // Farmer withdraws their own PENDING offer.
    BuyRequestOfferResponse withdrawOffer(Long farmerId, Long offerId);

    // Declines every offer on buyRequest that is still PENDING or ACCEPTED,
    // except the one identified by exceptOfferId (pass null to decline them
    // all). Called whenever a demand post becomes FULFILLED, from whichever
    // route got it there: manually (BuyRequestServiceImpl.markFulfilled,
    // exceptOfferId null) or automatically, once a farmer confirms the order
    // an ACCEPTED offer turned into (MarketplaceOrderServiceImpl.accept,
    // exceptOfferId = the winning offer). Does not touch buyRequest's own
    // status or persist it -- the caller owns that write. Notifies every
    // farmer whose offer this declines.
    void autoDeclineOtherOffers(BuyRequest buyRequest, Long exceptOfferId);
}
