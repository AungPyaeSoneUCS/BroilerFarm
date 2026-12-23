package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.medicineschedule.ActiveFarmCardResponse;
import com.poultry.broiler_farming_system.dto.medicineschedule.MedicineAckHistoryRow;
import com.poultry.broiler_farming_system.dto.medicineschedule.NotificationStatusResponse;
import com.poultry.broiler_farming_system.dto.medicineschedule.TodayMedicineResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.medicineschedule.MedicineScheduleService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Section A (medicine done) of the redesigned Medicine Schedule page.
// Section B (mortality) reuses the existing /api/v1/daily-logs endpoints.
// SecurityConfig restricts this whole path to PAID/ADMIN, same as the other
// active-batch-management endpoints.
@RestController
@RequestMapping("/api/v1/medicine-schedule")
@RequiredArgsConstructor
public class MedicineScheduleController {

    private final MedicineScheduleService medicineScheduleService;

    @GetMapping("/farms")
    public List<ActiveFarmCardResponse> listActiveFarms(@AuthenticationPrincipal UserPrincipal principal) {
        return medicineScheduleService.listActiveFarmCards(principal.getId());
    }

    // Polled by every farmer page to drive the sidebar notification badge.
    @GetMapping("/notification-status")
    public NotificationStatusResponse notificationStatus(@AuthenticationPrincipal UserPrincipal principal) {
        return new NotificationStatusResponse(medicineScheduleService.hasAnyNotification(principal.getId()));
    }

    @GetMapping("/batch/{batchId}/today")
    public TodayMedicineResponse getToday(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long batchId) {
        return medicineScheduleService.getToday(principal.getId(), batchId);
    }

    @PostMapping("/batch/{batchId}/done")
    public void markDone(@AuthenticationPrincipal UserPrincipal principal, @PathVariable Long batchId) {
        medicineScheduleService.markDone(principal.getId(), batchId);
    }

    @GetMapping("/batch/{batchId}/history")
    public List<MedicineAckHistoryRow> getHistory(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long batchId) {
        return medicineScheduleService.getHistory(principal.getId(), batchId);
    }
}
