package com.poultry.broiler_farming_system.service.payment;

import com.poultry.broiler_farming_system.dto.payment.PaymentChannelResponse;
import com.poultry.broiler_farming_system.dto.payment.UpsertPaymentChannelRequest;
import com.poultry.broiler_farming_system.entity.PaymentChannel;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.PaymentChannelRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentChannelServiceImpl implements PaymentChannelService {

    private final PaymentChannelRepository paymentChannelRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PaymentChannelResponse> listAll() {
        return paymentChannelRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentChannelResponse> listActive() {
        return paymentChannelRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public PaymentChannelResponse create(UpsertPaymentChannelRequest request) {
        requireFields(request);
        paymentChannelRepository.findByMethodNameIgnoreCase(request.methodName().trim())
                .ifPresent(existing -> {
                    throw new DuplicateResourceException(
                            "A payment channel named '" + request.methodName() + "' already exists.");
                });

        PaymentChannel channel = new PaymentChannel();
        applyFields(channel, request);
        return toResponse(paymentChannelRepository.save(channel));
    }

    @Override
    public PaymentChannelResponse update(Long channelId, UpsertPaymentChannelRequest request) {
        requireFields(request);
        PaymentChannel channel = paymentChannelRepository.findById(channelId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment channel " + channelId + " was not found."));

        paymentChannelRepository.findByMethodNameIgnoreCase(request.methodName().trim())
                .filter(existing -> !existing.getId().equals(channelId))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException(
                            "A payment channel named '" + request.methodName() + "' already exists.");
                });

        applyFields(channel, request);
        return toResponse(paymentChannelRepository.save(channel));
    }

    @Override
    public void delete(Long channelId) {
        if (!paymentChannelRepository.existsById(channelId)) {
            throw new ResourceNotFoundException("Payment channel " + channelId + " was not found.");
        }
        // Hard delete: existing PaymentTransaction rows are unaffected
        // since paymentMethod/paymentPhoneNumber are snapshots, not a
        // foreign key -- see PaymentTransaction's Javadoc. If you'd rather
        // never lose a channel's history, set isActive=false via update()
        // instead of calling this.
        paymentChannelRepository.deleteById(channelId);
    }

    private void requireFields(UpsertPaymentChannelRequest request) {
        if (!StringUtils.hasText(request.methodName())) {
            throw new IllegalArgumentException("methodName is required.");
        }
        if (!StringUtils.hasText(request.phoneNumber())) {
            throw new IllegalArgumentException("phoneNumber is required.");
        }
    }

    private void applyFields(PaymentChannel channel, UpsertPaymentChannelRequest request) {
        channel.setMethodName(request.methodName().trim());
        channel.setPhoneNumber(request.phoneNumber().trim());
        channel.setIsActive(request.isActive() != null ? request.isActive() : Boolean.TRUE);
        channel.setDisplayOrder(request.displayOrder() != null ? request.displayOrder() : 0);
    }

    private PaymentChannelResponse toResponse(PaymentChannel channel) {
        return new PaymentChannelResponse(
                channel.getId(),
                channel.getMethodName(),
                channel.getPhoneNumber(),
                channel.getIsActive(),
                channel.getDisplayOrder()
        );
    }
}
