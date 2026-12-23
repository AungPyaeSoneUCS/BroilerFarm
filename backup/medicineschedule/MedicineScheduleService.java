package com.poultry.broiler_farming_system.service.medicineschedule;

import com.poultry.broiler_farming_system.dto.medicineschedule.ActiveFarmCardResponse;
import com.poultry.broiler_farming_system.dto.medicineschedule.MedicineAckHistoryRow;
import com.poultry.broiler_farming_system.dto.medicineschedule.TodayMedicineResponse;

import java.util.List;

public interface MedicineScheduleService {

    /** Cards for the caller's active farms (latest batch currently running). */
    List<ActiveFarmCardResponse> listActiveFarmCards(Long callerId);

    /** True if any active farm has a pending medicine/mortality task today. */
    boolean hasAnyNotification(Long callerId);

    /** Section A today payload for one batch (age, due medicines, done flag). */
    TodayMedicineResponse getToday(Long callerId, Long batchId);

    /** Marks today's medicine acknowledgment done for a batch (idempotent). */
    void markDone(Long callerId, Long batchId);

    /** Section A history: one row per day from batch start to today. */
    List<MedicineAckHistoryRow> getHistory(Long callerId, Long batchId);
}
