package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.estimation.EstimationConfigResponse;
import com.poultry.broiler_farming_system.service.estimation.EstimationConfigService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/estimation-config")
@RequiredArgsConstructor
public class EstimationConfigController {

    private final EstimationConfigService estimationConfigService;

    @GetMapping
    public EstimationConfigResponse getConfig() {
        return estimationConfigService.getConfig();
    }
}
