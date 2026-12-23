package com.poultry.broiler_farming_system.dto.warning;

import com.poultry.broiler_farming_system.entity.enums.AppealStatus;

public record ResolveAppealRequest(AppealStatus decision, String adminResponse) {
}
