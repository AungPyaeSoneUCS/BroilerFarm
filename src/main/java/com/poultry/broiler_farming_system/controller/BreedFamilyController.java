package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.breedfamily.BreedFamilyResponse;
import com.poultry.broiler_farming_system.dto.breedfamily.UpsertBreedFamilyRequest;
import com.poultry.broiler_farming_system.service.breedfamily.BreedFamilyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Chicken breed families (မျိုးရင်း) (ကြက်မဲ, ဉစားကြက်, ...).
 *
 * <p>GET is open to any authenticated user, matching BreedController: the
 * families label breed data that the farmer and guest breed guides also
 * read. The write endpoints are ADMIN-only via SecurityConfig, the same way
 * the breed writes are.
 */
@RestController
@RequestMapping("/api/v1/breed-families")
@RequiredArgsConstructor
public class BreedFamilyController {

    private final BreedFamilyService breedFamilyService;

    @GetMapping
    public List<BreedFamilyResponse> listFamilies() {
        return breedFamilyService.listFamilies();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BreedFamilyResponse createFamily(@Valid @RequestBody UpsertBreedFamilyRequest request) {
        return breedFamilyService.createFamily(request);
    }

    @PutMapping("/{familyId}")
    public BreedFamilyResponse updateFamily(
            @PathVariable Long familyId,
            @Valid @RequestBody UpsertBreedFamilyRequest request) {
        return breedFamilyService.updateFamily(familyId, request);
    }

    @DeleteMapping("/{familyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFamily(@PathVariable Long familyId) {
        breedFamilyService.deleteFamily(familyId);
    }
}
