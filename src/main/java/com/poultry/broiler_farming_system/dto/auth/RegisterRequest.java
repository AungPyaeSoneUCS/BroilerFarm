package com.poultry.broiler_farming_system.dto.auth;

import com.poultry.broiler_farming_system.validation.ValidPassword;
import com.poultry.broiler_farming_system.validation.ValidPhoneNumber;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// role (subscription tier) is deliberately not a field here -- every
// self-registration lands as FREE (see UserRole/entity defaults); promotion
// to PAID only happens via the payment-approval flow, never via direct
// client input. accountType is a separate axis (GUEST/FARMER) and is
// intentionally client-supplied at registration time.
//
// These constraints are the OUTER gate only, enforced by @Valid on
// AuthController.register. AuthServiceImpl.validateRegisterRequest still
// re-checks the same rules: the service is callable in its own right and must
// not depend on having been reached through an annotated controller.
public record RegisterRequest(
        @NotBlank(message = "fullName is required.")
        @Size(max = 150, message = "fullName must be at most 150 characters.")
        String fullName,

        @NotBlank(message = "username is required.")
        @Size(max = 50, message = "username must be at most 50 characters.")
        String username,

        // @ValidPhoneNumber covers blank/format/length itself and reports which
        // rule failed -- see PhoneNumbers. @Size stays as the storage guard:
        // users.phone_number is VARCHAR(20), so an over-long value is a 400
        // here rather than a truncation error further in.
        @ValidPhoneNumber
        @Size(max = 20, message = "phoneNumber must be at most 20 characters.")
        String phoneNumber,

        // @Email accepts anything structurally valid, which is the right bar
        // for a registration form -- it deliberately does not try to prove the
        // address is deliverable. The length cap matches users.email(150), so
        // an over-long address is rejected as a 400 here rather than surfacing
        // as a database truncation error further in.
        @NotBlank(message = "email is required.")
        @Email(message = "Please enter a valid email address.")
        @Size(max = 150, message = "email must be at most 150 characters.")
        String email,

        // @ValidPassword covers blank/length/strength itself and reports which
        // rule failed -- see PasswordPolicy.
        @ValidPassword
        String password,

        String location,
        String preferredLanguage,
        String accountType
) {
}
