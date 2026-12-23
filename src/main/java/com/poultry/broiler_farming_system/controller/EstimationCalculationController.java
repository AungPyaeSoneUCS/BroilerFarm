package com.poultry.broiler_farming_system.controller;

import com.poultry.broiler_farming_system.dto.estimation.EstimationCalculationResult;
import com.poultry.broiler_farming_system.service.estimation.EstimationCalculationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Ad-hoc calculator: GET /api/v1/estimation-calculation?chickCount=1000
 * Always uses whatever prices are currently set in estimation_base_config
 * and estimation_medicine_config -- fully dynamic, no batch required.
 */
@RestController
@RequestMapping("/api/v1/estimation-calculation")
@RequiredArgsConstructor
public class EstimationCalculationController {

    private final EstimationCalculationService estimationCalculationService;

    @GetMapping
    public EstimationCalculationResult calculate(@RequestParam int chickCount) {
        return estimationCalculationService.calculate(chickCount);
    }
}
