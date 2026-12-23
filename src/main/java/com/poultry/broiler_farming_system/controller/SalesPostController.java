package com.poultry.broiler_farming_system.controller;

// NOTE: this file was not among the SalesPostController sources you shared
// earlier in our conversation (only BuyRequestController.java was), so this
// is written fresh, mirroring BuyRequestController's exact pattern. If you
// already have a SalesPostController in your codebase, merge this file's
// two NEW pieces into it instead of overwriting: the "quantity" pass-through
// (already just flows through CreateSalesPostRequest, no controller change
// needed there) and the new GET /me endpoint below.

import com.poultry.broiler_farming_system.dto.marketplace.CreateSalesPostRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SellableBatchResponse;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.marketplace.SalesPostService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/sales-posts")
@RequiredArgsConstructor
public class SalesPostController {

    private final SalesPostService salesPostService;

    // multipart/form-data: title, description, price, quantity, location,
    // contactPhone fields + a "photo" image file part. Always lands as
    // PENDING now (the old posting-fee gate was removed) -- the post only
    // becomes visible to other users once an Admin approves it.
    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public SalesPostResponse create(
            @AuthenticationPrincipal UserPrincipal principal,
            @ModelAttribute CreateSalesPostRequest request,
            @RequestParam("photo") MultipartFile photo) {
        return salesPostService.createPost(principal.getId(), request, photo);
    }

    // Public marketplace feed -- APPROVED posts only.
    @GetMapping
    public List<SalesPostResponse> list() {
        return salesPostService.listPosts();
    }

    // NEW: the caller's own posts (any status), so a Poultry Farmer can see
    // "pending review" / "rejected" posts on their own profile/my-posts page.
    @GetMapping("/me")
    public List<SalesPostResponse> listMine(@AuthenticationPrincipal UserPrincipal principal) {
        return salesPostService.listMine(principal.getId());
    }

    // NEW: the seller's active batches (with available bird count) for the
    // "select a farm/batch" dropdown on the sell-post form.
    @GetMapping("/sellable-batches")
    public List<SellableBatchResponse> sellableBatches(@AuthenticationPrincipal UserPrincipal principal) {
        return salesPostService.listSellableBatches(principal.getId());
    }

    // Farmer closes their own live post (quantity -> 0) once its birds are
    // gone -- sold at the farm gate, say -- so the listing stops quoting
    // stock that no longer exists.
    @PostMapping("/{postId}/close")
    public SalesPostResponse closePost(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long postId) {
        return salesPostService.closePost(principal.getId(), postId);
    }

    // NEW: where to transfer for an order on this post -- the seller's saved
    // payment methods, read-only. Any authenticated account can read these
    // (they're the seller's published "pay me here" details, already shown on
    // the sell-post form itself); nothing here exposes a method's owner beyond
    // the post's own creator.
    @GetMapping("/{postId}/payment-methods")
    public List<PaymentMethodResponse> sellerPaymentMethods(@PathVariable Long postId) {
        return salesPostService.listSellerPaymentMethods(postId);
    }
}
