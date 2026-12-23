package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.user.ChangePasswordRequest;
import com.poultry.broiler_farming_system.dto.user.CreatePaymentMethodRequest;
import com.poultry.broiler_farming_system.dto.user.PaymentMethodResponse;
import com.poultry.broiler_farming_system.dto.user.ProfileResponse;
import com.poultry.broiler_farming_system.dto.user.UpdatePaymentMethodRequest;
import com.poultry.broiler_farming_system.dto.user.UpdateProfileRequest;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.service.user.UserPaymentMethodService;
import com.poultry.broiler_farming_system.service.user.UserProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users/me")
@RequiredArgsConstructor
public class UserProfileController {

    private final UserProfileService userProfileService;
    private final UserPaymentMethodService paymentMethodService;

    @GetMapping
    public ProfileResponse getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return userProfileService.getProfile(principal.getId());
    }

    // @Valid so UpdateProfileRequest's @ValidPhoneNumber actually runs; without
    // it the annotation is inert and the phone rules would only be enforced by
    // the service's own re-check.
    @PutMapping
    public ProfileResponse updateProfile(
            @AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody UpdateProfileRequest request) {
        return userProfileService.updateProfile(principal.getId(), request);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody ChangePasswordRequest request) {
        userProfileService.changePassword(principal.getId(), request);
    }

    @PostMapping(value = "/photo", consumes = "multipart/form-data")
    public ProfileResponse updatePhoto(
            @AuthenticationPrincipal UserPrincipal principal, @RequestParam("photo") MultipartFile photo) {
        return userProfileService.updatePhoto(principal.getId(), photo);
    }

    // ---- Payment methods (Seller side; auto-filled onto sell posts/offers) ----

    @GetMapping("/payment-methods")
    public List<PaymentMethodResponse> listPaymentMethods(@AuthenticationPrincipal UserPrincipal principal) {
        return paymentMethodService.listMine(principal.getId());
    }

    @PostMapping("/payment-methods")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentMethodResponse addPaymentMethod(
            @AuthenticationPrincipal UserPrincipal principal, @RequestBody CreatePaymentMethodRequest request) {
        return paymentMethodService.add(principal.getId(), request);
    }

    // The handler that did not exist. Ownership is enforced in the service
    // against principal.getId(), never against anything the client sends, so a
    // farmer cannot PUT over another seller's row by guessing its id.
    //
    // No SecurityConfig change is needed for this route: there is no explicit
    // matcher for /api/v1/users/me/**, so it falls through to
    // anyRequest().authenticated() like the GET/POST/DELETE beside it.
    @PutMapping("/payment-methods/{methodId}")
    public PaymentMethodResponse updatePaymentMethod(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long methodId,
            @RequestBody UpdatePaymentMethodRequest request) {
        return paymentMethodService.update(principal.getId(), methodId, request);
    }

    @DeleteMapping("/payment-methods/{methodId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePaymentMethod(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long methodId) {
        paymentMethodService.delete(principal.getId(), methodId);
    }
}
