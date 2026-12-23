package com.poultry.broiler_farming_system.service.breed;

import com.poultry.broiler_farming_system.dto.breed.BreedResponse;
import com.poultry.broiler_farming_system.dto.breed.UpsertBreedRequest;
import com.poultry.broiler_farming_system.entity.Breed;
import com.poultry.broiler_farming_system.entity.BreedFamily;
import com.poultry.broiler_farming_system.entity.enums.BreedStatus;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BreedFamilyRepository;
import com.poultry.broiler_farming_system.repository.BreedRepository;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BreedServiceImpl implements BreedService {

    private final BreedRepository breedRepository;
    private final BreedFamilyRepository breedFamilyRepository;
    private final FileStorageService fileStorageService;

    @Override
    @Transactional(readOnly = true)
    public List<BreedResponse> listBreeds() {
        return breedRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BreedResponse getBreed(Long breedId) {
        return toResponse(findBreed(breedId));
    }

    @Override
    public BreedResponse createBreed(UpsertBreedRequest request, MultipartFile image) {
        requireText(request.name(), "name");

        Breed breed = new Breed();
        applyFields(breed, request);
        breed.setStatus(request.status() != null ? request.status() : BreedStatus.ACTIVE);
        if (image != null && !image.isEmpty()) {
            breed.setImageUrl(fileStorageService.store(image, "breed-photos", "breed"));
        }

        return toResponse(breedRepository.save(breed));
    }

    @Override
    public BreedResponse updateBreed(Long breedId, UpsertBreedRequest request, MultipartFile image) {
        requireText(request.name(), "name");

        Breed breed = findBreed(breedId);
        applyFields(breed, request);
        if (request.status() != null) {
            breed.setStatus(request.status());
        }

        if (image != null && !image.isEmpty()) {
            String previousUrl = breed.getImageUrl();
            breed.setImageUrl(fileStorageService.store(image, "breed-photos", "breed-" + breedId));
            fileStorageService.delete(previousUrl);
        }

        return toResponse(breedRepository.save(breed));
    }

    @Override
    public void deleteBreed(Long breedId) {
        Breed breed = findBreed(breedId);
        breedRepository.delete(breed);
        fileStorageService.delete(breed.getImageUrl());
    }

    private void applyFields(Breed breed, UpsertBreedRequest request) {
        breed.setName(request.name().trim());
        breed.setOrigin(request.origin());
        breed.setFamily(resolveFamily(request.familyId()));
        breed.setAvgMarketWeightKg(request.avgMarketWeightKg());
        breed.setGrowthPeriodDays(request.growthPeriodDays());
        breed.setFcr(request.fcr());
        breed.setDescription(request.description());
    }

    /**
     * null id -> no family, which is a legitimate state (and the way an edit
     * clears one). A non-null id that matches nothing is a 400 rather than a
     * silent null: that only happens when a family was deleted underneath an
     * open form, and quietly dropping the choice would hide it.
     */
    private BreedFamily resolveFamily(Long familyId) {
        if (familyId == null) {
            return null;
        }
        return breedFamilyRepository.findById(familyId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "ရွေးချယ်ထားသော အမျိုးအစားကို ရှာမတွေ့ပါ။ စာမျက်နှာကို ပြန်လည်စတင်ပြီး ထပ်စမ်းပါ။"));
    }

    private Breed findBreed(Long breedId) {
        return breedRepository.findById(breedId)
                .orElseThrow(() -> new ResourceNotFoundException("Breed " + breedId + " was not found."));
    }

    private void requireText(String value, String fieldName) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException(fieldName + " is required.");
        }
    }

    private BreedResponse toResponse(Breed breed) {
        return new BreedResponse(
                breed.getId(),
                breed.getName(),
                breed.getOrigin(),
                breed.getFamily() != null ? breed.getFamily().getId() : null,
                breed.getFamily() != null ? breed.getFamily().getName() : null,
                breed.getAvgMarketWeightKg(),
                breed.getGrowthPeriodDays(),
                breed.getFcr(),
                breed.getDescription(),
                breed.getImageUrl(),
                breed.getStatus(),
                breed.getCreatedDate()
        );
    }
}
