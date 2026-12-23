// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/license/LicenseServiceImpl.java

package com.poultry.broiler_farming_system.service.license;

import com.poultry.broiler_farming_system.dto.license.*;
import com.poultry.broiler_farming_system.entity.*;
import com.poultry.broiler_farming_system.entity.enums.LicenseHistoryAction;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import com.poultry.broiler_farming_system.entity.enums.RequestStatus;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.*;
import com.poultry.broiler_farming_system.service.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * The only class that writes License.capacity / expiryDate / status /
 * versionNo. Every such write goes through {@link #writeHistory}, so the
 * "history instead of overwrite" rule cannot be forgotten by a caller -- there
 * are no callers outside this class.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LicenseServiceImpl implements LicenseService {

    private static final Logger log = LoggerFactory.getLogger(LicenseServiceImpl.class);

    /** Sub-directory under app.upload.dir where licence scans are written. */
    private static final String DOC_DIR = "licenses";

    private final LicenseRepository licenseRepository;
    private final LicenseHistoryRepository historyRepository;
    private final LicenseRenewalRequestRepository renewalRepository;
    private final LicenseCapacityChangeRequestRepository capacityRepository;
    private final FarmRepository farmRepository;
    private final UserRepository userRepository;
    private final LicenseGuard licenseGuard;
    private final FileStorageService fileStorageService;
    private final Clock clock;

    // ========================================================================
    // FARMER
    // ========================================================================

    @Override
    @Transactional
    public LicenseResponse create(Long farmerId, CreateLicenseRequest request, MultipartFile document) {
        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + farmerId + " was not found."));

        if (!StringUtils.hasText(request.licenseNo())) {
            throw new IllegalArgumentException("licenseNo is required.");
        }
        validateCoreFields(request.region(), request.capacity(), request.issueDate(), request.expiryDate());

        String licenseNo = request.licenseNo().trim();
        // A licence number is issued once by the authority. Two farmers holding
        // it is a typo or fraud, and the DB unique key would reject it anyway --
        // catching it here produces a Myanmar-readable message instead of a
        // constraint violation stack trace.
        //
        // NOTE: this also fires for the caller's OWN rejected licence, which is
        // why resubmit() exists. Do not "fix" that by excluding REJECTED rows
        // from this check -- that would insert a second row for one real-world
        // document and split its history across the two.
        if (licenseRepository.existsByLicenseNo(licenseNo)) {
            throw new DuplicateResourceException(
                    "လိုင်စင်နံပါတ် " + licenseNo + " ကို စနစ်တွင် ရှိပြီးဖြစ်ပါသည်။");
        }

        License licence = new License();
        licence.setFarmer(farmer);
        licence.setLicenseNo(licenseNo);
        applyFarmerEditableFields(licence, request.region(), request.address(),
                request.capacity(), request.issueDate(), request.expiryDate());

        if (document != null && !document.isEmpty()) {
            // store(), not storeDocument(): the licence document is a photo/scan
            // (JPG/PNG), not a PDF -- see FileStorageServiceImpl.store()'s
            // strict image-type check.
            licence.setDocumentUrl(fileStorageService.store(document, DOC_DIR, "license"));
        }

        // Never trust a client-declared status. A farmer cannot verify their own
        // document; that is what an admin is for.
        licence.setStatus(LicenseStatus.PENDING_VERIFICATION);
        licence.setVersionNo(1);

        License saved = licenseRepository.save(licence);
        // Version 1 exists so the history view starts at the beginning rather
        // than at the first change.
        writeHistory(saved, LicenseHistoryAction.ORIGINAL, farmer, "မွေးမြူသူမှ တင်သွင်းသည်");
        return toResponse(saved);
    }

    /**
     * {@inheritDoc}
     *
     * <p>The status check is the entire safety argument for writing this row in
     * place. Past PENDING_VERIFICATION an admin has made a decision about
     * specific values, and farms may already be allocated against the capacity.
     */
    @Override
    @Transactional
    public LicenseResponse updateDraft(Long farmerId, Long licenseId,
                                       UpdateLicenseDraftRequest request, MultipartFile document) {
        License licence = loadOwned(licenseId, farmerId);

        if (licence.getStatus() != LicenseStatus.PENDING_VERIFICATION) {
            throw new InvalidRequestStateException(
                    "လိုင်စင်ကို အက်ဒမင်မှ စစ်ဆေးပြီး ဖြစ်ပါသည်။ ပြင်ဆင်၍ မရတော့ပါ။");
        }

        validateCoreFields(request.region(), request.capacity(), request.issueDate(), request.expiryDate());
        applyFarmerEditableFields(licence, request.region(), request.address(),
                request.capacity(), request.issueDate(), request.expiryDate());
        replaceDocumentIfPresent(licence, document, "license-" + licenseId);

        writeHistory(licence, LicenseHistoryAction.CORRECTED, licence.getFarmer(),
                "အတည်ပြုမည့်မတိုင်မီ မွေးမြူသူမှ ပြင်ဆင်သည်");
        return toResponse(licence);
    }

    @Override
    @Transactional
    public LicenseResponse resubmit(Long farmerId, Long licenseId,
                                    UpdateLicenseDraftRequest request, MultipartFile document) {
        License licence = loadOwned(licenseId, farmerId);

        // REJECTED only. REVOKED is deliberately excluded: that licence was
        // withdrawn by the authority and LicenseStatus documents it as not
        // renewable. A farmer in that position needs the authority, not a form.
        if (licence.getStatus() != LicenseStatus.REJECTED) {
            throw new InvalidRequestStateException(
                    "ငြင်းပယ်ခံရသည့် လိုင်စင်ကိုသာ ပြန်လည် တင်သွင်းနိုင်ပါသည်။");
        }
        if (document == null || document.isEmpty()) {
            throw new IllegalArgumentException(
                    "ပြန်လည်တင်သွင်းရာတွင် လိုင်စင် ဓာတ်ပုံ (JPG/PNG) အသစ် လိုအပ်ပါသည်။");
        }

        validateCoreFields(request.region(), request.capacity(), request.issueDate(), request.expiryDate());

        // Captured before it is cleared, so it can go into the history note. A
        // reviewer then sees what was objected to on the RESUBMITTED row itself
        // rather than having to scroll to the older REJECTED one.
        String previousReason = licence.getRejectionReason();

        applyFarmerEditableFields(licence, request.region(), request.address(),
                request.capacity(), request.issueDate(), request.expiryDate());
        replaceDocumentIfPresent(licence, document, "license-" + licenseId);

        licence.setStatus(LicenseStatus.PENDING_VERIFICATION);
        // Cleared because it now describes a document that no longer exists.
        // Not lost: the REJECTED history row still carries it verbatim.
        licence.setRejectionReason(null);
        // reject() has no status guard, so a licence can in principle be
        // rejected after having been verified. Clear the verification stamp too
        // rather than leaving a PENDING_VERIFICATION row that claims it was
        // verified by someone on some date.
        licence.setVerifiedAt(null);
        licence.setVerifiedBy(null);

        writeHistory(licence, LicenseHistoryAction.RESUBMITTED, licence.getFarmer(),
                StringUtils.hasText(previousReason)
                        ? "ငြင်းပယ်ခံရပြီးနောက် မွေးမြူသူမှ ပြန်လည်တင်သွင်းသည်: " + previousReason
                        : "ငြင်းပယ်ခံရပြီးနောက် မွေးမြူသူမှ ပြန်လည်တင်သွင်းသည်");
        return toResponse(licence);
    }

    @Override
    public List<LicenseResponse> listMine(Long farmerId) {
        return licenseRepository.findByFarmerIdOrderByExpiryDateDesc(farmerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public LicenseResponse getMine(Long farmerId, Long licenseId) {
        return toResponse(loadOwned(licenseId, farmerId));
    }

    @Override
    public List<LicenseHistoryResponse> historyOf(Long callerId, Long licenseId, boolean isAdmin) {
        License licence = isAdmin ? load(licenseId) : loadOwned(licenseId, callerId);
        return historyRepository.findByLicenseIdOrderByVersionNoDesc(licence.getId()).stream()
                .map(this::toHistoryResponse)
                .toList();
    }

    @Override
    @Transactional
    public LicenseRenewalRequestResponse submitRenewal(Long farmerId, CreateLicenseRenewalRequest request,
                                                       MultipartFile document) {
        License licence = loadOwned(request.licenseId(), farmerId);

        // EXPIRED is explicitly allowed here -- renewing is the documented way
        // back into compliance, and refusing a lapsed farmer would make the
        // expiry rule a trap with no exit.
        LicenseStatus effective = licenseGuard.effectiveStatus(licence);
        if (effective == LicenseStatus.REVOKED || effective == LicenseStatus.REJECTED) {
            throw new InvalidRequestStateException(
                    "ဤလိုင်စင်ကို သက်တမ်းတိုး၍ မရပါ။ အက်ဒမင်ထံ ဆက်သွယ်ပါ။");
        }
        if (effective == LicenseStatus.PENDING_VERIFICATION) {
            throw new InvalidRequestStateException(
                    "လိုင်စင်ကို အက်ဒမင်မှ အတည်ပြုပြီးမှ သက်တမ်းတိုး လျှောက်ထားနိုင်ပါသည်။");
        }

        // One open renewal per licence: two approvals would write two different
        // expiry dates for the same document, and the second would silently win.
        if (renewalRepository.existsByLicenseIdAndStatus(licence.getId(), RequestStatus.PENDING)) {
            throw new InvalidRequestStateException(
                    "ဤလိုင်စင်အတွက် သက်တမ်းတိုး လျှောက်လွှာ စစ်ဆေးဆဲ ရှိနေပါသည်။");
        }

        if (request.requestedExpiry() == null) {
            throw new IllegalArgumentException("requestedExpiry is required.");
        }
        if (!request.requestedExpiry().isAfter(licence.getExpiryDate())) {
            throw new IllegalArgumentException(
                    "တောင်းဆိုသည့် သက်တမ်းသည် လက်ရှိ သက်တမ်း (" + licence.getExpiryDate() + ") ထက် နောက်ကျရပါမည်။");
        }
        if (!request.requestedExpiry().isAfter(LocalDate.now(clock))) {
            throw new IllegalArgumentException("တောင်းဆိုသည့် သက်တမ်းသည် ယနေ့ထက် နောက်ကျရပါမည်။");
        }

        LicenseRenewalRequest renewal = new LicenseRenewalRequest();
        renewal.setLicense(licence);
        renewal.setFarmer(licence.getFarmer());
        renewal.setRequestedExpiry(request.requestedExpiry());
        // Stored against the REQUEST, not the licence. The licence keeps
        // pointing at its current document until an admin approves -- see
        // applyRenewal, which is where the swap actually happens.
        if (document != null && !document.isEmpty()) {
            renewal.setDocumentUrl(fileStorageService.store(
                    document, DOC_DIR, "renewal-" + licence.getId()));
        }
        renewal.setFarmerNote(request.farmerNote());
        renewal.setStatus(RequestStatus.PENDING);

        return toRenewalResponse(renewalRepository.save(renewal));
    }

    @Override
    @Transactional
    public CapacityChangeRequestResponse submitCapacityChange(Long farmerId, CreateCapacityChangeRequest request) {
        License licence = loadOwned(request.licenseId(), farmerId);

        if (request.requestedCapacity() == null || request.requestedCapacity() <= 0) {
            throw new IllegalArgumentException("requestedCapacity must be greater than zero.");
        }
        if (request.requestedCapacity().equals(licence.getCapacity())) {
            throw new IllegalArgumentException("တောင်းဆိုသည့် ကန့်သတ်ချက်သည် လက်ရှိနှင့် တူညီနေပါသည်။");
        }
        if (capacityRepository.existsByLicenseIdAndStatus(licence.getId(), RequestStatus.PENDING)) {
            throw new InvalidRequestStateException(
                    "ဤလိုင်စင်အတွက် ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ စစ်ဆေးဆဲ ရှိနေပါသည်။");
        }

        // A DECREASE must not strand farms that already exist under this
        // licence. Allowing it would leave the farmer licensed for less than
        // they physically hold, with no legal route back to compliance -- the
        // system would be reporting them non-compliant for obeying it.
        int allocated = licenseGuard.allocatedCapacity(licence.getId(), null);
        if (request.requestedCapacity() < allocated) {
            throw new InvalidRequestStateException(
                    "ကန့်သတ်ချက်ကို " + request.requestedCapacity() + " ကောင်သို့ လျှော့၍ မရပါ။ "
                            + "လက်ရှိ ကြက်ခြံများအတွက် သတ်မှတ်ပြီး " + allocated + " ကောင် ရှိနေပါသည်။");
        }

        LicenseCapacityChangeRequest change = new LicenseCapacityChangeRequest();
        change.setLicense(licence);
        change.setFarmer(licence.getFarmer());
        // Read off the licence, never from the client: a client-supplied
        // "current" is either redundant or wrong, and a wrong one becomes the
        // baseline an admin later approves against.
        change.setCurrentCapacity(licence.getCapacity());
        change.setRequestedCapacity(request.requestedCapacity());
        change.setReason(request.reason());
        change.setDocumentUrl(request.documentUrl());
        change.setStatus(RequestStatus.PENDING);

        return toCapacityResponse(capacityRepository.save(change));
    }

    @Override
    public List<LicenseRenewalRequestResponse> listMyRenewals(Long farmerId) {
        return renewalRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId).stream()
                .map(this::toRenewalResponse).toList();
    }

    @Override
    public List<CapacityChangeRequestResponse> listMyCapacityChanges(Long farmerId) {
        return capacityRepository.findByFarmerIdOrderByCreatedAtDesc(farmerId).stream()
                .map(this::toCapacityResponse).toList();
    }

    // ========================================================================
    // ADMIN
    // ========================================================================

    @Override
    public List<LicenseResponse> listAll() {
        return licenseRepository.findAll().stream().map(this::toResponse).toList();
    }

    /**
     * {@inheritDoc}
     *
     * <p>Reads the STORED status column rather than
     * {@link LicenseGuard#effectiveStatus}. That is correct here and would be
     * wrong almost anywhere else: PENDING_VERIFICATION is a genuine stored
     * state that only an admin decision moves, so it cannot drift the way
     * ACTIVE does when a licence lapses overnight before the sweep runs.
     *
     * <p>A real SQL COUNT, not {@code listAll().size()} -- toResponse issues
     * several queries per row, and this endpoint is polled by every admin page
     * on a 30-second timer.
     */
    @Override
    public long countPendingForAdmin() {
        return licenseRepository.countByStatus(LicenseStatus.PENDING_VERIFICATION);
    }

    @Override
    @Transactional
    public LicenseResponse verify(Long adminId, Long licenseId) {
        License licence = load(licenseId);
        if (licence.getStatus() != LicenseStatus.PENDING_VERIFICATION) {
            throw new InvalidRequestStateException(
                    "License " + licenseId + " is " + licence.getStatus() + "; only PENDING_VERIFICATION can be verified.");
        }
        User admin = loadUser(adminId);

        // Verifying a document that already expired does NOT make it usable.
        // Storing ACTIVE here would be a lie the guard would immediately
        // contradict, so record what is true and let the farmer renew.
        boolean alreadyLapsed = licence.getExpiryDate().isBefore(LocalDate.now(clock));
        licence.setStatus(alreadyLapsed ? LicenseStatus.EXPIRED : LicenseStatus.ACTIVE);
        licence.setVerifiedAt(LocalDateTime.now(clock));
        licence.setVerifiedBy(admin);
        licence.setRejectionReason(null);

        writeHistory(licence, LicenseHistoryAction.VERIFIED, admin,
                alreadyLapsed ? "အတည်ပြုသော်လည်း သက်တမ်းကုန်ဆုံးပြီးဖြစ်သည်" : "အက်ဒမင်မှ အတည်ပြုသည်");
        return toResponse(licence);
    }

    @Override
    @Transactional
    public LicenseResponse reject(Long adminId, Long licenseId, String reason) {
        if (!StringUtils.hasText(reason)) {
            throw new IllegalArgumentException("A rejection reason is required.");
        }
        License licence = load(licenseId);
        User admin = loadUser(adminId);

        licence.setStatus(LicenseStatus.REJECTED);
        licence.setRejectionReason(reason.trim());
        writeHistory(licence, LicenseHistoryAction.REJECTED, admin, reason.trim());
        return toResponse(licence);
    }

    @Override
    @Transactional
    public LicenseResponse revoke(Long adminId, Long licenseId, String reason) {
        if (!StringUtils.hasText(reason)) {
            throw new IllegalArgumentException("A revocation reason is required.");
        }
        License licence = load(licenseId);
        User admin = loadUser(adminId);

        licence.setStatus(LicenseStatus.REVOKED);
        licence.setRejectionReason(reason.trim());
        writeHistory(licence, LicenseHistoryAction.REVOKED, admin, reason.trim());

        // Deliberately does NOT touch the farms or their running batches. A
        // revoked licence blocks NEW commitments through LicenseGuard; the
        // birds currently alive under it are a physical fact, and the
        // sell-exception reasoning applies to them for the same reason it
        // applies to an expired licence.
        log.warn("License {} revoked by admin {} -- {} farm(s) under it can no longer start batches.",
                licenseId, adminId, farmRepository.countByLicenseId(licenseId));
        return toResponse(licence);
    }

    @Override
    public List<LicenseRenewalRequestResponse> listPendingRenewals() {
        return renewalRepository.findByStatusOrderByCreatedAtAsc(RequestStatus.PENDING).stream()
                .map(this::toRenewalResponse).toList();
    }

    @Override
    public List<CapacityChangeRequestResponse> listPendingCapacityChanges() {
        return capacityRepository.findByStatusOrderByCreatedAtAsc(RequestStatus.PENDING).stream()
                .map(this::toCapacityResponse).toList();
    }

    @Override
    @Transactional
    public LicenseRenewalRequestResponse reviewRenewal(Long adminId, Long requestId,
                                                       ReviewLicenseRequestRequest review) {
        LicenseRenewalRequest renewal = renewalRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Renewal request " + requestId + " was not found."));
        assertPending(renewal.getStatus(), requestId);
        User admin = loadUser(adminId);
        boolean approve = Boolean.TRUE.equals(review.approve());
        if (!approve && !StringUtils.hasText(review.adminNote())) {
            throw new IllegalArgumentException("ငြင်းပယ်ရာတွင် အကြောင်းရင်း ရေးပါ။");
        }

        renewal.setStatus(approve ? RequestStatus.APPROVED : RequestStatus.REJECTED);
        renewal.setAdminNote(review.adminNote());
        renewal.setReviewedBy(admin);
        renewal.setReviewedAt(LocalDateTime.now(clock));

        if (approve) {
            applyRenewal(renewal.getLicense(), renewal, admin, LicenseHistoryAction.RENEWAL,
                    review.adminNote());
        }
        return toRenewalResponse(renewal);
    }

    @Override
    @Transactional
    public CapacityChangeRequestResponse reviewCapacityChange(Long adminId, Long requestId,
                                                              ReviewLicenseRequestRequest review) {
        LicenseCapacityChangeRequest change = capacityRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Capacity request " + requestId + " was not found."));
        assertPending(change.getStatus(), requestId);
        User admin = loadUser(adminId);
        boolean approve = Boolean.TRUE.equals(review.approve());
        if (!approve && !StringUtils.hasText(review.adminNote())) {
            throw new IllegalArgumentException("ငြင်းပယ်ရာတွင် အကြောင်းရင်း ရေးပါ။");
        }

        change.setStatus(approve ? RequestStatus.APPROVED : RequestStatus.REJECTED);
        change.setAdminNote(review.adminNote());
        change.setReviewedBy(admin);
        change.setReviewedAt(LocalDateTime.now(clock));

        if (approve) {
            applyCapacityChange(change, admin, LicenseHistoryAction.CAPACITY_CHANGE, review.adminNote());
        }
        return toCapacityResponse(change);
    }

    @Override
    @Transactional
    public LicenseResponse reviewRenewalWithCapacity(Long adminId, Long renewalRequestId,
                                                     Long capacityRequestId, String adminNote) {
        LicenseRenewalRequest renewal = renewalRepository.findById(renewalRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Renewal request " + renewalRequestId + " was not found."));
        LicenseCapacityChangeRequest change = capacityRepository.findById(capacityRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Capacity request " + capacityRequestId + " was not found."));
        assertPending(renewal.getStatus(), renewalRequestId);
        assertPending(change.getStatus(), capacityRequestId);

        if (!renewal.getLicense().getId().equals(change.getLicense().getId())) {
            throw new InvalidRequestStateException(
                    "The two requests belong to different licences and cannot be approved together.");
        }
        User admin = loadUser(adminId);
        License licence = renewal.getLicense();

        // Both mutations, then ONE history row and ONE version bump -- because
        // one decision was made. Calling the two single-request methods here
        // would produce two versions and imply a sequence that did not happen.
        assertCapacityApprovable(change);
        licence.setCapacity(change.getRequestedCapacity());
        licence.setExpiryDate(renewal.getRequestedExpiry());
        if (StringUtils.hasText(renewal.getDocumentUrl())) {
            licence.setDocumentUrl(renewal.getDocumentUrl());
        }
        licence.setStatus(LicenseStatus.ACTIVE);

        LocalDateTime now = LocalDateTime.now(clock);
        renewal.setStatus(RequestStatus.APPROVED);
        renewal.setReviewedBy(admin);
        renewal.setReviewedAt(now);
        renewal.setAdminNote(adminNote);
        change.setStatus(RequestStatus.APPROVED);
        change.setReviewedBy(admin);
        change.setReviewedAt(now);
        change.setAdminNote(adminNote);

        writeHistory(licence, LicenseHistoryAction.RENEWAL_AND_CAPACITY_CHANGE, admin,
                StringUtils.hasText(adminNote) ? adminNote
                        : "သက်တမ်းကို " + renewal.getRequestedExpiry() + " အထိ တိုးပြီး ကန့်သတ်ချက်ကို "
                          + change.getCurrentCapacity() + " မှ " + change.getRequestedCapacity()
                          + " သို့ ပြောင်းလဲသည်");
        return toResponse(licence);
    }

    // ========================================================================
    // INTERNALS
    // ========================================================================

    private void applyRenewal(License licence, LicenseRenewalRequest renewal, User admin,
                              LicenseHistoryAction action, String note) {
        licence.setExpiryDate(renewal.getRequestedExpiry());
        if (StringUtils.hasText(renewal.getDocumentUrl())) {
            licence.setDocumentUrl(renewal.getDocumentUrl());
        }
        // This is the unlock: an EXPIRED licence becomes ACTIVE again, and every
        // guarded action opens back up on the next call. Capacity is untouched
        // here, by rule -- there is not even a field to copy from.
        licence.setStatus(LicenseStatus.ACTIVE);
        writeHistory(licence, action, admin,
                StringUtils.hasText(note) ? note : "သက်တမ်းကို " + renewal.getRequestedExpiry() + " အထိ တိုးသည်");
    }

    private void applyCapacityChange(LicenseCapacityChangeRequest change, User admin,
                                     LicenseHistoryAction action, String note) {
        assertCapacityApprovable(change);
        License licence = change.getLicense();
        licence.setCapacity(change.getRequestedCapacity());
        writeHistory(licence, action, admin,
                StringUtils.hasText(note) ? note
                        : "ကန့်သတ်ချက်ကို " + change.getCurrentCapacity() + " မှ "
                          + change.getRequestedCapacity() + " သို့ ပြောင်းလဲသည်");
    }

    /**
     * Re-validates a capacity request at APPROVAL time, not just at submission.
     *
     * <p>Weeks can pass in an admin queue. Two things can have changed in that
     * window, and both produce silent corruption if ignored:
     *
     * <ol>
     *   <li>Another capacity request moved the licence. The admin is approving
     *       "2,000 -> 3,000", not "set it to 3,000 whatever it is now";
     *       applying it blind would discard the intervening change with nobody
     *       seeing it happen.</li>
     *   <li>New farms were registered, so a decrease that was safe at
     *       submission would now strand them.</li>
     * </ol>
     *
     * <p>Locks the licence row: this is the same read-then-write on shared
     * state that LicenseGuard.assertCapacityFits guards, and a farm
     * registration committing between the check and the write would defeat it.
     */
    private void assertCapacityApprovable(LicenseCapacityChangeRequest change) {
        License licence = licenseRepository.findByIdForUpdate(change.getLicense().getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "License " + change.getLicense().getId() + " was not found."));

        if (!licence.getCapacity().equals(change.getCurrentCapacity())) {
            throw new InvalidRequestStateException(
                    "ဤလျှောက်လွှာကို တင်ချိန်တွင် ကန့်သတ်ချက် " + change.getCurrentCapacity()
                            + " ကောင် ဖြစ်ခဲ့သော်လည်း ယခု " + licence.getCapacity()
                            + " ကောင် ဖြစ်နေပါသည်။ လျှောက်လွှာအသစ် တင်ရန် လိုအပ်ပါသည်။");
        }
        int allocated = licenseGuard.allocatedCapacity(licence.getId(), null);
        if (change.getRequestedCapacity() < allocated) {
            throw new InvalidRequestStateException(
                    "ကန့်သတ်ချက်ကို " + change.getRequestedCapacity() + " ကောင်သို့ လျှော့၍ မရပါ။ "
                            + "လက်ရှိ ကြက်ခြံများအတွက် သတ်မှတ်ပြီး " + allocated + " ကောင် ရှိနေပါသည်။");
        }
    }

    /**
     * The rules every farmer-supplied licence body must satisfy.
     *
     * <p>Shared by create / updateDraft / resubmit so the three cannot come to
     * disagree about what a valid licence looks like. licenseNo is NOT checked
     * here: only create accepts one at all.
     */
    private void validateCoreFields(String region, Integer capacity,
                                    LocalDate issueDate, LocalDate expiryDate) {
        if (!StringUtils.hasText(region)) {
            throw new IllegalArgumentException("region is required.");
        }
        if (capacity == null || capacity <= 0) {
            throw new IllegalArgumentException("capacity must be greater than zero.");
        }
        if (issueDate == null || expiryDate == null) {
            throw new IllegalArgumentException("issueDate and expiryDate are required.");
        }
        if (!expiryDate.isAfter(issueDate)) {
            throw new IllegalArgumentException("expiryDate must be after issueDate.");
        }
    }

    /**
     * Writes the fields a farmer is allowed to state about a licence no admin
     * has approved.
     *
     * <p>licenseNo is not among them by construction -- it is not a parameter,
     * so no caller can pass one even by mistake. Same for status and
     * versionNo.
     */
    private void applyFarmerEditableFields(License licence, String region, String address,
                                           Integer capacity, LocalDate issueDate, LocalDate expiryDate) {
        licence.setRegion(region.trim());
        licence.setAddress(StringUtils.hasText(address) ? address.trim() : null);
        licence.setCapacity(capacity);
        licence.setIssueDate(issueDate);
        licence.setExpiryDate(expiryDate);
    }

    /**
     * Store a replacement scan and delete the one it supersedes.
     *
     * <p>Order matters: the new URL is set BEFORE the old file is deleted.
     * FileStorageService.delete is best-effort, so if anything goes wrong the
     * result is an orphaned file rather than a licence pointing at nothing.
     */
    private void replaceDocumentIfPresent(License licence, MultipartFile document, String prefix) {
        if (document == null || document.isEmpty()) {
            return;
        }
        String previous = licence.getDocumentUrl();
        licence.setDocumentUrl(fileStorageService.store(document, DOC_DIR, prefix));
        fileStorageService.delete(previous);
    }

    /**
     * Bumps the version and appends the matching history row.
     *
     * <p>Private, and the only path to a version bump. Nothing writes
     * License.versionNo directly, so a state change without a history row is
     * not expressible in this class.
     */
    private void writeHistory(License licence, LicenseHistoryAction action, User performedBy, String note) {
        int nextVersion = (licence.getVersionNo() == null ? 0 : licence.getVersionNo());
        // ORIGINAL is version 1 as created; every later action increments.
        if (action != LicenseHistoryAction.ORIGINAL) {
            nextVersion = nextVersion + 1;
            licence.setVersionNo(nextVersion);
        }

        LicenseHistory row = new LicenseHistory();
        row.setLicense(licence);
        row.setVersionNo(nextVersion);
        row.setAction(action);
        // Full snapshot, not a delta: this row must be readable on its own
        // years from now without replaying the ones before it.
        row.setCapacity(licence.getCapacity());
        row.setIssueDate(licence.getIssueDate());
        row.setExpiryDate(licence.getExpiryDate());
        row.setStatus(licence.getStatus());
        row.setDocumentUrl(licence.getDocumentUrl());
        row.setNote(note);
        row.setPerformedBy(performedBy);
        historyRepository.save(row);
    }

    private void assertPending(RequestStatus status, Long id) {
        if (status != RequestStatus.PENDING) {
            throw new InvalidRequestStateException(
                    "Request " + id + " is already " + status + " and cannot be reviewed again.");
        }
    }

    private License load(Long id) {
        return licenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("License " + id + " was not found."));
    }

    private License loadOwned(Long id, Long farmerId) {
        License licence = load(id);
        if (!licence.getFarmer().getId().equals(farmerId)) {
            // Same message as not-found on purpose: distinguishing them
            // confirms another farmer's licence exists.
            throw new ResourceNotFoundException("License " + id + " was not found.");
        }
        return licence;
    }

    private User loadUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User " + id + " was not found."));
    }

    // ---- mapping -----------------------------------------------------------

    private LicenseResponse toResponse(License licence) {
        int allocated = licenseGuard.allocatedCapacity(licence.getId(), null);
        LicenseStatus effective = licenseGuard.effectiveStatus(licence);

        // License.farmer is LAZY. Touching it here is safe because every caller
        // runs inside this class's readOnly transaction, so the proxy still has
        // a session. It does mean listAll() issues one farmer SELECT per licence
        // -- acceptable at admin-review volumes, and the fix if it ever is not
        // is a JOIN FETCH on the repository query, NOT dropping these fields:
        // an admin table of licences with no farmer name is unusable.
        //
        // This is also why countPendingForAdmin() does NOT go through here.
        User farmer = licence.getFarmer();

        return new LicenseResponse(
                licence.getId(),
                farmer != null ? farmer.getId() : null,
                farmer != null ? farmer.getFullName() : null,
                farmer != null ? farmer.getUsername() : null,
                farmer != null ? farmer.getProfileImageUrl() : null,
                licence.getLicenseNo(),
                licence.getRegion(),
                licence.getAddress(),
                licence.getCapacity(),
                allocated,
                Math.max(licence.getCapacity() - allocated, 0),
                licence.getIssueDate(),
                licence.getExpiryDate(),
                licenseGuard.daysUntilExpiry(licence),
                licence.getDocumentUrl(),
                // The EFFECTIVE status, never the stored column: showing ACTIVE
                // for a licence that lapsed last night would have the UI
                // contradict the guard the moment anyone clicked anything.
                effective,
                // Null unless REJECTED or REVOKED. Safe to expose because every
                // farmer-facing endpoint reaching this mapper is scoped to the
                // caller's own licences, and withholding it was the actual
                // hazard: a farmer who cannot read the objection resubmits the
                // same document.
                licence.getRejectionReason(),
                licence.getVersionNo(),
                effective == LicenseStatus.ACTIVE,
                renewalRepository.existsByLicenseIdAndStatus(licence.getId(), RequestStatus.PENDING),
                capacityRepository.existsByLicenseIdAndStatus(licence.getId(), RequestStatus.PENDING),
                farmRepository.countByLicenseId(licence.getId())
        );
    }

    private LicenseHistoryResponse toHistoryResponse(LicenseHistory row) {
        return new LicenseHistoryResponse(
                row.getId(), row.getVersionNo(), row.getAction(), row.getCapacity(),
                row.getIssueDate(), row.getExpiryDate(), row.getStatus(), row.getDocumentUrl(),
                row.getNote(),
                row.getPerformedBy() != null ? row.getPerformedBy().getFullName() : null,
                row.getPerformedAt());
    }

    private LicenseRenewalRequestResponse toRenewalResponse(LicenseRenewalRequest r) {
        return new LicenseRenewalRequestResponse(
                r.getId(), r.getLicense().getId(), r.getLicense().getLicenseNo(),
                r.getFarmer().getFullName(), r.getLicense().getExpiryDate(), r.getRequestedExpiry(),
                r.getDocumentUrl(), r.getStatus(), r.getFarmerNote(), r.getAdminNote(),
                r.getReviewedBy() != null ? r.getReviewedBy().getFullName() : null,
                r.getReviewedAt(), r.getCreatedAt());
    }

    private CapacityChangeRequestResponse toCapacityResponse(LicenseCapacityChangeRequest c) {
        return new CapacityChangeRequestResponse(
                c.getId(), c.getLicense().getId(), c.getLicense().getLicenseNo(),
                c.getFarmer().getFullName(), c.getCurrentCapacity(), c.getRequestedCapacity(),
                // Live figure, so an admin sees what the farms actually hold
                // right now rather than at submission time -- it is the number
                // that decides whether a decrease is safe.
                licenseGuard.allocatedCapacity(c.getLicense().getId(), null),
                c.getReason(), c.getDocumentUrl(), c.getStatus(), c.getAdminNote(),
                c.getReviewedBy() != null ? c.getReviewedBy().getFullName() : null,
                c.getReviewedAt(), c.getCreatedAt());
    }
}
