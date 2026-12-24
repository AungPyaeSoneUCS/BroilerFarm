/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin > မွေးမြူရေး လိုင်စင်များ

   DESTINATION: src/main/webapp/admin/assets/js/licenses-page.js

   Modelled on admin/assets/js/payments-page.js: filter tabs, AdminPagination,
   a details modal whose footer is built per status, and a separate
   reason-capture modal for the destructive action.

   TWO DELIBERATE DEPARTURES from payments-page.js:

   1. window.AdminUI.authFetch, not a bare fetch(..., {credentials:'include'}).
      This app authenticates with a JWT held by ApiClient, not a cookie.
      payments-page.js gets away with the bare fetch only because a servlet
      session happens to exist alongside the token; authFetch attaches the
      Bearer header explicitly and redirects to /admin/login on 401 instead of
      rendering an empty table.

   2. Everything is inside an IIFE and every button is wired by delegation.
      payments-page.js puts handleModalAction / escapeHtml / formatDate on
      window and calls them from inline onclick=, which only works while
      exactly one page script is loaded. Nothing here touches the global scope.

   ENDPOINTS -- all pre-existing on AdminLicenseController:
     GET  /api/v1/admin/licenses
     GET  /api/v1/admin/licenses/{id}/history
     PUT  /api/v1/admin/licenses/{id}/verify
     PUT  /api/v1/admin/licenses/{id}/reject                 { reason }
     PUT  /api/v1/admin/licenses/{id}/revoke                 { reason }
     GET  /api/v1/admin/licenses/renewals/pending
     GET  /api/v1/admin/licenses/capacity-changes/pending
     PUT  /api/v1/admin/licenses/renewals/{id}/review        { approve, adminNote }
     PUT  /api/v1/admin/licenses/capacity-changes/{id}/review
     PUT  /api/v1/admin/licenses/renewals/{rid}/review-with-capacity/{cid}
   ========================================================================== */

(function () {
  'use strict';

  var LICENSES_API = '/api/v1/admin/licenses';
  var PAGE_SIZE = 8;

  var allLicenses = [];
  var pendingRenewals = [];
  var pendingCapacityChanges = [];

  var currentFilter = 'all';
  var activeTab = 'licenses';

  var detailsModal, reasonModal, requestModal, reqRejectModal;

  // What the reason modal is currently confirming: { licenseId, mode }
  // where mode is 'reject' or 'revoke'.
  var reasonContext = null;
  // What the request modal is reviewing:
  // { kind: 'renewal'|'capacity', id, pairedCapacityId }
  var requestContext = null;

  var STATUS = {
    PENDING_VERIFICATION: { label: 'စစ်ဆေးရန်',        cls: 'badge-gold',    banner: 'bg-warning-subtle text-warning' },
    ACTIVE:               { label: 'အသုံးပြုနိုင်သည်', cls: 'badge-emerald', banner: 'bg-success-subtle text-success' },
    EXPIRED:              { label: 'သက်တမ်းကုန်',      cls: 'badge-danger-soft',  banner: 'bg-danger-subtle text-danger' },
    REJECTED:             { label: 'ငြင်းပယ်ထားသည်',  cls: 'badge-danger-soft',  banner: 'bg-danger-subtle text-danger' },
    REVOKED:              { label: 'ရုပ်သိမ်းထားသည်', cls: 'badge-danger-soft',  banner: 'bg-danger-subtle text-danger' }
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

  var pager = window.AdminPagination.create({
    container: '#licensesPagination',
    pageSize: PAGE_SIZE,
    scrollTarget: '#licensesTableCard',
    onChange: function () { renderLicenses(); }
  });

  // ---- helpers -----------------------------------------------------------

  function el(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  var MYANMAR_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];
  var MYANMAR_MONTHS = [
    'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
    'ဇူလိုင်', 'သြဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'
  ];

  function toMyanmarDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) { return MYANMAR_DIGITS[+d]; });
  }

  // e.g. "၂၀၂၆ ခုနှစ်၊ စက်တင်ဘာလ ၀၆ ရက်" -- matches MyanmarNumberUtils.formatDate
  // on the backend. Parsed by regex rather than `new Date(value)` because the
  // API sends plain "yyyy-MM-dd" (no time zone); handing that to the Date
  // constructor treats it as UTC midnight, and reading it back with local
  // getters can land on the previous day west of UTC.
  function formatDate(value) {
    if (!value) return '—';
    var match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    var year, month, day;
    if (match) {
      year = match[1];
      month = Number(match[2]);
      day = Number(match[3]);
    } else {
      var d = new Date(value);
      if (isNaN(d.getTime())) return String(value);
      year = d.getFullYear();
      month = d.getMonth() + 1;
      day = d.getDate();
    }
    return toMyanmarDigits(year) + ' ခုနှစ်၊ ' + MYANMAR_MONTHS[month - 1] + 'လ ' +
      toMyanmarDigits(String(day).padStart(2, '0')) + ' ရက်';
  }

  function loadingRow(cols) {
    return '<tr><td colspan="' + cols + '" class="text-center" style="padding:30px;color:var(--muted);">ဒေတာများ ရယူနေသည်...</td></tr>';
  }
  function emptyRow(cols, text) {
    return '<tr><td colspan="' + cols + '" class="text-center" style="padding:30px;color:var(--muted);">' + text + '</td></tr>';
  }
  function errorRow(cols, text) {
    return '<tr><td colspan="' + cols + '" class="text-center" style="padding:30px;color:var(--danger);">' + text + '</td></tr>';
  }

  function api(url, method, body) {
    var options = { method: method || 'GET' };
    if (body !== undefined) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    return window.AdminUI.authFetch(url, options).then(function (res) {
      if (!res.ok) {
        // GlobalExceptionHandler's ApiError.message is already Myanmar for
        // every rule an admin can trip here (wrong status, capacity below
        // allocated, request already reviewed). Surface it verbatim.
        return res.json().catch(function () { return {}; }).then(function (b) {
          throw new Error((b && b.message) || ('လုပ်ဆောင်ချက် မအောင်မြင်ပါ (' + res.status + ')'));
        });
      }
      if (res.status === 204) return null;
      return res.json().catch(function () { return null; });
    });
  }

  // Same cell as the payments table: one container for both the photo and the
  // fallback branch, so window.Avatar's onerror fallback has somewhere to
  // write when a profile image 404s. Licences are a farmer-only feature, so
  // the default photo (when there is no uploaded one at all) is always the
  // farmer image -- no per-applicant role lookup needed.
  function farmerCell(fullName, username, imageUrl) {
    var displayName = fullName || username || '-';
    var avatar = '<span style="width:32px;height:32px;border-radius:50%;background:var(--muted-bg,#e2e2e2);' +
      'color:var(--muted,#666);display:flex;align-items:center;justify-content:center;overflow:hidden;' +
      'font-weight:600;font-size:13px;flex-shrink:0;">' +
      window.Avatar.html(imageUrl, displayName, 'FARMER') + '</span>';

    return '<div style="display:flex;align-items:center;gap:8px;">' + avatar +
      '<div style="line-height:1.3;">' +
      '<div style="font-weight:600;">' + escapeHtml(displayName) + '</div>' +
      (fullName && username ? '<div style="font-size:12px;color:var(--muted);">@' + escapeHtml(username) + '</div>' : '') +
      '</div></div>';
  }

  function statusBadge(status) {
    var s = STATUS[status] || { label: status, cls: 'badge-muted' };
    return '<span class="badge ' + s.cls + '">' + escapeHtml(s.label) + '</span>';
  }

  // ---- tabs --------------------------------------------------------------

  function onTabClick(event) {
    var btn = event.target.closest('button[data-tab]');
    if (!btn) return;

    activeTab = btn.getAttribute('data-tab');
    document.querySelectorAll('#licenseTabs button[data-tab]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    el('licensesPane').hidden = activeTab !== 'licenses';
    el('renewalsPane').hidden = activeTab !== 'renewals';
    el('capacityPane').hidden = activeTab !== 'capacity';
  }

  function renderTabCounts() {
    var r = el('renewalsTabCount');
    r.textContent = pendingRenewals.length;
    r.hidden = pendingRenewals.length === 0;

    var c = el('capacityTabCount');
    c.textContent = pendingCapacityChanges.length;
    c.hidden = pendingCapacityChanges.length === 0;
  }

  // ---- licences table ----------------------------------------------------

  function onFilterClick(event) {
    var btn = event.target.closest('button[data-filter]');
    if (!btn) return;
    document.querySelectorAll('#licensesFilterTabs button').forEach(function (b) {
      b.classList.remove('active');
    });
    btn.classList.add('active');
    currentFilter = btn.getAttribute('data-filter');
    pager.reset();
    renderLicenses();
  }

  function renderLicenses() {
    var rows = allLicenses.filter(function (l) {
      return currentFilter === 'all' || l.status === currentFilter;
    });
    var tbody = el('licensesTableBody');
    el('licensesResultsCount').textContent = rows.length + ' / ' + allLicenses.length;

    var pageRows = pager.paginate(rows);

    if (!rows.length) {
      tbody.innerHTML = emptyRow(7, 'ဤကဏ္ဍတွင် လိုင်စင် မရှိပါ။');
      return;
    }

    tbody.innerHTML = pageRows.map(function (l) {
      return '<tr data-license-id="' + l.id + '">' +
        '<td data-label="ကြက်မွေးသူ">' + farmerCell(l.farmerFullName, l.farmerUsername, l.farmerProfileImageUrl) + '</td>' +
        '<td data-label="လိုင်စင်နံပါတ်"><strong>' + escapeHtml(l.licenseNo) + '</strong>' +
          '<div style="font-size:11.5px;color:var(--muted);">ဗားရှင်း' + escapeHtml(l.versionNo) + '</div></td>' +
        '<td data-label="ဒေသ">' + escapeHtml(l.region) +
          (l.address ? '<div style="font-size:11.5px;color:var(--muted);">' + escapeHtml(l.address) + '</div>' : '') +
        '</td>' +
        '<td data-label="ကန့်သတ်ချက်">' + escapeHtml(l.allocatedCapacity) + ' / ' + escapeHtml(l.capacity) + '</td>' +
        '<td data-label="သက်တမ်းကုန်ဆုံးရက်" style="color:var(--muted);">' + escapeHtml(formatDate(l.expiryDate)) + '</td>' +
        '<td data-label="အခြေအနေ">' + statusBadge(l.status) + '</td>' +
        '<td class="text-end" data-label="လုပ်ဆောင်ချက်">' +
          '<button class="btn btn-sm btn-gold" data-action="view" data-id="' + l.id + '">' +
          '<i class="bi bi-search"></i> အသေးစိတ်ကြည့်မည်</button></td>' +
        '</tr>';
    }).join('');
  }

  function loadLicenses(isInitial) {
    var tbody = el('licensesTableBody');
    if (isInitial) tbody.innerHTML = loadingRow(7);
    return api(LICENSES_API)
      .then(function (rows) {
        allLicenses = Array.isArray(rows) ? rows : [];
        renderLicenses();
      })
      .catch(function (err) {
        if (isInitial) tbody.innerHTML = errorRow(7, 'လိုင်စင်များကို မရယူနိုင်ပါ။');
        console.error(err);
      });
  }

  // ---- renewal queue -----------------------------------------------------

  function renderRenewals() {
    var tbody = el('renewalsTableBody');
    el('renewalsResultsCount').textContent = pendingRenewals.length;

    if (!pendingRenewals.length) {
      tbody.innerHTML = emptyRow(5, 'စစ်ဆေးရန် သက်တမ်းတိုး လျှောက်လွှာ မရှိပါ။');
      return;
    }

    tbody.innerHTML = pendingRenewals.map(function (r) {
      return '<tr>' +
        '<td data-label="ကြက်မွေးသူ">' + farmerCell(r.farmerName, null, null) + '</td>' +
        '<td data-label="လိုင်စင်နံပါတ်"><strong>' + escapeHtml(r.licenseNo) + '</strong></td>' +
        '<td data-label="သက်တမ်း ပြောင်းလဲမှု">' +
          '<span style="color:var(--muted);">' + escapeHtml(formatDate(r.currentExpiry)) + '</span>' +
          ' <i class="bi bi-arrow-right"></i> <strong>' + escapeHtml(formatDate(r.requestedExpiry)) + '</strong></td>' +
        '<td data-label="ဓာတ်ပုံ">' + (r.documentUrl
          ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + escapeHtml(r.documentUrl) + '">' +
            '<i class="bi bi-file-earmark-image"></i></a>'
          : '<span style="font-size:12px;color:var(--danger,#b42318);">မပါ</span>') + '</td>' +
        '<td class="text-end" data-label="လုပ်ဆောင်ချက်">' +
          '<button class="btn btn-sm btn-gold" data-action="review-renewal" data-id="' + r.id + '">' +
          '<i class="bi bi-clipboard-check"></i> စစ်ဆေးမည်</button>' +
        '</td>' +
        '</tr>';
    }).join('');
  }

  function loadRenewals(isInitial) {
    var tbody = el('renewalsTableBody');
    if (isInitial) tbody.innerHTML = loadingRow(6);
    return api(LICENSES_API + '/renewals/pending')
      .then(function (rows) { pendingRenewals = Array.isArray(rows) ? rows : []; })
      .catch(function (err) {
        if (isInitial) tbody.innerHTML = errorRow(6, 'လျှောက်လွှာများကို မရယူနိုင်ပါ။');
        console.error(err);
      });
  }

  // ---- capacity queue ----------------------------------------------------

  function renderCapacityChanges() {
    var tbody = el('capacityTableBody');
    el('capacityResultsCount').textContent = pendingCapacityChanges.length;

    if (!pendingCapacityChanges.length) {
      tbody.innerHTML = emptyRow(6, 'စစ်ဆေးရန် ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ မရှိပါ။');
      return;
    }

    tbody.innerHTML = pendingCapacityChanges.map(function (c) {
      var isDecrease = c.requestedCapacity < c.currentCapacity;
      // allocatedCapacity is the LIVE figure, recomputed server-side on every
      // read. A decrease below it cannot be approved -- the birds are already
      // there -- so flag it in the row rather than letting the admin find out
      // from a 409 after clicking approve.
      var blocked = c.requestedCapacity < c.allocatedCapacity;

      return '<tr>' +
        '<td data-label="ကြက်မွေးသူ">' + farmerCell(c.farmerName, null, null) + '</td>' +
        '<td data-label="လိုင်စင်နံပါတ်"><strong>' + escapeHtml(c.licenseNo) + '</strong></td>' +
        '<td data-label="ကန့်သတ်ချက် ပြောင်းလဲမှု">' +
          '<span style="color:var(--muted);">' + escapeHtml(c.currentCapacity) + '</span>' +
          ' <i class="bi bi-arrow-right"></i> <strong>' + escapeHtml(c.requestedCapacity) + '</strong>' +
          (isDecrease ? ' <span class="badge badge-muted">လျှော့</span>' : '') + '</td>' +
        '<td data-label="သုံးပြီး">' + escapeHtml(c.allocatedCapacity) +
          (blocked ? '<div style="font-size:11.5px;color:var(--danger,#b42318);">သုံးပြီးထက် နည်းနေသည်</div>' : '') + '</td>' +
        '<td data-label="အကြောင်းပြချက်" style="font-size:12.5px;">' + escapeHtml(c.reason || '-') + '</td>' +
        '<td class="text-end" data-label="လုပ်ဆောင်ချက်">' +
          '<button class="btn btn-sm btn-gold" data-action="review-capacity" data-id="' + c.id + '">' +
          '<i class="bi bi-clipboard-check"></i> စစ်ဆေးမည်</button></td>' +
        '</tr>';
    }).join('');
  }

  function loadCapacityChanges(isInitial) {
    var tbody = el('capacityTableBody');
    if (isInitial) tbody.innerHTML = loadingRow(6);
    return api(LICENSES_API + '/capacity-changes/pending')
      .then(function (rows) { pendingCapacityChanges = Array.isArray(rows) ? rows : []; })
      .catch(function (err) {
        if (isInitial) tbody.innerHTML = errorRow(6, 'လျှောက်လွှာများကို မရယူနိုင်ပါ။');
        console.error(err);
      });
  }

  // Loaded together because the renewal table needs the capacity list to know
  // which rows can offer "approve both".
  function loadAll(isInitial) {
    return Promise.all([
      loadLicenses(isInitial),
      loadRenewals(isInitial),
      loadCapacityChanges(isInitial)
    ]).then(function () {
      renderRenewals();
      renderCapacityChanges();
      renderTabCounts();
    });
  }

  // ---- details modal -----------------------------------------------------

  function findLicense(id) {
    return allLicenses.filter(function (l) { return String(l.id) === String(id); })[0] || null;
  }

  function openDetails(id) {
    var l = findLicense(id);
    if (!l) return;

    var s = STATUS[l.status] || { label: l.status, banner: 'bg-secondary-subtle' };
    el('licModalStatusBanner').className = 'text-center py-1 px-2 mb-2 rounded-2 ' + s.banner;
    el('licModalStatusText').textContent = s.label + ' (' + l.status + ')';

    var reasonBox = el('licModalReasonBox');
    if ((l.status === 'REJECTED' || l.status === 'REVOKED') && l.rejectionReason) {
      el('licModalReasonLabel').textContent = l.status === 'REVOKED'
        ? 'ရုပ်သိမ်းရသည့် အကြောင်းရင်း' : 'ငြင်းပယ်ရသည့် အကြောင်းရင်း';
      el('licModalReasonText').textContent = l.rejectionReason;
      reasonBox.style.display = '';
    } else {
      reasonBox.style.display = 'none';
    }

    el('licModalFarmerName').textContent = l.farmerFullName || l.farmerUsername || '-';
    el('licModalLicenseNo').textContent = l.licenseNo;
    el('licModalRegion').textContent = l.region;
    el('licModalAddress').textContent = l.address || '-';
    el('licModalIssueDate').textContent = formatDate(l.issueDate);
    el('licModalExpiryDate').textContent = formatDate(l.expiryDate);
    el('licModalCapacity').textContent = l.capacity;
    el('licModalAllocated').textContent = l.allocatedCapacity;
    el('licModalFarmCount').textContent = l.farmCount;
    el('licModalVersion').textContent = 'ဗားရှင်း' + l.versionNo;

    var docLink = el('licModalDocumentLink');
    var docImage = el('licModalDocumentImage');
    var noDoc = el('licModalNoDocument');
    if (l.documentUrl) {
      docLink.href = l.documentUrl;
      docImage.src = l.documentUrl;
      docLink.style.display = '';
      noDoc.style.display = 'none';
    } else {
      docLink.style.display = 'none';
      noDoc.style.display = '';
    }

    el('licModalActionFooter').innerHTML = footerFor(l);
    loadHistory(l.id);

    detailsModal = bootstrap.Modal.getOrCreateInstance(el('licenseDetailsModal'));
    detailsModal.show();
  }

  // Buttons are built from the status rather than shown-and-disabled, because
  // the server refuses the wrong transition anyway: verify() demands
  // PENDING_VERIFICATION, and revoke is meaningless on a licence that was never
  // verified. A disabled button an admin can see but not press only prompts
  // "why not?".
  function footerFor(l) {
    var close = '<button type="button" class="btn btn-sm btn-ghost w-100 py-1" data-bs-dismiss="modal">ပိတ်မည်</button>';

    if (l.status === 'PENDING_VERIFICATION') {
      return close +
        '<button type="button" class="btn btn-sm btn-danger w-100 py-1" data-modal-action="reject" data-id="' + l.id + '">' +
        '<i class="bi bi-x-lg"></i> ငြင်းပယ်မည်</button>' +
        '<button type="button" class="btn btn-sm btn-gold w-100 py-1" data-modal-action="verify" data-id="' + l.id + '">' +
        '<i class="bi bi-check-lg"></i> အတည်ပြုမည်</button>';
    }
    if (l.status === 'ACTIVE' || l.status === 'EXPIRED') {
      return close +
        '<button type="button" class="btn btn-sm btn-danger w-100 py-1" data-modal-action="revoke" data-id="' + l.id + '">' +
        '<i class="bi bi-slash-circle"></i> ရုပ်သိမ်းမည်</button>';
    }
    return close;
  }

  function loadHistory(licenseId) {
    var body = el('licModalHistoryBody');
    body.innerHTML = loadingRow(6);
    api(LICENSES_API + '/' + encodeURIComponent(licenseId) + '/history')
      .then(function (rows) {
        if (!rows || !rows.length) {
          body.innerHTML = emptyRow(6, 'မှတ်တမ်း မရှိပါ။');
          return;
        }
        body.innerHTML = rows.map(function (h) {
          return '<tr>' +
            '<td>ဗားရှင်း' + escapeHtml(h.versionNo) + '</td>' +
            '<td>' + escapeHtml(ACTION_LABEL[h.action] || h.action) + '</td>' +
            '<td class="text-end">' + escapeHtml(h.capacity) + '</td>' +
            '<td>' + escapeHtml(formatDate(h.expiryDate)) + '</td>' +
            '<td style="font-size:12.5px;">' + escapeHtml(h.note || '-') + '</td>' +
            '<td style="font-size:12.5px;">' + escapeHtml(h.performedByName || '-') + '</td>' +
            '</tr>';
        }).join('');
      })
      .catch(function () {
        body.innerHTML = errorRow(6, 'မှတ်တမ်း တင်၍ မရပါ။');
      });
  }

  function onModalFooterClick(event) {
    var btn = event.target.closest('button[data-modal-action]');
    if (!btn) return;

    var action = btn.getAttribute('data-modal-action');
    var id = btn.getAttribute('data-id');

    if (action === 'verify') {
      window.AdminUI.confirmAction({
        title: 'ဤလိုင်စင်ကို အတည်ပြုရန် သေချာပါသလား။',
        confirmLabel: 'အတည်ပြုမည်',
        danger: false
      }).then(function (confirmed) {
        if (!confirmed) return;
        btn.disabled = true;
        api(LICENSES_API + '/' + encodeURIComponent(id) + '/verify', 'PUT')
          .then(function () {
            detailsModal.hide();
            window.AdminUI.toast('လိုင်စင် အတည်ပြုပြီးပါပြီ။', 'Licence verified.', 'bi-check-circle-fill');
            return loadAll(false);
          })
          .catch(function (err) {
            window.AdminUI.toast(err.message, err.message, 'bi-exclamation-triangle-fill');
          })
          .finally(function () { btn.disabled = false; });
      });
      return;
    }

    if (action === 'reject' || action === 'revoke') {
      detailsModal.hide();
      openReasonModal(id, action);
    }
  }

  // ---- reason modal (reject / revoke) ------------------------------------

  function openReasonModal(licenseId, mode) {
    reasonContext = { licenseId: licenseId, mode: mode };
    var licence = findLicense(licenseId);

    var isRevoke = mode === 'revoke';
    el('licReasonIcon').className = isRevoke
      ? 'bi bi-slash-circle-fill text-danger fs-1'
      : 'bi bi-x-circle-fill text-danger fs-1';
    el('licReasonTitle').textContent = isRevoke
      ? 'ဤလိုင်စင်ကို ရုပ်သိမ်းမှာ သေချာပါသလား?'
      : 'ဤလိုင်စင်ကို ငြင်းပယ်မှာ သေချာပါသလား?';
    el('licReasonLabel').textContent = isRevoke
      ? 'ရုပ်သိမ်းရသည့် အကြောင်းရင်း' : 'ငြင်းပယ်ရသည့် အကြောင်းရင်း';
    el('licReasonConfirmLabel').textContent = isRevoke ? 'ရုပ်သိမ်းမည်' : 'ငြင်းပယ်မည်';

    // Revoking is not symmetrical with rejecting: farms already exist under an
    // ACTIVE licence and will immediately be unable to start new batches. Say
    // how many, so the decision is made with the number in view.
    var subtitle = el('licReasonSubtitle');
    if (isRevoke && licence && licence.farmCount > 0) {
      subtitle.textContent = 'ဤလိုင်စင်အောက်တွင် ကြက်ခြံ ' + licence.farmCount +
        ' ခု ရှိပါသည်။ ရုပ်သိမ်းပါက Batch အသစ် စတင်၍ မရတော့ပါ။';
      subtitle.style.display = '';
    } else {
      subtitle.style.display = 'none';
    }

    var input = el('licReasonInput');
    input.value = '';
    input.classList.remove('is-invalid');
    input.placeholder = isRevoke
      ? 'ဥပမာ - လိုင်စင် ရုပ်သိမ်းကြောင်း တာဝန်ရှိသူထံမှ အကြောင်းကြားစာ ရရှိခြင်း'
      : 'ဥပမာ - စာရွက် ဖတ်မရခြင်း / လိုင်စင်နံပါတ် မကိုက်ညီခြင်း / သက်တမ်း ကုန်ဆုံးပြီး ဖြစ်ခြင်း';

    var modalEl = el('licenseReasonModal');
    reasonModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    reasonModal.show();
    modalEl.addEventListener('shown.bs.modal', function () { input.focus(); }, { once: true });
  }

  function onConfirmReason() {
    if (!reasonContext) return;
    var input = el('licReasonInput');
    var reason = input.value.trim();
    if (!reason) {
      input.classList.add('is-invalid');
      input.focus();
      return;
    }

    var btn = el('confirmLicReasonBtn');
    btn.disabled = true;

    api(LICENSES_API + '/' + encodeURIComponent(reasonContext.licenseId) + '/' + reasonContext.mode,
        'PUT', { reason: reason })
      .then(function () {
        reasonModal.hide();
        var done = reasonContext.mode === 'revoke' ? 'ရုပ်သိမ်းပြီးပါပြီ။' : 'ငြင်းပယ်ပြီးပါပြီ။';
        window.AdminUI.toast(done, done, 'bi-check-circle-fill');
        reasonContext = null;
        return loadAll(false);
      })
      .catch(function (err) {
        window.AdminUI.toast(err.message, err.message, 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  // ---- request review modal ----------------------------------------------

  function openRequestModal(kind, id, pairedCapacityId) {
    requestContext = { kind: kind, id: id, pairedCapacityId: pairedCapacityId || null };

    var summary = el('reqReviewSummary');
    var title = el('reqReviewTitle');

    if (kind === 'renewal') {
      var r = pendingRenewals.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!r) return;
      title.textContent = pairedCapacityId
        ? 'သက်တမ်းတိုး + ကန့်သတ်ချက် အတူတကွ စစ်ဆေးခြင်း'
        : 'သက်တမ်းတိုး လျှောက်လွှာ စစ်ဆေးခြင်း';

      var lines =
        row('ကြက်မွေးသူ', r.farmerName) +
        row('လိုင်စင်နံပါတ်', r.licenseNo) +
        row('လက်ရှိ သက်တမ်း', formatDate(r.currentExpiry)) +
        row('တောင်းဆိုသည့် သက်တမ်း', formatDate(r.requestedExpiry));

      if (pairedCapacityId) {
        var c = pendingCapacityChanges.filter(function (x) { return String(x.id) === String(pairedCapacityId); })[0];
        if (c) {
          lines += row('ကန့်သတ်ချက်', c.currentCapacity + ' → ' + c.requestedCapacity);
          lines += '<div style="font-size:11.5px;color:var(--muted);margin-top:6px;">' +
            'နှစ်ခုစလုံးကို တစ်ပြိုင်နက် အတည်ပြုပါက မှတ်တမ်း တစ်ကြောင်းသာ ရေးမှတ်ပါမည်။ ' +
            'ဤနေရာတွင် ငြင်းပယ်ခြင်းသည် သက်တမ်းတိုးကိုသာ သက်ရောက်ပါသည်။</div>';
        }
      }
      summary.innerHTML = lines;

    } else {
      var cc = pendingCapacityChanges.filter(function (x) { return String(x.id) === String(id); })[0];
      if (!cc) return;
      title.textContent = 'ကန့်သတ်ချက် ပြင်ဆင် လျှောက်လွှာ စစ်ဆေးခြင်း';
      summary.innerHTML =
        row('ကြက်မွေးသူ', cc.farmerName) +
        row('လိုင်စင်နံပါတ်', cc.licenseNo) +
        row('လက်ရှိ ကန့်သတ်ချက်', cc.currentCapacity) +
        row('တောင်းဆိုသည့် ကန့်သတ်ချက်', cc.requestedCapacity) +
        row('ကြက်ခြံများတွင် သုံးပြီး', cc.allocatedCapacity) +
        (cc.requestedCapacity < cc.allocatedCapacity
          ? '<div style="font-size:11.5px;color:var(--danger,#b42318);margin-top:6px;">' +
            'တောင်းဆိုချက်သည် သုံးပြီးသား အရေအတွက်ထက် နည်းနေသဖြင့် အတည်ပြု၍ မရပါ။</div>'
          : '') +
        row('အကြောင်းပြချက်', cc.reason || '-');
    }

    el('reqReviewError').style.display = 'none';

    requestModal = bootstrap.Modal.getOrCreateInstance(el('requestReviewModal'));
    requestModal.show();
  }

  // Mirrors payments-page.js's openRejectModal: the request review modal
  // steps aside, and this one asks the actual question with a mandatory
  // reason field, matching the payments/licence reject-reason modals'
  // look everywhere else in the admin console.
  function openReqRejectModal() {
    var input = el('reqRejectReasonInput');
    input.value = '';
    input.classList.remove('is-invalid');

    requestModal.hide();
    var modalEl = el('reqRejectReasonModal');
    reqRejectModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    reqRejectModal.show();
    modalEl.addEventListener('shown.bs.modal', function () { input.focus(); }, { once: true });
  }

  function row(label, value) {
    return '<div class="d-flex justify-content-between"><span style="color:var(--muted);">' +
      escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong></div>';
  }

  function submitRequestReview(approve, note) {
    if (!requestContext) return;

    var url;
    var body;
    if (approve && requestContext.kind === 'renewal' && requestContext.pairedCapacityId) {
      url = LICENSES_API + '/renewals/' + encodeURIComponent(requestContext.id) +
        '/review-with-capacity/' + encodeURIComponent(requestContext.pairedCapacityId);
      body = { adminNote: null };
    } else {
      var segment = requestContext.kind === 'renewal' ? 'renewals' : 'capacity-changes';
      url = LICENSES_API + '/' + segment + '/' + encodeURIComponent(requestContext.id) + '/review';
      body = { approve: approve, adminNote: note || null };
    }

    var busyBtn = approve ? el('reqApproveBtn') : el('confirmReqRejectBtn');
    busyBtn.disabled = true;

    api(url, 'PUT', body)
      .then(function () {
        requestModal.hide();
        if (reqRejectModal) reqRejectModal.hide();
        var done = approve ? 'အတည်ပြုပြီးပါပြီ။' : 'ငြင်းပယ်ပြီးပါပြီ။';
        window.AdminUI.toast(done, done, 'bi-check-circle-fill');
        requestContext = null;
        return loadAll(false);
      })
      .catch(function (err) {
        if (approve) {
          var errBox = el('reqReviewError');
          errBox.textContent = err.message;
          errBox.style.display = '';
        } else {
          window.AdminUI.toast(err.message, err.message, 'bi-exclamation-triangle-fill');
        }
      })
      .finally(function () { busyBtn.disabled = false; });
  }

  // ---- wiring ------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    el('licenseTabs').addEventListener('click', onTabClick);
    el('licensesFilterTabs').addEventListener('click', onFilterClick);

    // Delegated: every table body is re-rendered wholesale on each refresh.
    el('licensesTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-action="view"]');
      if (btn) openDetails(btn.getAttribute('data-id'));
    });

    el('renewalsTableBody').addEventListener('click', function (e) {
      var single = e.target.closest('button[data-action="review-renewal"]');
      if (single) return openRequestModal('renewal', single.getAttribute('data-id'), null);

      var both = e.target.closest('button[data-action="review-together"]');
      if (both) {
        return openRequestModal('renewal', both.getAttribute('data-id'),
            both.getAttribute('data-capacity-id'));
      }
    });

    el('capacityTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-action="review-capacity"]');
      if (btn) openRequestModal('capacity', btn.getAttribute('data-id'));
    });

    el('licModalActionFooter').addEventListener('click', onModalFooterClick);
    el('confirmLicReasonBtn').addEventListener('click', onConfirmReason);
    // Approve has no other friction today -- unlike reject (mandatory note)
    // and revoke (farm-count warning), a farmer's capacity/expiry change
    // took effect the instant this button was clicked. Reject is left as-is:
    // typing a required reason already serves as its confirmation step.
    el('reqApproveBtn').addEventListener('click', function () {
      window.AdminUI.confirmAction({
        title: 'လျှောက်လွှာ အတည်ပြုမည်',
        message: 'ဤလျှောက်လွှာကို အတည်ပြုမှာ သေချာပါသလား။ ချက်ချင်း သက်ရောက်ပါမည်။',
        confirmLabel: 'အတည်ပြုမည်',
        danger: false
      }).then(function (confirmed) {
        if (confirmed) submitRequestReview(true);
      });
    });
    el('reqRejectBtn').addEventListener('click', openReqRejectModal);
    el('confirmReqRejectBtn').addEventListener('click', function () {
      var input = el('reqRejectReasonInput');
      var reason = input.value.trim();
      if (!reason) {
        input.classList.add('is-invalid');
        input.focus();
        return;
      }
      submitRequestReview(false, reason);
    });

    loadAll(true);

    // 30s, not the payments screen's 3s. Licence review is not a queue an
    // admin watches in real time the way they watch incoming transfers, and
    // this poll pulls three endpoints rather than one.
    setInterval(function () {
      if (document.hidden) return;
      loadAll(false);
    }, 30000);
  });
})();
