package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationRequest;
import com.poultry.broiler_farming_system.dto.medicine.EveningConfirmationResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.SnoozeTaskRequest;
import com.poultry.broiler_farming_system.dto.medicine.TodayTasksResponse;
import com.poultry.broiler_farming_system.dto.notification.PushSubscribeRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.medicine.MedicationTaskService;
import com.poultry.broiler_farming_system.service.notification.PushNotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/medication-tasks")
@RequiredArgsConstructor
public class MedicationTaskController {

    private final MedicationTaskService medicationTaskService;
    private final PushNotificationService pushNotificationService;

    // Farmer's dashboard/alarms page polls this on load to render either the
    // morning "DUE" banner or the evening combined form. Response now also
    // carries today's DailyLog.dailyMortalityCount (if recorded yet) so the
    // evening form can prefill correctly across sessions/devices.
    @GetMapping("/batches/{batchId}/today")
    public TodayTasksResponse listTodayTasks(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long batchId) {
        return medicationTaskService.listTodayTasksForBatch(principal.getId(), batchId);
    }

    // The single combined 17:00 form submission -- Mark as Done + mortality count.
    @PostMapping("/evening-confirmation")
    public EveningConfirmationResponse submitEveningConfirmation(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody EveningConfirmationRequest request) {
        return medicationTaskService.submitEveningConfirmation(principal.getId(), request);
    }

    // "Remind me later" -- default 15 min if the client sends no body/minutes.
    @PostMapping("/{taskId}/snooze")
    public MedicationTaskResponse snoozeTask(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long taskId,
            @RequestBody(required = false) SnoozeTaskRequest request) {
        int minutes = (request != null && request.minutes() != null) ? request.minutes() : 15;
        return medicationTaskService.snoozeTask(principal.getId(), taskId, minutes);
    }

    // Called once by the frontend after navigator.serviceWorker + pushManager.subscribe() succeeds.
    @PostMapping("/push-subscriptions")
    public void registerPushSubscription(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody PushSubscribeRequest request) {
        pushNotificationService.registerSubscription(principal.getId(), request);
    }

    @DeleteMapping("/push-subscriptions")
    public void unregisterPushSubscription(
            @AuthenticationPrincipal UserPrincipal principal, @RequestParam String endpoint) {
        pushNotificationService.unregisterSubscription(principal.getId(), endpoint);
    }

    // DEBUG/VERIFICATION -- call this from a browser devtools console (see
    // the debugging guide) or curl to trigger an immediate test push,
    // without waiting for the 07:00/17:00 cron or touching real medication
    // data. Returns how many of the caller's OWN registered devices it
    // attempted to send to -- a farmer/admin can only test their own
    // subscriptions, not anyone else's (principal.getId(), not a
    // path/query param), so this can't be used to spam other users.
    @PostMapping("/push-subscriptions/test")
    public TestPushResponse sendTestPush(@AuthenticationPrincipal UserPrincipal principal) {
        int sentCount = pushNotificationService.sendTestPush(principal.getId());
        return new TestPushResponse(sentCount);
    }

    public record TestPushResponse(int devicesTargeted) {
    }
}
