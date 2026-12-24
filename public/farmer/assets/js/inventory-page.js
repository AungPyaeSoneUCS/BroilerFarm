/**farmer page */
/* Farmer > အမြတ်ငွေတွက်ချက်ရန်.

   The page is scoped to ONE ကြက်ခြံ at a time: picking a farm drives the
   batch-profit grid (paged, 6 per page) and the ကျန်ရှိ ကြက်ကောင်ရေ totals.

   REMOVED: the လက်ကျန်ပစ္စည်း (inventory) block -- its batch picker,
   ပစ္စည်းဖြည့်မည် button, restock modal and items table -- along with the
   per-batch live-stock table that sat above it. The /api/v1/inventory
   endpoints still exist; nothing reads or writes them from this page any
   more. */
(function () {
  var FARM_DETAIL_PATH = '/farmer/batch-cost';
  // Matches @PageableDefault(size = 6) on FarmBatchProfitController. Sent
  // explicitly rather than relied upon, so the grid's 3x2 layout does not
  // silently break if that server-side default is ever retuned for another
  // caller.
  var PAGE_SIZE = 6;

  var farms = [];
  var selectedFarmId = null;

  // Batch-profit grid state. batchPage is 0-based, matching Spring's Pageable.
  var batchPage = 0;
  var batchTotalPages = 0;
  var batchTotalElements = 0;

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function bnum(value) {
    if (value == null || value === '') return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // Same formatting the ကုန်ကျစရိတ် page uses (batch-cost-page.js money()), so
  // a figure reads identically in the card and on the detail page it links to.
  function money(value) {
    if (value == null) return '-';
    var n = Number(value);
    if (isNaN(n)) return '-';
    return bnum(n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  function showUpgradeNotice() {
    var content = el('inventoryContent');
    content.innerHTML = '<div class="card empty-state">' +
      '<i class="bi bi-lock-fill"></i>' +
      '<p>Batch တစ်ခု အတည်ပြုပြီး လည်ပတ်နေမှသာ အမြတ်ငွေတွက်ချက်မှုကို ကြည့်ရှုနိုင်ပါသည်။</p>' +
      '</div>';
  }

  // ---- ၁။ ကြက်ခြံ ရွေးချယ်ခြင်း -------------------------------------------

  function populateFarmSelect() {
    var select = el('inventoryFarmSelect');
    var notice = el('inventoryNoFarmNotice');

    if (farms.length === 0) {
      select.style.display = 'none';
      notice.style.display = '';
      selectedFarmId = null;
      renderBatchCards([]);
      renderPagination();
      return;
    }

    select.style.display = '';
    notice.style.display = 'none';
    select.innerHTML = farms.map(function (f) {
      return '<option value="' + f.id + '">' + escapeHtml(f.farmName || ('ကြက်ခြံ #' + f.id)) + '</option>';
    }).join('');

    selectedFarmId = Number(select.value);
    onFarmChanged();
  }

  function onFarmChanged() {
    // A farm the farmer just switched to has its own run count -- staying on
    // page 3 would land them on an empty grid.
    batchPage = 0;
    loadBatchProfits();
  }

  // ---- ၂။ Batch အလိုက် အမြတ် -----------------------------------------------

  function loadBatchProfits() {
    var grid = el('batchProfitGrid');
    if (!selectedFarmId) {
      renderBatchCards([]);
      renderPagination();
      return;
    }

    grid.innerHTML = '<div class="col-12 card text-center" style="padding:30px;color:var(--muted);">' +
      '<span>တင်နေသည်...</span></div>';

    window.DashboardUI.authFetch(
      '/api/v1/farms/' + selectedFarmId + '/batch-profits?page=' + batchPage + '&size=' + PAGE_SIZE)
      .then(function (response) {
        if (!response.ok) throw new Error('batch-profits ' + response.status);
        return response.json();
      })
      .then(function (data) {
        batchTotalPages = data.totalPages || 0;
        batchTotalElements = data.totalElements || 0;
        renderBatchCards(data.content || []);
        renderPagination();
      })
      .catch(function () {
        batchTotalPages = 0;
        batchTotalElements = 0;
        grid.innerHTML = '<div class="col-12 card text-center" style="padding:30px;color:var(--muted);">' +
          '<i class="bi bi-exclamation-triangle-fill"></i>' +
          '<p class="mb-0 mt-2">Batch အမြတ် ရယူ၍မရပါ။</p></div>';
        renderPagination();
      });
  }

  function statusPill(b) {
    if (b.status === 'COMPLETED') return '<span class="badge bg-secondary">ပြီးဆုံး</span>';
    if (b.status === 'CANCELLED') return '<span class="badge bg-danger">ရပ်ဆိုင်း</span>';
    if (b.isStarted === true) return '<span class="badge bg-success">စတင်ပြီး</span>';
    return '<span class="badge bg-secondary">မစတင်ရသေးပါ</span>';
  }

  function costLine(label, value) {
    return '<div class="d-flex justify-content-between">' +
      '<span>' + label + '</span>' +
      '<span>' + money(value) + '</span>' +
      '</div>';
  }

  function renderBatchCards(rows) {
    var grid = el('batchProfitGrid');
    var countLabel = el('batchProfitCountLabel');
    if (!grid) return;

    if (countLabel) {
      countLabel.textContent = batchTotalElements > 0
        ? 'စုစုပေါင်း ' + bnum(batchTotalElements) + ' Batch'
        : '';
    }

    if (rows.length === 0) {
      grid.innerHTML = '<div class="col-12 card text-center" style="padding:30px;color:var(--muted);">' +
        '<div><i class="bi bi-clipboard2-pulse" style="font-size:28px;"></i></div>' +
        '<p class="mb-0 mt-2">ဤကြက်ခြံတွင် Batch မရှိသေးပါ။</p></div>';
      return;
    }

    grid.innerHTML = rows.map(function (b) {
      var name = escapeHtml(b.batchName || ('Batch #' + b.batchId));

      // A batch that has not started yet carries nulls for every money field,
      // not zeros -- so it gets a locked card instead of a cost breakdown.
      // Still rendered (not hidden): a farmer who has just paid for a batch
      // needs to see it here and read why it is not calculating yet.
      if (b.profitEligible === false) {
        return '<div class="col-12 col-md-6 col-xl-4">' +
          '<div class="card h-100" style="padding:18px;opacity:.85;">' +
          '<div class="d-flex justify-content-between align-items-start gap-2 mb-2">' +
          '<div style="font-weight:700;">' + name + '</div>' + statusPill(b) +
          '</div>' +
          '<div style="font-size:13px;color:var(--muted);">' +
          // No သေဆုံး/ကျန်ရှိ line here: a batch that has not started carries
          // null for both, and a batch with no flock yet has lost nothing. Only
          // the purchased count exists, and it is labelled as such.
          '<div>အသုတ်နံပါတ်: ' + bnum(b.batchNumber) + '</div>' +
          '<div>ဝယ်ယူ: ' + bnum(b.initialChickenCount) + ' ကောင်</div>' +
          '</div>' +
          '<hr style="margin:12px 0;">' +
          '<div style="font-size:12px;color:var(--muted);">' +
          '<i class="bi bi-lock-fill"></i> ' +
          escapeHtml(b.ineligibleReason || 'အမြတ် မတွက်ချက်နိုင်သေးပါ။') +
          '</div>' +
          '</div></div>';
      }

      var loss = Number(b.netProfit) < 0;

      // The sign is spelled out, not just coloured -- same rule the
      // ကုန်ကျစရိတ် page follows: colour alone must never be what tells a
      // farmer they lost money.
      var profitText = (loss ? 'အရှုံး ' : '') + money(b.netProfit) + ' ကျပ်';
      var profitColour = loss ? 'var(--bs-danger, #dc3545)' : 'var(--bs-success, #198754)';

      // Revenue and profit/loss are only a real result once the farmer has
      // finalized this batch's books (isCostFinalized, via "စာရင်းချုပ်ရန်")
      // -- the SAME single gate the batch-cost detail page already uses
      // (batch-cost-page.js's applyFinalizedState/#profitSection), not
      // batch status: reaching BatchStatus.COMPLETED does not auto-finalize
      // costs, so a completed-but-not-yet-finalized batch has to read the
      // same "not yet" here as it does on that page, or the two views would
      // disagree about the very same batch. Before finalizing,
      // chick/feed/medicine cost is usually booked up front while revenue
      // only trickles in as birds actually sell, so an in-progress batch
      // would otherwise show a large, entirely artefactual "loss" that has
      // nothing to do with how the run will actually end. Cost tracking
      // above stays visible either way -- only the financial OUTCOME
      // (revenue, net profit, margin) is withheld.
      var closed = b.isCostFinalized === true;
      var profitSection = closed
        ? ('<div class="d-flex justify-content-between" style="font-size:13px;font-weight:600;">' +
            '<span>စုစုပေါင်း ဝင်ငွေ</span><span>' + money(b.totalRevenue) + ' ကျပ်</span>' +
            '</div>' +

            '<hr style="margin:12px 0;">' +
            '<div class="d-flex justify-content-between align-items-baseline">' +
            '<span style="font-size:13px;font-weight:700;">အမြတ်</span>' +
            '<span style="font-size:15px;font-weight:700;color:' + profitColour + ';">' + profitText + '</span>' +
            '</div>' +
            '<div class="d-flex justify-content-between" style="font-size:12px;color:var(--muted);">' +
            '<span>အမြတ် ရာခိုင်နှုန်း</span>' +
            '<span>' + (b.profitMarginPercent == null ? '-' : bnum(b.profitMarginPercent) + '%') + '</span>' +
            '</div>')
        : ('<div class="mt-2" style="font-size:12px;color:var(--muted);">' +
            '<i class="bi bi-hourglass-split"></i> ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးမှသာ ' +
            'အမြတ်/အရှုံး ပြသပါမည်။</div>');

      return '<div class="col-12 col-md-6 col-xl-4">' +
        '<a class="card farm-card h-100 text-decoration-none" ' +
        'href="' + FARM_DETAIL_PATH + '?batchId=' + b.batchId + '" ' +
        'style="padding:18px;display:block;color:inherit;">' +

        '<div class="d-flex justify-content-between align-items-start gap-2 mb-2">' +
        '<div style="font-weight:700;">' + name + '</div>' + statusPill(b) +
        '</div>' +

        '<div style="font-size:13px;color:var(--muted);">' +
        // ဝယ်ယူ is the PURCHASED count (what the five cost lines below are
        // priced against), NOT the current flock -- the bare "ကြက်ကောင်ရေ" it
        // used to be labelled was read as the latter. သေဆုံး and a
        // mortality-adjusted ကျန်ရှိ are what say how many birds are actually
        // there, and they now agree with the ကျန်ရှိ ကြက်ကောင်ရေ panel further
        // down this same page.
        '<div>အသုတ်နံပါတ်: ' + bnum(b.batchNumber) + '</div>' +
        '<div>ဝယ်ယူ: ' + bnum(b.initialChickenCount) + ' ကောင်</div>' +
        '<div>သေဆုံး: ' + bnum(b.mortalityCount) + ' ကောင်</div>' +
        '<div>ကျန်ရှိ (ရောင်းရန်): ' + bnum(b.remainingCount) + ' ကောင်</div>' +
        '</div>' +

        // The same five ကုန်ကျစရိတ် lines the expense/cost management page
        // shows, in the same order, from the same server-side calculation.
        '<hr style="margin:12px 0;">' +
        '<div style="font-size:12px;color:var(--muted);">' +
        costLine('ကြက်ပေါက်စ', b.chickCost) +
        costLine('အစာ', b.feedCost) +
        costLine('ဆေးဝါး (ခန့်မှန်း)', b.medicineCost) +
        costLine('အထွေထွေ', b.generalExpense) +
        '</div>' +

        '<div class="d-flex justify-content-between mt-2" style="font-size:13px;font-weight:600;">' +
        '<span>စုစုပေါင်း ကုန်ကျစရိတ်</span><span>' + money(b.totalCost) + ' ကျပ်</span>' +
        '</div>' +
        profitSection +

        '<div class="mt-3" style="font-size:13px;font-weight:600;color:var(--gold-600,#b45309);">' +
        'အသေးစိတ် စီမံခန့်ခွဲရန် <i class="bi bi-arrow-right"></i></div>' +
        '</a></div>';
    }).join('');
  }

  // ---- ၃။ စာမျက်နှာခွဲခြင်း -------------------------------------------------

  // Real <button>s rather than href="#" anchors: these move a page index, they
  // do not navigate anywhere, so the disabled state is enforced by the browser
  // instead of by a class the click handler has to re-check, and there is no
  // stray "#" left in the address bar.
  function pageItem(label, targetPage, opts) {
    var disabled = opts && opts.disabled;
    var active = opts && opts.active;
    return '<li class="page-item' + (disabled ? ' disabled' : '') + (active ? ' active' : '') + '">' +
      '<button type="button" class="page-link" data-page="' + targetPage + '"' +
      (disabled ? ' disabled' : '') +
      (active ? ' aria-current="page"' : '') + '>' + label + '</button>' +
      '</li>';
  }

  function renderPagination() {
    var nav = el('batchProfitPagination');
    var list = el('batchProfitPageList');
    if (!nav || !list) return;

    // One page is not a choice -- showing a lone disabled "1" is noise.
    if (batchTotalPages <= 1) {
      nav.style.display = 'none';
      list.innerHTML = '';
      return;
    }

    nav.style.display = '';
    var html = pageItem('<i class="bi bi-chevron-left"></i>', batchPage - 1, { disabled: batchPage === 0 });
    for (var i = 0; i < batchTotalPages; i++) {
      html += pageItem(bnum(i + 1), i, { active: i === batchPage });
    }
    html += pageItem('<i class="bi bi-chevron-right"></i>', batchPage + 1,
      { disabled: batchPage >= batchTotalPages - 1 });
    list.innerHTML = html;
  }

  // ---- data load -----------------------------------------------------------

  // /active, not /farms: the picker offers only farms with a batch currently
  // running, and each one arrives carrying only its ACTIVE batches -- so the
  // inventory batch dropdown below needs no filtering of its own. A farm whose
  // every run has finished is deliberately absent; there is no stock to track
  // and no dose to give on it.
  function loadFarms() {
    window.DashboardUI.authFetch('/api/v1/farms/active')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        farms = data || [];
        populateFarmSelect();
      })
      .catch(function () {
        window.DashboardUI.toast('ကြက်ခြံ စာရင်း ရယူ၍မရပါ။', 'ကြက်ခြံ စာရင်း ရယူ၍မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Gate on whether the farmer actually has an ACTIVE batch (loaded by
    // loadFarms below), NOT on the role cached in localStorage at login time.
    // A farmer who started a batch -- and so became PAID -- during a session
    // still has a stale FREE role cached until the next login; keying the gate
    // off that stale value wrongly locked them out of their own batch's
    // figures. With no active farm, populateFarmSelect already shows the same
    // "nothing running" notice a FREE user would see.
    var session = window.DashboardUI && window.DashboardUI.getSession();
    if (!session || !session.user) {
      showUpgradeNotice();
      return;
    }

    loadFarms();

    el('inventoryFarmSelect').addEventListener('change', function (e) {
      selectedFarmId = Number(e.target.value);
      onFarmChanged();
    });
    // Delegated: the page buttons are re-rendered on every load, so binding
    // each one directly would leak listeners and miss the new nodes.
    el('batchProfitPageList').addEventListener('click', function (e) {
      var link = e.target.closest('button.page-link');
      if (!link || link.disabled) return;
      if (link.parentNode.classList.contains('active')) return;
      var target = Number(link.getAttribute('data-page'));
      if (isNaN(target) || target < 0 || target >= batchTotalPages) return;
      batchPage = target;
      loadBatchProfits();
    });
  });
})();
