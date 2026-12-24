/**admin page */
/**
 * estimate-settings-page.js
 */
(function () {
  var API_PUBLIC = '/api/v1/estimation-config';
  var API_ADMIN = '/api/v1/admin/estimation-config';

  var BASE_FIELDS = [
    'chickFeedPricePerBag', 'growerFeedPricePerBag', 'broilerLayerFeedPricePerBag',
    'pricePerChick', 'benchmarkBatchSize',
    'chickFeedBagsPer1000', 'growerFeedBagsPer1000', 'broilerLayerFeedBagsPer1000'
  ];
  var FETCH_TIMEOUT_MS = 8000;

  // ==========================================
  // NUMBER CONVERSION
  // ==========================================
  // The local toEngNum()/toMyaNum() copies are gone. Every numeric field in
  // estimate-settings.jsp now carries data-my-digits-input, so
  // myanmar-numeral-display.js renders Myanmar digits on screen while
  // el.value still reads back as ASCII. That is why fillBaseConfig() assigns
  // raw values and the submit handler reads them with no conversion wrapper.
  // Display text (the medicine table) goes through toMya() below, which
  // delegates to the shared burmese-numerals.js module.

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

    var controller = new AbortController();
    options.signal = controller.signal;
    var timeoutId = setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS);

    return fetch(url, options)
      .then(function (res) {
        clearTimeout(timeoutId);
        if (res.status === 204) return null;
        return res.json().catch(function () { return null; }).then(function (body) {
          if (!res.ok) {
            var message = (body && body.message) ? body.message : ('တောင်းဆိုမှု မအောင်မြင်ပါ (' + res.status + ')');
            throw new Error(message);
          }
          return body;
        });
      })
      .catch(function (err) {
        clearTimeout(timeoutId);
        throw err;
      });
  }

  function showToast(message, isError) {
    var el = document.createElement('div');
    el.className = 'toast';
    if (isError) el.style.borderLeftColor = 'var(--danger)';
    el.innerHTML = '<i class="bi ' + (isError ? 'bi-x-circle-fill' : 'bi-check-circle-fill') + '"></i><span>' + message + '</span>';
    document.body.appendChild(el);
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

  function toMya(value) {
    if (value == null) return '—';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // toLocaleDateString's 'short' month only ever comes back in English (there
  // is no 'my' Intl locale data for month names in the browsers this app
  // targets), and the app-wide digit-conversion pass only rewrites digit
  // characters -- it can't turn "Aug" into a Myanmar month name. So the month
  // is named from this table instead of asking Intl for it.
  var MYANMAR_MONTHS = [
    'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
    'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'
  ];

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    var day = String(d.getDate()).padStart(2, '0');
    var hour = String(d.getHours()).padStart(2, '0');
    var minute = String(d.getMinutes()).padStart(2, '0');
    return toMya(day) + ' ' + MYANMAR_MONTHS[d.getMonth()] + ' ' + toMya(d.getFullYear()) +
      ' ' + toMya(hour) + ':' + toMya(minute);
  }

  var REQUIRED_IDS = [
    'baseConfigForm', 'lastUpdatedBadge',
    'chickFeedPricePerBag', 'growerFeedPricePerBag', 'broilerLayerFeedPricePerBag',
    'pricePerChick', 'benchmarkBatchSize',
    'chickFeedBagsPer1000', 'growerFeedBagsPer1000', 'broilerLayerFeedBagsPer1000',
    'medicineTableBody', 'addMedicineBtn',
    'medicineModal', 'deleteMedicineModal', 'medicineModalTitle', 'medicineForm',
    'medicineIdInput', 'medicineNameInput', 'medicineBaselineVolumeInput', 'medicineVolumePerBottleInput',
    'medicineUnitInput', 'medicinePriceInput', 'saveMedicineBtn', 'confirmDeleteMedicine'
  ];

  var missing = REQUIRED_IDS.filter(function (id) { return !document.getElementById(id); });
  if (missing.length) {
    console.error('[estimate-settings] MISSING DOM ELEMENTS:', missing);
    return;
  }

  var baseForm = document.getElementById('baseConfigForm');
  var updatedBadge = document.getElementById('lastUpdatedBadge');

  // Input Field တွေထဲ ဒေတာပြတဲ့အခါ မြန်မာဂဏန်းအဖြစ် ပြပေးမည်
  function fillBaseConfig(cfg) {
    BASE_FIELDS.forEach(function (id) {
      var val = cfg[id];
      document.getElementById(id).value = val != null ? val : '';
    });
    updatedBadge.textContent = 'နောက်ဆုံးပြင်ဆင်ချိန် — ' + fmtDate(cfg.baseConfigUpdatedAt);
  }

  // Submit လုပ်တဲ့အခါ မြန်မာဂဏန်းမှ အင်္ဂလိပ်ဂဏန်း ပြောင်း၍ Backend သို့ ပို့မည်
  baseForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var payload = {};
    BASE_FIELDS.forEach(function (id) {
      // .value is ASCII even though the field displays Myanmar digits --
      // see the note at the top of this file.
      var rawVal = document.getElementById(id).value.trim();
      payload[id] = rawVal === '' ? null : Number(rawVal);
    });
    apiCall(API_ADMIN + '/feed-chick', { method: 'PUT', body: JSON.stringify(payload) })
      .then(function (cfg) {
        fillBaseConfig(cfg);
        renderMedicines(cfg.medicines || []);
        showToast('ဈေးနှုန်းများ သိမ်းပြီးပါပြီ');
      })
      .catch(function (err) { showToast(err.message, true); });
  });

  var tbody = document.getElementById('medicineTableBody');
  var pendingDeleteId = null;
  var medicineCache = [];

  function renderMedicines(list) {
    medicineCache = list || [];
    if (!medicineCache.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">ဆေးဝါး မရှိသေးပါ</td></tr>';
      return;
    }
    tbody.innerHTML = medicineCache.map(function (m) {
      return '<tr data-id="' + m.id + '">' +
        '<td data-label="ဆေးဝါးအမည်">' + escapeHtml(m.medicineName) + '</td>' +
        '<td class="text-end num-cell" data-label="လိုအပ်သည့်ပမာဏ">' + (m.adminBaselineVolume != null ? toMya(m.adminBaselineVolume) : '—') + '</td>' +
        '<td class="text-end num-cell" data-label="တစ်ဘူးတွင်ပါဝင်သောပမာဏ">' + (m.volumePerBottle != null ? toMya(m.volumePerBottle) : '—') + '</td>' +
        '<td data-label="ယူနစ်">' + escapeHtml(m.unit || '—') + '</td>' +
        '<td class="text-end num-cell" data-label="တစ်ဘူးဈေးနှုန်း">' + toMya(m.pricePerUnit != null ? m.pricePerUnit : 0) + '</td>' +
        // Delete button removed from this row by design (UI-only change --
        // deleteMedicine() on the backend, the deleteMedicineModal, and its
        // confirm handler below are all untouched, just unreachable from
        // here now).
        '<td class="text-end" data-label="">' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="edit"><i class="bi bi-pencil-fill"></i></button>' +
        '</td></tr>';
    }).join('');
  }

  function refreshMedicines() {
    return apiCall(API_ADMIN + '/medicines').then(renderMedicines)
      .catch(function (err) { showToast(err.message, true); });
  }

  document.getElementById('addMedicineBtn').addEventListener('click', function () {
    document.getElementById('medicineModalTitle').textContent = 'ဆေးဝါးအသစ်ထည့်ရန်';
    document.getElementById('medicineForm').reset();
    document.getElementById('medicineIdInput').value = '';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('medicineModal')).show();
  });

  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var tr = btn.closest('tr');
    var id = tr.dataset.id;

    if (btn.dataset.action === 'edit') {
      var medicine = medicineCache.find(function (m) { return String(m.id) === String(id); });
      if (!medicine) return;
      document.getElementById('medicineModalTitle').textContent = 'ဆေးဝါး ပြင်ဆင်ရန်';
      document.getElementById('medicineIdInput').value = medicine.id;
      document.getElementById('medicineNameInput').value = medicine.medicineName || '';
      // Modal Input Field ထဲ မြန်မာဂဏန်းဖြင့် ပြပေးမည်
      document.getElementById('medicineBaselineVolumeInput').value = medicine.adminBaselineVolume != null ? medicine.adminBaselineVolume : '';
      document.getElementById('medicineVolumePerBottleInput').value = medicine.volumePerBottle != null ? medicine.volumePerBottle : '';
      document.getElementById('medicineUnitInput').value = medicine.unit || '';
      document.getElementById('medicinePriceInput').value = medicine.pricePerUnit != null ? medicine.pricePerUnit : '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('medicineModal')).show();
    }

    if (btn.dataset.action === 'delete') {
      pendingDeleteId = id;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteMedicineModal')).show();
    }
  });

  document.getElementById('confirmDeleteMedicine').addEventListener('click', function () {
    if (!pendingDeleteId) return;
    apiCall(API_ADMIN + '/medicines/' + pendingDeleteId, { method: 'DELETE' })
      .then(function () {
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteMedicineModal')).hide();
        pendingDeleteId = null;
        refreshMedicines();
        showToast('ဆေးဝါး ဖျက်ပြီးပါပြီ');
      })
      .catch(function (err) { showToast(err.message, true); });
  });

  // 💡 SAVE MEDICINE (Backend BigDecimal & Unit Option Mapping ပြင်ဆင်ထားသည်)
  document.getElementById('saveMedicineBtn').addEventListener('click', function () {
    var id = document.getElementById('medicineIdInput').value;
    var name = document.getElementById('medicineNameInput').value.trim();
    var priceStr = document.getElementById('medicinePriceInput').value;

    if (!name) { showToast('ဆေးဝါးအမည် ဖြည့်ပါ', true); return; }

    var payload = {
      medicineName: name,
      adminBaselineVolume: parseFloat(document.getElementById('medicineBaselineVolumeInput').value) || 0,
      volumePerBottle: parseFloat(document.getElementById('medicineVolumePerBottleInput').value) || 0,
      pricePerUnit: parseFloat(priceStr) || 0,
      unit: document.getElementById('medicineUnitInput').value.trim() || 'cc'
    };

    var req = id
      ? apiCall(API_ADMIN + '/medicines/' + id, { method: 'PUT', body: JSON.stringify(payload) })
      : apiCall(API_ADMIN + '/medicines', { method: 'POST', body: JSON.stringify(payload) });

    req.then(function () {
      bootstrap.Modal.getOrCreateInstance(document.getElementById('medicineModal')).hide();
      refreshMedicines();
      showToast(id ? 'ဆေးဝါး ပြင်ဆင်ပြီးပါပြီ' : 'ဆေးဝါးအသစ် ထည့်ပြီးပါပြီ');
    }).catch(function (err) { showToast(err.message, true); });
  });

  apiCall(API_PUBLIC).then(function (cfg) {
    fillBaseConfig(cfg);
    renderMedicines(cfg.medicines || []);
  });
})();