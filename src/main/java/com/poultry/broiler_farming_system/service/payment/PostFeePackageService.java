package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.PostFeePackageResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPostFeePackageRequest;

import java.util.List;

public interface PostFeePackageService {

    List<PostFeePackageResponse> listAll();

    List<PostFeePackageResponse> listActive();

    PostFeePackageResponse create(UpsertPostFeePackageRequest request);

    PostFeePackageResponse update(Long packageId, UpsertPostFeePackageRequest request);

    void delete(Long packageId);
}
