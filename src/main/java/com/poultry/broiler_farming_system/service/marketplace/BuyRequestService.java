package com.poultry.broiler_farming_system.service.marketplace;

import com.poultry.broiler_farming_system.dto.marketplace.AdminBuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.BuyRequestResponse;
import com.poultry.broiler_farming_system.dto.marketplace.CreateBuyRequestRequest;
import com.poultry.broiler_farming_system.dto.marketplace.RejectPostRequest;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface BuyRequestService {

    // Free for any authenticated user, per spec -- no fee/privilege gate.
    // Title + description are screened by ContentModerationService before
    // creation. description and location are required; photo is optional.
    // Always lands as PENDING; only visible in the public feed once an
    // Admin approves it.
    BuyRequestResponse createRequest(Long creatorId, CreateBuyRequestRequest request, MultipartFile photo);

    // Public marketplace feed -- APPROVED requests only, newest first.
    List<BuyRequestResponse> listRequests();

    // The caller's own requests, any status, newest first.
    List<BuyRequestResponse> listMine(Long creatorId);

    // Buyer marks their own APPROVED + OPEN demand post as FULFILLED (a deal
    // was completed). Owner-only; the request drops out of the public feed and
    // stops accepting offers, and every offer on it still capable of turning
    // into a deal (PENDING, or ACCEPTED-but-unconfirmed) is auto-DECLINED --
    // see BuyRequestOfferService.autoDeclineOtherOffers. Throws if it isn't
    // currently APPROVED + OPEN.
    BuyRequestResponse markFulfilled(Long userId, Long requestId);

    // Admin-only moderation view, every status, newest first, with the
    // author's flagged/banned status visible.
    List<AdminBuyRequestResponse> listAllForAdmin();

    // Admin-only queue of requests still awaiting a decision, oldest first.
    List<AdminBuyRequestResponse> listPendingForAdmin();

    // Admin dashboard preview -- the newest `limit` pending requests only. The
    // dashboard shows a short list and links to the Posts page for the rest.
    List<AdminBuyRequestResponse> listRecentPendingForAdmin(int limit);

    long countPendingForAdmin();

    // Admin approves a PENDING request -> APPROVED, making it visible in the
    // public feed. Rejects if the request isn't currently PENDING.
    AdminBuyRequestResponse approve(Long adminId, Long requestId);

    // Admin rejects a PENDING request -> REJECTED, with an optional reason
    // shown back to the creator. Rejects if the request isn't currently
    // PENDING.
    AdminBuyRequestResponse reject(Long adminId, Long requestId, RejectPostRequest request);

    // Admin override delete -- no ownership check.
    void deleteByAdmin(Long adminId, Long requestId, String reason);
}