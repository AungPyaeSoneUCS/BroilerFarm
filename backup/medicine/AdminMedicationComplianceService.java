package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.AdminMedicationTaskResponse;
import com.poultry.broiler_farming_system.dto.medicine.BatchComplianceSummaryResponse;
import com.poultry.broiler_farming_system.entity.enums.MedicationTaskStatus;

import java.time.LocalDate;
import java.util.List;

/**
 * Admin-facing read-only reporting over MedicationTaskLog -- the "missed
 * task" / compliance monitoring surface. No new entity: MedicationTaskLog
 * already carries the full status-transition history this needs.
 */
public interface AdminMedicationComplianceService {

    List<AdminMedicationTaskResponse> listTasks(MedicationTaskStatus status, LocalDate from, LocalDate to);

    List<BatchComplianceSummaryResponse> complianceSummary(LocalDate from, LocalDate to);
}
