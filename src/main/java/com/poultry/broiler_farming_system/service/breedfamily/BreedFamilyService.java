package com.poultry.broiler_farming_system.service.breedfamily;

import com.poultry.broiler_farming_system.dto.breedfamily.BreedFamilyResponse;
import com.poultry.broiler_farming_system.dto.breedfamily.UpsertBreedFamilyRequest;

import java.util.List;

public interface BreedFamilyService {

    /** Tab-strip order (displayOrder, then name), each with its breed count. */
    List<BreedFamilyResponse> listFamilies();

    BreedFamilyResponse createFamily(UpsertBreedFamilyRequest request);

    BreedFamilyResponse updateFamily(Long familyId, UpsertBreedFamilyRequest request);

    /**
     * Refuses while any breed still points at the family -- see the impl for
     * why this is not a silent unlink.
     */
    void deleteFamily(Long familyId);
}
