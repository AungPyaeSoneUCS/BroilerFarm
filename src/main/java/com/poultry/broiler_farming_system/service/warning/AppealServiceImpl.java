package com.poultry.broiler_farming_system.service.warning;

import com.poultry.broiler_farming_system.dto.warning.AdminAppealSummaryResponse;
import com.poultry.broiler_farming_system.dto.warning.AppealResponse;
import com.poultry.broiler_farming_system.dto.warning.WarningWithAppealResponse;
import com.poultry.broiler_farming_system.entity.Appeal;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.UserWarning;
import com.poultry.broiler_farming_system.entity.enums.AppealStatus;
import com.poultry.broiler_farming_system.exception.AppealAlreadyResolvedException;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.AppealRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.repository.UserWarningRepository;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional
public class AppealServiceImpl implements AppealService {

    private final UserWarningRepository userWarningRepository;
    private final AppealRepository appealRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public java.util.List<WarningWithAppealResponse> listMyWarnings(Long userId) {
        return userWarningRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .map(warning -> new WarningWithAppealResponse(
                        warning.getId(),
                        warning.getAdmin().getUsername(),
                        warning.getReason(),
                        warning.getCreatedAt(),
                        appealRepository.findByWarningId(warning.getId()).map(this::toAppealResponse).orElse(null)))
                .toList();
    }

    @Override
    public AppealResponse submitAppeal(Long userId, Long warningId, String message) {
        if (!StringUtils.hasText(message)) {
            throw new IllegalArgumentException("message is required.");
        }

        UserWarning warning = userWarningRepository.findById(warningId)
                .orElseThrow(() -> new ResourceNotFoundException("Warning " + warningId + " was not found."));

        if (!warning.getRecipient().getId().equals(userId)) {
            throw new UnauthorizedActionException("You cannot appeal a warning issued to another user.");
        }
        if (appealRepository.existsByWarningId(warningId)) {
            throw new DuplicateResourceException("An appeal has already been submitted for this warning.");
        }

        Appeal appeal = Appeal.builder()
                .warning(warning)
                .message(message.trim())
                .status(AppealStatus.PENDING)
                .build();

        return toAppealResponse(appealRepository.save(appeal));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AdminAppealSummaryResponse> listAppeals(AppealStatus statusFilter, Pageable pageable) {
        Page<Appeal> page = statusFilter != null
                ? appealRepository.findByStatusOrderByCreatedAtDesc(statusFilter, pageable)
                : appealRepository.findAllByOrderByCreatedAtDesc(pageable);
        return page.map(this::toAdminSummary);
    }

    @Override
    public AdminAppealSummaryResponse resolveAppeal(Long adminId, Long appealId, AppealStatus decision, String adminResponse) {
        if (decision != AppealStatus.ACCEPTED && decision != AppealStatus.REJECTED) {
            throw new IllegalArgumentException("decision must be ACCEPTED or REJECTED.");
        }

        Appeal appeal = appealRepository.findById(appealId)
                .orElseThrow(() -> new ResourceNotFoundException("Appeal " + appealId + " was not found."));
        if (appeal.getStatus() != AppealStatus.PENDING) {
            throw new AppealAlreadyResolvedException("Appeal " + appealId + " has already been resolved.");
        }

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + adminId + " was not found."));

        appeal.setStatus(decision);
        appeal.setAdminResponse(StringUtils.hasText(adminResponse) ? adminResponse.trim() : null);
        appeal.setResolvedBy(admin);
        appeal.setResolvedAt(LocalDateTime.now());
        Appeal saved = appealRepository.save(appeal);

        notificationService.notifyAppealResolved(saved);

        return toAdminSummary(saved);
    }

    private AppealResponse toAppealResponse(Appeal appeal) {
        return new AppealResponse(
                appeal.getId(),
                appeal.getWarning().getId(),
                appeal.getMessage(),
                appeal.getStatus(),
                appeal.getAdminResponse(),
                appeal.getCreatedAt(),
                appeal.getResolvedAt(),
                appeal.getResolvedBy() != null ? appeal.getResolvedBy().getUsername() : null);
    }

    private AdminAppealSummaryResponse toAdminSummary(Appeal appeal) {
        User recipient = appeal.getWarning().getRecipient();
        return new AdminAppealSummaryResponse(
                appeal.getId(),
                appeal.getWarning().getId(),
                appeal.getWarning().getReason(),
                recipient.getId(),
                recipient.getUsername(),
                appeal.getMessage(),
                appeal.getStatus(),
                appeal.getAdminResponse(),
                appeal.getCreatedAt());
    }
}
