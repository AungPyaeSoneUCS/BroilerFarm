package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.medicine.MedicineEstimationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Farmer-facing ad-hoc dosage calculator API. The standalone calculator page
// (medicine-calculator.jsp) that used to call this has been removed from the
// front end -- the daily medication task list now covers that need -- but
// this endpoint is kept in case another part of the system needs it.
// SecurityConfig restricts this whole path to PAID/ADMIN.
@RestController
@RequestMapping("/api/v1/medicine-estimation")
@RequiredArgsConstructor
public class MedicineEstimationController {

    private final MedicineEstimationService medicineEstimationService;

    @PostMapping("/estimate")
    public MedicineEstimateResponse estimate(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody MedicineEstimateRequest request) {
        return medicineEstimationService.estimate(principal.getId(), request);
    }
}
