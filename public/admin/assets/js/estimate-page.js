/**admin page */
/**
 * estimate-page.js
 * Backs the unified /estimate page (estimate.jsp): admin config section
 * (only present in the DOM when IS_ADMIN is true) + farmer calculator.
 *
 * CSRF: assumes Spring Security's cookie-based CSRF repository
 * (XSRF-TOKEN cookie -> X-XSRF-TOKEN header), same as estimate-settings-page.js.
 * If your app uses a different CSRF setup, tell me and I'll adjust.
 */
(function () {
  var API_PUBLIC = '/api/v1/estimation-config';
  var API_ADMIN = '/api/v1/admin/estimation-config';
  var DEFAULT_BENCHMARK = 1000;

  var state = {
    pricePerChick: null,
    benchmarkBatchSize: DEFAULT_BENCHMARK,
    medicines: [] // [{id, medicineName, adminBaselineVolume, volumePerBottle, unit, pricePerUnit}]
  };

  // ---------- shared helpers ----------
  function getCookie(name) {
    var match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
  }

  function apiCall(url, options) {
    options = options || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    var csrf = getCookie('XSRF-TOKEN');
    if (csrf) headers['X-XSRF-TOKEN'] = csrf;
    options.headers = headers;

    return fetch(url, options).then(function (res) {
      if (res.status === 204) return null;
      return res.json().catch(function () { return null; }).then(function (body) {
        if (!res.ok) {
          var message = (body && body.message) ? body.message : ('တောင်းဆိုမှု မအောင်မြင်ပါ (' + res.status + ')');
          throw new Error(message);
        }
        return body;
      });
    });
  }

  function showToast(message, isError) {
    var stack = document.getElementById('toastStack');
    var el = document.createElement('div');
    el.className = 'toast-msg' + (isError ? ' err' : '');
    el.textContent = message;
    stack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 300);
    }, 3200);
  }

  function escapeHtml(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }

  function money(n) { return n === null || n === undefined || isNaN(n) ? '0.00' : Number(n).toFixed(2); }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  function numOrNull(el) {
    var v = el.value.trim();
    return v === '' ? null : Number(v);
  }

  // ======================================================================
  // ADMIN SECTION (only wired up when IS_ADMIN is true / elements exist)
  // ======================================================================
  function initAdmin() {
    var baseForm = document.getElementById('baseConfigForm');
    var updatedBadge = document.getElementById('lastUpdatedBadge');
    var adminTbody = document.getElementById('adminMedicineTableBody');
    var medicineModal = new bootstrap.Modal(document.getElementById('medicineModal'));
    var deleteModal = new bootstrap.Modal(document.getElementById('deleteMedicineModal'));
    var pendingDeleteId = null;

    function fillBaseForm() {
      document.getElementById('chickFeedPricePerKg').value = state.chickFeedPricePerKg != null ? state.chickFeedPricePerKg : '';
      document.getElementById('growerFeedPricePerKg').value = state.growerFeedPricePerKg != null ? state.growerFeedPricePerKg : '';
      document.getElementById('broilerLayerFeedPricePerKg').value = state.broilerLayerFeedPricePerKg != null ? state.broilerLayerFeedPricePerKg : '';
      document.getElementById('pricePerChick').value = state.pricePerChick != null ? state.pricePerChick : '';
      document.getElementById('benchmarkBatchSize').value = state.benchmarkBatchSize != null ? state.benchmarkBatchSize : DEFAULT_BENCHMARK;
      updatedBadge.textContent = 'နောက်ဆုံးပြင်ဆင်ချိန် — ' + fmtDate(state.baseConfigUpdatedAt);
    }

    function renderAdminMedicines() {
      if (!state.medicines.length) {
        adminTbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">ဆေးဝါး မရှိသေးပါ</td></tr>';
        return;
      }
      adminTbody.innerHTML = state.medicines.map(function (m) {
        return '<tr data-id="' + m.id + '">' +
          '<td>' + escapeHtml(m.medicineName) + '</td>' +
          '<td class="num-cell">' + (m.adminBaselineVolume != null ? m.adminBaselineVolume : '—') + '</td>' +
          '<td class="num-cell">' + (m.volumePerBottle != null ? m.volumePerBottle : '—') + '</td>' +
          '<td>' + (m.unit ? escapeHtml(m.unit) : '—') + '</td>' +
          '<td class="num-cell">' + money(m.pricePerUnit) + '</td>' +
          '<td class="text-end">' +
            '<button type="button" class="btn btn-outline-emerald btn-sm me-1" data-action="edit"><i class="bi bi-pencil-fill"></i></button>' +
            '<button type="button" class="btn btn-danger btn-sm" data-action="delete"><i class="bi bi-trash-fill"></i></button>' +
          '</td></tr>';
      }).join('');
    }

    baseForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        chickFeedPricePerKg: numOrNull(document.getElementById('chickFeedPricePerKg')),
        growerFeedPricePerKg: numOrNull(document.getElementById('growerFeedPricePerKg')),
        broilerLayerFeedPricePerKg: numOrNull(document.getElementById('broilerLayerFeedPricePerKg')),
        pricePerChick: numOrNull(document.getElementById('pricePerChick')),
        benchmarkBatchSize: numOrNull(document.getElementById('benchmarkBatchSize'))
      };
      apiCall(API_ADMIN + '/feed-chick', { method: 'PUT', body: JSON.stringify(payload) })
        .then(function (cfg) {
          applyConfig(cfg);
          fillBaseForm();
          renderAdminMedicines();
          renderFarmerMedicines();
          recalculate();
          showToast('ဈေးနှုန်း/စံသတ်မှတ်ချက် သိမ်းပြီးပါပြီ');
        })
        .catch(function (err) { showToast(err.message, true); });
    });

    function refreshMedicines() {
      return apiCall(API_ADMIN + '/medicines').then(function (list) {
        state.medicines = list;
        renderAdminMedicines();
        renderFarmerMedicines();
        recalculate();
      }).catch(function (err) { showToast(err.message, true); });
    }

    // "Add New Medicine" button — this was the reported-broken control; make
    // sure it's wired up as soon as the DOM element exists (it does, since
    // this whole initAdmin() only runs after DOMContentLoaded, see bottom).
    var addBtn = document.getElementById('addMedicineBtn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        document.getElementById('medicineModalTitle').textContent = 'ဆေးဝါးအသစ်ထည့်ရန်';
        document.getElementById('medicineForm').reset();
        document.getElementById('medicineIdInput').value = '';
        medicineModal.show();
      });
    }

    adminTbody.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var tr = btn.closest('tr');
      var id = tr.dataset.id;
      var med = state.medicines.find(function (m) { return String(m.id) === String(id); });
      if (!med) return;

      if (btn.dataset.action === 'edit') {
        document.getElementById('medicineModalTitle').textContent = 'ဆေးဝါး ပြင်ဆင်ရန်';
        document.getElementById('medicineIdInput').value = med.id;
        document.getElementById('medicineNameInput').value = med.medicineName;
        document.getElementById('medicineBaselineInput').value = med.adminBaselineVolume != null ? med.adminBaselineVolume : '';
        document.getElementById('medicineVolumePerBottleInput').value = med.volumePerBottle != null ? med.volumePerBottle : '';
        document.getElementById('medicineUnitInput').value = med.unit || '';
        document.getElementById('medicinePriceInput').value = med.pricePerUnit != null ? med.pricePerUnit : '';
        medicineModal.show();
      }

      if (btn.dataset.action === 'delete') {
        pendingDeleteId = id;
        deleteModal.show();
      }
    });

    document.getElementById('confirmDeleteMedicine').addEventListener('click', function () {
      if (!pendingDeleteId) return;
      apiCall(API_ADMIN + '/medicines/' + pendingDeleteId, { method: 'DELETE' })
        .then(function () {
          deleteModal.hide();
          pendingDeleteId = null;
          return refreshMedicines();
        })
        .then(function () { showToast('ဆေးဝါး ဖျက်ပြီးပါပြီ'); })
        .catch(function (err) { showToast(err.message, true); });
    });

    document.getElementById('saveMedicineBtn').addEventListener('click', function () {
      var id = document.getElementById('medicineIdInput').value;
      var name = document.getElementById('medicineNameInput').value.trim();
      if (!name) { showToast('ဆေးဝါးအမည် ဖြည့်ပါ', true); return; }
      var volumePerBottle = numOrNull(document.getElementById('medicineVolumePerBottleInput'));
      if (!volumePerBottle || volumePerBottle <= 0) { showToast('Volume per Bottle ဖြည့်ပါ (0 ထက်ကြီးရမည်)', true); return; }

      var payload = {
        medicineName: name,
        adminBaselineVolume: numOrNull(document.getElementById('medicineBaselineInput')),
        volumePerBottle: volumePerBottle,
        unit: document.getElementById('medicineUnitInput').value.trim() || null,
        pricePerUnit: numOrNull(document.getElementById('medicinePriceInput'))
      };

      var req = id
        ? apiCall(API_ADMIN + '/medicines/' + id, { method: 'PUT', body: JSON.stringify(payload) })
        : apiCall(API_ADMIN + '/medicines', { method: 'POST', body: JSON.stringify(payload) });

      req.then(function () {
        medicineModal.hide();
        return refreshMedicines();
      }).then(function () {
        showToast(id ? 'ဆေးဝါး ပြင်ဆင်ပြီးပါပြီ' : 'ဆေးဝါးအသစ် ထည့်ပြီးပါပြီ');
      }).catch(function (err) { showToast(err.message, true); });
    });

    // expose for the initial load to call once config is fetched
    window.__renderAdmin = function () {
      fillBaseForm();
      renderAdminMedicines();
    };
  }

  // ======================================================================
  // FARMER CALCULATOR (always active)
  // ======================================================================
  var farmerTbody = document.getElementById('farmerMedicineTableBody');
  var chickCountInput = document.getElementById('farmerChickCount');
  var chickCostDisplay = document.getElementById('chickCostDisplay');
  var medicineTotalCell = document.getElementById('medicineTotalCell');
  var grandTotalCell = document.getElementById('grandTotalCell');

  function renderFarmerMedicines() {
    if (!state.medicines.length) {
      farmerTbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">ဆေးဝါး မရှိသေးပါ</td></tr>';
      return;
    }
    farmerTbody.innerHTML = state.medicines.map(function (m) {
      var defaultPrice = m.pricePerUnit != null ? m.pricePerUnit : '';
      return '<tr data-id="' + m.id + '">' +
        '<td><input type="checkbox" class="form-check-input med-include" checked></td>' +
        '<td>' + escapeHtml(m.medicineName) + (m.unit ? ' <span class="text-muted" style="font-size:11.5px;">(' + escapeHtml(m.unit) + ')</span>' : '') + '</td>' +
        '<td class="text-end num-cell med-required-volume">0</td>' +
        '<td class="text-end num-cell med-bottles">0</td>' +
        '<td><input type="text" inputmode="decimal" class="form-control form-control-sm med-price" value="' + defaultPrice + '"></td>' +
        '<td class="text-end num-cell med-line-total">0.00</td>' +
        '</tr>';
    }).join('');
  }

  function recalculate() {
    var chickCount = numOrNull(chickCountInput) || 0;
    var benchmark = state.benchmarkBatchSize && state.benchmarkBatchSize > 0 ? state.benchmarkBatchSize : DEFAULT_BENCHMARK;

    var chickCost = chickCount * (state.pricePerChick || 0);
    chickCostDisplay.textContent = money(chickCost);

    var medicineTotal = 0;
    Array.prototype.forEach.call(farmerTbody.querySelectorAll('tr[data-id]'), function (tr) {
      var id = tr.dataset.id;
      var med = state.medicines.find(function (m) { return String(m.id) === String(id); });
      if (!med) return;

      var included = tr.querySelector('.med-include').checked;
      var priceInput = tr.querySelector('.med-price');
      var price = Number(priceInput.value) || 0;

      var baseline = med.adminBaselineVolume || 0;
      var volumePerBottle = med.volumePerBottle || 0;

      // 1) Total Required Volume = (Admin Baseline Volume / BenchmarkBatch) * ActualChickCount
      var requiredVolume = (baseline / benchmark) * chickCount;
      // 2) Total Bottles to Purchase = Ceil(Total Required Volume / Volume per Bottle)
      var bottles = volumePerBottle > 0 ? Math.ceil(requiredVolume / volumePerBottle) : 0;
      // 3) Final Medicine Cost = Total Bottles to Purchase * Farmer's Input Retail Bottle Price
      var lineCost = bottles * price;

      tr.querySelector('.med-required-volume').textContent = requiredVolume ? requiredVolume.toFixed(2) : '0';
      tr.querySelector('.med-bottles').textContent = bottles;
      tr.querySelector('.med-line-total').textContent = money(lineCost);

      if (included) medicineTotal += lineCost;
    });

    medicineTotalCell.textContent = money(medicineTotal);
    grandTotalCell.textContent = money(chickCost + medicineTotal);
  }

  function wireFarmerEvents() {
    chickCountInput.addEventListener('input', recalculate);
    farmerTbody.addEventListener('input', function (e) {
      if (e.target.classList.contains('med-price')) recalculate();
    });
    farmerTbody.addEventListener('change', function (e) {
      if (e.target.classList.contains('med-include')) recalculate();
    });
  }

  // ======================================================================
  // Init
  // ======================================================================
  function applyConfig(cfg) {
    state.chickFeedPricePerKg = cfg.chickFeedPricePerKg;
    state.growerFeedPricePerKg = cfg.growerFeedPricePerKg;
    state.broilerLayerFeedPricePerKg = cfg.broilerLayerFeedPricePerKg;
    state.pricePerChick = cfg.pricePerChick;
    state.benchmarkBatchSize = cfg.benchmarkBatchSize || DEFAULT_BENCHMARK;
    state.baseConfigUpdatedAt = cfg.baseConfigUpdatedAt;
    state.medicines = cfg.medicines || [];
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (typeof IS_ADMIN !== 'undefined' && IS_ADMIN) {
      initAdmin();
    }
    wireFarmerEvents();

    apiCall(API_PUBLIC).then(function (cfg) {
      applyConfig(cfg);
      if (window.__renderAdmin) window.__renderAdmin();
      renderFarmerMedicines();
      recalculate();
    }).catch(function (err) { showToast(err.message, true); });
  });
})();
