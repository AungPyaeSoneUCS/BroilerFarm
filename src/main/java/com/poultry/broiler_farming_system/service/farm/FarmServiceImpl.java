// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/farm/FarmServiceImpl.java
//
// CHANGES:
//   P0  createFarm      now requires a licenceId, calls
//                       LicenseGuard.requireUsableForFarmRegistration and
//                       assertCapacityFits, and writes license / farmCapacity /
//                       location onto the farm row.
//   P0  startNextBatch  now calls LicenseGuard.requireUsableForNewBatch and
//                       assertChickenCountFits before creating the run.
//   P1  startNextBatch  now takes a PESSIMISTIC WRITE lock on the farm row and
//                       reads the latest run from the DATABASE rather than from
//                       the in-memory farm.getBatches() collection.
//
// NOT CHANGED ON PURPOSE:
//   FarmResponse keeps its existing six components. Adding licence fields to it
//   would ripple into every JSP and JS caller of /api/v1/farms; that is a
//   separate, purely presentational change. Nothing here depends on it.
// ============================================================================
package com.poultry.broiler_farming_system.service.farm;

import com.poultry.broiler_farming_system.dto.batch.BatchLiveStockResponse;
import com.poultry.broiler_farming_system.dto.batch.BatchResponse;
import com.poultry.broiler_farming_system.dto.batch.FarmLiveStockResponse;
import com.poultry.broiler_farming_system.dto.farm.CreateFarmRequest;
import com.poultry.broiler_farming_system.dto.farm.FarmResponse;
import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.License;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.BatchStatus;
import com.poultry.broiler_farming_system.entity.enums.UserRole;
import com.poultry.broiler_farming_system.exception.InvalidBatchStateException;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.exception.UnauthorizedActionException;
import com.poultry.broiler_farming_system.repository.BatchRepository;
import com.poultry.broiler_farming_system.repository.FarmRepository;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.service.batch.BatchService;
import com.poultry.broiler_farming_system.service.batch.LiveStockResolver;
import com.poultry.broiler_farming_system.service.license.LicenseGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class FarmServiceImpl implements FarmService {

    // A batch run is "finished" (so the next run may begin) once it reaches
    // one of these terminal states.
    private static final List<BatchStatus> FINISHED_STATUSES = List.of(BatchStatus.COMPLETED, BatchStatus.CANCELLED);

    // The platform is wholesale/bulk only -- same floor as
    // BuyRequestOfferServiceImpl.MIN_ORDER_QUANTITY for a marketplace offer.
    // A farm below this is not a commercial broiler run this platform is
    // built to manage.
    private static final int MIN_INITIAL_CHICKEN_COUNT = 100;

    // Farms per page on the My Farms grid. The cap keeps a hand-edited ?size=
    // from turning the paged query back into a full-table read.
    private static final int DEFAULT_FARM_PAGE_SIZE = 6;
    private static final int MAX_FARM_PAGE_SIZE = 60;

    private final FarmRepository farmRepository;
    private final UserRepository userRepository;
    private final BatchRepository batchRepository;
    private final BatchService batchService;
    private final LiveStockResolver liveStockResolver;
    // The licence gate. Before this field existed, LicenseGuard had zero call
    // sites in the entire codebase and every "BLOCKED" row in its matrix was
    // in practice ALLOWED.
    private final LicenseGuard licenseGuard;

    @Override
    @Transactional(readOnly = true)
    public List<FarmResponse> listMyFarms(Long farmerId) {
        return farmRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<FarmResponse> listMyFarms(Long farmerId, int page, int size) {
        // Sort lives here rather than in the repository method name -- see the
        // note on FarmRepository.findByFarmerId about the name collision.
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                size <= 0 ? DEFAULT_FARM_PAGE_SIZE : Math.min(size, MAX_FARM_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdDate"));

        // Page.map converts the content while preserving totalElements /
        // totalPages, which is what the front-end pager builds its controls from.
        return farmRepository.findByFarmerId(farmerId, pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FarmResponse> listMyActiveFarms(Long farmerId) {
        return farmRepository.findByFarmerIdOrderByCreatedDateDesc(farmerId).stream()
                .map(this::toActiveOnlyResponse)
                // Drop farms left with no running batch at all -- with their
                // batch list emptied by the filter above, they would render as
                // an unselectable blank entry in a picker.
                .filter(farm -> !farm.batches().isEmpty())
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public FarmLiveStockResponse getLiveStock(Long callerId, Long farmId) {
        Farm farm = farmRepository.findById(farmId)
                .orElseThrow(() -> new ResourceNotFoundException("Farm " + farmId + " was not found."));
        requireOwnership(callerId, farm);

        List<Batch> activeBatches = farm.getBatches().stream()
                .filter(b -> b.getStatus() == BatchStatus.ACTIVE)
                .sorted(Comparator.comparing((Batch b) -> b.getBatchNumber() != null ? b.getBatchNumber() : 0)
                        .reversed())
                .toList();

        List<BatchLiveStockResponse> rows = new ArrayList<>();
        int totalLive = 0;
        int totalInitial = 0;
        int unknown = 0;

        for (Batch batch : activeBatches) {
            LiveStockResolver.LiveStock stock = liveStockResolver.tryResolve(batch).orElse(null);
            Integer initial = batch.getInitialChickenCount();
            Integer live = stock != null ? stock.count() : null;

            // Mortality is only meaningful when BOTH ends are known. Null, not
            // zero: "no deaths recorded" and "we cannot tell" are different
            // claims and the UI renders them differently.
            Integer mortality = (live != null && initial != null) ? Math.max(0, initial - live) : null;

            if (live == null) {
                unknown++;
            } else {
                totalLive += live;
                if (initial != null) {
                    totalInitial += initial;
                }
            }

            rows.add(new BatchLiveStockResponse(
                    batch.getId(),
                    batch.getBatchNumber(),
                    batch.getBatchName(),
                    initial,
                    live,
                    mortality,
                    stock != null ? stock.sourceDate() : null,
                    stock != null && stock.logMissingToday()));
        }

        return new FarmLiveStockResponse(
                farm.getId(),
                farm.getFarmName(),
                totalLive,
                totalInitial,
                Math.max(0, totalInitial - totalLive),
                activeBatches.size(),
                unknown,
                rows);
    }

    // Same shape as toResponse, but the embedded batch list is narrowed to the
    // running ones. Kept separate rather than parameterising toResponse so the
    // existing full listing cannot accidentally start hiding history.
    private FarmResponse toActiveOnlyResponse(Farm farm) {
        List<BatchResponse> activeBatches = farm.getBatches().stream()
                .filter(b -> b.getStatus() == BatchStatus.ACTIVE)
                .sorted(Comparator.comparing(
                        (Batch b) -> b.getBatchNumber() != null ? b.getBatchNumber() : 0).reversed())
                .map(batchService::toResponse)
                .toList();
        return new FarmResponse(
                farm.getId(),
                farm.getFarmer().getId(),
                farm.getFarmName(),
                farm.getInitialChickenCount(),
                farm.getCreatedDate(),
                activeBatches
        );
    }

    /**
     * Registers a farm and its first batch run, against one of the farmer's
     * licences.
     *
     * <h2>Order of operations, and why it is this one</h2>
     *
     * <ol>
     *   <li>Shape validation (name, counts) -- cheapest, and it needs no locks.</li>
     *   <li>{@code requireUsableForFarmRegistration} -- ownership AND effective
     *       status. An expired, revoked, rejected or unverified licence stops
     *       here, before any row is written.</li>
     *   <li>{@code assertCapacityFits} -- takes the PESSIMISTIC lock on the
     *       licence row. Called inside THIS transaction (the class-level
     *       {@code @Transactional} guarantees one exists), which is what makes
     *       the lock meaningful: it is still held when the farm is inserted
     *       below, so a concurrent registration reading the same free headroom
     *       has to wait and then sees this one's result.</li>
     *   <li>Insert, then create batch 1.</li>
     * </ol>
     *
     * <p>Step 3 would previously have been a no-op even if it had been called,
     * because {@code assertCapacityFits} was REQUIRED rather than MANDATORY --
     * see that method's javadoc.
     */
    @Override
    public FarmResponse createFarm(Long farmerId, CreateFarmRequest request) {
        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + farmerId + " was not found."));

        if (request == null) {
            throw new IllegalArgumentException("A farm body is required.");
        }
        if (!StringUtils.hasText(request.farmName())) {
            throw new IllegalArgumentException("farmName is required.");
        }
        if (request.initialChickenCount() == null || request.initialChickenCount() <= 0) {
            throw new IllegalArgumentException("initialChickenCount must be greater than zero.");
        }
        if (request.initialChickenCount() < MIN_INITIAL_CHICKEN_COUNT) {
            throw new InvalidRequestStateException(
                    "အနည်းဆုံး ကြက် " + MIN_INITIAL_CHICKEN_COUNT + " ကောင်မှ စတင် မွေးမြူနိုင်ပါသည်။");
        }
        // A farm with no licence is precisely the state the whole licence
        // feature exists to prevent, so this is a hard requirement rather than
        // a nullable convenience. Myanmar message because the farmer sees it.
        if (request.licenseId() == null) {
            throw new InvalidRequestStateException(
                    "ကြက်ခြံအသစ် ထည့်သွင်းရန် — မွေးမြူရေး လိုင်စင် ရွေးချယ်ရန် လိုအပ်ပါသည်။");
        }

        // The shed's permitted ceiling. Defaults to what the farmer intends to
        // place, which is the conservative reading: it claims no more licence
        // headroom than they actually asked to use.
        int capacity = request.farmCapacity() != null ? request.farmCapacity() : request.initialChickenCount();
        if (capacity <= 0) {
            throw new IllegalArgumentException("farmCapacity must be greater than zero.");
        }
        if (request.initialChickenCount() > capacity) {
            throw new InvalidRequestStateException(
                    "ကြက်ခြံ ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။ "
                            + "ခွင့်ပြု " + capacity + " ကောင် — တောင်းဆိုထားသည် "
                            + request.initialChickenCount() + " ကောင်။");
        }

        // Gate 1: is this licence the caller's, and is it usable today?
        License licence = licenseGuard.requireUsableForFarmRegistration(request.licenseId(), farmerId);
        // Gate 2: does the allocation fit under the licence's ceiling? Locks
        // the licence row for the rest of this transaction.
        licenseGuard.assertCapacityFits(licence.getId(), null, capacity);

        Farm farm = new Farm();
        farm.setFarmer(farmer);
        farm.setLicense(licence);
        farm.setFarmName(request.farmName().trim());
        farm.setInitialChickenCount(request.initialChickenCount());
        farm.setFarmCapacity(capacity);
        // A farm registered under a Yangon licence is a Yangon farm unless the
        // farmer says otherwise -- so the licence's region is the default, not
        // a null column that later reads as "unknown" in location analytics.
        farm.setRegion(StringUtils.hasText(request.region()) ? request.region().trim() : licence.getRegion());
        farm.setDistrict(trimToNull(request.district()));
        farm.setTownship(trimToNull(request.township()));
        farm.setWardVillage(trimToNull(request.wardVillage()));
        farm.setAddress(trimToNull(request.address()));

        Farm savedFarm = farmRepository.save(farm);

        // First run is always batch number 1.
        Batch firstBatch = batchService.createBatchForFarm(savedFarm, 1);
        savedFarm.getBatches().add(firstBatch);

        return toResponse(savedFarm);
    }

    /**
     * Starts the next sequential run on an existing farm.
     *
     * <h2>Concurrency</h2>
     *
     * <p>Takes a PESSIMISTIC WRITE lock on the farm row before reading the
     * latest batch number. Two double-clicked requests used to both read
     * {@code max == 2} out of the in-memory {@code farm.getBatches()}
     * collection and both insert a batch 3, after which {@code latestBatch()}
     * is nondeterministic and the farm is running two overlapping cycles in one
     * physical shed. The lock serialises them; the UNIQUE key on
     * {@code (farm_id, batch_number)} added in this revision is the real
     * guarantee behind it.
     *
     * <p>The batch number and the "is the previous run finished?" check are now
     * both read from the DATABASE rather than from the collection, because a
     * collection loaded at the top of the request cannot see a row a concurrent
     * transaction just committed.
     */
    @Override
    public FarmResponse startNextBatch(Long callerId, Long farmId) {
        // Locked read. Ownership is checked after the lock, not before: an
        // unauthorised caller waiting a few milliseconds is a non-problem, and
        // doing it in one query keeps the lock and the entity identical.
        Farm farm = farmRepository.findByIdForUpdate(farmId)
                .orElseThrow(() -> new ResourceNotFoundException("Farm " + farmId + " was not found."));
        requireOwnership(callerId, farm);

        Batch latest = batchRepository.findTopByFarmIdOrderByBatchNumberDesc(farmId).orElse(null);
        if (latest != null && !FINISHED_STATUSES.contains(latest.getStatus())) {
            throw new InvalidBatchStateException(
                    "Farm " + farmId + " still has an unfinished batch (batch "
                            + latest.getBatchNumber() + ", status " + latest.getStatus()
                            + "); finish it before starting a new one.");
        }

        // Gate: a new run is a NEW commitment, so the licence must be usable
        // today. This is the counterpart to the sell exception -- an expired
        // licence stops the next flock going in, while leaving the current one
        // sellable. Checked at START only; a running batch is never re-checked.
        licenseGuard.requireUsableForNewBatch(farm);
        if (farm.getInitialChickenCount() != null) {
            licenseGuard.assertChickenCountFits(farm, farm.getInitialChickenCount());
        }

        int nextNumber = batchRepository.maxBatchNumberByFarmId(farmId) + 1;
        Batch newBatch = batchService.createBatchForFarm(farm, nextNumber);
        farm.getBatches().add(newBatch);

        return toResponse(farm);
    }

    // Mirrors BatchOwnershipGuard.requireOwnership at the farm level -- ADMIN
    // bypasses; otherwise the caller must own the farm.
    private void requireOwnership(Long callerId, Farm farm) {
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new ResourceNotFoundException("User " + callerId + " was not found."));
        if (caller.getRole() == UserRole.ADMIN) {
            return;
        }
        if (!farm.getFarmer().getId().equals(caller.getId())) {
            throw new UnauthorizedActionException(
                    "User " + caller.getId() + " does not own farm " + farm.getId() + ".");
        }
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private FarmResponse toResponse(Farm farm) {
        List<BatchResponse> batches = farm.getBatches().stream()
                // Most recent run first, so the frontend can drive the card
                // off batches[0].
                .sorted(Comparator.comparing(
                        (Batch b) -> b.getBatchNumber() != null ? b.getBatchNumber() : 0).reversed())
                .map(batchService::toResponse)
                .toList();
        return new FarmResponse(
                farm.getId(),
                farm.getFarmer().getId(),
                farm.getFarmName(),
                farm.getInitialChickenCount(),
                farm.getCreatedDate(),
                batches
        );
    }
}
