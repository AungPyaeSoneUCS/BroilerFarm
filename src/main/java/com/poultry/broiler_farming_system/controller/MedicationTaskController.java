package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationRequest;
import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.SnoozeTaskRequest;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// Farmer-facing daily medication tasks. SecurityConfig restricts this whole
// path to PAID/ADMIN, same as the other active-batch-management endpoints.
@RestController
@RequestMapping("/api/v1/medication-tasks")
@RequiredArgsConstructor
public class MedicationTaskController {

    private final MedicationTaskService medicationTaskService;

    // Farmer's dashboard/tasks page polls this on load to render today's
    // tasks and prefill the evening form's mortality count.
    @GetMapping("/batches/{batchId}/today")
    public TodayTasksResponse listTodayTasks(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long batchId) {
        return medicationTaskService.listTodayTasksForBatch(principal.getId(), batchId);
    }

    @PostMapping("/evening-confirmation")
    public EveningConfirmationResponse submitEveningConfirmation(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody EveningConfirmationRequest request) {
        return medicationTaskService.submitEveningConfirmation(principal.getId(), request);
    }

    @PostMapping("/{taskId}/snooze")
    public MedicationTaskResponse snoozeTask(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long taskId,
            @RequestBody SnoozeTaskRequest request) {
        int minutes = request.minutes() != null ? request.minutes() : 15;
        return medicationTaskService.snoozeTask(principal.getId(), taskId, minutes);
    }
}
