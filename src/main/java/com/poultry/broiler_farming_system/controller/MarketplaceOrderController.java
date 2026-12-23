package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.marketplace.BuyerOrderBadgeResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOfferOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.CreateOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.MarketplaceOrderResponse;
import com.poultry.broiler_farming_system.dto.marketplace.RejectOrderRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SellerOrderBadgeResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.marketplace.MarketplaceOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/marketplace-orders")
@RequiredArgsConstructor
public class MarketplaceOrderController {

    private final MarketplaceOrderService marketplaceOrderService;

    // multipart/form-data: salesPostId, quantity, paymentSlipsJson,
    // sellerPaymentMethodId + optional buyer contact overrides, plus one
    // "paymentSlipImages" file part per JSON row (same order, same count --
    // see MarketplaceOrderServiceImpl.buildPaymentSlips). Buyers (ROLE_GUEST)
    // only -- see SecurityConfig.
    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public MarketplaceOrderResponse place(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateOrderRequest request,
            @RequestParam(value = "paymentSlipImages", required = false) List<MultipartFile> paymentSlipImages) {
        return marketplaceOrderService.placeOrder(principal.getId(), request, paymentSlipImages);
    }

    // The buyer accepting a farmer's offer on their own demand post, paying
    // for it in the same request. multipart/form-data: offerId,
    // paymentSlipsJson, sellerPaymentMethodId + optional buyer contact
    // overrides, plus the paired "paymentSlipImages" file parts (see place()
    // above). Buyers (ROLE_GUEST) only -- see SecurityConfig.
    @PostMapping(value = "/from-offer", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public MarketplaceOrderResponse placeFromOffer(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateOfferOrderRequest request,
            @RequestParam(value = "paymentSlipImages", required = false) List<MultipartFile> paymentSlipImages) {
        return marketplaceOrderService.placeOrderFromOffer(principal.getId(), request, paymentSlipImages);
    }

    // The seller's အော်ဒါများ tab. sellerId is always the caller's own id --
    // there is no "orders for user X" endpoint by design.
    @GetMapping("/seller")
    public List<MarketplaceOrderResponse> forSeller(@AuthenticationPrincipal UserPrincipal principal) {
        return marketplaceOrderService.listForSeller(principal.getId());
    }

    @GetMapping("/buyer")
    public List<MarketplaceOrderResponse> forBuyer(@AuthenticationPrincipal UserPrincipal principal) {
        return marketplaceOrderService.listForBuyer(principal.getId());
    }

    // Single order, readable by either side of it -- backs the printable
    // order view the seller downloads as a PDF.
    @GetMapping("/{orderId}")
    public MarketplaceOrderResponse get(@AuthenticationPrincipal UserPrincipal principal,
                                        @PathVariable Long orderId) {
        return marketplaceOrderService.getForParticipant(principal.getId(), orderId);
    }

    @PostMapping("/{orderId}/accept")
    public MarketplaceOrderResponse accept(@AuthenticationPrincipal UserPrincipal principal,
                                           @PathVariable Long orderId) {
        return marketplaceOrderService.accept(principal.getId(), orderId);
    }

    @PostMapping("/{orderId}/reject")
    public MarketplaceOrderResponse reject(@AuthenticationPrincipal UserPrincipal principal,
                                           @PathVariable Long orderId,
                                           @RequestBody(required = false) RejectOrderRequest request) {
        return marketplaceOrderService.reject(principal.getId(), orderId, request);
    }

    // Polled every minute by farmer/assets/js/sidebar-notifications.js.
    @GetMapping("/seller/badge")
    public SellerOrderBadgeResponse badge(@AuthenticationPrincipal UserPrincipal principal) {
        return marketplaceOrderService.sellerBadge(principal.getId());
    }

    // Called when the seller opens the Orders tab. Clears the per-row "new"
    // highlight only -- the sidebar bell is driven by the pending count and
    // stays lit until the orders are actually answered.
    @PostMapping("/seller/mark-seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markSeen(@AuthenticationPrincipal UserPrincipal principal) {
        marketplaceOrderService.markAllSeen(principal.getId());
    }

    // Buyer mirror of the two endpoints above: polled every minute by
    // guest-common.js for the "အော်ဒါ မှတ်တမ်း" sidebar badge, and cleared
    // when the buyer opens their Order History page.
    @GetMapping("/buyer/badge")
    public BuyerOrderBadgeResponse buyerBadge(@AuthenticationPrincipal UserPrincipal principal) {
        return marketplaceOrderService.buyerBadge(principal.getId());
    }

    @PostMapping("/buyer/mark-seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markBuyerSeen(@AuthenticationPrincipal UserPrincipal principal) {
        marketplaceOrderService.markAllResponsesSeen(principal.getId());
    }
}
