package com.poultry.broiler_farming_system.service.medicine;

import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineEstimateResponse;
import com.poultry.broiler_farming_system.dto.medicine.MedicineTaskCompletionRequest;
import com.poultry.broiler_farming_system.dto.medicine.MedicineTaskCompletionResponse;

import java.math.BigDecimal;

public interface MedicineEstimationService {

    /**
     * Ad-hoc "what would this cost right now" calculation for a batch,
     * driven by its latest daily_logs entry and the Admin's dosage/price
     * formula. Not tied to any specific alarm and never persists anything.
     * callerId must own request.batchId() (or be an Admin).
     */
    MedicineEstimateResponse estimate(Long callerId, MedicineEstimateRequest request);

    /**
     * Fetches the latest remaining-chicken count and applies the Admin's
     * formula for a specific pending medicine alarm, recording the result
     * as that alarm's calculated_requirement so it's available when the
     * farmer opens the task. callerId must own the alarm's batch (or be an
     * Admin).
     */
    MedicineEstimateResponse estimateForAlarm(Long callerId, Long batchAlarmId, BigDecimal userPricePerUnit);

    /**
     * System-initiated variant of estimateForAlarm(): same calculation, no
     * ownership check (caller is a scheduled job, not a logged-in user),
     * and persists nothing. Used by the 07:00 medication-task cron
     * (MedicationTaskServiceImpl) to snapshot each day's dose for every
     * (active batch, admin-configured medicine) pair -- keyed directly on
     * batch + medicine name, NOT a pre-existing BatchAlarm, since a farmer
     * no longer manually creates one before this can run; the BatchAlarm
     * bookkeeping row (if any) is provisioned lazily, only once this
     * estimate confirms the medicine is actually due.
     */
    MedicineEstimateResponse estimateForBatchAndMedicine(Long batchId, String medicineName);

    /**
     * "Mark as Done": records the farmer's manually confirmed/overridden
     * quantity and cost on the batch_alarms row, and writes the matching
     * batch_expenses ledger entry. callerId must own the alarm's batch (or
     * be an Admin).
     */
    MedicineTaskCompletionResponse completeTask(Long callerId, MedicineTaskCompletionRequest request);
}