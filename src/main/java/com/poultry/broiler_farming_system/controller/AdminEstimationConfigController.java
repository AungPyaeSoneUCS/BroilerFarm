package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.estimation.EstimationConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.MedicineConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.UpdateBaseConfigRequest;
import com.poultry.broiler_farming_system.dto.estimation.UpsertMedicineConfigRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.estimation.EstimationConfigService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/estimation-config")
@RequiredArgsConstructor
public class AdminEstimationConfigController {

    private final EstimationConfigService estimationConfigService;

    @GetMapping
    public EstimationConfigResponse getConfig() {
        return estimationConfigService.getConfig();
    }

    @PutMapping("/feed-chick")
    public EstimationConfigResponse updateBaseConfig(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody UpdateBaseConfigRequest request) {
        return estimationConfigService.updateBaseConfig(principal.getId(), request);
    }

    @GetMapping("/medicines")
    public List<MedicineConfigResponse> listMedicines() {
        return estimationConfigService.listMedicines();
    }

    @PostMapping("/medicines")
    public MedicineConfigResponse createMedicine(@RequestBody UpsertMedicineConfigRequest request) {
        return estimationConfigService.createMedicine(request);
    }

    @PutMapping("/medicines/{medicineConfigId}")
    public MedicineConfigResponse updateMedicine(
            @PathVariable Long medicineConfigId, @RequestBody UpsertMedicineConfigRequest request) {
        return estimationConfigService.updateMedicine(medicineConfigId, request);
    }

    @DeleteMapping("/medicines/{medicineConfigId}")
    public void deleteMedicine(@PathVariable Long medicineConfigId) {
        estimationConfigService.deleteMedicine(medicineConfigId);
    }
}
