/**farmer page */
/* ==========================================================================
   Broiler Farming System — ကုန်ကျစရိတ် စီမံခန့်ခွဲမှု (batch actual cost)

   Reached by clicking a farm card on the Inventory page
   (/farmer/batch-cost?batchId=N). Two sections:

     ၁။ the feed bag / medicine bottle prices saved with this batch's
        estimate, editable so the farmer can correct them against real
        invoices  -> PUT /api/v1/batches/{id}/estimation-prices
     ၂။ အထွေထွေ ကုန်ကျစရိတ် -- dynamically added rows, each persisted on its
        own, with a running total
        -> /api/v1/batches/{id}/general-expenses

   The price form only appears for a batch whose estimate is locked; a batch
   with no estimate has no prices to adjust yet.
   ========================================================================== */

(function () {
  var batchId = null;
  var estimation = null;
  // Rows already persisted, plus any blank row the farmer is still typing.
  // A blank row has id === null until its first successful save.
  var expenseRows = [];
  // True once the farmer has clicked "စာရင်းချုပ်ရန်" (or the batch already
  // was, on a fresh page load) -- read by every render*() below so a row
  // rebuilt AFTER finalization (e.g. a reload) still comes back read-only.
  var costFinalized = false;

  // ---- helpers -----------------------------------------------------------

  function el(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function bnum(value) {
    if (value == null || value === '') return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function money(value) {
    if (value == null) return '-';
    var n = Number(value);
    if (isNaN(n)) return '-';
    return bnum(n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  function toLatin(value) {
    var raw = (value == null ? '' : String(value)).trim();
    return window.BurmeseNumerals ? window.BurmeseNumerals.toLatinDigits(raw) : raw;
  }

  function parseAmount(value) {
    var n = Number(toLatin(value));
    return isNaN(n) ? null : n;
  }

  function toast(my, en, icon) {
    if (window.DashboardUI) window.DashboardUI.toast(my, en || my, icon);
  }

  function showAlert(message) {
    var box = el('batchCostAlert');
    if (!box) return;
    box.querySelector('span').textContent = message;
    box.style.display = '';
  }

  function hideAlert() {
    var box = el('batchCostAlert');
    if (box) box.style.display = 'none';
  }

  function queryParam(name) {
    var match = new RegExp('[?&]' + name + '=([^&#]*)').exec(window.location.search);
    return match ? decodeURIComponent(match[1]) : null;
  }

  // ---- စာရင်းချုပ်ရန် (finalize) ------------------------------------------

  // Locks every editable field in sections ၁-၃ into read-only. Called both
  // from applyFinalizedState() (when the flag itself changes) and from the
  // end of every render*() below (because those rebuild rows from scratch --
  // a fresh <input> has no idea costFinalized is already true unless told).
  function lockEditableFields() {
    ['chickPriceInput', 'chickFeedPriceInput', 'growerFeedPriceInput', 'finisherFeedPriceInput',
      'manureBagCountInput', 'manurePricePerBagInput', 'manureNoteInput']
      .forEach(function (id) { var n = el(id); if (n) n.readOnly = costFinalized; });

    document.querySelectorAll('.medicine-price-input, .expense-name, .expense-amount, .expense-description')
      .forEach(function (n) { n.readOnly = costFinalized; });

    ['savePricesBtn', 'addExpenseRowBtn', 'addOfflineSaleBtn', 'saveManureBtn']
      .forEach(function (id) { var n = el(id); if (n) n.disabled = costFinalized; });

    document.querySelectorAll('.expense-save-btn, .expense-delete-btn, .sale-delete-btn')
      .forEach(function (n) {
        n.disabled = costFinalized;
        n.style.display = costFinalized ? 'none' : '';
      });
  }

  // Reveals sections ၄/၅ (hidden by default) and locks sections ၁-၃, or
  // reverses both -- driven by BatchProfitAnalysisResponse.costFinalized, so
  // a reload shows exactly the same state the farmer left the page in.
  function applyFinalizedState(finalized) {
    costFinalized = !!finalized;

    var profitSection = el('profitSection');
    var varianceSection = el('varianceSection');
    if (profitSection) profitSection.style.display = costFinalized ? '' : 'none';
    if (varianceSection) varianceSection.style.display = costFinalized ? '' : 'none';

    var finalizeBtn = el('finalizeCostBtn');
    if (finalizeBtn) finalizeBtn.style.display = costFinalized ? 'none' : '';
    var notice = el('finalizedNotice');
    if (notice) notice.style.display = costFinalized ? '' : 'none';

    lockEditableFields();
  }

  function finalizeCost() {
    window.DashboardUI.confirmAction({
      title: 'စာရင်းချုပ်ပြီးလျှင် အထက်ပါ အချက်အလက်များကို နောက်ထပ် ပြင်ဆင်၍ ' +
        'မရတော့ပါ။ ဆက်လက်လုပ်ဆောင်မလား?',
      confirmLabel: 'ဆက်လက်လုပ်ဆောင်မည်'
    }).then(function (confirmed) {
      if (!confirmed) return;

      var btn = el('finalizeCostBtn');
      if (btn) btn.disabled = true;

      window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/finalize-cost', { method: 'PUT' })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (body) {
            return { ok: r.ok, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            var m = (result.body && result.body.message) || 'စာရင်းချုပ်၍ မရပါ။';
            toast(m, m, 'bi-exclamation-triangle-fill');
            if (btn) btn.disabled = false;
            return;
          }
          renderAnalysis(result.body);
          applyFinalizedState(result.body.costFinalized);
          loadVariance();
          toast('စာရင်းချုပ်ပြီးပါပြီ။', 'Cost accounting finalized.');
        })
        .catch(function () {
          toast('စာရင်းချုပ်၍ မရပါ။', 'Failed to finalize.', 'bi-exclamation-triangle-fill');
          if (btn) btn.disabled = false;
        });
    });
  }

  // ---- ၁။ prices ---------------------------------------------------------

  // Small "ခန့်မှန်းစျေး: X ကျပ်" note under a price input, so the farmer sees
  // what was budgeted right next to the box they are correcting -- no need to
  // leave this page to compare against the estimate tab.
  function setEstimateHint(id, value) {
    var node = el(id);
    if (!node) return;
    node.textContent = value == null ? '' : ('ခန့်မှန်းစျေး: ' + money(value) + ' ကျပ်');
  }

  function renderPrices() {
    if (!estimation || !estimation.locked) {
      // Nothing saved for this batch yet -- there is no locked price set to
      // adjust, so the whole section stays hidden rather than showing empty
      // inputs that would have nothing to PUT to.
      showAlert('ဤကြက်ခြံအတွက် ခန့်မှန်းချက် မသိမ်းဆည်းရသေးပါ။ ကုန်ကျစရိတ် ခန့်မှန်းစာမျက်နှာတွင် အရင်တွက်ပါ။');
      return;
    }
    hideAlert();
    el('priceSection').style.display = '';

    el('chickPriceInput').value = bnum(estimation.actualPricePerChick);
    el('chickFeedPriceInput').value = bnum(estimation.chickFeedPricePerBag);
    el('growerFeedPriceInput').value = bnum(estimation.growerFeedPricePerBag);
    el('finisherFeedPriceInput').value = bnum(estimation.finisherFeedPricePerBag);

    setEstimateHint('chickPriceEstimateHint', estimation.pricePerChick);
    setEstimateHint('chickFeedPriceEstimateHint', estimation.estimatedChickFeedPricePerBag);
    setEstimateHint('growerFeedPriceEstimateHint', estimation.estimatedGrowerFeedPricePerBag);
    setEstimateHint('finisherFeedPriceEstimateHint', estimation.estimatedFinisherFeedPricePerBag);

    var grid = el('medicinePriceGrid');
    var meds = estimation.medicinePrices || [];
    grid.innerHTML = meds.length === 0
      ? '<div class="col-12" style="font-size:13px;color:var(--muted);">ဆေးဝါး မရှိပါ။</div>'
      : meds.map(function (m) {
          return '<div class="col-md-4">' +
            '<label class="form-label" for="med-' + m.medicineConfigId + '">' +
            escapeHtml(m.medicineName || '-') + '</label>' +
            '<div class="input-group">' +
            '<input type="text" inputmode="decimal" class="form-control medicine-price-input" ' +
            'id="med-' + m.medicineConfigId + '" data-config="' + m.medicineConfigId + '" ' +
            'value="' + bnum(m.retailPricePerBottle) + '">' +
            '<span class="input-group-text">ကျပ်</span>' +
            '</div>' +
            (m.estimatedPricePerBottle != null
              ? '<div class="section-hint mb-0">ခန့်မှန်းစျေး: ' + money(m.estimatedPricePerBottle) + ' ကျပ်</div>'
              : '') +
            '</div>';
        }).join('');

    lockEditableFields();
  }

  function savePrices() {
    var chick = parseAmount(el('chickPriceInput').value);
    var chickFeed = parseAmount(el('chickFeedPriceInput').value);
    var grower = parseAmount(el('growerFeedPriceInput').value);
    var finisher = parseAmount(el('finisherFeedPriceInput').value);

    if (!chick || !chickFeed || !grower || !finisher ||
        chick <= 0 || chickFeed <= 0 || grower <= 0 || finisher <= 0) {
      toast('ကြက်ပေါက်စ ဈေးနှုန်းနှင့် အစာ ဈေးနှုန်း လေးမျိုးလုံးကို မှန်ကန်စွာ ဖြည့်ပါ။',
        'Enter the chick price and all three feed prices.', 'bi-exclamation-triangle-fill');
      return;
    }

    var medicinePrices = [];
    var invalid = false;
    document.querySelectorAll('.medicine-price-input').forEach(function (input) {
      var amount = parseAmount(input.value);
      if (amount == null || amount <= 0) { invalid = true; return; }
      medicinePrices.push({
        medicineConfigId: Number(input.getAttribute('data-config')),
        retailPricePerBottle: amount
      });
    });
    if (invalid) {
      toast('ဆေးဝါး ဈေးနှုန်းများကို မှန်ကန်စွာ ဖြည့်ပါ။',
        'Enter a valid price for every medicine.', 'bi-exclamation-triangle-fill');
      return;
    }

    var btn = el('savePricesBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/estimation-prices', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pricePerChick: chick,
        chickFeedPricePerBag: chickFeed,
        growerFeedPricePerBag: grower,
        finisherFeedPricePerBag: finisher,
        medicinePrices: medicinePrices
      })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          return { ok: r.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || 'ဈေးနှုန်းများ သိမ်း၍ မရပါ။';
          toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        estimation = result.body;
        renderPrices();
        loadAnalysis(); // feed/medicine cost feeds the profit line
        // Correcting a price against a real invoice is exactly what the
        // estimate-vs-actual table exists to show, so refresh it too.
        loadVariance();
        toast('ဈေးနှုန်းများ သိမ်းဆည်းပြီးပါပြီ။', 'Prices saved.');
      })
      .catch(function () {
        toast('ဈေးနှုန်းများ သိမ်း၍ မရပါ။', 'Failed to save prices.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  // ---- ၂။ အထွေထွေ ကုန်ကျစရိတ် -------------------------------------------

  function renderExpenses() {
    var body = el('expenseTableBody');
    if (!body) return;

    if (expenseRows.length === 0) {
      body.innerHTML = '<tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">' +
        'ကုန်ကျစရိတ် မရှိသေးပါ။ "အတန်းအသစ် ထည့်မည်" ကို နှိပ်ပါ။</td></tr>';
      updateTotal();
      lockEditableFields();
      return;
    }

    body.innerHTML = expenseRows.map(function (row, index) {
      var unsaved = row.id == null;
      return '<tr data-index="' + index + '"' + (unsaved ? ' class="expense-row-dirty"' : '') + '>' +
        '<td><input type="text" class="form-control form-control-sm expense-name" ' +
        'value="' + escapeHtml(row.expenseName || '') + '" ></td>' +
        '<td><input type="text" inputmode="decimal" class="form-control form-control-sm expense-amount" ' +
        'value="' + (row.amount != null ? bnum(row.amount) : '') + '" ></td>' +
        '<td><input type="text" class="form-control form-control-sm expense-description" ' +
        'value="' + escapeHtml(row.description || '') + '" ></td>' +
        '<td class="text-end">' +
        '<button type="button" class="btn btn-sm btn-gold expense-save-btn" title="သိမ်းမည်">' +
        '<i class="bi bi-check-lg"></i></button> ' +
        '<button type="button" class="btn btn-sm btn-ghost expense-delete-btn" title="ဖျက်မည်">' +
        '<i class="bi bi-trash"></i></button>' +
        '</td></tr>';
    }).join('');

    updateTotal();
    lockEditableFields();
  }

  // Sums what is currently typed into the rows, so the figure moves the
  // instant a new row is filled in -- before it has been saved. The server
  // returns the authoritative total on every load and save.
  function updateTotal() {
    var total = 0;
    document.querySelectorAll('#expenseTableBody .expense-amount').forEach(function (input) {
      var amount = parseAmount(input.value);
      if (amount && amount > 0) total += amount;
    });
    var out = el('expenseTotal');
    if (out) out.textContent = money(total) + ' ကျပ်';
  }

  function readRowInputs(tr) {
    return {
      expenseName: tr.querySelector('.expense-name').value.trim(),
      amount: parseAmount(tr.querySelector('.expense-amount').value),
      description: tr.querySelector('.expense-description').value.trim()
    };
  }

  function saveRow(index, tr) {
    var row = expenseRows[index];
    if (!row) return;
    var input = readRowInputs(tr);

    if (!input.expenseName) {
      toast('ကုန်ကျစရိတ် အမည် ဖြည့်ပါ။', 'Expense name is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (input.amount == null || input.amount <= 0) {
      toast('ပမာဏကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid amount.', 'bi-exclamation-triangle-fill');
      return;
    }

    var creating = row.id == null;
    var url = creating
      ? '/api/v1/batches/' + batchId + '/general-expenses'
      : '/api/v1/batches/' + batchId + '/general-expenses/' + row.id;

    window.DashboardUI.authFetch(url, {
      method: creating ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          return { ok: r.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || 'သိမ်း၍ မရပါ။';
          toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        toast('ကုန်ကျစရိတ် သိမ်းဆည်းပြီးပါပြီ။', 'Expense saved.');
        loadExpenses();
        loadAnalysis(); // the total cost line moved
        loadVariance(); // ...and so did the unbudgeted side of the comparison
      })
      .catch(function () {
        toast('သိမ်း၍ မရပါ။', 'Failed to save.', 'bi-exclamation-triangle-fill');
      });
  }

  function deleteRow(index) {
    var row = expenseRows[index];
    if (!row) return;

    // An unsaved blank row only exists in the browser -- drop it locally
    // rather than calling DELETE on an id the server has never seen.
    if (row.id == null) {
      expenseRows.splice(index, 1);
      renderExpenses();
      return;
    }
    window.DashboardUI.confirmAction({
      title: 'ဤကုန်ကျစရိတ်ကို ဖျက်မလား?',
      confirmLabel: 'ဖျက်မည်'
    }).then(function (confirmed) {
      if (!confirmed) return;
      window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/general-expenses/' + row.id,
        { method: 'DELETE' })
        .then(function (r) {
          if (!r.ok) throw new Error('delete failed');
          toast('ဖျက်ပြီးပါပြီ။', 'Deleted.');
          loadExpenses();
          loadAnalysis();
          loadVariance();
        })
        .catch(function () {
          toast('ဖျက်၍ မရပါ။', 'Failed to delete.', 'bi-exclamation-triangle-fill');
        });
    });
  }

  function addBlankRow() {
    expenseRows.push({ id: null, expenseName: '', amount: null, description: '' });
    renderExpenses();
    // Focus the new row's name field so typing can continue uninterrupted.
    var inputs = document.querySelectorAll('#expenseTableBody .expense-name');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }


  // ---- ၃။ ဝင်ငွေ ---------------------------------------------------------

  var offlineSales = [];
  var analysis = null;
  var offlineSaleModal = null;
  var KG_PER_VISS = 1.63293;

  function weightUnitLabel(unit) { return unit === 'KG' ? 'ကီလို' : 'ပိဿာ'; }
  function priceUnitLabel(unit) { return unit === 'PER_BIRD' ? 'တစ်ကောင်' : 'တစ်ပိဿာ'; }

  function bdate(value) {
    if (!value) return '-';
    return bnum(String(value).slice(0, 10));
  }

  // ---- အွန်လိုင်း ရောင်းချမှုများ -- read-only, sourced from ACCEPTED
  // marketplace orders against this batch. Same six columns as the direct
  // farm-sales table above (no remarks column: an online order has no
  // equivalent free-text note), and no delete/edit controls -- these orders
  // are managed from the Orders page, not here.
  var onlineSales = [];

  function renderOnlineSales() {
    var body = el('onlineSaleBody');
    if (!body) return;

    if (onlineSales.length === 0) {
      body.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:20px;color:var(--muted);">' +
        'အွန်လိုင်း ရောင်းချမှု မရှိသေးပါ။</td></tr>';
      return;
    }

    body.innerHTML = onlineSales.map(function (s) {
      return '<tr>' +
        '<td>' + bdate(s.saleDate) + '</td>' +
        '<td>' + escapeHtml(s.buyerName || '-') + '</td>' +
        '<td class="text-end">' + bnum(s.quantity) + ' ကောင်</td>' +
        '<td class="text-end">' + (s.averageWeight != null
          ? bnum(s.averageWeight) + ' ' + weightUnitLabel(s.weightUnit) : '-') + '</td>' +
        '<td class="text-end">' + money(s.unitPrice) + ' / ' + priceUnitLabel(s.priceUnit) + '</td>' +
        '<td class="text-end"><strong>' + money(s.totalAmount) + '</strong></td>' +
        '</tr>';
    }).join('');
  }

  function loadOnlineSales() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/online-sales')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) { onlineSales = data || []; renderOnlineSales(); })
      .catch(function () {});
  }

  function renderOfflineSales() {
    var body = el('offlineSaleBody');
    if (!body) return;

    if (offlineSales.length === 0) {
      body.innerHTML = '<tr><td colspan="8" class="text-center" style="padding:20px;color:var(--muted);">' +
        'ခြံမှ တိုက်ရိုက် ရောင်းချမှု မရှိသေးပါ။</td></tr>';
      lockEditableFields();
      return;
    }

    body.innerHTML = offlineSales.map(function (s) {
      return '<tr>' +
        '<td>' + bdate(s.saleDate) + '</td>' +
        '<td>' + escapeHtml(s.buyerName || '-') +
        (s.buyerPhone ? '<div style="font-size:11px;color:var(--muted);">' + bnum(s.buyerPhone) + '</div>' : '') +
        '</td>' +
        '<td class="text-end">' + bnum(s.quantity) + ' ကောင်</td>' +
        '<td class="text-end">' + (s.averageWeight != null
          ? bnum(s.averageWeight) + ' ' + weightUnitLabel(s.weightUnit) : '-') + '</td>' +
        '<td class="text-end">' + money(s.unitPrice) + ' / ' + priceUnitLabel(s.priceUnit) + '</td>' +
        '<td class="text-end"><strong>' + money(s.totalAmount) + '</strong></td>' +
        '<td>' + (s.note ? escapeHtml(s.note) : '<span style="color:var(--muted);">-</span>') + '</td>' +
        '<td class="text-end">' +
        '<button type="button" class="btn btn-sm btn-ghost sale-delete-btn" data-id="' + s.id + '" title="ဖျက်မည်">' +
        '<i class="bi bi-trash"></i></button></td>' +
        '</tr>';
    }).join('');

    lockEditableFields();
  }

  // Same rule as MarketplacePricing.computeTotal, shown as a hint so the
  // farmer can see what the system would charge before overriding it.
  function computeSaleTotal() {
    var qty = parseInt(toLatin(el('saleQuantityInput').value), 10);
    var price = parseAmount(el('salePriceInput').value);
    var weight = parseAmount(el('saleWeightInput').value);
    var priceUnit = el('salePriceUnitInput').value;
    var weightUnit = el('saleWeightUnitInput').value;

    if (!qty || !price || isNaN(qty)) return null;
    if (priceUnit === 'PER_BIRD') return price * qty;
    if (!weight || weight <= 0) return null;
    var weightInViss = weightUnit === 'KG' ? weight / KG_PER_VISS : weight;
    return price * weightInViss * qty;
  }

  function refreshSaleComputedTotal() {
    var out = el('saleComputedTotal');
    if (!out) return;
    var total = computeSaleTotal();
    out.textContent = total == null ? '-' : money(total) + ' ကျပ်';
  }

  function openOfflineSaleModal() {
    var form = el('offlineSaleForm');
    if (form) form.reset();
    el('saleDateInput').value = new Date().toISOString().slice(0, 10);

    var hint = el('saleRemainingHint');
    if (hint && analysis) {
      // remainingCount is alive-minus-sold, so this hint doesn't promise the
      // farmer birds that have died -- and it now matches exactly what the
      // server accepts: addOfflineSale validates against
      // BatchAvailabilityService.deliverableCount(), the same alive-minus-sold
      // figure, NOT sellableCount()/availableCount(), which would also
      // subtract this farmer's own live sell posts and open offers even
      // though neither has actually sold anything yet.
      hint.textContent = 'ကျန်ရှိ ' + bnum(analysis.remainingCount) + ' ကောင်';
    }
    // Clears any leftover inline phone error when the modal is reopened, and
    // wires the field so the message disappears as soon as it is edited.
    if (window.PhoneValidation) {
      window.PhoneValidation.clear(el('saleBuyerPhoneInput'));
      window.PhoneValidation.attach(el('saleBuyerPhoneInput'));
    }

    refreshSaleComputedTotal();
    if (offlineSaleModal) offlineSaleModal.show();
  }

  function saveOfflineSale() {
    var qty = parseInt(toLatin(el('saleQuantityInput').value), 10);
    if (!qty || isNaN(qty) || qty <= 0) {
      toast('အကောင်ရေကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid quantity.', 'bi-exclamation-triangle-fill');
      return;
    }

    // The buyer's phone is optional here (an offline sale may be a walk-in),
    // but when it IS filled in it has to satisfy the same rules as every other
    // phone number in the system -- the server applies them on this endpoint
    // too, and without this check the farmer got a bare 400 with no field to
    // correct. { required: false } lets an empty box through untouched.
    //
    // check() also rewrites the box to the canonical digits. Because the input
    // carries data-my-digits-input, that write is DISPLAYED as Myanmar digits
    // while the read below still returns ASCII.
    if (window.PhoneValidation &&
        !window.PhoneValidation.check(el('saleBuyerPhoneInput'), { required: false })) {
      return;
    }
    var price = parseAmount(el('salePriceInput').value);
    if (!price || price <= 0) {
      toast('ဈေးနှုန်းကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid price.', 'bi-exclamation-triangle-fill');
      return;
    }

    var weight = parseAmount(el('saleWeightInput').value);
    var override = parseAmount(el('saleTotalInput').value);
    var priceUnit = el('salePriceUnitInput').value;

    // Per-viss with no weight and no override has no computable total; the
    // server would reject it, so say so here rather than round-tripping.
    if (priceUnit === 'PER_VISS' && (!weight || weight <= 0) && (!override || override <= 0)) {
      toast('ပျမ်းမျှပိဿာ သို့မဟုတ် စုစုပေါင်း တစ်ခုခု ဖြည့်ပါ။',
        'Enter an average weight or a total.', 'bi-exclamation-triangle-fill');
      return;
    }

    var payload = {
      buyerName: el('saleBuyerNameInput').value.trim() || null,
      buyerPhone: el('saleBuyerPhoneInput').value.trim() || null,
      quantity: qty,
      averageWeight: weight && weight > 0 ? weight : null,
      weightUnit: el('saleWeightUnitInput').value,
      unitPrice: price,
      priceUnit: priceUnit,
      totalAmount: override && override > 0 ? override : null,
      saleDate: el('saleDateInput').value || null,
      note: el('saleNoteInput').value.trim() || null
    };

    var btn = el('saveOfflineSaleBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/offline-sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          return { ok: r.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || 'သိမ်း၍ မရပါ။';
          toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        if (offlineSaleModal) offlineSaleModal.hide();
        toast('ရောင်းချမှု သိမ်းဆည်းပြီးပါပြီ။', 'Sale recorded.');
        loadOfflineSales();
        loadAnalysis();
      })
      .catch(function () {
        toast('သိမ်း၍ မရပါ။', 'Failed to save.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  function deleteOfflineSale(saleId) {
    window.DashboardUI.confirmAction({
      title: 'ဤရောင်းချမှုကို ဖျက်မလား?',
      confirmLabel: 'ဖျက်မည်'
    }).then(function (confirmed) {
      if (!confirmed) return;
      window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/offline-sales/' + saleId,
        { method: 'DELETE' })
        .then(function (r) {
          if (!r.ok) throw new Error('delete failed');
          toast('ဖျက်ပြီးပါပြီ။', 'Deleted.');
          loadOfflineSales();
          loadAnalysis();
        })
        .catch(function () {
          toast('ဖျက်၍ မရပါ။', 'Failed to delete.', 'bi-exclamation-triangle-fill');
        });
    });
  }

  function saveManure() {
    // Blank is meaningful here: it clears the figure back to "not recorded"
    // rather than storing a zero, which is why null is sent, not 0.
    var bagsRaw = el('manureBagCountInput').value.trim();
    var priceRaw = el('manurePricePerBagInput').value.trim();
    var bags = bagsRaw ? parseInt(toLatin(bagsRaw), 10) : null;
    var price = priceRaw ? parseAmount(priceRaw) : null;

    if (bagsRaw && (bags == null || isNaN(bags) || bags < 0)) {
      toast('ကြက်ချေးအိတ် အရေအတွက်ကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid bag count.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (priceRaw && (price == null || price < 0)) {
      toast('တစ်အိတ်ဈေးကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid price per bag.', 'bi-exclamation-triangle-fill');
      return;
    }

    var btn = el('saveManureBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/manure-revenue', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bagCount: bagsRaw ? bags : null,
        pricePerBag: priceRaw ? price : null,
        note: null
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) {
          toast('သိမ်း၍ မရပါ။', 'Failed to save.', 'bi-exclamation-triangle-fill');
          return;
        }
        renderManure(data);
        loadAnalysis();
        toast('ကြက်ချေး ရောင်းရငွေ သိမ်းဆည်းပြီးပါပြီ။', 'Manure revenue saved.');
      })
      .catch(function () {
        toast('သိမ်း၍ မရပါ။', 'Failed to save.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  function renderManure(data) {
    // Null stays blank -- "not recorded yet" must not look like a zero.
    el('manureBagCountInput').value = data.bagCount != null ? bnum(data.bagCount) : '';
    el('manurePricePerBagInput').value = data.pricePerBag != null ? bnum(data.pricePerBag) : '';
    el('manureRevenueLine').textContent = money(data.revenue) + ' ကျပ်';
    refreshManureTotalPreview();
    lockEditableFields();
  }

  // Live preview of bagCount * pricePerBag, recomputed on every keystroke --
  // this is what lets the farmer see the total before saving, unlike
  // manureRevenueLine above which only updates after a round trip.
  function refreshManureTotalPreview() {
    var out = el('manureTotalPreview');
    if (!out) return;
    var bags = parseInt(toLatin(el('manureBagCountInput').value), 10);
    var price = parseAmount(el('manurePricePerBagInput').value);
    if (!bags || bags <= 0 || !price || price <= 0) {
      out.value = '-';
      return;
    }
    out.value = bnum((bags * price).toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  // ---- ၄။ အမြတ် ----------------------------------------------------------

  function renderAnalysis(a) {
    analysis = a;
    applyFinalizedState(a.costFinalized);

    var set = function (id, text) { var node = el(id); if (node) node.textContent = text; };

    // Four tiles: ဝယ်ယူ, အွန်လိုင်း, ခြံမှ တိုက်ရိုက်, ကျန်ရှိ.
    //
    // initialChickenCount is the PURCHASED count -- it is what ကြက်ပေါက်စ cost
    // is priced against, so it must not be mortality-adjusted here. Anything
    // that means "birds the farmer actually has" reads remainingCount instead.
    //
    // No setter for a.liveChickenCount: remainingCount already reads it
    // (remainingCount is liveCount minus sold, i.e. mortality-adjusted).
    // mortalityCount gets its own tile below, so the five tiles add up on
    // screen: initial = online + offline + remaining + mortality.
    set('statInitialCount', bnum(a.initialChickenCount) + ' ကောင်');
    set('statOnlineCount', bnum(a.soldOnlineCount) + ' ကောင်');
    set('statOfflineCount', bnum(a.soldOfflineCount) + ' ကောင်');
    set('statRemainingCount', bnum(a.remainingCount) + ' ကောင်');
    set('statMortalityCount', bnum(a.mortalityCount) + ' ကောင်');

    set('sumChickCost', money(a.chickCost) + ' ကျပ်');
    set('sumFeedCost', money(a.feedCost) + ' ကျပ်');
    set('sumMedicineCost', money(a.medicineCost) + ' ကျပ်');
    set('sumGeneralExpense', money(a.generalExpense) + ' ကျပ်');
    set('sumTotalCost', money(a.totalCost) + ' ကျပ်');

    set('sumOnlineRevenue', money(a.onlineSalesRevenue) + ' ကျပ်');
    set('sumOfflineRevenue', money(a.offlineSalesRevenue) + ' ကျပ်');
    set('sumManureRevenue', money(a.manureRevenue) + ' ကျပ်');
    set('sumTotalRevenue', money(a.totalRevenue) + ' ကျပ်');

    var loss = Number(a.netProfit) < 0;
    var card = el('profitCard');
    if (card) card.classList.toggle('is-loss', loss);
    // The sign is spelled out as well as coloured -- colour alone must not be
    // what tells a farmer they lost money.
    set('netProfitAmount', (loss ? 'အရှုံး ' : '') + money(a.netProfit) + ' ကျပ်');

    var notes = el('profitPendingNotes');
    if (notes) {
      var list = a.pendingNotes || [];
      if (list.length === 0) {
        notes.style.display = 'none';
      } else {
        notes.querySelector('span').textContent =
          list.join(' ') + ' ထို့ကြောင့် အမြတ်သည် ယာယီ ကိန်းဂဏန်းသာ ဖြစ်ပါသည်။';
        notes.style.display = '';
      }
    }
  }

  // ---- ၅။ ခန့်မှန်းချက်နှင့် အမှန်တကယ် နှိုင်းယှဉ်ချက် ---------------------

  // Signed money, so "spent less than budgeted" is readable as such rather
  // than relying on the colour alone.
  function signedMoney(value) {
    var n = Number(value);
    if (value == null || isNaN(n)) return '-';
    return (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
  }

  function varianceCls(value) {
    var n = Number(value);
    if (value == null || isNaN(n) || n === 0) return '';
    return n > 0 ? 'variance-over' : 'variance-under';
  }

  // ---- ခန့်မှန်းချက် preview (section ၁ header) --------------------------
  //
  // Reuses the variance report's already-computed estimated-side figures
  // rather than re-deriving bag/bottle quantities client-side a second time
  // -- same numbers as the comparison table below, guaranteed to agree with
  // it because they come from the same response.
  function renderEstimatePreview(v) {
    var card = el('estimatePreviewCard');
    if (!card) return;
    if (!v || !v.hasEstimate) { card.style.display = 'none'; return; }

    var lines = v.lines || [];
    function findCost(label) {
      var match = lines.filter(function (l) { return l.label === label; })[0];
      return match ? match.estimatedCost : null;
    }

    el('estimatePreviewChickCost').textContent = money(findCost('ကြက်ပေါက်စ ဖိုး')) + ' ကျပ်';
    el('estimatePreviewFeedCost').textContent = money(findCost('အစာ')) + ' ကျပ်';
    el('estimatePreviewMedicineCost').textContent = money(findCost('ဆေးဝါး')) + ' ကျပ်';
    el('estimatePreviewGrandTotal').textContent = money(v.totalEstimatedCost) + ' ကျပ်';
    card.style.display = '';
  }

  function renderVariance(v) {
    var wrap = el('varianceTableWrap');
    var empty = el('varianceEmpty');
    var footnote = el('varianceFootnote');
    if (!wrap || !empty) return;

    renderEstimatePreview(v);

    // No locked estimate -> nothing to compare. Saying so beats a table of
    // zeros that would read as "you were exactly on budget".
    if (!v || !v.hasEstimate) {
      wrap.style.display = 'none';
      if (footnote) footnote.style.display = 'none';
      empty.style.display = '';
      return;
    }

    empty.style.display = 'none';
    wrap.style.display = '';
    if (footnote) footnote.style.display = '';

    el('varianceBody').innerHTML = (v.lines || []).map(function (line) {
      return '<tr' + (line.unbudgeted ? ' class="is-unbudgeted"' : '') + '>' +
        '<td>' + escapeHtml(line.label) +
        (line.unbudgeted
          ? ' <span class="text-muted" style="font-size:11px;">(ခန့်မှန်းချက်တွင် မပါ)</span>'
          : '') +
        '</td>' +
        '<td class="text-end">' + money(line.estimatedCost) + '</td>' +
        '<td class="text-end">' + money(line.actualCost) + '</td>' +
        '<td class="text-end ' + varianceCls(line.variance) + '">' + signedMoney(line.variance) + '</td>' +
        '</tr>';
    }).join('');

    el('varianceTotalEstimated').textContent = money(v.totalEstimatedCost);
    el('varianceTotalActual').textContent = money(v.totalActualCost);

    var totalDiff = el('varianceTotalDiff');
    totalDiff.textContent = signedMoney(v.totalVariance);
    totalDiff.className = 'text-end ' + varianceCls(v.totalVariance);
  }

  function loadVariance() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/variance-report')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { renderVariance(data); })
      .catch(function () {
        toast('နှိုင်းယှဉ်ချက် ရယူ၍ မရပါ။', 'Failed to load the variance report.',
          'bi-exclamation-triangle-fill');
      });
  }

  function loadOfflineSales() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/offline-sales')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) { offlineSales = data || []; renderOfflineSales(); })
      .catch(function () {});
  }

  function loadManure() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/manure-revenue')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data) renderManure(data); })
      .catch(function () {});
  }

  // A batch that has not started yet is answered with 409 + a Myanmar reason
  // (BatchProfitServiceImpl.profitBlockedReason). That is an expected answer,
  // not a failure: it gets rendered as a locked panel rather than a toast.
  // Previously any non-OK response was discarded silently, which would have
  // left this section showing nothing but dashes with no explanation.
  function loadAnalysis() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/profit-analysis')
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (body) {
          return { ok: r.ok, status: r.status, body: body };
        });
      })
      .then(function (result) {
        if (result.ok && result.body) {
          renderAnalysisLocked(null);
          renderAnalysis(result.body);
          return;
        }
        if (result.status === 409) {
          renderAnalysisLocked((result.body && result.body.message) ||
            'ဤ Batch အတွက် အမြတ် မတွက်ချက်နိုင်သေးပါ။');
          return;
        }
        toast('အမြတ် တွက်ချက်မှု ရယူ၍ မရပါ။', 'Failed to load the analysis.',
          'bi-exclamation-triangle-fill');
      })
      .catch(function () {
        toast('အမြတ် တွက်ချက်မှု ရယူ၍ မရပါ။', 'Failed to load the analysis.',
          'bi-exclamation-triangle-fill');
      });
  }

  // reason == null clears the lock and reveals the figures again.
  function renderAnalysisLocked(reason) {
    var notice = el('profitLockedNotice');
    var body = el('profitBody');
    if (notice) {
      notice.style.display = reason ? '' : 'none';
      var span = notice.querySelector('span');
      if (span && reason) span.textContent = reason;
    }
    // Hide the figures outright rather than leave a grid of dashes -- a dash
    // per line reads as "zero so far", which is exactly the reading this
    // restriction exists to prevent.
    if (body) body.style.display = reason ? 'none' : '';
  }

  // ---- data --------------------------------------------------------------

  function loadBatch() {
    return window.DashboardUI.authFetch('/api/v1/batches')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (batches) {
        var match = (batches || []).filter(function (b) { return b.id === batchId; })[0];
        if (match) {
          el('batchCostTitle').textContent = match.batchName || ('ကြက်ခြံ #' + match.id);
          // Labelled ဝယ်ယူ, not the bare ကြက်ကောင်ရေ it used to say. This comes
          // from /api/v1/batches, which only carries initialChickenCount -- the
          // purchased figure -- and this header renders before the analysis
          // does. Naming it plainly is what stops it reading as the live flock
          // in the seconds before the mortality-aware tiles below fill in.
          el('batchCostSubtitle').textContent =
            'ဝယ်ယူ ' + bnum(match.initialChickenCount) + ' ကောင် • သက်တမ်း ' +
            bnum(match.cycleDurationDays) + ' ရက်';
        }
      })
      .catch(function () {});
  }

  function loadEstimation() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/estimation-prices')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        estimation = data;
        renderPrices();
      })
      .catch(function () {
        showAlert('ခန့်မှန်းချက် ရယူ၍ မရပါ။');
      });
  }

  function loadExpenses() {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/general-expenses')
      .then(function (r) { return r.ok ? r.json() : { expenses: [], totalAmount: 0 }; })
      .then(function (data) {
        expenseRows = (data && data.expenses ? data.expenses : []).map(function (e) {
          return {
            id: e.id,
            expenseName: e.expenseName,
            amount: e.amount,
            description: e.description
          };
        });
        renderExpenses();
        // Prefer the server's total over the locally summed one.
        var out = el('expenseTotal');
        if (out && data && data.totalAmount != null) {
          out.textContent = money(data.totalAmount) + ' ကျပ်';
        }
      })
      .catch(function () {
        toast('ကုန်ကျစရိတ်များ ရယူ၍ မရပါ။', 'Failed to load expenses.', 'bi-exclamation-triangle-fill');
      });
  }

  // ---- events ------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    batchId = Number(queryParam('batchId'));
    if (!batchId) {
      showAlert('ကြက်ခြံ မရွေးထားပါ။ ကြက်ခြံစာရင်းမှ ပြန်လည်ရွေးချယ်ပါ။');
      return;
    }

    loadBatch();
    loadEstimation();
    loadExpenses();
    loadOnlineSales();
    loadOfflineSales();
    loadManure();
    loadAnalysis();
    loadVariance();

    var saleModalEl = document.getElementById('offlineSaleModal');
    if (saleModalEl) offlineSaleModal = new bootstrap.Modal(saleModalEl);

    var addSaleBtn = el('addOfflineSaleBtn');
    if (addSaleBtn) addSaleBtn.addEventListener('click', openOfflineSaleModal);

    var saveSaleBtn = el('saveOfflineSaleBtn');
    if (saveSaleBtn) saveSaleBtn.addEventListener('click', saveOfflineSale);

    var manureBtn = el('saveManureBtn');
    if (manureBtn) manureBtn.addEventListener('click', saveManure);

    ['manureBagCountInput', 'manurePricePerBagInput'].forEach(function (id) {
      var node = el(id);
      if (!node) return;
      node.addEventListener('input', refreshManureTotalPreview);
    });

    ['saleQuantityInput', 'salePriceInput', 'saleWeightInput', 'salePriceUnitInput', 'saleWeightUnitInput']
      .forEach(function (id) {
        var node = el(id);
        if (!node) return;
        node.addEventListener('input', refreshSaleComputedTotal);
        node.addEventListener('change', refreshSaleComputedTotal);
      });

    var saleBody = el('offlineSaleBody');
    if (saleBody) {
      saleBody.addEventListener('click', function (e) {
        var btn = e.target.closest('.sale-delete-btn');
        if (btn) deleteOfflineSale(Number(btn.getAttribute('data-id')));
      });
    }

    var saveBtn = el('savePricesBtn');
    if (saveBtn) saveBtn.addEventListener('click', savePrices);

    var finalizeBtn = el('finalizeCostBtn');
    if (finalizeBtn) finalizeBtn.addEventListener('click', finalizeCost);

    var addBtn = el('addExpenseRowBtn');
    if (addBtn) addBtn.addEventListener('click', addBlankRow);

    var body = el('expenseTableBody');
    if (body) {
      // Live total as the farmer types, per the spec: the sum updates the
      // moment a row's amount changes, not only after a save.
      body.addEventListener('input', function (e) {
        if (e.target.classList.contains('expense-amount')) updateTotal();
      });

      body.addEventListener('click', function (e) {
        var tr = e.target.closest('tr[data-index]');
        if (!tr) return;
        var index = Number(tr.getAttribute('data-index'));
        if (e.target.closest('.expense-save-btn')) { saveRow(index, tr); return; }
        if (e.target.closest('.expense-delete-btn')) { deleteRow(index); }
      });
    }
  });
})();
