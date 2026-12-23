package com.poultry.broiler_farming_system.dto.user;

import com.poultry.broiler_farming_system.validation.ValidPhoneNumber;

// phoneNumber follows the same rules as at registration (see PhoneNumbers):
// there is one users.phone_number column, so letting an edit write a value
// that registration would have rejected is just a slower way to get bad data
// in. UserProfileServiceImpl re-checks -- @Valid on the controller is the
// outer gate, not the only one.
public record UpdateProfileRequest(
        String fullName,

        @ValidPhoneNumber
        String phoneNumber,

        String location
) {
}
