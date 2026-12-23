package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestMatchBatchResponse;
import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestOfferResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SubmitOfferRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.marketplace.BuyRequestOfferService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Farmer <-> buyer offer/proposal endpoints on demand posts. All routes sit
// under /api/v1/buy-requests, which SecurityConfig already leaves to
// .anyRequest().authenticated() -- any signed-in account may participate.
@RestController
@RequestMapping("/api/v1/buy-requests")
@RequiredArgsConstructor
public class BuyRequestOfferController {

    private final BuyRequestOfferService offerService;

    // Farmer's own active batches, for the "match a batch" dropdown on the
    // offer form.
    @GetMapping("/match/my-batches")
    public List<BuyRequestMatchBatchResponse> myActiveBatches(@AuthenticationPrincipal UserPrincipal principal) {
        return offerService.listMyActiveBatches(principal.getId());
    }

    // Submit an offer/proposal against a demand post (must be APPROVED + OPEN).
    @PostMapping("/{id}/offers")
    @ResponseStatus(HttpStatus.CREATED)
    public BuyRequestOfferResponse submitOffer(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody SubmitOfferRequest request) {
        return offerService.submitOffer(principal.getId(), id, request);
    }

    // Offers on one demand post -- owner (buyer) or admin only.
    @GetMapping("/{id}/offers")
    public List<BuyRequestOfferResponse> offersForRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return offerService.listOffersForRequest(principal.getId(), id);
    }

    // The caller's own submitted offers.
    @GetMapping("/offers/me")
    public List<BuyRequestOfferResponse> myOffers(@AuthenticationPrincipal UserPrincipal principal) {
        return offerService.listMyOffers(principal.getId());
    }

    // Buyer accepts an offer -> it is reserved (ACCEPTED). The request is not
    // marked FULFILLED and rival offers are not auto-declined until the farmer
    // confirms the resulting order -- see BuyRequestOfferServiceImpl
    // .acceptOffer's javadoc. In practice the frontend always reaches this
    // through MarketplaceOrderController's /marketplace-orders/from-offer,
    // which calls this same service method and then creates the order in one
    // transaction; this endpoint exists for API completeness.
    @PostMapping("/offers/{offerId}/accept")
    public BuyRequestOfferResponse acceptOffer(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long offerId) {
        return offerService.acceptOffer(principal.getId(), offerId);
    }

    // Buyer declines a single offer.
    @PostMapping("/offers/{offerId}/decline")
    public BuyRequestOfferResponse declineOffer(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long offerId) {
        return offerService.declineOffer(principal.getId(), offerId);
    }

    // Farmer withdraws their own pending offer.
    @PostMapping("/offers/{offerId}/withdraw")
    public BuyRequestOfferResponse withdrawOffer(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long offerId) {
        return offerService.withdrawOffer(principal.getId(), offerId);
    }
}
