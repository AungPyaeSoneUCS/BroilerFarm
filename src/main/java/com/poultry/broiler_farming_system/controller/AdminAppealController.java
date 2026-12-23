package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.warning.AdminAppealSummaryResponse;
import com.poultry.broiler_farming_system.dto.warning.ResolveAppealRequest;
import com.poultry.broiler_farming_system.entity.enums.AppealStatus;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.warning.AppealService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// Admin-only appeal review. Access is restricted to ROLE_ADMIN by the
// existing "/api/v1/admin/**" rule in SecurityConfig.
@RestController
@RequestMapping("/api/v1/admin/appeals")
@RequiredArgsConstructor
public class AdminAppealController {

    private final AppealService appealService;

    @GetMapping
    public Page<AdminAppealSummaryResponse> listAppeals(
            @RequestParam(required = false) AppealStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return appealService.listAppeals(status, pageable);
    }

    // e.g. { "decision": "ACCEPTED", "adminResponse": "Reviewed, warning withdrawn." }
    @PostMapping("/{appealId}/resolve")
    public AdminAppealSummaryResponse resolveAppeal(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long appealId,
            @RequestBody ResolveAppealRequest request) {
        return appealService.resolveAppeal(principal.getId(), appealId, request.decision(), request.adminResponse());
    }
}
