package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.BulkImportPremiumFeeTiersRequest;
import com.poultry.broiler_farming_system.dto.payment.PremiumFeeTierResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPremiumFeeTierRequest;
import com.poultry.broiler_farming_system.entity.PremiumFeeTier;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.PremiumFeeTierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PremiumFeeTierServiceImpl implements PremiumFeeTierService {

    private final PremiumFeeTierRepository premiumFeeTierRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PremiumFeeTierResponse> listAll() {
        return premiumFeeTierRepository.findAllByOrderByMinChickenCountAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public PremiumFeeTierResponse create(UpsertPremiumFeeTierRequest request) {
        PremiumFeeTier tier = new PremiumFeeTier();
        applyFields(tier, request);
        return toResponse(premiumFeeTierRepository.save(tier));
    }

    @Override
    public PremiumFeeTierResponse update(Long tierId, UpsertPremiumFeeTierRequest request) {
        PremiumFeeTier tier = premiumFeeTierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Premium fee tier " + tierId + " was not found."));
        applyFields(tier, request);
        return toResponse(premiumFeeTierRepository.save(tier));
    }

    @Override
    public void delete(Long tierId) {
        if (!premiumFeeTierRepository.existsById(tierId)) {
            throw new ResourceNotFoundException("Premium fee tier " + tierId + " was not found.");
        }
        premiumFeeTierRepository.deleteById(tierId);
    }

    @Override
    public List<PremiumFeeTierResponse> bulkImport(BulkImportPremiumFeeTiersRequest request) {
        List<PremiumFeeTier> parsed = parseLines(request.rawText());

        // Whole-table replace, matching the "paste the entire rate table,
        // hit Save once" UX on the admin Payment Rules page -- an append
        // would leave stale/duplicate ranges behind every time an admin
        // re-pastes an updated table.
        premiumFeeTierRepository.deleteAll();
        List<PremiumFeeTier> saved = premiumFeeTierRepository.saveAll(parsed);
        return saved.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal findFeeForChickenCount(Integer chickenCount) {
        if (chickenCount == null) {
            return null;
        }
        return premiumFeeTierRepository
                .findByMinChickenCountLessThanEqualAndMaxChickenCountGreaterThanEqual(chickenCount, chickenCount)
                .stream()
                .findFirst()
                .map(PremiumFeeTier::getFeeAmount)
                .orElse(null);
    }

    private void applyFields(PremiumFeeTier tier, UpsertPremiumFeeTierRequest request) {
        requirePositive(request.minChickenCount(), "minChickenCount");
        requirePositive(request.maxChickenCount(), "maxChickenCount");
        if (request.maxChickenCount() < request.minChickenCount()) {
            throw new IllegalArgumentException("maxChickenCount must be >= minChickenCount.");
        }
        if (request.feeAmount() == null || request.feeAmount().signum() < 0) {
            throw new IllegalArgumentException("feeAmount is required and must not be negative.");
        }
        tier.setMinChickenCount(request.minChickenCount());
        tier.setMaxChickenCount(request.maxChickenCount());
        tier.setFeeAmount(request.feeAmount());
    }

    private void requirePositive(Integer value, String fieldName) {
        if (value == null || value < 0) {
            throw new IllegalArgumentException(fieldName + " is required and must not be negative.");
        }
    }

    // Parses lines like "0-500=15000". Unlike the old SystemConfiguration
    // text-blob parser (which silently skipped malformed lines since it was
    // a soft config value), this throws with the exact bad line included --
    // bulk-import is a direct data-entry action now, so a typo should be
    // reported immediately rather than silently dropped.
    private List<PremiumFeeTier> parseLines(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            throw new IllegalArgumentException("rawText is required and must contain at least one tier line.");
        }

        List<PremiumFeeTier> tiers = new ArrayList<>();
        String[] lines = rawText.split("\\r?\\n");
        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                continue;
            }

            String[] rangeAndFee = line.split("=");
            if (rangeAndFee.length != 2) {
                throw new IllegalArgumentException(
                        "Malformed line (expected 'min-max=fee'): '" + line + "'");
            }
            String[] range = rangeAndFee[0].split("-");
            if (range.length != 2) {
                throw new IllegalArgumentException(
                        "Malformed range (expected 'min-max'): '" + line + "'");
            }

            try {
                int min = Integer.parseInt(range[0].trim());
                int max = Integer.parseInt(range[1].trim());
                BigDecimal fee = new BigDecimal(rangeAndFee[1].trim());
                if (max < min) {
                    throw new IllegalArgumentException("max is less than min on line: '" + line + "'");
                }
                if (fee.signum() < 0) {
                    throw new IllegalArgumentException("fee must not be negative on line: '" + line + "'");
                }
                tiers.add(PremiumFeeTier.builder()
                        .minChickenCount(min)
                        .maxChickenCount(max)
                        .feeAmount(fee)
                        .build());
            } catch (NumberFormatException ex) {
                throw new IllegalArgumentException("Malformed number on line: '" + line + "'");
            }
        }

        if (tiers.isEmpty()) {
            throw new IllegalArgumentException("No valid tier lines found in rawText.");
        }
        return tiers;
    }

    private PremiumFeeTierResponse toResponse(PremiumFeeTier tier) {
        return new PremiumFeeTierResponse(
                tier.getId(),
                tier.getMinChickenCount(),
                tier.getMaxChickenCount(),
                tier.getFeeAmount(),
                tier.getUpdatedAt()
        );
    }
}
