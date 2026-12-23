/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Profile / Licence section

   DESTINATION: src/main/webapp/farmer/assets/js/license-section.js
   Loaded from WEB-INF/jsp/farmer/profile.jsp AFTER profile-page.js and AFTER
   shared/assets/js/myanmar-locations.js (this file calls
   window.MyanmarLocations on DOMContentLoaded).

   ENDPOINTS
     POST   /api/v1/licenses                   multipart -- create (PENDING_VERIFICATION)
     PUT    /api/v1/licenses/{id}              multipart -- typo fix, PENDING_VERIFICATION only
     POST   /api/v1/licenses/{id}/resubmit     multipart -- REJECTED only
     GET    /api/v1/licenses/me                the caller's own licences
     GET    /api/v1/licenses/{id}/history      the audit trail
     POST   /api/v1/licenses/renewals          multipart -- new expiry + new document
     POST   /api/v1/licenses/capacity-changes  JSON -- new capacity ceiling

   NO DELETE, AND NO EDIT AFTER VERIFICATION. Once an admin has verified a
   licence, expiryDate moves only through an approved renewal and capacity only
   through an approved capacity change, each appending a LicenseHistory row and
   bumping version_no. The two write paths below that touch the licence row
   directly -- the PENDING_VERIFICATION edit and the REJECTED resubmit -- are
   safe for the same reason: in neither state can a farm exist against the
   licence, so there is nothing downstream to invalidate.

   MULTIPART NOTE: FormData is passed as the fetch body with NO Content-Type
   header. ApiClient.apiFetch only ever sets Authorization, so the browser
   generates the multipart boundary itself. Setting the header by hand omits
   the boundary and Spring answers 400 with nothing useful in it.
   ========================================================================== */

(function () {

  // The rows exactly as the API returned them. Every modal prefills from THIS
  // array, never from the rendered table: the global Myanmar-numeral sweep
  // (shared/assets/js/myanmar-numeral-display.js) rewrites digits inside text
  // nodes, so scraping a capacity back out of a <td> would post "၂၀၀၀".
  var licenses = [];

  var addModal, editDraftModal, resubmitModal, renewModal, capacityModal, historyModal;

  // Held as an id, not an object, so a background refresh can never leave a
  // modal editing a stale copy. Resolved through findLicense() at submit time.
  var activeLicenseId = null;

  // Colour-coded per the status the SERVER computed. LicenseResponse.status is
  // already LicenseGuard's effective status rather than the stored column, so a
  // licence that lapsed overnight reads သက်တမ်းကုန် here without waiting for
  // the nightly sweep to run. EXPIRED / REJECTED / REVOKED share badge-danger-soft
  // (the only red class in the app's CSS -- plain badge-danger isn't defined
  // and falls back to Bootstrap's white-on-red), so each carries a
  // distinguishing icon -- colour alone would make three different situations
  // look identical.
  var STATUS = {
    PENDING_VERIFICATION: { label: 'စစ်ဆေးဆဲ',         cls: 'badge-gold',    icon: 'bi-hourglass-split' },
    ACTIVE:               { label: 'အသုံးပြုနိုင်သည်',  cls: 'badge-emerald', icon: 'bi-patch-check-fill' },
    EXPIRED:              { label: 'သက်တမ်းကုန်',       cls: 'badge-danger-soft',  icon: 'bi-calendar-x-fill' },
    REJECTED:             { label: 'ငြင်းပယ်ခံရသည်',    cls: 'badge-danger-soft',  icon: 'bi-x-octagon-fill' },
    REVOKED:              { label: 'ရုပ်သိမ်းခံရသည်',   cls: 'badge-danger-soft',  icon: 'bi-slash-circle-fill' }
  };

  // rejectionReason is written by BOTH reject() and revoke() server-side, so it
  // is labelled by status rather than assumed to mean "rejected".
  var REASON_LABEL = {
    REJECTED: 'ငြင်းပယ်ရသည့် အကြောင်းရင်း',
    REVOKED: 'ရုပ်သိမ်းရသည့် အကြောင်းရင်း'
  };

  var ACTION_LABEL = {
    ORIGINAL: 'တင်သွင်းခြင်း',
    CORRECTED: 'အချက်အလက် ပြင်ဆင်ခြင်း',
    RESUBMITTED: 'ပြန်လည် တင်သွင်းခြင်း',
    VERIFIED: 'အတည်ပြုခြင်း',
    REJECTED: 'ငြင်းပယ်ခြင်း',
    REVOKED: 'ရုပ်သိမ်းခြင်း',
    RENEWAL: 'သက်တမ်းတိုးခြင်း',
    CAPACITY_CHANGE: 'ကန့်သတ်ချက် ပြင်ဆင်ခြင်း',
    RENEWAL_AND_CAPACITY_CHANGE: 'သက်တမ်းတိုး + ကန့်သတ်ချက် ပြင်ဆင်ခြင်း',
    EXPIRED: 'သက်တမ်းကုန်ဆုံးခြင်း'
  };

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  // Same helper posts-section.js uses -- applied to genuine quantities/dates
  // (capacity, version, farm count, expiry) rather than left to the
  // page-wide sweep, so this table's numbers are never at the mercy of it.
  // NOT used on licenseNo -- that's an identifier, not a quantity, same
  // convention as everywhere else in the app.
  function bnum(value) {
    if (value == null || value === '') return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function el(id) { return document.getElementById(id); }

  function findLicense(id) {
    for (var i = 0; i < licenses.length; i++) {
      if (String(licenses[i].id) === String(id)) return licenses[i];
    }
    return null;
  }

  function showError(boxId, message) {
    var box = el(boxId);
    if (!box) return;
    box.textContent = message;
    box.style.display = '';
  }

  function clearError(boxId) {
    var box = el(boxId);
    if (box) box.style.display = 'none';
  }

  // GlobalExceptionHandler answers with ApiError { timestamp, status, error,
  // message }, and for the rules a farmer can actually trip -- duplicate
  // licence number, expiry before issue date, capacity below what the farms
  // already hold -- that message is already Myanmar. Surface it verbatim
  // instead of replacing it with something vaguer.
  function serverMessage(response, fallback) {
    return response.json()
      .then(function (body) { return (body && body.message) ? body.message : fallback; })
      .catch(function () { return fallback; });
  }

  // Only appends the file part when a file was actually chosen. An untouched
  // <input type="file"> otherwise contributes an empty blob, which arrives as a
  // non-null-but-empty MultipartFile -- harmless given the isEmpty() guards
  // server-side, but it makes "was a document sent?" ambiguous in the logs.
  function appendFile(formData, inputId, partName) {
    var input = el(inputId);
    if (input && input.files && input.files.length > 0) {
      formData.append(partName, input.files[0]);
    }
  }

  function hasFile(inputId) {
    var input = el(inputId);
    return !!(input && input.files && input.files.length > 0);
  }

  // Null when no file is selected (callers decide separately whether that's
  // required) or the selected file is an allowed image; otherwise the
  // Myanmar message to show. FileStorageService.store() re-checks this
  // server-side regardless -- see shared/assets/js/image-file-validation.js.
  function fileTypeError(inputId) {
    var input = el(inputId);
    var file = input && input.files && input.files[0];
    if (!file || !window.ImageFileValidation) return null;
    return window.ImageFileValidation.isAllowedImage(file) ? null : window.ImageFileValidation.MY_ERROR;
  }

  // ---- rendering ---------------------------------------------------------

  function actionButtons(l) {
    var buttons = [];

    // The one editable window before review. Once an admin verifies or rejects,
    // this button is gone and the request workflows take over.
    if (l.status === 'PENDING_VERIFICATION') {
      buttons.push('<button type="button" class="btn btn-ghost btn-sm lic-edit-btn" data-id="' + l.id + '" ' +
        'title="အက်ဒမင် မစစ်ဆေးမီ ပြင်ဆင်ရန်"><i class="bi bi-pencil"></i> ပြင်ဆင်</button>');
    }

    // The route back from a rejection. Without this the farmer is stuck: the
    // licence number is taken by their own rejected row, so creating a fresh
    // one with the same number fails the uniqueness check.
    if (l.status === 'REJECTED') {
      buttons.push('<button type="button" class="btn btn-ghost btn-sm lic-resubmit-btn" data-id="' + l.id + '" ' +
        'title="ပြင်ဆင်ပြီး ပြန်လည် တင်သွင်းရန်"><i class="bi bi-arrow-repeat"></i> ပြန်လည်တင်သွင်း</button>');
    }

    // Renewal is deliberately offered on EXPIRED too: that is the documented
    // route back into compliance, and blocking it would make expiry a trap.
    if (l.status === 'ACTIVE' || l.status === 'EXPIRED') {
      buttons.push(l.hasPendingRenewal
        ? '<button type="button" class="btn btn-ghost btn-sm" disabled title="လျှောက်လွှာ စစ်ဆေးဆဲ">' +
          '<i class="bi bi-hourglass-split"></i> သက်တမ်းတိုး</button>'
        : '<button type="button" class="btn btn-ghost btn-sm lic-renew-btn" data-id="' + l.id + '" ' +
          'title="သက်တမ်းတိုး လျှောက်ထားရန်"><i class="bi bi-calendar-plus"></i> သက်တမ်းတိုး</button>');
    }

    // Capacity may only be raised on a live licence. Offering it on an expired
    // one collects a request the admin has no choice but to reject.
    if (l.status === 'ACTIVE') {
      buttons.push(l.hasPendingCapacityChange
        ? '<button type="button" class="btn btn-ghost btn-sm" disabled title="လျှောက်လွှာ စစ်ဆေးဆဲ">' +
          '<i class="bi bi-hourglass-split"></i> ကန့်သတ်ချက်</button>'
        : '<button type="button" class="btn btn-ghost btn-sm lic-capacity-btn" data-id="' + l.id + '" ' +
          'title="ကန့်သတ်ချက် ပြင်ဆင်ရန် လျှောက်ထားရန်"><i class="bi bi-sliders"></i> ကန့်သတ်ချက်</button>');
    }

    buttons.push('<button type="button" class="btn btn-ghost btn-sm lic-history-btn" data-id="' + l.id + '" ' +
      'title="မှတ်တမ်း ကြည့်ရန်"><i class="bi bi-clock-history"></i></button>');

    if (l.documentUrl) {
      buttons.push('<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" ' +
        'href="' + escapeHtml(l.documentUrl) + '" title="စာရွက် ကြည့်ရန်"><i class="bi bi-file-earmark-text"></i></a>');
    }

    return buttons.join(' ');
  }

  function statusCell(l) {
    var s = STATUS[l.status] || { label: l.status, cls: 'badge-muted', icon: 'bi-question-circle' };
    var html = '<span class="badge ' + s.cls + '"><i class="' + s.icon + '"></i> ' + escapeHtml(s.label) + '</span>';

    // The reason sits directly under the badge, not behind a click. A farmer
    // who does not know WHY will resubmit the same document unchanged, and the
    // admin gets to reject it a second time.
    var reasonLabel = REASON_LABEL[l.status];
    if (reasonLabel && l.rejectionReason) {
      html += '<div style="font-size:11.5px;color:var(--danger,#b42318);margin-top:4px;max-width:220px;">' +
        '<i class="bi bi-info-circle"></i> ' + escapeHtml(reasonLabel) + ': ' +
        escapeHtml(l.rejectionReason) + '</div>';
    }
    return html;
  }

  function expiryCell(l) {
    var date = bnum(l.expiryDate);
    // 30 days matches the window the expiry notification already uses, so this
    // badge and the notification the farmer receives never disagree.
    if (l.status === 'ACTIVE' && l.daysUntilExpiry != null && l.daysUntilExpiry <= 30) {
      return date + '<div style="font-size:11.5px;color:var(--gold-600,#b45309);">' +
        bnum(l.daysUntilExpiry) + ' ရက် ကျန်</div>';
    }
    return date;
  }

  function render() {
    var body = el('licenseTableBody');
    if (!body) return;

    if (licenses.length === 0) {
      body.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:24px;color:var(--muted);">' +
        'လိုင်စင် မထည့်ရသေးပါ။ ကြက်ခြံနှင့် Batch စတင်ရန် လိုင်စင် လိုအပ်ပါသည် — “လိုင်စင် ထည့်ရန်” ကို နှိပ်ပါ။' +
        '</td></tr>';
      return;
    }

    body.innerHTML = licenses.map(function (l) {
      return '<tr data-id="' + l.id + '">' +
        '<td><strong>' + escapeHtml(l.licenseNo) + '</strong>' +
          '<div style="font-size:11.5px;color:var(--muted);">ဗားရှင်း' + bnum(l.versionNo) +
          ' · ကြက်ခြံ ' + bnum(l.farmCount) + ' ခု</div></td>' +
        '<td>' + escapeHtml(l.region) +
          (l.address ? '<div style="font-size:11.5px;color:var(--muted);">' + escapeHtml(l.address) + '</div>' : '') +
        '</td>' +
        '<td class="text-end">' + bnum(l.allocatedCapacity) + ' / ' + bnum(l.capacity) +
          '<div style="font-size:11.5px;color:var(--muted);">ကျန် ' + bnum(l.remainingCapacity) + '</div></td>' +
        '<td>' + expiryCell(l) + '</td>' +
        '<td>' + statusCell(l) + '</td>' +
        '<td class="text-end"><div class="d-flex gap-1 justify-content-end flex-wrap">' +
          actionButtons(l) + '</div></td>' +
        '</tr>';
    }).join('');
  }

  function loadLicenses() {
    return window.DashboardUI.authFetch('/api/v1/licenses/me')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        licenses = Array.isArray(rows) ? rows : [];
        render();
      })
      .catch(function () {
        var body = el('licenseTableBody');
        if (body) {
          body.innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--muted);">' +
            'လိုင်စင်များ တင်၍ မရပါ။ စာမျက်နှာကို ပြန်လည် refresh လုပ်ကြည့်ပါ။</td></tr>';
        }
      });
  }

  // ---- shared field handling ---------------------------------------------

  // Add, pending-edit and resubmit all collect the same five fields, so they
  // read and validate them through one pair of helpers. Three near-identical
  // copies would drift the moment one of the rules changed.
  function readFields(prefix) {
    return {
      region: el(prefix + 'RegionSelect').value,
      address: el(prefix + 'AddressInput').value.trim(),
      capacity: parseInt(el(prefix + 'CapacityInput').value, 10),
      issueDate: el(prefix + 'IssueDateInput').value,
      expiryDate: el(prefix + 'ExpiryDateInput').value
    };
  }

  // Mirrors LicenseServiceImpl's checks so a typo costs no round trip. The
  // server still enforces every one of them; this is convenience, not
  // validation. Returns an error string, or null when the values are fine.
  function validateFields(v) {
    if (!v.region) return 'တိုင်းဒေသကြီး / ပြည်နယ် ရွေးချယ်ပါ။';
    if (!v.capacity || v.capacity <= 0) return 'ကြက်အရေအတွက်ကို ၀ ထက်ကြီးအောင် ထည့်ပါ။';
    if (!v.issueDate || !v.expiryDate) return 'ရက်စွဲ နှစ်ခုလုံး ထည့်ပါ။';
    // ISO yyyy-MM-dd strings compare correctly as strings, which is why the
    // date inputs are read raw rather than parsed into Date objects.
    if (v.expiryDate <= v.issueDate) return 'သက်တမ်းကုန်ဆုံးရက်သည် ထုတ်ပေးသည့်ရက်ထက် နောက်ကျရပါမည်။';
    return null;
  }

  function appendFields(formData, v) {
    formData.append('region', v.region);
    formData.append('address', v.address);
    formData.append('capacity', v.capacity);
    formData.append('issueDate', v.issueDate);
    formData.append('expiryDate', v.expiryDate);
  }

  // ---- create ------------------------------------------------------------

  function openAddModal() {
    clearError('addLicenseError');
    el('addLicenseForm').reset();
    window.MyanmarLocations.populateSelect(el('licenseRegionSelect'));
    addModal.show();
  }

  function saveLicense() {
    clearError('addLicenseError');

    var licenseNo = el('licenseNoInput').value.trim();
    if (!licenseNo) return showError('addLicenseError', 'လိုင်စင်နံပါတ် ထည့်ပါ။');

    var values = readFields('license');
    var problem = validateFields(values);
    if (problem) return showError('addLicenseError', problem);

    var fileProblem = fileTypeError('documentFile');
    if (fileProblem) return showError('addLicenseError', fileProblem);

    var formData = new FormData();
    formData.append('licenseNo', licenseNo);
    appendFields(formData, values);
    appendFile(formData, 'documentFile', 'document');

    var btn = el('saveLicenseBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/licenses', { method: 'POST', body: formData })
      .then(function (r) {
        if (!r.ok) return serverMessage(r, 'လိုင်စင် တင်သွင်း၍ မရပါ။').then(function (m) { throw new Error(m); });
        addModal.hide();
        window.DashboardUI.toast('လိုင်စင် တင်သွင်းပြီးပါပြီ။ အက်ဒမင် အတည်ပြုရန် စောင့်ဆိုင်းပါ။',
          'Licence submitted. Waiting for admin verification.', 'bi-check-circle-fill');
        return loadLicenses();
      })
      .catch(function (err) { showError('addLicenseError', err.message); })
      .finally(function () { btn.disabled = false; });
  }

  // ---- pending edit (PENDING_VERIFICATION only) ---------------------------

  function openEditDraftModal(id) {
    var l = findLicense(id);
    if (!l) return;

    // Defensive: the row could have been verified between the last refresh and
    // this click. The server re-checks and 409s, but there is no reason to open
    // a form that is already void.
    if (l.status !== 'PENDING_VERIFICATION') {
      window.DashboardUI.toast('ဤလိုင်စင်ကို အက်ဒမင်မှ စစ်ဆေးပြီး ဖြစ်ပါသည်။ ပြင်ဆင်၍ မရတော့ပါ။',
        'This licence has already been reviewed and can no longer be edited.', 'bi-info-circle-fill');
      loadLicenses();
      return;
    }

    activeLicenseId = l.id;
    clearError('editDraftError');
    el('editDraftForm').reset();

    el('editLicenseNoInput').value = l.licenseNo;
    window.MyanmarLocations.populateSelect(el('editRegionSelect'), { selected: l.region });
    el('editAddressInput').value = l.address || '';
    el('editIssueDateInput').value = l.issueDate;
    el('editExpiryDateInput').value = l.expiryDate;
    el('editCapacityInput').value = l.capacity;
    el('editCurrentDocHint').textContent = l.documentUrl
      ? 'ဓာတ်ပုံ တင်ထားပြီးဖြစ်ပါသည်။ အသစ် ရွေးမှသာ အစားထိုးပါမည်။'
      : 'ဓာတ်ပုံ မတင်ရသေးပါ။';

    editDraftModal.show();
  }

  function saveDraft() {
    clearError('editDraftError');
    var l = findLicense(activeLicenseId);
    if (!l) return;

    var values = readFields('edit');
    var problem = validateFields(values);
    if (problem) return showError('editDraftError', problem);

    var fileProblem = fileTypeError('editDocumentFile');
    if (fileProblem) return showError('editDraftError', fileProblem);

    var formData = new FormData();
    // licenseNo is absent on purpose -- UpdateLicenseDraftRequest has no such
    // field, so even a tampered request cannot rename the document.
    appendFields(formData, values);
    appendFile(formData, 'editDocumentFile', 'document');

    var btn = el('saveDraftBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/licenses/' + encodeURIComponent(l.id), {
      method: 'PUT',
      body: formData
    })
      .then(function (r) {
        if (!r.ok) return serverMessage(r, 'ပြင်ဆင်ချက် သိမ်း၍ မရပါ။').then(function (m) { throw new Error(m); });
        editDraftModal.hide();
        window.DashboardUI.toast('ပြင်ဆင်ချက် သိမ်းပြီးပါပြီ။', 'Changes saved.', 'bi-check-circle-fill');
        return loadLicenses();
      })
      .catch(function (err) { showError('editDraftError', err.message); })
      .finally(function () { btn.disabled = false; });
  }

  // ---- resubmit (REJECTED only) ------------------------------------------

  function openResubmitModal(id) {
    var l = findLicense(id);
    if (!l) return;

    if (l.status !== 'REJECTED') {
      window.DashboardUI.toast('ဤလိုင်စင်၏ အခြေအနေ ပြောင်းလဲသွားပါပြီ။',
        'This licence is no longer in the rejected state.', 'bi-info-circle-fill');
      loadLicenses();
      return;
    }

    activeLicenseId = l.id;
    clearError('resubmitError');
    el('resubmitForm').reset();

    el('resubmitReasonText').textContent = l.rejectionReason || 'အကြောင်းရင်း မဖော်ပြထားပါ။';
    el('resubmitLicenseNoInput').value = l.licenseNo;
    window.MyanmarLocations.populateSelect(el('resubmitRegionSelect'), { selected: l.region });
    el('resubmitAddressInput').value = l.address || '';
    el('resubmitIssueDateInput').value = l.issueDate;
    el('resubmitExpiryDateInput').value = l.expiryDate;
    el('resubmitCapacityInput').value = l.capacity;

    resubmitModal.show();
  }

  function submitResubmit() {
    clearError('resubmitError');
    var l = findLicense(activeLicenseId);
    if (!l) return;

    var values = readFields('resubmit');
    var problem = validateFields(values);
    if (problem) return showError('resubmitError', problem);

    // Mandatory here, unlike on create: the commonest cause of a rejection is a
    // missing or unreadable document, and resubmitting the identical file just
    // burns another review cycle. The server enforces this too.
    if (!hasFile('resubmitDocumentFile')) {
      return showError('resubmitError', 'လိုင်စင် ဓာတ်ပုံ (JPG/PNG) အသစ် ရွေးချယ်ပါ။');
    }
    var resubmitFileProblem = fileTypeError('resubmitDocumentFile');
    if (resubmitFileProblem) return showError('resubmitError', resubmitFileProblem);

    var formData = new FormData();
    appendFields(formData, values);
    appendFile(formData, 'resubmitDocumentFile', 'document');

    var btn = el('submitResubmitBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/licenses/' + encodeURIComponent(l.id) + '/resubmit', {
      method: 'POST',
      body: formData
    })
      .then(function (r) {
        if (!r.ok) return serverMessage(r, 'ပြန်လည် တင်သွင်း၍ မရပါ။').then(function (m) { throw new Error(m); });
        resubmitModal.hide();
        window.DashboardUI.toast('ပြန်လည် တင်သွင်းပြီးပါပြီ။ အက်ဒမင် အတည်ပြုရန် စောင့်ဆိုင်းပါ။',
          'Resubmitted. Waiting for admin verification.', 'bi-check-circle-fill');
        return loadLicenses();
      })
      .catch(function (err) { showError('resubmitError', err.message); })
      .finally(function () { btn.disabled = false; });
  }

  // ---- renewal request ---------------------------------------------------

  function openRenewModal(id) {
    var l = findLicense(id);
    if (!l) return;
    activeLicenseId = l.id;
    clearError('renewLicenseError');
    el('renewLicenseForm').reset();

    // Read-only context, rendered as text: these three are the licence's
    // identity and a renewal never touches them.
    el('renewLicenseNoLabel').textContent = l.licenseNo;
    el('renewRegionLabel').textContent = l.region;
    el('renewIssueDateLabel').textContent = l.issueDate;
    el('renewCurrentExpiryLabel').textContent = l.expiryDate;

    renewModal.show();
  }

  function submitRenewal() {
    clearError('renewLicenseError');
    var l = findLicense(activeLicenseId);
    if (!l) return;

    var requestedExpiry = el('renewExpiryInput').value;
    if (!requestedExpiry) return showError('renewLicenseError', 'တောင်းဆိုသည့် သက်တမ်းကုန်ဆုံးရက် ထည့်ပါ။');
    if (requestedExpiry <= l.expiryDate) {
      return showError('renewLicenseError', 'တောင်းဆိုသည့်ရက်သည် လက်ရှိ သက်တမ်းကုန်ဆုံးရက်ထက် နောက်ကျရပါမည်။');
    }
    if (!hasFile('renewDocumentFile')) {
      return showError('renewLicenseError', 'သက်တမ်းတိုးထားသည့် ဓာတ်ပုံ (JPG/PNG) ကို ရွေးချယ်ပါ။');
    }
    var renewFileProblem = fileTypeError('renewDocumentFile');
    if (renewFileProblem) return showError('renewLicenseError', renewFileProblem);

    var formData = new FormData();
    formData.append('licenseId', l.id);
    formData.append('requestedExpiry', requestedExpiry);
    appendFile(formData, 'renewDocumentFile', 'document');

    var btn = el('submitRenewalBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/licenses/renewals', { method: 'POST', body: formData })
      .then(function (r) {
        if (!r.ok) return serverMessage(r, 'လျှောက်လွှာ တင်၍ မရပါ။').then(function (m) { throw new Error(m); });
        renewModal.hide();
        window.DashboardUI.toast('သက်တမ်းတိုး လျှောက်လွှာ တင်ပြီးပါပြီ။',
          'Renewal request submitted.', 'bi-check-circle-fill');
        return loadLicenses();
      })
      .catch(function (err) { showError('renewLicenseError', err.message); })
      .finally(function () { btn.disabled = false; });
  }

  // ---- capacity change request -------------------------------------------

  function openCapacityModal(id) {
    var l = findLicense(id);
    if (!l) return;
    activeLicenseId = l.id;
    clearError('capacityChangeError');

    el('capacityLicenseNoLabel').textContent = l.licenseNo;
    el('capacityCurrentLabel').textContent = l.capacity;
    el('capacityAllocatedLabel').textContent = l.allocatedCapacity;
    el('capacityRequestedInput').value = l.capacity;
    el('capacityReasonInput').value = '';
    capacityModal.show();
  }

  function submitCapacityChange() {
    clearError('capacityChangeError');
    var l = findLicense(activeLicenseId);
    if (!l) return;

    var requested = parseInt(el('capacityRequestedInput').value, 10);
    var reason = el('capacityReasonInput').value.trim();

    if (!requested || requested <= 0) return showError('capacityChangeError', 'တောင်းဆိုသည့် ကန့်သတ်ချက်ကို ၀ ထက်ကြီးအောင် ထည့်ပါ။');
    if (requested === l.capacity) return showError('capacityChangeError', 'လက်ရှိ ကန့်သတ်ချက်နှင့် တူညီနေပါသည်။');
    // A ceiling below what the existing farms already hold is not a number an
    // admin can approve -- the birds are already there. Say so now rather than
    // letting the approval fail weeks later.
    if (requested < l.allocatedCapacity) {
      return showError('capacityChangeError',
        'ကြက်ခြံများတွင် သုံးပြီးသား ' + l.allocatedCapacity + ' ကောင် ရှိပါသည်။ ထိုအရေအတွက်ထက် နည်း၍ မရပါ။');
    }
    if (!reason) return showError('capacityChangeError', 'အကြောင်းပြချက် ထည့်ပါ။');

    var btn = el('submitCapacityChangeBtn');
    btn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/licenses/capacity-changes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseId: l.id, requestedCapacity: requested, reason: reason, documentUrl: null })
    })
      .then(function (r) {
        if (!r.ok) return serverMessage(r, 'လျှောက်လွှာ တင်၍ မရပါ။').then(function (m) { throw new Error(m); });
        capacityModal.hide();
        window.DashboardUI.toast('ကန့်သတ်ချက် ပြင်ဆင်ရန် လျှောက်လွှာ တင်ပြီးပါပြီ။',
          'Capacity change request submitted.', 'bi-check-circle-fill');
        return loadLicenses();
      })
      .catch(function (err) { showError('capacityChangeError', err.message); })
      .finally(function () { btn.disabled = false; });
  }

  // ---- history -----------------------------------------------------------

  function openHistoryModal(id) {
    var body = el('licenseHistoryBody');
    body.innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--muted);">တင်နေသည်...</td></tr>';
    historyModal.show();

    window.DashboardUI.authFetch('/api/v1/licenses/' + encodeURIComponent(id) + '/history')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        if (!rows.length) {
          body.innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--muted);">မှတ်တမ်း မရှိပါ။</td></tr>';
          return;
        }
        body.innerHTML = rows.map(function (h) {
          return '<tr>' +
            '<td>ဗားရှင်း' + bnum(h.versionNo) + '</td>' +
            '<td>' + escapeHtml(ACTION_LABEL[h.action] || h.action) + '</td>' +
            '<td class="text-end">' + bnum(h.capacity) + '</td>' +
            '<td>' + bnum(h.expiryDate) + '</td>' +
            '<td style="font-size:12.5px;">' + escapeHtml(h.note || '-') + '</td>' +
            '<td style="font-size:12.5px;">' + escapeHtml(h.performedByName || '-') + '</td>' +
            '</tr>';
        }).join('');
      })
      .catch(function () {
        body.innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--muted);">မှတ်တမ်း တင်၍ မရပါ။</td></tr>';
      });
  }

  // ---- notification badge clearing ---------------------------------------

  // Mirrors warning-section.js's markRelatedNotificationsRead -- a farmer
  // who opens the licences tab should have their unread LICENSE_EXPIRING_SOON
  // notifications cleared, so the sidebar's #profileNavBell doesn't keep
  // lighting up something they've already had the chance to see.
  function markRelatedNotificationsRead() {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return !n.isRead && n.type === 'LICENSE_EXPIRING_SOON';
        });
        unread.forEach(function (n) {
          window.DashboardUI.authFetch('/api/v1/notifications/' + n.id + '/read', { method: 'POST', quiet: true }).catch(function () {});
        });
        if (unread.length && window.SidebarNotifications) window.SidebarNotifications.refreshProfile();
      })
      .catch(function () {});
  }

  // ---- wiring ------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    if (!el('licenseCard')) return; // fragment not on this page

    addModal = new bootstrap.Modal(el('addLicenseModal'));
    editDraftModal = new bootstrap.Modal(el('editDraftModal'));
    resubmitModal = new bootstrap.Modal(el('resubmitModal'));
    renewModal = new bootstrap.Modal(el('renewLicenseModal'));
    capacityModal = new bootstrap.Modal(el('capacityChangeModal'));
    historyModal = new bootstrap.Modal(el('licenseHistoryModal'));

    el('addLicenseBtn').addEventListener('click', openAddModal);
    el('saveLicenseBtn').addEventListener('click', saveLicense);
    el('saveDraftBtn').addEventListener('click', saveDraft);
    el('submitResubmitBtn').addEventListener('click', submitResubmit);
    el('submitRenewalBtn').addEventListener('click', submitRenewal);
    el('submitCapacityChangeBtn').addEventListener('click', submitCapacityChange);

    // Delegated: rows are replaced wholesale on every refresh, so handlers
    // bound to individual buttons would be lost after the first reload.
    el('licenseTableBody').addEventListener('click', function (event) {
      var edit = event.target.closest('.lic-edit-btn');
      if (edit) return openEditDraftModal(edit.getAttribute('data-id'));

      var resubmit = event.target.closest('.lic-resubmit-btn');
      if (resubmit) return openResubmitModal(resubmit.getAttribute('data-id'));

      var renew = event.target.closest('.lic-renew-btn');
      if (renew) return openRenewModal(renew.getAttribute('data-id'));

      var capacity = event.target.closest('.lic-capacity-btn');
      if (capacity) return openCapacityModal(capacity.getAttribute('data-id'));

      var history = event.target.closest('.lic-history-btn');
      if (history) return openHistoryModal(history.getAttribute('data-id'));
    });

    loadLicenses();
    markRelatedNotificationsRead();
  });
})();
