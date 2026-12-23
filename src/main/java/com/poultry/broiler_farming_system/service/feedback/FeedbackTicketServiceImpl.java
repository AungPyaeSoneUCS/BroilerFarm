package com.poultry.broiler_farming_system.service.feedback;

import com.poultry.broiler_farming_system.dto.feedback.CreateFeedbackTicketRequest;
import com.poultry.broiler_farming_system.dto.feedback.FeedbackTicketResponse;
import com.poultry.broiler_farming_system.dto.feedback.UpdateFeedbackTicketStatusRequest;
import com.poultry.broiler_farming_system.entity.FeedbackTicket;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.TicketStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.FeedbackTicketRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FeedbackTicketServiceImpl implements FeedbackTicketService {

    // Upper bound on listRecentByStatus so a caller-supplied ?limit= can never
    // turn the dashboard's "show a few" query into a full-table read.
    private static final int MAX_RECENT_LIMIT = 50;

    // Rows per page on the admin Feedback page, and the same style of cap as
    // MAX_RECENT_LIMIT above: without it a hand-edited ?size=100000 would defeat
    // the point of paging at all.
    private static final int DEFAULT_ADMIN_PAGE_SIZE = 5;
    private static final int MAX_ADMIN_PAGE_SIZE = 100;

    private final FeedbackTicketRepository feedbackTicketRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional
    public FeedbackTicketResponse create(Long userId, CreateFeedbackTicketRequest request) {
        if (!StringUtils.hasText(request.content())) {
            throw new IllegalArgumentException("content is required.");
        }

        User submittedBy = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " was not found."));

        FeedbackTicket ticket = new FeedbackTicket();
        ticket.setSubmittedBy(submittedBy);
        ticket.setContent(request.content().trim());

        FeedbackTicket saved = feedbackTicketRepository.save(ticket);
        return toResponse(saved);
    }

    @Override
    public List<FeedbackTicketResponse> listMine(Long userId) {
        return feedbackTicketRepository.findBySubmittedByIdOrderByCreatedDateDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public Page<FeedbackTicketResponse> listAll(TicketStatus status, int page, int size) {
        // Sort lives here, not in the method name, so both branches below share
        // one ordering -- see the repository's note on the name collision.
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                size <= 0 ? DEFAULT_ADMIN_PAGE_SIZE : Math.min(size, MAX_ADMIN_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdDate"));

        Page<FeedbackTicket> tickets = status == null
                ? feedbackTicketRepository.findAll(pageable)
                : feedbackTicketRepository.findAllByStatus(status, pageable);

        // Page.map keeps totalElements/totalPages intact while converting the
        // content, so the JSON envelope the pager reads stays correct.
        return tickets.map(this::toResponse);
    }

    @Override
    public List<FeedbackTicketResponse> listRecentByStatus(TicketStatus status, int limit) {
        if (limit <= 0) {
            return List.of();
        }
        return feedbackTicketRepository
                .findByStatusOrderByCreatedDateDesc(status, PageRequest.of(0, Math.min(limit, MAX_RECENT_LIMIT)))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public long countByStatus(TicketStatus status) {
        return feedbackTicketRepository.countByStatus(status);
    }

    @Override
    @Transactional
    public FeedbackTicketResponse updateStatus(Long ticketId, Long adminId, UpdateFeedbackTicketStatusRequest request) {
        if (request.status() == null) {
            throw new IllegalArgumentException("status is required.");
        }

        FeedbackTicket ticket = feedbackTicketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback ticket " + ticketId + " was not found."));

        // Action လုပ်ပြီးသား Ticket (PENDING မဟုတ်ပါက) ထပ်မံ ပြင်ဆင်ခွင့် မပြုရန် တားဆီးခြင်း
        if (ticket.getStatus() != TicketStatus.PENDING) {
            throw new IllegalStateException("This feedback ticket has already been processed and cannot be updated again.");
        }

        // Reply စာသား (rejectReason) ဖြည့်ထားခြင်း ရှိမရှိ စစ်ဆေးခြင်း
        if (!StringUtils.hasText(request.rejectReason())) {
            throw new IllegalArgumentException("Reply message / reason is required.");
        }

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user " + adminId + " was not found."));

        if (admin.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedActionException(
                    "User " + admin.getId() + " is not an Admin and cannot update feedback tickets.");
        }

        ticket.setStatus(request.status());
        ticket.setHandledByAdmin(admin);
        ticket.setResolvedDate(LocalDateTime.now());

        // Admin ရေးလိုက်သော Reply / Reason စာသားကို သိမ်းဆည်းခြင်း
        ticket.setRejectReason(request.rejectReason().trim());

        if (request.status() == TicketStatus.RESOLVED) {
            notificationService.notifyFeedbackTicketResolved(ticket);
        }

        return toResponse(ticket);
    }

    private FeedbackTicketResponse toResponse(FeedbackTicket ticket) {
        User submittedBy = ticket.getSubmittedBy();
        return new FeedbackTicketResponse(
                ticket.getId(),
                ticket.getContent(),
                ticket.getStatus(),
                ticket.getRejectReason(), // ဤနေရာတွင် Farmer ထံသို့ DB ထဲမှ reply message ပါသွားမည်ဖြစ်ပါသည်
                submittedBy.getFullName(),
                submittedBy.getProfileImageUrl(),
                ticket.getCreatedDate(),
                ticket.getResolvedDate());
    }
}