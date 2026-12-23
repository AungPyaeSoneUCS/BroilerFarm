package com.poultry.broiler_farming_system.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

// NOTE: add this @GetMapping into your existing admin view controller
// (whichever class currently serves /admin/dashboard, /admin/users, etc.)
// rather than necessarily as a standalone controller -- shown here
// standalone just to keep the mapping and its comment together, same as
// EstimationCalculatorViewController earlier.
@Controller
public class AdminLocationsViewController {

    @GetMapping("/admin/locations")
    public String locations() {
        return "admin/locations"; // WEB-INF/jsp/admin/locations.jsp
    }
}