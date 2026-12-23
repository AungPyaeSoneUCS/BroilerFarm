package com.poultry.broiler_farming_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class EstimationViewController {

    // Merged into /farmer/farm-management's "estimate" tab -- see that
    // page's header comment. Kept as a redirect (not deleted) for the same
    // reason FarmerViewController's /my-batches and /inventory routes are:
    // a stale bookmark, a printed voucher's "back to estimate" link, or an
    // old notification-bell.js link must not 404.
    @GetMapping("/farmer/estimate")
    public String estimate() {
        return "redirect:/farmer/farm-management?tab=estimate";
    }
}