package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.payment.PostFeePackageResponse;
import com.poultry.broiler_farming_system.service.payment.PostFeePackageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Any authenticated user -- populates the package options on the farmer's
// payment request page when Request Type = Posting Extension. Write access
// stays admin-only via AdminPostFeePackageController.
@RestController
@RequestMapping("/api/v1/post-fee-packages")
@RequiredArgsConstructor
public class PostFeePackageController {

    private final PostFeePackageService postFeePackageService;

    @GetMapping
    public List<PostFeePackageResponse> listActive() {
        return postFeePackageService.listActive();
    }
}
