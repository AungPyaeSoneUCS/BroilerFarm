package com.poultry.broiler_farming_system.service.estimation;

import com.poultry.broiler_farming_system.dto.estimation.EstimationConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.MedicineConfigResponse;
import com.poultry.broiler_farming_system.dto.estimation.UpdateBaseConfigRequest;
import com.poultry.broiler_farming_system.dto.estimation.UpsertMedicineConfigRequest;
import com.poultry.broiler_farming_system.entity.EstimationBaseConfig;
import com.poultry.broiler_farming_system.entity.EstimationMedicineConfig;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.ResourceInUseException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.EstimationBaseConfigRepository;
import com.poultry.broiler_farming_system.repository.EstimationBatchMedicinePriceRepository;
import com.poultry.broiler_farming_system.repository.EstimationMedicineConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class EstimationConfigServiceImpl implements EstimationConfigService {

    private static final Long BASE_CONFIG_ID = 1L;

    private final EstimationBaseConfigRepository baseConfigRepository;
    private final EstimationMedicineConfigRepository medicineConfigRepository;
    private final EstimationBatchMedicinePriceRepository batchMedicinePriceRepository;

    @Override
    @Transactional(readOnly = true)
    public EstimationConfigResponse getConfig() {
        EstimationBaseConfig base = getOrCreateBaseConfig();
        List<MedicineConfigResponse> medicines = listMedicines();

        return new EstimationConfigResponse(
                base.getChickFeedPricePerBag(),
                base.getGrowerFeedPricePerBag(),
                base.getBroilerLayerFeedPricePerBag(),
                base.getPricePerChick(),
                base.getBenchmarkBatchSize(),
                base.getChickFeedBagsPer1000(),
                base.getGrowerFeedBagsPer1000(),
                base.getBroilerLayerFeedBagsPer1000(),
                base.getUpdatedAt(),
                medicines
        );
    }

    @Override
    public EstimationConfigResponse updateBaseConfig(Long adminId, UpdateBaseConfigRequest request) {
        EstimationBaseConfig base = getOrCreateBaseConfig();

        base.setChickFeedPricePerBag(request.chickFeedPricePerBag());
        base.setGrowerFeedPricePerBag(request.growerFeedPricePerBag());
        base.setBroilerLayerFeedPricePerBag(request.broilerLayerFeedPricePerBag());
        base.setPricePerChick(request.pricePerChick());
        base.setBenchmarkBatchSize(request.benchmarkBatchSize());
        base.setChickFeedBagsPer1000(request.chickFeedBagsPer1000());
        base.setGrowerFeedBagsPer1000(request.growerFeedBagsPer1000());
        base.setBroilerLayerFeedBagsPer1000(request.broilerLayerFeedBagsPer1000());
        base.setUpdatedByAdminId(adminId);

        baseConfigRepository.save(base);
        return getConfig();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MedicineConfigResponse> listMedicines() {
        return medicineConfigRepository.findAllByOrderByMedicineNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public MedicineConfigResponse createMedicine(UpsertMedicineConfigRequest request) {
        validateMedicineName(request.medicineName());
        if (medicineConfigRepository.existsByMedicineNameIgnoreCase(request.medicineName())) {
            throw new DuplicateResourceException(
                    "A medicine named '" + request.medicineName() + "' already exists.");
        }

        EstimationMedicineConfig medicine = EstimationMedicineConfig.builder()
                .medicineName(request.medicineName())
                .adminBaselineVolume(request.adminBaselineVolume())
                .volumePerBottle(request.volumePerBottle())
                .unit(request.unit())
                .pricePerUnit(request.pricePerUnit())
                .build();

        return toResponse(medicineConfigRepository.save(medicine));
    }

    @Override
    public MedicineConfigResponse updateMedicine(Long medicineConfigId, UpsertMedicineConfigRequest request) {
        EstimationMedicineConfig medicine = medicineConfigRepository.findById(medicineConfigId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine config not found: " + medicineConfigId));

        validateMedicineName(request.medicineName());
        if (medicineConfigRepository.existsByMedicineNameIgnoreCaseAndIdNot(request.medicineName(), medicineConfigId)) {
            throw new DuplicateResourceException(
                    "A medicine named '" + request.medicineName() + "' already exists.");
        }

        medicine.setMedicineName(request.medicineName());
        medicine.setAdminBaselineVolume(request.adminBaselineVolume());
        medicine.setVolumePerBottle(request.volumePerBottle());
        medicine.setUnit(request.unit());
        medicine.setPricePerUnit(request.pricePerUnit());

        return toResponse(medicineConfigRepository.save(medicine));
    }

    @Override
    public void deleteMedicine(Long medicineConfigId) {
        EstimationMedicineConfig medicine = medicineConfigRepository.findById(medicineConfigId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine config not found: " + medicineConfigId));

        // Refuse rather than cascade: a row here means one or more farmers'
        // batches already locked in a price against this exact medicine
        // (EstimationBatchMedicinePrice.medicineConfig, see its Javadoc) --
        // that is frozen cost history, not disposable admin config, so it
        // must never be deleted just because this config row is. The old
        // behavior let the DB's own FK constraint reject the delete instead,
        // which surfaced a raw SQL error to the admin.
        if (batchMedicinePriceRepository.existsByMedicineConfigId(medicineConfigId)) {
            throw new ResourceInUseException(
                    "'" + medicine.getMedicineName() + "' cannot be deleted because it is already used in one " +
                    "or more batch cost estimates. Edit it instead of deleting it, or wait until no batch " +
                    "estimate references it anymore.");
        }

        medicineConfigRepository.delete(medicine);
    }

    // ------------------------------------------------------------------

    private EstimationBaseConfig getOrCreateBaseConfig() {
        return baseConfigRepository.findById(BASE_CONFIG_ID)
                .orElseGet(() -> baseConfigRepository.save(
                        EstimationBaseConfig.builder()
                                .id(BASE_CONFIG_ID)
                                .updatedAt(LocalDateTime.now())
                                .build()));
    }

    private void validateMedicineName(String medicineName) {
        if (medicineName == null || medicineName.isBlank()) {
            throw new IllegalArgumentException("medicineName is required.");
        }
    }

    private MedicineConfigResponse toResponse(EstimationMedicineConfig m) {
        return new MedicineConfigResponse(
                m.getId(),
                m.getMedicineName(),
                m.getAdminBaselineVolume(),
                m.getVolumePerBottle(),
                m.getUnit(),
                m.getPricePerUnit(),
                m.getUpdatedAt()
        );
    }
}
