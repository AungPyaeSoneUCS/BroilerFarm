package com.poultry.broiler_farming_system.service.warning;

import com.poultry.broiler_farming_system.dto.warning.AdminAppealSummaryResponse;
import com.poultry.broiler_farming_system.dto.warning.AppealResponse;
import com.poultry.broiler_farming_system.dto.warning.WarningWithAppealResponse;
import com.poultry.broiler_farming_system.entity.enums.AppealStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface AppealService {

    // The caller's own warnings, most recent first, each carrying its appeal
    // (if one has been submitted) so the dashboard banner/modal needs a
    // single fetch.
    List<WarningWithAppealResponse> listMyWarnings(Long userId);

    // Ownership-checked: throws ResourceNotFoundException if warningId
    // doesn't exist, UnauthorizedActionException if it doesn't belong to
    // userId, DuplicateResourceException if it already has an appeal.
    AppealResponse submitAppeal(Long userId, Long warningId, String message);

    // Admin-facing. statusFilter == null returns every appeal.
    Page<AdminAppealSummaryResponse> listAppeals(AppealStatus statusFilter, Pageable pageable);

    // decision must be ACCEPTED or REJECTED. Throws AppealAlreadyResolvedException
    // if the appeal isn't currently PENDING.
    AdminAppealSummaryResponse resolveAppeal(Long adminId, Long appealId, AppealStatus decision, String adminResponse);
}
