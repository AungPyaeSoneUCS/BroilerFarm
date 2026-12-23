package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.PostFeePackageResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPostFeePackageRequest;
import com.poultry.broiler_farming_system.entity.PostFeePackage;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.PostFeePackageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PostFeePackageServiceImpl implements PostFeePackageService {

    private final PostFeePackageRepository postFeePackageRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PostFeePackageResponse> listAll() {
        return postFeePackageRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostFeePackageResponse> listActive() {
        return postFeePackageRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public PostFeePackageResponse create(UpsertPostFeePackageRequest request) {
        PostFeePackage pkg = new PostFeePackage();
        applyFields(pkg, request);
        return toResponse(postFeePackageRepository.save(pkg));
    }

    @Override
    public PostFeePackageResponse update(Long packageId, UpsertPostFeePackageRequest request) {
        PostFeePackage pkg = postFeePackageRepository.findById(packageId)
                .orElseThrow(() -> new ResourceNotFoundException("Post fee package " + packageId + " was not found."));
        applyFields(pkg, request);
        return toResponse(postFeePackageRepository.save(pkg));
    }

    @Override
    public void delete(Long packageId) {
        if (!postFeePackageRepository.existsById(packageId)) {
            throw new ResourceNotFoundException("Post fee package " + packageId + " was not found.");
        }
        // Hard delete: past PaymentTransaction rows are unaffected since
        // postingExtensionDurationMonths/amount are snapshots, not a live
        // foreign key. Use isActive=false via update() instead if you'd
        // rather keep the package around but hide it from farmers.
        postFeePackageRepository.deleteById(packageId);
    }

    private void applyFields(PostFeePackage pkg, UpsertPostFeePackageRequest request) {
        if (!StringUtils.hasText(request.packageName())) {
            throw new IllegalArgumentException("packageName is required.");
        }
        if (request.durationMonths() == null || request.durationMonths() < 1) {
            throw new IllegalArgumentException("durationMonths is required and must be at least 1.");
        }
        if (request.feeAmount() == null || request.feeAmount().signum() < 0) {
            throw new IllegalArgumentException("feeAmount is required and must not be negative.");
        }
        pkg.setPackageName(request.packageName().trim());
        pkg.setDurationMonths(request.durationMonths());
        pkg.setFeeAmount(request.feeAmount());
        pkg.setIsActive(request.isActive() != null ? request.isActive() : Boolean.TRUE);
        pkg.setDisplayOrder(request.displayOrder() != null ? request.displayOrder() : 0);
    }

    private PostFeePackageResponse toResponse(PostFeePackage pkg) {
        return new PostFeePackageResponse(
                pkg.getId(),
                pkg.getPackageName(),
                pkg.getDurationMonths(),
                pkg.getFeeAmount(),
                pkg.getIsActive(),
                pkg.getDisplayOrder()
        );
    }
}
