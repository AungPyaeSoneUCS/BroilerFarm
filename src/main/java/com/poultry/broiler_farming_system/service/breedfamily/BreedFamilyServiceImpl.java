package com.poultry.broiler_farming_system.service.breedfamily;

import com.poultry.broiler_farming_system.dto.breedfamily.BreedFamilyResponse;
import com.poultry.broiler_farming_system.dto.breedfamily.UpsertBreedFamilyRequest;
import com.poultry.broiler_farming_system.entity.BreedFamily;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.BreedFamilyRepository;
import com.poultry.broiler_farming_system.repository.BreedRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BreedFamilyServiceImpl implements BreedFamilyService {

    private final BreedFamilyRepository breedFamilyRepository;
    private final BreedRepository breedRepository;

    @Override
    @Transactional(readOnly = true)
    public List<BreedFamilyResponse> listFamilies() {
        return breedFamilyRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public BreedFamilyResponse createFamily(UpsertBreedFamilyRequest request) {
        String name = requireName(request);

        if (breedFamilyRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("'" + name + "' အမျိုးအစား ရှိပြီးသား ဖြစ်ပါသည်။");
        }

        BreedFamily family = new BreedFamily();
        family.setName(name);
        family.setDisplayOrder(resolveDisplayOrder(request));

        return toResponse(breedFamilyRepository.save(family));
    }

    @Override
    public BreedFamilyResponse updateFamily(Long familyId, UpsertBreedFamilyRequest request) {
        String name = requireName(request);
        BreedFamily family = findFamily(familyId);

        // ...AndIdNot so saving a family without renaming it isn't reported
        // as a clash with itself.
        if (breedFamilyRepository.existsByNameIgnoreCaseAndIdNot(name, familyId)) {
            throw new DuplicateResourceException("'" + name + "' အမျိုးအစား ရှိပြီးသား ဖြစ်ပါသည်။");
        }

        family.setName(name);
        if (request.displayOrder() != null) {
            family.setDisplayOrder(request.displayOrder());
        }

        return toResponse(breedFamilyRepository.save(family));
    }

    @Override
    public void deleteFamily(Long familyId) {
        BreedFamily family = findFamily(familyId);

        // Not a silent unlink. Nulling the family on every breed that used it
        // would turn one click into a scattered, invisible edit of reference
        // data that also feeds the farmer/guest breed guides -- and there is no
        // undo. Making the admin reassign the breeds first keeps the decision
        // where the knowledge is.
        long inUse = breedRepository.countByFamilyId(familyId);
        if (inUse > 0) {
            throw new IllegalArgumentException(
                    "'" + family.getName() + "' အမျိုးအစားတွင် ကြက်မျိုးရင်း " + inUse
                            + " မျိုး ရှိနေသေးသဖြင့် ဖျက်၍မရပါ။ ၎င်းတို့ကို အခြားအမျိုးအစားသို့ အရင်ပြောင်းပါ။");
        }

        breedFamilyRepository.delete(family);
    }

    private String requireName(UpsertBreedFamilyRequest request) {
        if (request == null || !StringUtils.hasText(request.name())) {
            throw new IllegalArgumentException("အမျိုးအစား အမည် ဖြည့်စွက်ပါ။");
        }
        return request.name().trim();
    }

    /**
     * A family added without an explicit position goes to the end of the tab
     * strip rather than to 0, where it would silently jump ahead of everything
     * the admin has already arranged.
     */
    private int resolveDisplayOrder(UpsertBreedFamilyRequest request) {
        if (request.displayOrder() != null) {
            return request.displayOrder();
        }
        return breedFamilyRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(BreedFamily::getDisplayOrder)
                .filter(java.util.Objects::nonNull)
                .max(Integer::compareTo)
                .map(max -> max + 1)
                .orElse(0);
    }

    private BreedFamily findFamily(Long familyId) {
        return breedFamilyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Breed family " + familyId + " was not found."));
    }

    private BreedFamilyResponse toResponse(BreedFamily family) {
        return new BreedFamilyResponse(
                family.getId(),
                family.getName(),
                family.getDisplayOrder(),
                breedRepository.countByFamilyId(family.getId()),
                family.getCreatedDate()
        );
    }
}
