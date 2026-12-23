package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.AdminSalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateSalesPostRequest;
import com.poultry.broiler_farming_system.dto.marketplace.RejectPostRequest;
import com.poultry.broiler_farming_system.dto.marketplace.SalesPostResponse;
import com.poultry.broiler_farming_system.dto.marketplace.SellableBatchResponse;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface SalesPostService {

    // The seller's ACTIVE + started batches with their current available bird
    // count, for the "select a farm/batch" dropdown on the sell-post form.
    List<SellableBatchResponse> listSellableBatches(Long creatorId);

    // The post seller's saved payment methods, read-only -- shown to a buyer
    // in the order form so they know where to transfer.
    List<PaymentMethodResponse> listSellerPaymentMethods(Long postId);

    // Title + description are screened by ContentModerationService before
    // the post is created; a violation blocks the post and flags the
    // author's profile (isFlaggedForReview) rather than silently rejecting.
    // description, price, quantity, location, and photo are all required
    // for new posts. Always lands as PENDING -- no posting-fee/privilege
    // check anymore (the fee requirement was removed); visibility is now
    // gated entirely by admin approval instead of payment.
    SalesPostResponse createPost(Long creatorId, CreateSalesPostRequest request, MultipartFile photo);

    // Public marketplace feed -- APPROVED posts only, newest first.
    List<SalesPostResponse> listPosts();

    // The caller's own posts, any status, newest first -- lets a Poultry
    // Farmer see their pending/rejected posts, not just approved ones.
    List<SalesPostResponse> listMine(Long creatorId);

    // Farmer closes their OWN live (APPROVED, still-listed) post -- sets its
    // quantity to 0, the same "sold out" signal BatchAvailabilityService
    // already uses to retire a post automatically. Lets a farmer who sold the
    // rest of a batch at the farm gate take the online listing down so it
    // stops quoting stock that no longer exists, without an admin's help.
    SalesPostResponse closePost(Long creatorId, Long postId);

    // Admin-only moderation view, every status, newest first, with the
    // author's flagged/banned status visible.
    List<AdminSalesPostResponse> listAllForAdmin();

    // Admin-only queue of posts still awaiting a decision, oldest first
    // (first-come-first-reviewed).
    List<AdminSalesPostResponse> listPendingForAdmin();

    // Admin dashboard preview -- the newest `limit` pending posts only. The
    // dashboard shows a short list and links to the Posts page for the rest.
    List<AdminSalesPostResponse> listRecentPendingForAdmin(int limit);

    long countPendingForAdmin();

    // Admin approves a PENDING post -> APPROVED, making it visible in the
    // public feed. Rejects if the post isn't currently PENDING.
    AdminSalesPostResponse approve(Long adminId, Long postId);

    // Admin rejects a PENDING post -> REJECTED, with an optional reason
    // shown back to the creator. Rejects if the post isn't currently PENDING.
    AdminSalesPostResponse reject(Long adminId, Long postId, RejectPostRequest request);

    // Admin override delete -- no ownership check, unlike a farmer deleting
    // their own post (not a feature that exists here).
    void deleteByAdmin(Long adminId, Long postId, String reason);
}
