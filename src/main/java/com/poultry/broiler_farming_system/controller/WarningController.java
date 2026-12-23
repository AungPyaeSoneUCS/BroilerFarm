package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.warning.AppealResponse;
import com.poultry.broiler_farming_system.dto.warning.SubmitAppealRequest;
import com.poultry.broiler_farming_system.dto.warning.WarningWithAppealResponse;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.warning.AppealService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// The caller's own warnings + appeals. No SecurityConfig rule needed -- falls
// through to the default anyRequest().authenticated(), same as
// NotificationController, and every method is scoped to principal.getId().
@RestController
@RequestMapping("/api/v1/warnings")
@RequiredArgsConstructor
public class WarningController {

    private final AppealService appealService;

    @GetMapping("/my")
    public List<WarningWithAppealResponse> listMyWarnings(@AuthenticationPrincipal UserPrincipal principal) {
        return appealService.listMyWarnings(principal.getId());
    }

    // e.g. { "message": "I was not the one who posted that." }
    @PostMapping("/{warningId}/appeal")
    @ResponseStatus(HttpStatus.CREATED)
    public AppealResponse submitAppeal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long warningId,
            @RequestBody SubmitAppealRequest request) {
        return appealService.submitAppeal(principal.getId(), warningId, request.message());
    }
}
