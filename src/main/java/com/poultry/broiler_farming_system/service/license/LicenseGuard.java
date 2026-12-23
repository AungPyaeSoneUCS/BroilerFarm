// ============================================================================
// DESTINATION:
//   src/main/java/com/poultry/broiler_farming_system/service/license/LicenseGuard.java
//
// CHANGES:
//   P1  assertCapacityFits is now @Transactional(propagation = MANDATORY).
//       It used to be plain @Transactional (REQUIRED) on a class annotated
//       @Transactional(readOnly = true), which failed two ways:
//         (a) called with no active transaction, it started and COMMITTED its
//             own -- releasing the pessimistic lock on return, BEFORE the farm
//             insert it was protecting. The lock bought nothing.
//         (b) called from a read-only transaction, it joined and inherited
//             readOnly, so the farm insert then blew up at flush time.
//       MANDATORY makes a wrong call site fail immediately and loudly, on the
//       first test run, instead of silently under concurrent load.
//   P1  assertCapacityFits now also rejects a null licence capacity rather
//       than NPEing on the unboxing.
//   --  Everything else is unchanged, including the deliberate ABSENCE of any
//       sell-path method. That absence is the implementation of the rule.
// ============================================================================
package com.poultry.broiler_farming_system.service.license;

import com.poultry.broiler_farming_system.entity.Batch;
import com.poultry.broiler_farming_system.entity.Farm;
import com.poultry.broiler_farming_system.entity.License;
import com.poultry.broiler_farming_system.entity.enums.LicenseStatus;
import com.poultry.broiler_farming_system.exception.ExpiredLicenseException;
import com.poultry.broiler_farming_system.exception.InvalidRequestStateException;
import com.poultry.broiler_farming_system.exception.ResourceNotFoundException;
import com.poultry.broiler_farming_system.repository.FarmRepository;
import com.poultry.broiler_farming_system.repository.LicenseRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * The single answer to "is this farmer's licence good enough for what they are
 * about to do?".
 *
 * <p>Deliberately modelled on {@code BatchAvailabilityService}: one class every
 * route must agree with, rather than an {@code if (expired)} scattered across
 * FarmServiceImpl, BatchServiceImpl and PaymentTransactionServiceImpl. Those
 * three would drift, and the drift would be invisible until a farmer hit the
 * one path that forgot to check.
 *
 * <h2>The rule is per-ACTION, not per-licence</h2>
 *
 * <p>The instinct is a single {@code boolean licenceValid} consulted
 * everywhere. That instinct produces exactly the bug the sell-exception rule
 * exists to prevent, so this class has no such method. What it has instead is
 * one method per action, and the expiry matrix is:
 *
 * <table>
 *   <tr><th>Action</th><th>Expired licence</th></tr>
 *   <tr><td>Register a new farm</td><td>BLOCKED</td></tr>
 *   <tr><td>Start a new batch</td><td>BLOCKED</td></tr>
 *   <tr><td>Pay the batch-registration premium</td><td>BLOCKED</td></tr>
 *   <tr><td>Upgrade the account to PAID</td><td>BLOCKED</td></tr>
 *   <tr><td><b>Sell birds from a running batch</b></td><td><b>ALLOWED</b></td></tr>
 *   <tr><td>Post / offer / accept an order for those birds</td><td>ALLOWED</td></tr>
 *   <tr><td>Pay a posting-extension fee</td><td>ALLOWED</td></tr>
 *   <tr><td>Daily logs, medication, mortality on a running batch</td><td>ALLOWED</td></tr>
 * </table>
 *
 * <p>As of this revision every BLOCKED row above is genuinely blocked. Until it,
 * none of them were: nothing called this class at all, so the matrix described
 * intent rather than behaviour and the sell exception was a live loophole
 * (expired licence -> register farm -> start batch -> sell). The call sites are
 * now FarmServiceImpl.createFarm, FarmServiceImpl.startNextBatch,
 * BatchServiceImpl.startBatch and
 * PaymentTransactionServiceImpl.applyApprovalEffect.
 *
 * <h2>Why selling is allowed, and why that is not a loophole</h2>
 *
 * <p>A broiler cycle is ~40 days and the premium was already paid at day 0. A
 * licence expiring on day 35 is an administrative event; the birds are still
 * alive, still eating, and still worth money on day 40. Blocking the sale would
 * not enforce anything -- the flock exists either way -- it would only destroy
 * the farmer's ability to recover the cost of a batch they were legally
 * permitted to place. The pressure to renew belongs at the START of the next
 * cycle, where it actually changes behaviour, not at the end of one already
 * paid for.
 *
 * <p>This does not leave a hole, because the enabling actions are all blocked.
 * A farmer with an expired licence cannot place new birds, so the population
 * they may sell is strictly the one they already had, and it only shrinks. The
 * exception closes itself: sell the flock, and there is nothing left to sell
 * until the licence is renewed.
 *
 * <p><b>Consequently there is no {@code requireLicenceForSale(...)} method
 * here, and the sell routes must not call this class at all.</b> That absence
 * is the implementation of the rule. Adding a check to
 * {@code BatchAvailabilityService}, {@code SalesPostServiceImpl},
 * {@code BuyRequestOfferServiceImpl}, {@code MarketplaceOrderServiceImpl} or
 * the offline-sale path in {@code BatchProfitServiceImpl} would silently
 * reinstate the behaviour this rule forbids. If you are reading this because
 * you are about to add one: don't.
 *
 * <h2>Effective status is computed, never trusted</h2>
 *
 * <p>{@code licenses.status} is a stored convenience for admin filtering. It
 * can lag reality -- the nightly sweep has not run, or the app was down over
 * the expiry date. Every method here recomputes from {@code expiry_date}
 * against the current date, so a guard decision never depends on a scheduled
 * job having fired. The sweep exists to keep the column honest for reporting,
 * not to make the guard work.
 *
 * <p>{@link Clock} is injected rather than calling {@code LocalDate.now()},
 * matching {@code ClockConfig}: expiry logic is exactly the kind of thing that
 * needs testing at a simulated date without moving the OS clock.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LicenseGuard {

    private static final Logger log = LoggerFactory.getLogger(LicenseGuard.class);

    /** Farmers are warned this many days out; purely informational. */
    public static final int EXPIRY_WARNING_DAYS = 30;

    private final LicenseRepository licenseRepository;
    private final FarmRepository farmRepository;
    private final Clock clock;

    // ---- status ------------------------------------------------------------

    /**
     * The licence's status as of today, ignoring a stale stored value.
     *
     * <p>REVOKED and PENDING_VERIFICATION are terminal-ish administrative
     * states and win over date arithmetic: a revoked licence is not "active
     * until it expires".
     */
    public LicenseStatus effectiveStatus(License licence) {
        if (licence.getStatus() == LicenseStatus.REVOKED
                || licence.getStatus() == LicenseStatus.PENDING_VERIFICATION
                || licence.getStatus() == LicenseStatus.REJECTED) {
            return licence.getStatus();
        }
        LocalDate today = LocalDate.now(clock);
        // Expiry date is inclusive: a licence expiring today is still good
        // today. Farmers read the printed date on the document, and it says
        // the licence runs THROUGH that day.
        return licence.getExpiryDate().isBefore(today)
                ? LicenseStatus.EXPIRED
                : LicenseStatus.ACTIVE;
    }

    public boolean isUsableForNewCommitments(License licence) {
        return effectiveStatus(licence) == LicenseStatus.ACTIVE;
    }

    /**
     * Days until expiry; negative once expired. For banners and reminders.
     *
     * <p>ChronoUnit.DAYS, not Period: Period splits the gap into years, months
     * and days, so a licence 45 days out reports getDays() == 15, and any
     * attempt to recombine those parts has to invent a month length. The
     * warning threshold is counted in real days, so measure in real days.
     */
    public long daysUntilExpiry(License licence) {
        return ChronoUnit.DAYS.between(LocalDate.now(clock), licence.getExpiryDate());
    }

    // ---- blocking guards ---------------------------------------------------

    /**
     * Gate for registering a NEW farm under a licence.
     *
     * @throws ExpiredLicenseException if the licence is not usable
     */
    public License requireUsableForFarmRegistration(Long licenceId, Long farmerId) {
        License licence = loadOwned(licenceId, farmerId);
        assertUsable(licence, "ကြက်ခြံအသစ် ထည့်သွင်းရန်");
        return licence;
    }

    /**
     * Gate for starting a NEW batch on an existing farm.
     *
     * <p>Note this is checked at batch START, not on every read of a running
     * batch. A batch already under way is untouched by its licence expiring --
     * that is the whole point of the sale exception, and re-checking here on
     * each access would defeat it through the back door.
     */
    public License requireUsableForNewBatch(Farm farm) {
        License licence = farm.getLicense();
        if (licence == null) {
            throw new InvalidRequestStateException(
                    "ဤကြက်ခြံအတွက် လိုင်စင် သတ်မှတ်ထားခြင်း မရှိပါ။ လိုင်စင် ရွေးချယ်ပြီးမှ ဘတ်ခ်အသစ် စတင်နိုင်ပါသည်။");
        }
        assertUsable(licence, "ဘတ်ခ်အသစ် စတင်ရန်");
        return licence;
    }

    /**
     * Gate for the batch-registration premium fee.
     *
     * <p>Blocking the payment as well as the batch is not redundant: the
     * payment is submitted on a separate route and, if left open, a farmer with
     * an expired licence could bank a paid, approved premium against a batch
     * they will then be refused permission to start -- money taken for
     * something the system will not deliver. Refusing at the payment door keeps
     * that from ever becoming a refund conversation.
     *
     * <p>POSTING_EXTENSION fees deliberately do NOT come through here. That fee
     * keeps a sales post alive, which is part of selling the current flock, and
     * selling is allowed. Routing it through this guard would block the sale of
     * mature birds by an indirect path -- the same outcome the exception rule
     * forbids, arrived at through a fee rather than a check.
     */
    public License requireUsableForPremiumPayment(Batch batch) {
        Farm farm = batch.getFarm();
        if (farm == null || farm.getLicense() == null) {
            throw new InvalidRequestStateException(
                    "ဤဘတ်ခ်အတွက် လိုင်စင် သတ်မှတ်ထားခြင်း မရှိပါ။");
        }
        assertUsable(farm.getLicense(), "ပရီမီယံကြေး ပေးသွင်းရန်");
        return farm.getLicense();
    }

    /**
     * Gate for the account upgrade to PAID.
     *
     * <p>A farmer with no usable licence at all is blocked. A farmer holding
     * several licences of which at least one is active is NOT: the upgrade is
     * account-level, and refusing it because their Bago licence lapsed while
     * their Yangon one is current would punish the wrong thing.
     */
    public void requireAnyUsableLicence(Long farmerId) {
        boolean any = licenseRepository.findByFarmerId(farmerId).stream()
                .anyMatch(this::isUsableForNewCommitments);
        if (!any) {
            throw new ExpiredLicenseException(
                    "ပရီမီယံကြေး ပေးသွင်းရန် — သက်တမ်းရှိသော လိုင်စင် မရှိပါ။ "
                            + "လိုင်စင် သက်တမ်းတိုးပြီးမှ ပြန်လည် ကြိုးစားပါ။");
        }
    }

    // ---- allocation --------------------------------------------------------

    /**
     * Total farm capacity already allocated under a licence, EXCLUDING one farm
     * (pass its id when editing, null when creating).
     */
    public int allocatedCapacity(Long licenceId, Long excludingFarmId) {
        return farmRepository.sumFarmCapacityByLicenseId(licenceId, excludingFarmId);
    }

    public int remainingCapacity(License licence, Long excludingFarmId) {
        return licence.getCapacity() - allocatedCapacity(licence.getId(), excludingFarmId);
    }

    /**
     * Enforces: sum of farm capacities under a licence <= licence capacity.
     *
     * <p>Takes a PESSIMISTIC WRITE lock on the licence row first. Without it,
     * two farm registrations submitted at the same moment both read the same
     * "800 of 2,000 used", both conclude a 1,000-bird farm fits, and both
     * commit -- leaving 1,800 allocated against a 2,000 licence, which is legal
     * only by accident, and 2,600 against the same licence if the numbers are
     * slightly different. The check is a read-then-write on shared state, so it
     * needs the lock; a UNIQUE constraint cannot express "sum of children".
     *
     * <h2>Why MANDATORY, and not the plain @Transactional this used to have</h2>
     *
     * <p>The old annotation was REQUIRED, on a class marked
     * {@code @Transactional(readOnly = true)}. Both of its outcomes were wrong:
     *
     * <ul>
     *   <li><b>No caller transaction</b> -- this method opened its own and
     *       COMMITTED it on return, releasing the row lock BEFORE the farm
     *       insert it was protecting. A concurrent registration then slipped
     *       into exactly the window the lock existed to close, and the guard
     *       silently did nothing.</li>
     *   <li><b>Read-only caller transaction</b> -- this joined it and inherited
     *       {@code readOnly}, so the farm insert failed later at flush with an
     *       error naming the flush, not the cause.</li>
     * </ul>
     *
     * <p>MANDATORY refuses to run outside a caller's transaction at all. A
     * mis-wired call site now throws {@code IllegalTransactionStateException}
     * on its very first invocation, in development, instead of degrading into
     * an over-allocated licence under production load. The contract "call me
     * inside the transaction that inserts the farm" is now enforced by the
     * container rather than by this javadoc.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void assertCapacityFits(Long licenceId, Long excludingFarmId, int requestedCapacity) {
        if (requestedCapacity <= 0) {
            throw new IllegalArgumentException("farmCapacity must be greater than zero.");
        }
        License licence = licenseRepository.findByIdForUpdate(licenceId)
                .orElseThrow(() -> new ResourceNotFoundException("License " + licenceId + " was not found."));

        // ck_licenses_capacity makes this impossible for rows written through
        // the app, but a hand-inserted or partially-migrated row would NPE on
        // the unboxing below -- inside a guard, which is the worst place to
        // discover bad data. Fail with something a human can act on.
        if (licence.getCapacity() == null) {
            throw new InvalidRequestStateException(
                    "လိုင်စင် " + licence.getLicenseNo() + " တွင် ကန့်သတ်ချက် သတ်မှတ်ထားခြင်း မရှိပါ။ "
                            + "အက်ဒမင်ထံ ဆက်သွယ်ပါ။");
        }

        int allocated = allocatedCapacity(licenceId, excludingFarmId);
        int free = licence.getCapacity() - allocated;
        if (requestedCapacity > free) {
            throw new InvalidRequestStateException(
                    "လိုင်စင် ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။ "
                            + "လိုင်စင် စုစုပေါင်း " + licence.getCapacity() + " ကောင်၊ "
                            + "သတ်မှတ်ပြီး " + allocated + " ကောင်၊ "
                            + "ကျန်ရှိ " + Math.max(free, 0) + " ကောင် — "
                            + "တောင်းဆိုထားသည် " + requestedCapacity + " ကောင်။");
        }
    }

    /**
     * Enforces: birds placed in a batch <= that farm's allocated capacity.
     *
     * <p>Checked against the FARM's capacity, not the licence's: the licence
     * ceiling is already spent by {@link #assertCapacityFits}, and checking it
     * again here would let one farm quietly consume another's allocation.
     */
    public void assertChickenCountFits(Farm farm, int chickenCount) {
        Integer capacity = farm.getFarmCapacity();
        if (capacity == null) {
            // A farm predating the migration. Refusing outright would strand
            // it; warn loudly instead so the backfill gets finished.
            log.warn("Farm {} has no farm_capacity set -- skipping the count check."
                    + " Finish the license_management.sql backfill.", farm.getId());
            return;
        }
        if (chickenCount > capacity) {
            throw new InvalidRequestStateException(
                    "ကြက်ခြံ ကန့်သတ်ချက် ကျော်လွန်နေပါသည်။ "
                            + "ခွင့်ပြု " + capacity + " ကောင် — တောင်းဆိုထားသည် " + chickenCount + " ကောင်။");
        }
    }

    // ---- internals ---------------------------------------------------------

    private License loadOwned(Long licenceId, Long farmerId) {
        License licence = licenseRepository.findById(licenceId)
                .orElseThrow(() -> new ResourceNotFoundException("License " + licenceId + " was not found."));
        if (!licence.getFarmer().getId().equals(farmerId)) {
            // Deliberately the same message as "not found": telling a caller
            // that a licence exists but belongs to someone else confirms the
            // existence of another farmer's document.
            throw new ResourceNotFoundException("License " + licenceId + " was not found.");
        }
        return licence;
    }

    private void assertUsable(License licence, String actionMy) {
        LicenseStatus status = effectiveStatus(licence);
        if (status == LicenseStatus.ACTIVE) return;

        String reason = switch (status) {
            case EXPIRED -> "လိုင်စင် သက်တမ်းကုန်ဆုံးနေပါသည် (" + licence.getExpiryDate() + ")။ "
                    + "သက်တမ်းတိုးပြီးမှ ဆက်လက် ဆောင်ရွက်နိုင်ပါသည်။";
            case PENDING_VERIFICATION -> "လိုင်စင်ကို အက်ဒမင်မှ အတည်ပြုခြင်း မပြုရသေးပါ။";
            case REJECTED -> "လိုင်စင်ကို လက်မခံပါ။ အက်ဒမင်ထံ ဆက်သွယ်ပါ။";
            case REVOKED -> "လိုင်စင်ကို ရုပ်သိမ်းထားပါသည်။ အက်ဒမင်ထံ ဆက်သွယ်ပါ။";
            default -> "လိုင်စင် အသုံးပြု၍ မရပါ။";
        };
        throw new ExpiredLicenseException(actionMy + " — " + reason);
    }
}
