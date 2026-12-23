package com.poultry.broiler_farming_system.dto.breedfamily;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// JSON @RequestBody -- unlike breeds, a family has no image, so there is no
// reason for this one to be multipart.
public record UpsertBreedFamilyRequest(

        @NotBlank(message = "အမျိုးအစား အမည် ဖြည့်စွက်ပါ။")
        @Size(max = 100, message = "အမျိုးအစား အမည်သည် စာလုံး ၁၀၀ ထက် မပိုရပါ။")
        String name,

        // Optional; null means "put it at the end" -- see BreedFamilyServiceImpl.
        Integer displayOrder
) {
}
