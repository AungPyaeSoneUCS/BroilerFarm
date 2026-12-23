package com.poultry.broiler_farming_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

// Guest accounts: informational/reference pages only, plus a read-only
// marketplace. SecurityConfig restricts "/guest/**" to ROLE_GUEST, so a
// Farmer or Admin token cannot render these even by URL guessing.
//
// REMOVED: the Buyer -> Farmer account-upgrade request feature that used to
// be surfaced on the profile page. An account's type is fixed at
// registration now -- see db/migration/remove_account_upgrade_feature.sql.
@Controller
@RequestMapping("/guest")
public class GuestViewController {

    @GetMapping("")
    public String home() {
        return "guest/dashboard"; // WEB-INF/jsp/guest/dashboard.jsp
    }

    // Breeds + FAQs + Articles merged onto one page with a tab strip -- same
    // reasoning and pattern as FarmerViewController's /farmer/learn.
    @GetMapping("/learn")
    public String learn() {
        return "guest/learn";
    }

    // Kept as redirects, not deleted, so a stale bookmark or the public
    // dispatchByRole() redirect in PublicViewController doesn't 404.
    @GetMapping("/breeds")
    public String breeds() {
        return "redirect:/guest/learn?tab=breeds";
    }

    @GetMapping("/faqs")
    public String faqs() {
        return "redirect:/guest/learn?tab=faqs";
    }

    @GetMapping("/articles")
    public String articles() {
        return "redirect:/guest/learn?tab=articles";
    }

    // Merged into /guest/order-history's "ပိုစ့်များ" tab -- see that page's
    // fragments/buy-posts-section.jspf. Kept as a redirect, not deleted, same
    // reasoning as /breeds, /faqs, /articles above.
    @GetMapping("/my-buy-posts")
    public String myBuyPosts() {
        return "redirect:/guest/order-history";
    }

    // The buyer's own orders AND their own buy posts (with the offers/bids on
    // them, viewed inline -- no separate Offers tab), merged behind one tab
    // strip -- see order-history.jsp and fragments/buy-posts-section.jspf.
    // The sidebar badge on this item lights for either an unseen order
    // response (GET /api/v1/marketplace-orders/buyer/badge) or an unseen
    // BUY_REQUEST_OFFER_RECEIVED/APPROVED/REJECTED notification (GET
    // /api/v1/notifications/unread-count-by-type) -- see
    // guest/assets/js/sidebar-notifications.js.
    @GetMapping("/order-history")
    public String orderHistory() {
        return "guest/order-history";
    }

    @GetMapping("/marketplace")
    public String marketplace() {
        return "guest/marketplace";
    }

    @GetMapping("/feedback")
    public String feedback() {
        return "guest/feedback";
    }

    @GetMapping("/profile")
    public String profile() {
        return "guest/profile";
    }
}
