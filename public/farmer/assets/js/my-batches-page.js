/**farmer page */
/* ==========================================================================
   Broiler Farming System — User Dashboard
   My Farms (my-batches.jsp)

   Farm-centric: each farm owns sequential numbered batch runs. One card per
   farm, driven off the farm's latest batch. To run a new batch on a finished
   farm, the farmer pays the premium fee again (same flow as the first batch).
   ========================================================================== */

(function () {
  // Wholesale/bulk platform floor -- mirrors
  // BuyRequestOfferServiceImpl.MIN_ORDER_QUANTITY and this same value's
  // authoritative check, FarmServiceImpl.MIN_INITIAL_CHICKEN_COUNT.
  var MIN_INITIAL_CHICKEN_COUNT = 100;

  var farms = [];
  var paymentsByBatchId = {};
  var stopTargetBatchId = null;

  // The licences currently offerable in the create modal, exactly as the API
  // returned them. Kept as objects (not read back out of the <select>) since
  // the global Myanmar-numeral sweep rewrites digits in rendered text nodes.
  var usableLicenses = [];

  // Why a licence cannot back a new farm. Keyed on the EFFECTIVE status the
  // server computed, so these never contradict LicenseGuard.
  var UNUSABLE_REASON = {
    PENDING_VERIFICATION: 'အက်ဒမင်မှ အတည်ပြုရန် စောင့်ဆိုင်းဆဲ',
    EXPIRED: 'သက်တမ်းကုန်ဆုံးပြီး — သက်တမ်းတိုး လျှောက်ထားပါ',
    REJECTED: 'ငြင်းပယ်ခံရသည် — ပြန်လည် တင်သွင်းပါ',
    REVOKED: 'ရုပ်သိမ်းခံရသည် — အက်ဒမင်ထံ ဆက်သွယ်ပါ'
  };

  // Farm grid pagination -- 6 per page, CLIENT mode. The four summary tiles
  // above the grid are counts over EVERY farm the farmer owns (not just the
  // page on screen), so they're derived from the same unpaged `farms` array
  // the pager slices from -- see renderStats()/renderFarms().
  var farmsPager = window.AdminPagination.create({
    container: '#farmsPagination',
    pageSize: 6,
    scrollTarget: '#farmsListHeader',
    onChange: function () { renderFarms(); }
  });

  // Fallback only. The real threshold arrives per batch as
  // batch.minSellAgeDays, served from app.batch.min-sell-age-days -- the same
  // value BatchAvailabilityService.requireOldEnoughToSell() enforces.
  var READY_TO_SELL_DAY_FALLBACK = 40;

  function readyToSellDay(batch) {
    return batch && batch.minSellAgeDays != null
      ? batch.minSellAgeDays : READY_TO_SELL_DAY_FALLBACK;
  }

  // Day 1 is the start date, matching renderCycleInfo() and the backend's
  // ageInDays(). Null when the batch has never started.
  function batchDayNumber(batch) {
    if (!batch || !batch.startDate) return null;
    var elapsed = daysBetween(batch.startDate, new Date());
    return elapsed === null ? null : Math.max(1, elapsed + 1);
  }

  var batchModalEl = document.getElementById('batchModal');
  var batchModal = batchModalEl ? new bootstrap.Modal(batchModalEl) : null;
  var stopBatchModalEl = document.getElementById('stopBatchModal');
  var stopBatchModal = stopBatchModalEl ? new bootstrap.Modal(stopBatchModalEl) : null;
  var arrivalCareModalEl = document.getElementById('arrivalCareModal');
  var arrivalCareModal = arrivalCareModalEl ? new bootstrap.Modal(arrivalCareModalEl) : null;

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function daysBetween(fromIso, toDate) {
    var from = new Date(fromIso + 'T00:00:00');
    if (isNaN(from.getTime())) return null;
    var ms = toDate.setHours(0, 0, 0, 0) - from.setHours(0, 0, 0, 0);
    return Math.floor(ms / 86400000);
  }

  // The batch a farm's card is driven off: its most recent run. FarmResponse
  // already returns batches most-recent-first, but sort defensively.
  function latestBatch(farm) {
    if (!farm.batches || farm.batches.length === 0) return null;
    return farm.batches.slice().sort(function (a, b) {
      return (b.batchNumber || 0) - (a.batchNumber || 0);
    })[0];
  }

  function deriveState(batch) {
    if (!batch) return 'NOT_SUBMITTED';
    if (batch.status === 'COMPLETED') return 'COMPLETED';
    if (batch.status === 'CANCELLED') return 'CANCELLED';
    if (batch.isStarted) return 'RUNNING';
    var payment = paymentsByBatchId[batch.id];
    if (payment && payment.status === 'APPROVED') return 'APPROVED';
    if (payment && payment.status === 'PENDING') return 'AWAITING_APPROVAL';
    if (payment && payment.status === 'REJECTED') return 'REJECTED';
    return 'NOT_SUBMITTED';
  }

  var STATE_BADGE = {
    RUNNING: 'badge-emerald',
    APPROVED: 'badge-gold',
    AWAITING_APPROVAL: 'badge-muted',
    REJECTED: 'badge-danger-soft',
    NOT_SUBMITTED: 'badge-muted',
    COMPLETED: 'badge-emerald',
    CANCELLED: 'badge-danger-soft'
  };

  var STATE_LABEL = {
    RUNNING: { my: 'လည်ပတ်နေသည်' },
    APPROVED: { my: 'အတည်ပြုပြီး — စတင်နိုင်ပါပြီ' },
    AWAITING_APPROVAL: { my: 'အတည်ပြုရန် စောင့်ဆိုင်းနေသည်' },
    REJECTED: { my: 'ငွေပေးချေမှု ငြင်းပယ်ခံရသည်' },
    NOT_SUBMITTED: { my: 'ငွေပေးချေမှု မတင်ရသေးပါ' },
    COMPLETED: { my: 'ပြီးဆုံးပြီး' },
    CANCELLED: { my: 'ပယ်ဖျက်ပြီး' }
  };

  function statLabelText(state) {
    var l = STATE_LABEL[state] || { my: state };
    return l.my;
  }

  function renderStats() {
    var total = farms.length;
    var running = 0, awaiting = 0, finished = 0;
    farms.forEach(function (f) {
      var state = deriveState(latestBatch(f));
      if (state === 'RUNNING') running++;
      else if (state === 'APPROVED' || state === 'AWAITING_APPROVAL' || state === 'REJECTED' || state === 'NOT_SUBMITTED') awaiting++;
      else if (state === 'COMPLETED' || state === 'CANCELLED') finished++;
    });
    document.getElementById('statTotalBatches').textContent = total;
    document.getElementById('statRunningBatches').textContent = running;
    document.getElementById('statAwaitingBatches').textContent = awaiting;
    document.getElementById('statFinishedBatches').textContent = finished;
  }

  function addDays(dateObj, days) {
    var d = new Date(dateObj.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function formatDate(d) {
    var day = String(d.getDate()).padStart(2, '0');
    var month = String(d.getMonth() + 1).padStart(2, '0');
    var year = d.getFullYear();
    return day + '/' + month + '/' + year;
  }

  // Only shown once the batch has actually started: the real start date and
  // the cycle's final day (start + cycle length - 1). Not shown before start.
  function renderCycleDates(batch, state) {
    if (state !== 'RUNNING' || !batch.startDate || !batch.cycleDurationDays) return '';
    var start = new Date(batch.startDate + 'T00:00:00');
    if (isNaN(start.getTime())) return '';
    // The cycle's final day, inclusive: the start date is day 1, so a 50-day
    // cycle ends on start + 49.
    var end = addDays(start, batch.cycleDurationDays - 1);
    return '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">' +
      '<i class="bi bi-calendar-event"></i> စတင်တဲ့ ရက်: ' + formatDate(start) +
      '</div>' +
      '<div style="font-size:12.5px;color:var(--muted);">' +
      '<i class="bi bi-calendar-check"></i> ပြီးဆုံးမယ့် ရက်: ' + formatDate(end) +
      '</div>';
  }

  function renderCycleInfo(batch, state) {
    if (state !== 'RUNNING' || !batch.startDate || !batch.cycleDurationDays) return '';
    var elapsed = daysBetween(batch.startDate, new Date());
    if (elapsed === null) return '';
    // Day 1 is the start date, so the day number and what's left of the cycle
    // must both count off the SAME number.
    var dayNumber = Math.max(1, elapsed + 1);
    var remaining = Math.max(0, batch.cycleDurationDays - dayNumber);
    return '<div class="mt-1" style="font-size:12.5px;color:var(--emerald-700);font-weight:600;">' +
      dayNumber + ' / ' + batch.cycleDurationDays + ' ရက်မြောက် &middot; ကျန် ' + remaining + ' ရက်' +
      '</div>';
  }

  // Red "ready to sell" badge, top-right of the card, once a running batch
  // reaches the configured minimum selling age.
  function isReadyToSell(batch, state) {
    if (state !== 'RUNNING') return false;
    var day = batchDayNumber(batch);
    return day !== null && day >= readyToSellDay(batch);
  }

  // Counterpart to the badge: a running batch that is NOT yet old enough says
  // so, with the exact number of days left.
  function renderSellEligibility(batch, state) {
    if (state !== 'RUNNING') return '';
    var day = batchDayNumber(batch);
    if (day === null) return '';
    var threshold = readyToSellDay(batch);
    if (day >= threshold) {
      return '<div class="mt-1" style="font-size:12px;color:var(--emerald-700);font-weight:600;">' +
        '<i class="bi bi-check-circle-fill"></i> ရောင်းချနိုင်ပါပြီ (' + threshold + ' ရက်ပြည့်ပြီ)</div>';
    }
    return '<div class="mt-1" style="font-size:12px;color:var(--muted);">' +
      '<i class="bi bi-hourglass-split"></i> ရောင်းရန် ကျန် ' + (threshold - day) + ' ရက် ' +
      '(' + threshold + ' ရက်ပြည့်မှ ရောင်းနိုင်ပါမည်)</div>';
  }

  function renderActionsAndNotice(farm, batch, state) {
    if (state === 'APPROVED') {
      return '<div class="mt-2"><button class="btn btn-gold btn-sm" data-start-batch="' + batch.id + '">' +
        '<i class="bi bi-play-fill"></i> Batch စတင်မည်</button></div>' +
        '<div class="mt-2" style="font-size:11.5px;color:var(--muted);line-height:1.6;">' +
        'ကြက်ခြံအတွက် လိုအပ်သော ကြက်အရေအတွက်နှင့် ဈေးနှုန်းများကို ' +
        '<a href="/farmer/farm-management?tab=estimate">ကုန်ကျစရိတ်ခန့်မှန်းရန်</a>' +
        'တွင် ကြည့်ကာ ဝယ်ယူ သိမ်းဆည်းထားနိုင်ပါသည်။' +
        '</div>';
    }
    if (state === 'RUNNING') {
      return '<div class="mt-2"><button class="btn btn-outline btn-sm" data-stop-batch="' + batch.id + '">' +
        '<i class="bi bi-stop-fill"></i> Batch ရပ်ဆိုင်းမည်</button></div>';
    }
    if (state === 'AWAITING_APPROVAL') {
      return '<div class="mt-2" style="font-size:12px;color:var(--muted);">' +
        'သင့်ငွေပေးချေမှုကို အက်ဒမင်စစ်ဆေးနေဆဲဖြစ်ပါသည်။</div>';
    }
    if (state === 'REJECTED' || state === 'NOT_SUBMITTED') {
      // Opens the payment popup (fragments/premium-payment-modal.jspf) locked
      // to THIS batch, via premium-page.js's exposed window.PremiumPayment --
      // no more navigating to a separate tab. A REJECTED batch reaching here
      // is exactly the "edit and resubmit" path: the modal shows the
      // rejection reason and lets the farmer fill out a fresh request.
      return '<div class="mt-2"><button type="button" class="btn btn-gold btn-sm" data-pay-premium="' + batch.id + '">' +
        '<i class="bi bi-cash-coin"></i> ငွေပေးချေရန်</button></div>';
    }
    if (state === 'COMPLETED' || state === 'CANCELLED') {
      // Finished run -- offer the next batch. It starts as NOT_SUBMITTED and
      // the farmer must pay the premium fee again before starting it.
      return '<div class="mt-2"><button class="btn btn-gold btn-sm" data-new-batch="' + farm.id + '">' +
        '<i class="bi bi-plus-lg"></i> Batch အသစ် စတင်မည်</button></div>';
    }
    return '';
  }

  function renderFarms() {
    var grid = document.getElementById('batchesGrid');

    // Called before the empty-state return below on purpose: paginate() is
    // what redraws (and hides) the control, so skipping it when the list
    // empties would leave a stale pager pointing at pages that no longer exist.
    var pageFarms = farmsPager.paginate(farms);

    if (farms.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-clipboard2-pulse"></i>' +
        '<p>ကြက်ခြံ မရှိသေးပါ။ စတင်ရန် ကြက်ခြံ တစ်ခု ဖန်တီးပါ။</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = pageFarms.map(function (f) {
      var batch = latestBatch(f);
      var state = deriveState(batch);
      var batchNumber = batch && batch.batchNumber != null ? batch.batchNumber : 1;
      var readyBadge = batch && isReadyToSell(batch, state)
        ? '<span class="badge-ready-to-sell">ရောင်းရန်အသင့်</span>' : '';

      return '<div class="col-md-6 col-lg-4">' +
        '<div class="card farm-card" style="padding:16px;height:100%;">' +
        readyBadge +
        '<div style="font-weight:700;color:var(--emerald-900);">' + escapeHtml(f.farmName || ('Farm #' + f.id)) + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">' +
        'Batch နံပါတ်: ' + escapeHtml(batchNumber) +
        '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);">' +
        'ကြက်အရေအတွက်: ' + (f.initialChickenCount != null ? f.initialChickenCount : '-') +
        '</div>' +
        renderCycleDates(batch, state) +
        '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">' +
        '<span class="badge ' + STATE_BADGE[state] + '">' + escapeHtml(statLabelText(state)) + '</span>' +
        '</div>' +
        renderCycleInfo(batch, state) +
        renderSellEligibility(batch, state) +
        renderActionsAndNotice(f, batch, state) +
        '</div>' +
        '</div>';
    }).join('');

    grid.querySelectorAll('[data-start-batch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        startBatch(Number(btn.getAttribute('data-start-batch')));
      });
    });
    grid.querySelectorAll('[data-stop-batch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stopTargetBatchId = Number(btn.getAttribute('data-stop-batch'));
        if (stopBatchModal) stopBatchModal.show();
      });
    });
    grid.querySelectorAll('[data-new-batch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        startNewBatch(Number(btn.getAttribute('data-new-batch')));
      });
    });
    grid.querySelectorAll('[data-pay-premium]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        // window.PremiumPayment.openForBatch is assigned at premium-page.js's
        // file scope, so it always exists by the time a card can be clicked --
        // but that file's own batches/channels fetches are async and can
        // still be in flight (this page's farm cards render off a SEPARATE,
        // unsynchronized fetch pair). openForBatch() itself now waits for
        // that data before populating the modal, so no guard is needed here.
        if (window.PremiumPayment) window.PremiumPayment.openForBatch(Number(btn.getAttribute('data-pay-premium')));
      });
    });
  }

  function loadPaymentTransactions() {
    return window.DashboardUI.authFetch('/api/v1/payment-transactions/me')
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (data) {
        paymentsByBatchId = {};
        (data || [])
          .filter(function (p) { return p.paymentType === 'BATCH_REGISTRATION'; })
          .forEach(function (p) {
            var existing = paymentsByBatchId[p.batchId];
            if (!existing || new Date(p.transactionTimestamp) > new Date(existing.transactionTimestamp)) {
              paymentsByBatchId[p.batchId] = p;
            }
          });
      })
      .catch(function () { paymentsByBatchId = {}; });
  }

  function loadFarms() {
    return window.DashboardUI.authFetch('/api/v1/farms')
      .then(function (response) { return response.json(); })
      .then(function (data) { farms = data || []; })
      .catch(function () {
        farms = [];
        window.DashboardUI.toast('ကြက်ခြံ စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'ကြက်ခြံ စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  /* ---------- licence picker ---------- */

  /**
   * Fetch the caller's licences and classify the outcome.
   *
   * Returns { ok, status, all, usable, error } rather than mutating a shared
   * array, so the caller can tell apart:
   *   ok:false            -- the request failed (403 / 500 / offline).
   *   ok:true, all:[]     -- the farmer genuinely holds no licences.
   *   ok:true, usable:[]  -- licences exist but none qualify today.
   *
   * canStartNewBatch is the SERVER's verdict (LicenseServiceImpl.toResponse,
   * from LicenseGuard's effective status). Filtered on directly rather than
   * re-derived from expiryDate, so this can never offer something the server
   * then refuses.
   */
  function loadUsableLicenses() {
    return window.DashboardUI.authFetch('/api/v1/licenses/me')
      .then(function (response) {
        if (!response.ok) {
          return { ok: false, status: response.status, all: [], usable: [] };
        }
        return response.json().then(function (rows) {
          var all = Array.isArray(rows) ? rows : [];
          return {
            ok: true,
            status: response.status,
            all: all,
            usable: all.filter(function (l) { return l.canStartNewBatch === true; })
          };
        });
      })
      .catch(function (err) {
        console.error('Failed to load /api/v1/licenses/me', err);
        return { ok: false, status: 0, all: [], usable: [], error: err };
      });
  }

  function findLicense(id) {
    for (var i = 0; i < usableLicenses.length; i++) {
      if (String(usableLicenses[i].id) === String(id)) return usableLicenses[i];
    }
    return null;
  }

  function showNotice(html, cls) {
    var box = document.getElementById('batchLicenseNotice');
    box.className = 'alert ' + (cls || 'alert-warning') + ' py-2 px-3 mt-2 mb-0';
    box.style.fontSize = '12.5px';
    box.innerHTML = html;
    box.style.display = '';
  }

  function hideNotice() {
    var box = document.getElementById('batchLicenseNotice');
    box.style.display = 'none';
    box.innerHTML = '';
  }

  function disablePicker(placeholder) {
    var select = document.getElementById('batchLicenseSelect');
    select.innerHTML = '<option value="">' + placeholder + '</option>';
    select.disabled = true;
    document.getElementById('saveBatchBtn').disabled = true;
    document.getElementById('batchLicenseHint').textContent = '';
  }

  function populateLicenseSelect(result) {
    var select = document.getElementById('batchLicenseSelect');
    if (!select) return;

    usableLicenses = result.usable;
    hideNotice();
    document.getElementById('batchLicenseHint').textContent = '';

    // Case 1: the request itself failed.
    if (!result.ok) {
      disablePicker('-- တင်၍ မရပါ --');
      var detail = result.status === 403
        ? 'ဤအကောင့်တွင် လိုင်စင် ကြည့်ရှုခွင့် မရှိပါ (403)။'
        : result.status
          ? 'ဆာဗာမှ အမှား ပြန်ပို့ပါသည် (' + result.status + ')။'
          : 'ဆာဗာနှင့် ဆက်သွယ်၍ မရပါ။';
      showNotice(
        '<i class="bi bi-wifi-off"></i> <strong>လိုင်စင်စာရင်း တင်၍ မရပါ။</strong> ' + detail +
        ' စာမျက်နှာကို refresh လုပ်ကြည့်ပါ။ ဆက်လက် ဖြစ်နေပါက အက်ဒမင်ထံ ဆက်သွယ်ပါ။',
        'alert-danger');
      return;
    }

    // Case 2: no licences at all.
    if (result.all.length === 0) {
      disablePicker('-- လိုင်စင် မရှိပါ --');
      showNotice(
        '<i class="bi bi-exclamation-triangle-fill"></i> လိုင်စင် တစ်ခုမှ မရှိသေးပါ။ ' +
        'ကြက်ခြံ ဖန်တီးရန် အက်ဒမင်မှ အတည်ပြုထားသော လိုင်စင် လိုအပ်ပါသည်။ ' +
        '<a href="/farmer/profile" class="fw-bold">ပရိုဖိုင် စာမျက်နှာတွင် လိုင်စင် ထည့်ရန်</a>');
      return;
    }

    // Case 3: licences exist, none usable -- print WHY, per licence.
    if (result.usable.length === 0) {
      disablePicker('-- အသုံးပြုနိုင်သော လိုင်စင် မရှိပါ --');
      var items = result.all.map(function (l) {
        var reason = UNUSABLE_REASON[l.status] || ('အခြေအနေ ' + l.status);
        return '<li><strong>' + escapeHtml(l.licenseNo) + '</strong> — ' + escapeHtml(reason) + '</li>';
      }).join('');
      showNotice(
        '<i class="bi bi-exclamation-triangle-fill"></i> ' +
        '<strong>လိုင်စင် ' + result.all.length + ' ခု ရှိသော်လည်း ယခု အသုံးပြု၍ မရပါ။</strong>' +
        '<ul class="mb-1 mt-1" style="padding-left:18px;">' + items + '</ul>' +
        '<a href="/farmer/profile" class="fw-bold">ပရိုဖိုင် စာမျက်နှာတွင် စစ်ဆေးရန်</a>');
      return;
    }

    // Case 4: the happy path.
    select.disabled = false;
    document.getElementById('saveBatchBtn').disabled = false;

    var html = '<option value="">-- လိုင်စင် ရွေးချယ်ပါ --</option>';
    usableLicenses.forEach(function (l) {
      html += '<option value="' + l.id + '">' +
        escapeHtml(l.licenseNo) + ' — ' + escapeHtml(l.region) +
        ' (ကျန် ' + escapeHtml(l.remainingCapacity) + ' ကောင်)' +
        '</option>';
    });
    select.innerHTML = html;

    // A licence with zero headroom left is offerable but useless -- warn now
    // rather than at submit.
    var anyRoom = usableLicenses.some(function (l) { return l.remainingCapacity > 0; });
    if (!anyRoom) {
      showNotice(
        '<i class="bi bi-exclamation-triangle-fill"></i> ' +
        'အသုံးပြုနိုင်သော လိုင်စင်များတွင် ကျန်ရှိ ကန့်သတ်ချက် မရှိတော့ပါ။ ' +
        'ကန့်သတ်ချက် တိုးရန် လျှောက်လွှာ တင်ပါ။');
    }

    // One usable licence is the common case; pre-select it.
    if (usableLicenses.length === 1) {
      select.value = String(usableLicenses[0].id);
      onLicenseChange();
    }
  }

  // Also auto-fills #batchAddressInput from the chosen license's own
  // registered address. Left editable afterwards: a specific farm/shed may
  // sit at a more precise address than the license's region-level one.
  function onLicenseChange() {
    var select = document.getElementById('batchLicenseSelect');
    var hint = document.getElementById('batchLicenseHint');
    var addressEl = document.getElementById('batchAddressInput');
    var licence = findLicense(select.value);

    if (!licence) {
      hint.textContent = '';
      if (addressEl) addressEl.value = '';
      return;
    }
    hint.textContent =
      'လိုင်စင် ကန့်သတ်ချက် ' + licence.capacity + ' ကောင် · ' +
      'ကြက်ခြံများတွင် သုံးပြီး ' + licence.allocatedCapacity + ' ကောင် · ' +
      'ကျန် ' + licence.remainingCapacity + ' ကောင်။ ' +
      'သက်တမ်းကုန်ဆုံးရက် ' + licence.expiryDate + '။';
    if (addressEl) addressEl.value = licence.address || '';
  }

  function refreshAll() {
    Promise.all([loadFarms(), loadPaymentTransactions()]).then(function () {
      renderStats();
      renderFarms();
    });
  }

  function saveBatch() {
    var countEl = document.getElementById('batchChickenCountInput');
    var licenseId = document.getElementById('batchLicenseSelect').value;

    // The field accepts Myanmar digits (၅၀၀). toLatinDigits() is applied
    // again here (on top of the input's own value-shadowing) as a fallback in
    // case that shadowing script ever fails to load.
    var rawCount = countEl ? countEl.value.trim() : '';
    var normalizedCount = window.BurmeseNumerals
      ? window.BurmeseNumerals.toLatinDigits(rawCount).trim()
      : rawCount;

    if (!licenseId) {
      window.DashboardUI.toast(
        'မွေးမြူရေး လိုင်စင် ရွေးချယ်ပါ။',
        'Select a farming licence.',
        'bi-exclamation-triangle-fill');
      return;
    }

    if (normalizedCount && !/^\d+$/.test(normalizedCount)) {
      window.DashboardUI.toast(
        'ကြက်အရေအတွက်ကို ဂဏန်းဖြင့် ထည့်သွင်းပါ။',
        'Enter the chicken count as digits.',
        'bi-exclamation-triangle-fill');
      return;
    }
    // Wholesale/bulk platform floor -- mirrors
    // BuyRequestOfferServiceImpl.MIN_ORDER_QUANTITY /
    // FarmServiceImpl.MIN_INITIAL_CHICKEN_COUNT, which is the authoritative
    // check; this just saves the round trip.
    if (normalizedCount && Number(normalizedCount) < MIN_INITIAL_CHICKEN_COUNT) {
      window.DashboardUI.toast(
        'အနည်းဆုံး ကြက် ' + MIN_INITIAL_CHICKEN_COUNT + ' ကောင်မှ စတင် မွေးမြူနိုင်ပါသည်။',
        'Minimum initial chicken count is ' + MIN_INITIAL_CHICKEN_COUNT + ' birds.',
        'bi-exclamation-triangle-fill');
      return;
    }

    // Mirrors LicenseGuard.assertCapacityFits so the farmer is told before the
    // round trip. The server still locks the licence row and re-checks --
    // remainingCapacity here is a snapshot taken when the modal opened.
    var licence = findLicense(licenseId);
    if (licence && normalizedCount && Number(normalizedCount) > licence.remainingCapacity) {
      var message = 'ဤလိုင်စင်တွင် ကျန်ရှိ ' + licence.remainingCapacity +
        ' ကောင်သာ ရှိပါသည်။ တောင်းဆိုထားသည် ' + Number(normalizedCount) + ' ကောင်။';
      window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
      return;
    }

    var addressEl = document.getElementById('batchAddressInput');

    var body = {
      licenseId: Number(licenseId),
      farmName: document.getElementById('batchNameInput').value.trim() || null,
      address: addressEl ? (addressEl.value.trim() || null) : null,
      initialChickenCount: normalizedCount || null
      // farmCapacity deliberately omitted: CreateFarmRequest defaults it to
      // initialChickenCount, which claims no more licence headroom than the
      // farmer actually asked to use.
    };
    if (body.initialChickenCount) body.initialChickenCount = Number(body.initialChickenCount);

    var saveBtn = document.getElementById('saveBatchBtn');
    saveBtn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/farms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ကြက်ခြံ ဖန်တီး၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (batchModal) batchModal.hide();
        document.getElementById('batchForm').reset();
        refreshAll();
        window.DashboardUI.toast('ကြက်ခြံ ဖန်တီးပြီးပါပြီ။', 'ကြက်ခြံ ဖန်တီးပြီးပါပြီ။');
      })
      .catch(function () {
        window.DashboardUI.toast('ကြက်ခြံ ဖန်တီး၍ မရပါ။', 'ကြက်ခြံ ဖန်တီး၍ မရပါ။', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        saveBtn.disabled = false;
      });
  }

  function startNewBatch(farmId) {
    window.DashboardUI.authFetch('/api/v1/farms/' + farmId + '/new-batch', { method: 'POST' })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'Batch အသစ် စတင်၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        refreshAll();
        window.DashboardUI.toast('Batch အသစ် ဖန်တီးပြီးပါပြီ။ Premium ကြေး ပေးချေပါ။', 'Batch အသစ် ဖန်တီးပြီးပါပြီ။ Premium ကြေး ပေးချေပါ။');
      })
      .catch(function () {
        window.DashboardUI.toast('Batch အသစ် စတင်၍ မရပါ။', 'Batch အသစ် စတင်၍ မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function startBatch(batchId) {
    window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/start', { method: 'POST' })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'Batch စတင်၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        refreshAll();
        window.DashboardUI.toast('Batch စတင်ပြီးပါပြီ။', 'Batch စတင်ပြီးပါပြီ။');
        // Instant popup, not a toast: the arrival-water reminder needs an
        // explicit acknowledgement. Also persisted server-side and shown on
        // the dashboard until dismissed, so missing this popup isn't the
        // farmer's only chance to see it.
        if (arrivalCareModal) arrivalCareModal.show();
      })
      .catch(function () {
        window.DashboardUI.toast('Batch စတင်၍ မရပါ။', 'Batch စတင်၍ မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function stopBatch(finalStatus) {
    if (stopTargetBatchId === null) return;
    var batchId = stopTargetBatchId;

    window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ finalStatus: finalStatus })
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'Batch ရပ်ဆိုင်း၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (stopBatchModal) stopBatchModal.hide();
        stopTargetBatchId = null;
        refreshAll();
        window.DashboardUI.toast('Batch ရပ်ဆိုင်းပြီးပါပြီ။', 'Batch ရပ်ဆိုင်းပြီးပါပြီ။');
      })
      .catch(function () {
        window.DashboardUI.toast('Batch ရပ်ဆိုင်း၍ မရပါ။', 'Batch ရပ်ဆိုင်း၍ မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    refreshAll();

    document.getElementById('addBatchBtn').addEventListener('click', function () {
      document.getElementById('batchForm').reset();
      var numDisplay = document.getElementById('batchNumberDisplay');
      if (numDisplay) numDisplay.value = '1';

      // Show the modal immediately and fill the picker when the fetch lands.
      disablePicker('တင်နေသည်...');
      hideNotice();

      if (batchModal) batchModal.show();
      loadUsableLicenses().then(populateLicenseSelect);
    });

    document.getElementById('batchLicenseSelect').addEventListener('change', onLicenseChange);
    document.getElementById('saveBatchBtn').addEventListener('click', saveBatch);
    document.getElementById('confirmCompleteBatchBtn').addEventListener('click', function () { stopBatch('COMPLETED'); });

    document.addEventListener('dashboardlangchange', function () {
      renderStats();
      renderFarms();
    });
  });
})();
