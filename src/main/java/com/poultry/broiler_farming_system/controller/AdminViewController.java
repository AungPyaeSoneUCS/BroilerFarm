// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/controller/AdminViewController.java
//
// Carries BOTH recent changes at once:
//   - /licenses        ADDED   (admin licence review page)
//   - /account-upgrades REMOVED (Buyer -> Farmer upgrade feature)
//
// An earlier version of this file was produced by patching the pre-licence
// original, which silently dropped the /licenses mapping while the sidebar link
// to it stayed. Result: clicking the link 404'd with
// "No static resource admin/licenses". Replace the whole file with this one.

package com.poultry.broiler_farming_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/admin")
public class AdminViewController {

    @GetMapping("/login")
    public String showAdminLoginPage() {
        return "admin/login"; // WEB-INF/jsp/admin/login.jsp ကို ညွှန်ပြခြင်း ဖြစ်ရပါမယ်
    }

    @GetMapping("/dashboard")
    public String dashboard() {
        return "admin/dashboard";
    }

    @GetMapping("/posts")
    public String posts() {
        return "admin/posts";
    }

    @GetMapping("/users")
    public String users() {
        return "admin/users";
    }

    // NEW: full-page admin User Profile view. Reachable by row-click from
    // Users, or by clicking a sender's name in Group Chat -- both just
    // navigate here with the user's OpaqueIdCodec token (not a raw id --
    // see AdminUserController.getUserProfile, which is the one that
    // actually decodes it). This route itself never needs the real id: it
    // only serves the JSP shell, which fetches the profile data client-side.
    @GetMapping("/users/{userToken}")
    public String userProfile(@PathVariable String userToken) {
        return "admin/user-profile";
    }

    @GetMapping("/group-chats")
    public String groupChats() {
        return "admin/group-chats";
    }

    @GetMapping("/feedback")
    public String feedback() {
        return "admin/feedback";
    }

    @GetMapping("/payments")
    public String payments() {
        return "admin/payments";
    }

    // New: Configure Rules button on the Payments page links here. Backed by
    // the existing generic /api/v1/admin/system-configurations API -- no new
    // REST controller needed, see admin/payment-settings-page.js.
    @GetMapping("/payment-settings")
    public String paymentSettings() {
        return "admin/payment-settings";
    }

    // REMOVED: "/account-upgrades" mapping + admin/account-upgrades.jsp, with
    // the Buyer -> Farmer upgrade feature. An account's type is fixed at
    // registration now, so there is no queue for an admin to review.
    //
    // The whole feature went: AccountUpgradeRequest and its repository, service,
    // both controllers, three DTOs, the page and its JS, the two NotificationType
    // constants and the account_upgrade_requests table. See
    // db/migration/remove_account_upgrade_feature.sql.

    /**
     * မွေးမြူရေး လိုင်စင် စစ်ဆေးရန် -- verify/reject/revoke submitted licences,
     * and approve or refuse the renewal and capacity-change requests hanging
     * off them.
     *
     * <p>View route only. Every endpoint the page calls already exists on
     * AdminLicenseController (/api/v1/admin/licenses/**), which carries its own
     * class-level @PreAuthorize("hasRole('ADMIN')"). This method needs no
     * annotation because SecurityConfig already gates /admin/** on ROLE_ADMIN.
     *
     * <p>Returns the logical view name "admin/licenses", which
     * spring.mvc.view.prefix + suffix resolve to
     * /WEB-INF/jsp/admin/licenses.jsp. If that file is missing the symptom is
     * a 500 from the view resolver -- NOT the 404 that a missing mapping here
     * produces. The two failures look nothing alike, which is the fastest way
     * to tell them apart.
     */
    @GetMapping("/licenses")
    public String licenses() {
        return "admin/licenses";
    }

    // Breeds, FAQs and Articles used to be three separate sidebar pages.
    // They're now three tabs on one page -- see admin/content-library.jsp
    // and its currentPage == 'content-library' sidebar entry -- so their old
    // routes redirect here instead of returning a view directly, in case
    // anything still links to /admin/breeds, /admin/faqs or /admin/articles.
    @GetMapping("/content-library")
    public String contentLibrary() {
        return "admin/content-library";
    }

    @GetMapping("/breeds")
    public String breedsRedirect() {
        return "redirect:/admin/content-library";
    }

    @GetMapping("/faqs")
    public String faqsRedirect() {
        return "redirect:/admin/content-library";
    }

    @GetMapping("/articles")
    public String articlesRedirect() {
        return "redirect:/admin/content-library";
    }

    // Estimate Settings (feed/chick pricing + medicine price list) and
    // Medicine Config (dosage/duration formulas) used to be two separate
    // sidebar pages that already cross-linked each other. They're now two
    // tabs on one page -- see admin/feed-medicine-config.jsp -- so their old
    // routes redirect here instead of returning a view directly, in case
    // anything still links to /admin/estimate-settings or /admin/medicine-config.
    @GetMapping("/feed-medicine-config")
    public String feedMedicineConfig() {
        return "admin/feed-medicine-config";
    }

    @GetMapping("/estimate-settings")
    public String estimateSettingsRedirect() {
        return "redirect:/admin/feed-medicine-config";
    }

    @GetMapping("/medicine-config")
    public String medicineConfigRedirect() {
        return "redirect:/admin/feed-medicine-config";
    }

    // REMOVED: "/notification-config" mapping + admin/notification-config.jsp,
    // with the whole per-NotificationType admin toggle feature (also removed:
    // AdminNotificationSettingController, NotificationSettingService, the
    // NotificationSetting entity/table). BATCH_CYCLE_ENDING_SOON and
    // POSTING_EXTENSION_EXPIRING_SOON now always send, same as every other
    // NotificationType -- see db/migration/remove_notification_settings_feature.sql.

    // REMOVED: "/medication-compliance" mapping + admin/medication-compliance.jsp,
    // with the whole admin-side medication compliance feature (also removed:
    // AdminMedicationTaskController, AdminMedicationComplianceService(Impl),
    // AdminMedicationTaskResponse/BatchComplianceSummaryResponse DTOs, and the
    // sidebar link), per request. The underlying MedicationTaskLog entity/
    // repository and the farmer-facing medicine schedule feature
    // (MedicationTaskController, /api/v1/medication-tasks/**) are untouched.

    // REMOVED: "/help" mapping + admin/help.jsp, per request.

    @GetMapping("/profile")
    public String profile() {
        return "admin/profile";
    }
}
