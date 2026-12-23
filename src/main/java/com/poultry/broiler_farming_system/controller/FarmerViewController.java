package com.poultry.broiler_farming_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.estimation.EstimationVoucherService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

// Farmer accounts: full operational toolset (batches, daily logs,
// inventory, premium/payment requests) plus the same
// reference pages Guests get, and a marketplace that additionally allows
// posting (gated server-side by SalesPostServiceImpl.requirePostingPrivilege).
// SecurityConfig restricts "/farmer/**" to ROLE_FARMER.
@Controller
@RequestMapping("/farmer")
@RequiredArgsConstructor
public class FarmerViewController {

    private final EstimationVoucherService estimationVoucherService;

    @GetMapping("")
    public String home() {
        return "farmer/dashboard"; // WEB-INF/jsp/farmer/dashboard.jsp
    }

    // Merged into /farmer/farm-management's "batches" tab -- see that page's
    // header comment. Kept as a redirect, not deleted, so a stale bookmark or
    // an old notification-bell.js link doesn't 404.
    @GetMapping("/my-batches")
    public String myBatches() {
        return "redirect:/farmer/farm-management";
    }

    // The seller's own sales record + the orders buyers have placed against
    // their sell posts. The sidebar bell on this item is driven by
    // GET /api/v1/marketplace-orders/seller/badge (see sidebar-notifications.js).
    @GetMapping("/my-sales-orders")
    public String mySalesOrders() {
        return "farmer/my-sales-orders";
    }

    // Merged into /farmer/farm-management's "profit" tab -- see that page's
    // header comment. Redirect, not deleted, same reasoning as /my-batches
    // above.
    @GetMapping("/inventory")
    public String inventory() {
        return "redirect:/farmer/farm-management?tab=profit";
    }

    // Per-batch actual cost management, reached by clicking a farm card on
    // the "profit" tab of /farmer/farm-management (batch-cost?batchId=N).
    // NOT folded into that merge -- only the three sidebar-level pages the
    // farmer navigated to directly were. The batch id is a query param read
    // client-side; every API call behind this page is ownership-checked
    // server-side, so the page shell itself carries no authorisation.
    @GetMapping("/batch-cost")
    public String batchCost() {
        return "farmer/batch-cost";
    }

    // The unified page: batches + cost estimate + profit, one tab strip. See
    // this view's own header comment for the full rationale.
    @GetMapping("/farm-management")
    public String farmManagement() {
        return "farmer/farm-management";
    }

    @GetMapping("/group-chat")
    public String groupChat() {
        return "farmer/group-chat";
    }

    // Farm-card dashboard for Section A (medicine done) + Section B
    // (mortality) -- the page a farmer normally reaches from the sidebar.
    @GetMapping("/medicine")
    public String medicineSchedule() {
        return "farmer/medicine-schedule";
    }

    // Breeds + FAQs + Articles merged onto one page with a tab strip -- same
    // reasoning and pattern as /farmer/farm-management above.
    @GetMapping("/learn")
    public String learn() {
        return "farmer/learn";
    }

    @GetMapping("/breeds")
    public String breeds() {
        return "redirect:/farmer/learn?tab=breeds";
    }

    @GetMapping("/faqs")
    public String faqs() {
        return "redirect:/farmer/learn?tab=faqs";
    }

    @GetMapping("/articles")
    public String articles() {
        return "redirect:/farmer/learn?tab=articles";
    }

    @GetMapping("/marketplace")
    public String marketplace() {
        return "farmer/marketplace";
    }

    @GetMapping("/feedback")
    public String feedback() {
        return "farmer/feedback";
    }

    // Merged into /farmer/farm-management's "payment" tab (history-only now;
    // the payment FORM itself moved into a popup, fragments/premium-payment-
    // modal.jspf) -- see that page's header comment. Redirect, not deleted,
    // same reasoning as /my-batches above. ?batchId= is still forwarded when
    // present, purely for an old bookmark/notification link that predates the
    // popup: premium-page.js reads it once at load and opens the popup for
    // that batch automatically -- see its getUrlBatchId()/openForBatch(). The
    // farm card's own "ငွေပေးချေရန်" button no longer navigates here at all;
    // it calls window.PremiumPayment.openForBatch() directly.
    @GetMapping("/premium")
    public String premium(@RequestParam(required = false) Long batchId) {
        return batchId != null
                ? "redirect:/farmer/farm-management?tab=payment&batchId=" + batchId
                : "redirect:/farmer/farm-management?tab=payment";
    }

    @GetMapping("/profile")
    public String profile() {
        return "farmer/profile";
    }

    /**
     * The printable cost-estimate voucher.
     *
     * <p>Unlike every other route in this class, this one is NOT an empty shell
     * for JavaScript to fill. The model is resolved server-side and rendered
     * with JSTL/EL for two reasons specific to printing:
     *
     * <ul>
     *   <li><b>No race with window.print().</b> A fetch-then-render page can
     *       have the print dialog open over a half-empty document; there is no
     *       reliable "the table is done" event to wait on. Server-rendered
     *       markup is complete the moment the page loads.</li>
     *   <li><b>No token in a print context.</b> The rest of the app calls
     *       DashboardUI.authFetch with a JWT held in JS. This page is opened in
     *       a new tab from a link, so it authenticates the way any /farmer/**
     *       page does -- SecurityConfig already restricts the prefix to
     *       ROLE_FARMER -- and never needs the token at all.</li>
     * </ul>
     *
     * <p>Ownership is enforced inside buildVoucherModel(), which throws
     * AccessDeniedException when the batch belongs to someone else. Passing
     * principal.getId() rather than trusting the query string is the whole
     * guard here: batchId arrives from the URL and a farmer can edit it.
     */
    @GetMapping("/estimation-voucher")
    public String estimationVoucher(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam Long batchId,
            Model model) {
        model.addAllAttributes(estimationVoucherService.buildVoucherModel(batchId, principal.getId()));
        return "farmer/estimation-voucher";
    }

    /**
     * Turns a failed voucher lookup into a readable page instead of a raw error
     * dump.
     *
     * <p>This is needed because GlobalExceptionHandler is a
     * {@code @RestControllerAdvice}, and advice applies to {@code @Controller}
     * classes exactly as it does to {@code @RestController} ones. Without a
     * local handler, a farmer clicking the voucher button gets:
     *
     * <ul>
     *   <li><b>ResourceNotFoundException</b> (batch id edited in the URL, or
     *       no admin base config exists yet) -> the advice's
     *       {@code ResponseEntity<ApiError>} serialised as JSON, printed into
     *       a browser tab. Not an error page -- literally
     *       {@code {"status":404,...}} on a white background.</li>
     *   <li><b>IllegalStateException</b> ("This batch has no chicken count
     *       set.") -> no handler matches it at all, so a Whitelabel 500,
     *       showing a farmer a developer instruction. Rare in practice: batch
     *       creation always sets initialChickenCount, so this is a data
     *       integrity edge case, not the normal "batch not locked yet" path --
     *       {@link EstimationVoucherService#buildVoucherModel} prices an
     *       unlocked (pre-start) batch off the live admin config instead of
     *       throwing, precisely so this voucher works before Start too.</li>
     * </ul>
     *
     * <p>A controller-local {@code @ExceptionHandler} takes precedence over
     * {@code @ControllerAdvice}, so this intercepts first and returns a VIEW
     * name -- which is the whole point, since a view controller needs HTML back,
     * not a serialised body.
     *
     * <p>Scoped to this class rather than added to the global advice on purpose:
     * every other route here is a static JSP shell that throws none of these,
     * and widening the advice to return views would change behaviour for every
     * REST endpoint in the application.
     */
    @ExceptionHandler({
            IllegalStateException.class,
            ResourceNotFoundException.class,
            AccessDeniedException.class
    })
    public String voucherError(Exception ex, Model model) {
        // Deliberately NOT ex.getMessage(). Those strings are written for
        // developers ("This batch has no chicken count set.", "Batch not
        // found: 13") and would tell a farmer probing batch ids whether a
        // batch they do not own exists. Same message for all three, in
        // Burmese. Not specific to "estimate not saved yet" any more -- an
        // unlocked (pre-start) batch is a normal, working case handled inside
        // buildVoucherModel, not one of the exceptions caught here.
        model.addAttribute("voucherError",
                "ဤအသုတ်အတွက် ဘောက်ချာ ထုတ်ယူ၍ မရပါ။ ကျေးဇူးပြု၍ ထပ်မံ ကြိုးစားပါ။");
        return "farmer/estimation-voucher";
    }
}
