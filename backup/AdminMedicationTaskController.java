package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.medicine.AdminMedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.BatchComplianceSummaryResponse;
import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;
import com.poultry.broiler_farming_system.service.medicine.AdminMedicationComplianceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

// Covered by the existing blanket /api/v1/admin/** -> hasRole("ADMIN") rule
// in SecurityConfig -- no per-path rule needed here.
@RestController
@RequestMapping("/api/v1/admin/medication-tasks")
@RequiredArgsConstructor
public class AdminMedicationTaskController {

    private final AdminMedicationComplianceService complianceService;

    @GetMapping
    public List<AdminMedicationTaskResponse> listTasks(
            @RequestParam(required = false) MedicationTaskStatus status,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return complianceService.listTasks(status, effectiveFrom(from), effectiveTo(to));
    }

    @GetMapping("/compliance-summary")
    public List<BatchComplianceSummaryResponse> complianceSummary(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return complianceService.complianceSummary(effectiveFrom(from), effectiveTo(to));
    }

    private LocalDate effectiveFrom(LocalDate from) {
        return from != null ? from : LocalDate.now().minusDays(30);
    }

    private LocalDate effectiveTo(LocalDate to) {
        return to != null ? to : LocalDate.now();
    }
}
