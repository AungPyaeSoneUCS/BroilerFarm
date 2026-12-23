package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.PostFeePackageResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPostFeePackageRequest;
import com.poultry.broiler_farming_system.service.payment.PostFeePackageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Admin-only, covered by SecurityConfig's existing "/api/v1/admin/**" ->
// hasRole("ADMIN") rule. Farmers read this same data through
// PostFeePackageController's separate, unrestricted GET.
@RestController
@RequestMapping("/api/v1/admin/post-fee-packages")
@RequiredArgsConstructor
public class AdminPostFeePackageController {

    private final PostFeePackageService postFeePackageService;

    @GetMapping
    public List<PostFeePackageResponse> listAll() {
        return postFeePackageService.listAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PostFeePackageResponse create(@RequestBody UpsertPostFeePackageRequest request) {
        return postFeePackageService.create(request);
    }

    @PutMapping("/{packageId}")
    public PostFeePackageResponse update(
            @PathVariable Long packageId, @RequestBody UpsertPostFeePackageRequest request) {
        return postFeePackageService.update(packageId, request);
    }

    @DeleteMapping("/{packageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long packageId) {
        postFeePackageService.delete(packageId);
    }
}
