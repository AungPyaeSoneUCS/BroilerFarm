/**farmer page */
/* ==========================================================================
   Broiler Farming System — User Dashboard
   Premium & Payments (premium.jsp)
   Premium (Batch Registration) is the only payment form here now.
   (Extension Post Fee / Posting Extension removed along with the per-post
   fee feature -- see V2__marketplace_approval_and_post_fee_removal.sql.)

   The FORM now lives in a popup (fragments/premium-payment-modal.jspf),
   opened via window.PremiumPayment.openForBatch(batchId) from a farm card's
   "ငွေပေးချေရန်" button (my-batches-page.js) or a "ပြန်တင်မည်" button on a
   REJECTED row in this page's own history table (renderPaymentRequests()
   below). The "ငွေပေးချေမှု" TAB itself is history-only -- see
   fragments/payment-section.jspf's header comment. Every field id inside the
   modal is unchanged from the old always-visible inline form, so all the
   populate/submit logic below runs exactly as it did before; only how the
   form is SHOWN and CLOSED changed.

   Both entry points are gated by the exact same eligibility rule the backend
   enforces (isBatchBlockedForPremium, mirroring
   PaymentTransactionServiceImpl.requireNoBlockingRegistrationPayment): a
   batch with a PENDING request never grows a button/link to reach this modal
   in the first place (my-batches-page.js's AWAITING_APPROVAL state renders
   plain text, no control at all), so there is no UI path that lets a farmer
   even open the form while a request is under review -- openForBatch() below
   also re-checks and refuses defensively, in case a stale render slips a
   button through.
   ========================================================================== */

(function () {
  // Safe event-listener helper -- silently skips if the element isn't in
  // the DOM instead of throwing, so one missing element (e.g. from a JSP
  // edit elsewhere) can't stop every listener registered after it in the
  // same function.
  function on(id, event, handler) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

  var batches = [];
  var paymentRequests = [];
  var paymentChannels = [];
  var premiumFeeTiers = [];

  var selectedPremiumChannelId = null;
  var premiumPaymentModal = null;

  // Resolves once this file's own initial batches/channels/fee-tiers fetches
  // have all landed. openForBatch() below awaits this before touching the
  // DOM: my-batches-page.js's farm-card "ငွေပေးချေရန်" button calls
  // window.PremiumPayment.openForBatch() the moment ITS OWN (separate,
  // unsynchronized) fetches resolve and a card renders, which can easily
  // happen before this file's fetches resolve -- especially right after a
  // fresh page load, e.g. a farmer landing here straight from license
  // verification. Without this wait, openForBatch() used to run against the
  // still-empty `batches`/`paymentChannels` arrays and pop up a permanently
  // blank modal (empty dropdown, no channel options, wrong "create a batch
  // first" notice) despite the farmer already having an eligible batch.
  var initialLoadPromise = null;

  // The batch the popup is currently locked to -- set by openForBatch(),
  // read by applyPreselectedBatch(). Replaces reading ?batchId= on every
  // render: the modal now opens from a click, not a page navigation, so
  // there is no fresh query string to re-read. The URL param is still
  // consulted ONCE, at page load, purely so an old "ငွေပေးချေရန်" link
  // (?tab=payment&batchId=...) still opens the popup automatically instead
  // of landing on a now-form-less history tab -- see the DOMContentLoaded
  // handler at the bottom of this file.
  var activeBatchId = null;

  function getUrlBatchId() {
    var raw = new URLSearchParams(window.location.search).get('batchId');
    if (!raw) return null;
    var n = Number(raw);
    return isNaN(n) ? null : n;
  }

  var PAYMENT_STATUS_BADGE_CLASS = {
    PENDING: 'badge-gold',
    APPROVED: 'badge-emerald',
    REJECTED: 'badge-danger-soft'
  };

  // Same Myanmar labels admin/assets/js/payments-page.js uses for this same
  // PaymentStatus enum, so a farmer and the admin reviewing their request see
  // the identical wording.
  var PAYMENT_STATUS_LABEL = {
    PENDING: 'စောင့်ဆိုင်းဆဲ',
    APPROVED: 'အတည်ပြုပြီး',
    REJECTED: 'ငြင်းပယ်ထားသည်'
  };

  var PAYMENT_TYPE_LABEL = {
    BATCH_REGISTRATION: { my: 'Premium အဆင့်တင်ရန်' },
    POSTING_EXTENSION: { my: 'ပို့စ်တင်ချိန် တိုးရန် ကြေး' }
  };

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  // DD/MM/YYYY in Myanmar digits -- same convention my-batches-page.js's own
  // formatDate() and the guest side's bdatetime() use, rather than
  // toLocaleDateString(), whose output (locale-dependent order, ASCII digits)
  // is exactly what the "မြန်မာ ဘာသာဖြင့်" (Myanmar-language dates)
  // requirement was pointing at.
  function formatDate(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    var day = String(d.getDate()).padStart(2, '0');
    var month = String(d.getMonth() + 1).padStart(2, '0');
    var year = d.getFullYear();
    var s = day + '/' + month + '/' + year;
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(s) : s;
  }

  function formatKyat(amount) {
    return Number(amount).toLocaleString() + ' Ks';
  }

  // ------------------------------------------------------------------
  // Batches summary grid (read-only)
  // ------------------------------------------------------------------

  // A batch is shown as blocked-for-Premium here using the exact same rule
  // the backend enforces (see
  // PaymentTransactionServiceImpl.requireNoBlockingRegistrationPayment):
  // blocked if it has a PENDING registration request, or an APPROVED one
  // while the batch is still ACTIVE. Rejected/Completed/Cancelled batches
  // are NOT blocked -- a farmer can submit again for those.
  function isBatchBlockedForPremium(batchId) {
    var batch = batches.find(function (b) { return b.id === batchId; });
    if (!batch) return false;
    var relevant = paymentRequests.filter(function (p) {
      return p.batchId === batchId && p.paymentType === 'BATCH_REGISTRATION';
    });
    var hasPending = relevant.some(function (p) { return p.status === 'PENDING'; });
    var hasApprovedActive = batch.status === 'ACTIVE' &&
      relevant.some(function (p) { return p.status === 'APPROVED'; });
    return hasPending || hasApprovedActive;
  }

  // ------------------------------------------------------------------
  // Premium fee tiers (for the amount display)
  // ------------------------------------------------------------------

  function loadPremiumFeeTiers() {
    return window.DashboardUI.authFetch('/api/v1/premium-fee-tiers')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        premiumFeeTiers = data;
        updatePremiumAmountDisplay();
      })
      .catch(function () {
        premiumFeeTiers = [];
        updatePremiumAmountDisplay();
      });
  }

  // Mirrors PremiumFeeTierServiceImpl.findFeeForChickenCount on the backend
  // -- purely for display before submission; the server independently
  // recalculates at submit time regardless.
  function findPremiumFeeForChickenCount(chickenCount) {
    if (chickenCount == null) return null;
    var tier = premiumFeeTiers.find(function (t) {
      return chickenCount >= t.minChickenCount && chickenCount <= t.maxChickenCount;
    });
    return tier ? tier.feeAmount : null;
  }

  function updatePremiumAmountDisplay() {
    var display = document.getElementById('premiumAmountDisplay');
    if (!display) return;
    var batchId = Number(document.getElementById('premiumBatchSelect').value);
    var batch = batches.find(function (b) { return b.id === batchId; });
    var amount = batch ? findPremiumFeeForChickenCount(batch.initialChickenCount) : null;
    renderAmountDisplay(display, amount, 'ပေးချေရမည့် Premium ကြေး');
  }

  function renderAmountDisplay(display, amount, label) {
    if (amount == null) {
      display.innerHTML = '<i class="bi bi-info-circle"></i> ကြေးနှုန်း အက်ဒမင်မှ မသတ်မှတ်ရသေးပါ။';
      display.style.color = 'var(--muted)';
      display.style.borderColor = 'var(--line)';
    } else {
      display.innerHTML = '<i class="bi bi-cash-coin"></i> ' + label + ': ' + formatKyat(amount);
      display.style.color = 'var(--emerald-800)';
      display.style.borderColor = 'var(--gold-500)';
    }
  }

  // ------------------------------------------------------------------
  // Premium (Batch Registration) form
  // ------------------------------------------------------------------

  function populatePremiumBatchSelect() {
    var select = document.getElementById('premiumBatchSelect');
    var notice = document.getElementById('premiumNoBatchNotice');
    var fields = document.getElementById('premiumFormFields');
    var submitBtn = document.getElementById('submitPremiumBtn');

    var eligible = batches.filter(function (b) { return !isBatchBlockedForPremium(b.id); });

    select.innerHTML = eligible.map(function (b) {
      return '<option value="' + b.id + '">' + escapeHtml(b.batchName || ('Batch #' + b.id)) + '</option>';
    }).join('');

    // When arriving from a specific farm card (?batchId=), lock the form to
    // that batch: pre-select it and replace the dropdown with its name shown
    // as static text so the farmer can't accidentally pay for another farm.
    applyPreselectedBatch(eligible);

    var hasEligible = eligible.length > 0;
    fields.style.display = hasEligible ? '' : 'none';
    submitBtn.style.display = hasEligible ? '' : 'none';

    if (hasEligible) {
      notice.style.display = 'none';
    } else {
      notice.style.display = '';
      notice.querySelector('p').textContent = batches.length === 0
        ? 'ငွေပေးချေမှု တောင်းဆိုရန် အရင်ဆုံး Batch တစ်ခု ဖန်တီးပါ။'
        : 'သင့် Batch အားလုံးအတွက် Premium ငွေပေးချေမှု လက်ရှိရှိပြီး (သို့) စောင့်ဆိုင်းနေဆဲဖြစ်ပါသည်။';
    }

    updatePremiumAmountDisplay();
  }

  // The most recent BATCH_REGISTRATION request for a batch, or null. Mirrors
  // my-batches-page.js's own loadPaymentTransactions() reduction, kept as a
  // separate copy here since that file has no reason to import this one's
  // internals -- same "duplicate the small helper" convention this app
  // already uses elsewhere for cross-file constants.
  function latestPaymentForBatch(batchId) {
    var latest = null;
    paymentRequests.forEach(function (p) {
      if (p.batchId !== batchId || p.paymentType !== 'BATCH_REGISTRATION') return;
      if (!latest || new Date(p.transactionTimestamp) > new Date(latest.transactionTimestamp)) {
        latest = p;
      }
    });
    return latest;
  }

  // If activeBatchId points at an eligible batch, lock the form to it: hide
  // the dropdown + its label, rewrite the heading to name that farm
  // ("( <name> ) အတွက် premium ကြေး ပေးဆောင်မှု"), and -- the "edit and
  // resubmit" requirement -- surface WHY the last attempt was rejected, if it
  // was, so the farmer knows what to fix this time rather than guessing.
  // Otherwise leave the normal dropdown + default heading visible, and the
  // rejection notice hidden.
  function applyPreselectedBatch(eligible) {
    var select = document.getElementById('premiumBatchSelect');
    var label = document.getElementById('premiumBatchLabel');
    var heading = document.getElementById('premiumFormHeading');
    var rejectionNotice = document.getElementById('premiumRejectionNotice');
    var rejectionReasonEl = document.getElementById('premiumRejectionReason');
    if (!select) return;

    var match = activeBatchId != null
      ? eligible.find(function (b) { return b.id === activeBatchId; })
      : null;

    if (match) {
      var name = match.batchName || ('Batch #' + match.id);
      select.value = String(match.id);
      select.style.display = 'none';
      if (label) label.style.display = 'none';
      if (heading) heading.textContent = '( ' + name + ' ) အတွက် premium ကြေး ပေးဆောင်မှု';

      var lastAttempt = latestPaymentForBatch(match.id);
      if (rejectionNotice && rejectionReasonEl) {
        if (lastAttempt && lastAttempt.status === 'REJECTED') {
          rejectionReasonEl.textContent = lastAttempt.rejectionReason || '(အကြောင်းရင်း မဖော်ပြထားပါ)';
          rejectionNotice.style.display = '';
        } else {
          rejectionNotice.style.display = 'none';
        }
      }
    } else {
      select.style.display = '';
      if (label) { label.style.display = ''; label.textContent = 'ကြက်ခြံ ရွေးပါ'; }
      if (heading) heading.textContent = 'Premium ငွေပေးချေမှု';
      if (rejectionNotice) rejectionNotice.style.display = 'none';
    }
  }

  /**
   * Opens the payment popup locked to one batch -- the single entry point
   * both my-batches-page.js's farm-card button and this file's own
   * "ပြန်တင်မည်" resubmit button call.
   *
   * Refuses (with a toast, no modal) if the batch is blocked -- see this
   * file's own header comment for why that should be unreachable through the
   * UI already, and why this check exists anyway.
   */
  function openForBatch(batchId) {
    // Wait for batches/payment-requests/channels/fee-tiers to have loaded at
    // least once before populating -- see initialLoadPromise's own comment.
    // Already-resolved by the time this runs in the ordinary case, so this
    // adds no perceptible delay; it only matters on the rare early click.
    (initialLoadPromise || Promise.resolve()).then(function () {
      if (isBatchBlockedForPremium(batchId)) {
        window.DashboardUI.toast(
          'ဤ Batch အတွက် ငွေပေးချေမှု တောင်းဆိုချက် တစ်ခု လက်ရှိရှိနေပါသည် (သို့) အတည်ပြုပြီး ဖြစ်ပါသည်။',
          'This batch already has a pending or approved payment request.',
          'bi-exclamation-triangle-fill');
        return;
      }
      activeBatchId = batchId;
      populatePremiumBatchSelect();
      if (premiumPaymentModal) premiumPaymentModal.show();
    });
  }

  function renderPremiumChannelOptions() {
    var container = document.getElementById('premiumChannelOptions');

    if (paymentChannels.length === 0) {
      container.innerHTML = '<span style="font-size:12.5px;color:var(--muted);">ငွေပေးချေမှုနည်းလမ်း မသတ်မှတ်ရသေးပါ။</span>';
      return;
    }

    container.innerHTML = paymentChannels.map(function (c, index) {
      var checked = selectedPremiumChannelId === c.id || (selectedPremiumChannelId === null && index === 0);
      return '<label class="payment-channel-chip' + (checked ? ' active' : '') + '">' +
        '<input type="radio" name="premiumChannel" value="' + c.id + '" ' + (checked ? 'checked' : '') + '>' +
        '<span>' + escapeHtml(c.methodName) + '</span>' +
        '</label>';
    }).join('');

    if (selectedPremiumChannelId === null && paymentChannels.length > 0) {
      selectedPremiumChannelId = paymentChannels[0].id;
    }
    updatePremiumPhoneDisplay();
  }

  function updatePremiumPhoneDisplay() {
    var display = document.getElementById('premiumChannelPhoneDisplay');
    var channel = paymentChannels.find(function (c) { return c.id === selectedPremiumChannelId; });
    if (!channel) {
      display.style.display = 'none';
      return;
    }
    display.innerHTML = '<i class="bi bi-telephone-fill"></i> ပို့ရန်: ' +
      '<strong>' + escapeHtml(channel.phoneNumber) + '</strong> (' + escapeHtml(channel.methodName) + ')';
    display.style.display = '';
  }

  function onPremiumChannelChange(e) {
    var input = e.target.closest('input[name="premiumChannel"]');
    if (!input) return;
    selectedPremiumChannelId = Number(input.value);
    document.querySelectorAll('#premiumChannelOptions .payment-channel-chip').forEach(function (chip) {
      chip.classList.toggle('active', chip.querySelector('input').value === input.value);
    });
    updatePremiumPhoneDisplay();
  }

  function submitPremiumPayment() {
    var batchId = document.getElementById('premiumBatchSelect').value;
    var screenshotFile = document.getElementById('premiumScreenshotInput').files[0];
    if (!batchId || !screenshotFile) {
      window.DashboardUI.toast('Batch နှင့် ဓာတ်ပုံ ဖြည့်စွက်ပါ။', 'Batch နှင့် ဓာတ်ပုံ ဖြည့်စွက်ပါ။', 'bi-exclamation-triangle-fill');
      return;
    }
    if (window.ImageFileValidation && !window.ImageFileValidation.isAllowedImage(screenshotFile)) {
      window.DashboardUI.toast(window.ImageFileValidation.MY_ERROR, window.ImageFileValidation.EN_ERROR, 'bi-exclamation-triangle-fill');
      return;
    }
    if (!selectedPremiumChannelId) {
      window.DashboardUI.toast('ငွေပေးချေမှုနည်းလမ်း ရွေးပါ။', 'ငွေပေးချေမှုနည်းလမ်း ရွေးပါ။', 'bi-exclamation-triangle-fill');
      return;
    }

    // ငွေလွှဲနံပါတ်: convert Myanmar digits to ASCII before validating, so a
    // farmer typing ၇၃၄၅၁၂ is accepted. The server normalizes again (this is a
    // multipart field, so neither the Jackson numeral module nor the String ->
    // Number converter can reach it) -- this check only exists to fail fast
    // without a round trip.
    var last6El = document.getElementById('premiumTransactionLast6Input');
    var last6 = window.BurmeseNumerals
      ? window.BurmeseNumerals.toLatinDigits(last6El ? last6El.value : '').trim()
      : (last6El ? last6El.value.trim() : '');
    if (last6 && !/^\d{6}$/.test(last6)) {
      window.DashboardUI.toast(
        'ငွေလွှဲနံပါတ် နောက်ဆုံး ဂဏန်း ၆ လုံး ထည့်သွင်းပါ။',
        'Enter exactly the last 6 digits of the transaction number.',
        'bi-exclamation-triangle-fill');
      return;
    }

    var formData = new FormData();
    formData.append('batchId', batchId);
    formData.append('paymentType', 'BATCH_REGISTRATION');
    formData.append('paymentChannelId', selectedPremiumChannelId);
    // Sent normalized (ASCII digits), which is what the \d{6} check and the
    // uniqueness index both expect to store.
    formData.append('transactionLast6', last6);
    formData.append('screenshot', screenshotFile);

    var submitBtn = document.getElementById('submitPremiumBtn');
    submitBtn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/payment-transactions', { method: 'POST', body: formData })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'တောင်းဆိုမှု တင်ပြ၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        document.getElementById('premiumScreenshotInput').value = '';
        if (last6El) last6El.value = '';
        activeBatchId = null;
        if (premiumPaymentModal) premiumPaymentModal.hide();
        loadPaymentRequests();
        window.DashboardUI.toast('Premium တောင်းဆိုမှု တင်ပြပြီးပါပြီ။', 'Premium တောင်းဆိုမှု တင်ပြပြီးပါပြီ။');
      })
      .catch(function () {
        window.DashboardUI.toast('တောင်းဆိုမှု တင်ပြ၍ မရပါ။', 'တောင်းဆိုမှု တင်ပြ၍ မရပါ။', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  }

  // ------------------------------------------------------------------
  // Shared: payment channels, requests table, data loading, websocket
  // ------------------------------------------------------------------

  function loadPaymentChannels() {
    return window.DashboardUI.authFetch('/api/v1/payment-channels')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        paymentChannels = data;
        renderPremiumChannelOptions();
      })
      .catch(function () {
        var msg = '<span style="font-size:12.5px;color:var(--danger);">ငွေပေးချေမှုနည်းလမ်း တင်ရန် မအောင်မြင်ပါ။</span>';
        document.getElementById('premiumChannelOptions').innerHTML = msg;
      });
  }

  function renderPaymentRequests() {
    var tbody = document.getElementById('paymentRequestsTableBody');

    if (paymentRequests.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding:30px;color:var(--muted);">' +
        'ငွေပေးချေမှု တောင်းဆိုချက် မရှိသေးပါ။</td></tr>';
      return;
    }

    tbody.innerHTML = paymentRequests.map(function (p) {
      var typeLabel = PAYMENT_TYPE_LABEL[p.paymentType] || { my: p.paymentType };
      var badgeClass = PAYMENT_STATUS_BADGE_CLASS[p.status] || 'badge-muted';
      var statusLabel = PAYMENT_STATUS_LABEL[p.status] || p.status;
      var statusCell = '<span class="badge ' + badgeClass + '">' + escapeHtml(statusLabel) + '</span>';
      if (p.status === 'REJECTED' && p.rejectionReason) {
        statusCell += '<div style="font-size:11px;color:var(--muted);margin-top:2px;">' + escapeHtml(p.rejectionReason) + '</div>';
      }

      // Requirement: a REJECTED request can be edited and resubmitted --
      // "ပြန်တင်မည်" reopens the popup (openForBatch) for this row's batch,
      // but only when this row IS that batch's most recent attempt (an older
      // superseded REJECTED row underneath a newer PENDING/APPROVED one is
      // history, not something to act on). A PENDING request is shown
      // explicitly locked instead of just having no button, per the
      // requirement's "disable editing and resubmission" wording -- silence
      // alone reads as a missing feature, not a deliberate rule.
      var actionCell = '';
      if (p.paymentType === 'BATCH_REGISTRATION' && p.batchId != null) {
        var latest = latestPaymentForBatch(p.batchId);
        var isLatest = !!latest && latest.id === p.id;
        if (p.status === 'REJECTED' && isLatest) {
          actionCell = '<button type="button" class="btn btn-gold btn-sm resubmit-payment-btn" data-batch-id="' + p.batchId + '">' +
            '<i class="bi bi-arrow-repeat"></i> ပြန်တင်မည်</button>';
        } else if (p.status === 'PENDING') {
          actionCell = '<span style="font-size:11px;color:var(--muted);white-space:nowrap;" ' +
            'title="အတည်ပြုနေဆဲ (စိစစ်နေဆဲ) ဖြစ်၍ ပြင်ဆင်ခြင်း (သို့) ပြန်တင်ခြင်း ပြုလုပ်၍ မရပါ။">' +
            '<i class="bi bi-lock-fill"></i> ပြင်ဆင်၍မရပါ</span>';
        }
      }

      return '<tr>' +
        '<td>' + (p.batchId != null ? escapeHtml(p.batchName || ('Batch #' + p.batchId)) : 'အကောင့်တစ်ခုလုံး') + '</td>' +
        '<td>' + escapeHtml(typeLabel.my) + '</td>' +
        '<td>' + (p.paymentMethod ? escapeHtml(p.paymentMethod) : '-') + '</td>' +
        // Digits are rewritten to Myanmar numerals by the global sweep in
        // shared/assets/js/myanmar-numeral-display.js, so this stays plain ASCII.
        '<td>' + (p.transactionLast6 ? escapeHtml(p.transactionLast6) : '-') + '</td>' +
        '<td><a href="' + escapeHtml(p.screenshotUrl) + '" target="_blank" rel="noopener">ကြည့်ရန်</a></td>' +
        '<td>' + statusCell + '</td>' +
        '<td>' + formatDate(p.transactionTimestamp) + '</td>' +
        '<td>' + actionCell + '</td>' +
        '</tr>';
    }).join('');
  }

  function loadBatches() {
    return window.DashboardUI.authFetch('/api/v1/batches')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        batches = data;
        populatePremiumBatchSelect();
        renderPaymentRequests();
      })
      .catch(function () {
        window.DashboardUI.toast('Batch စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'Batch စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function loadPaymentRequests() {
    return window.DashboardUI.authFetch('/api/v1/payment-transactions/me')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        paymentRequests = data;
        renderPaymentRequests();
        populatePremiumBatchSelect();
      })
      .catch(function () {
        window.DashboardUI.toast('ငွေပေးချေမှု စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'ငွေပေးချေမှု စာရင်း တင်ရန် မအောင်မြင်ပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  // The actual STOMP connection (and its toast) lives in the global
  // notification-bell.js, loaded on every farmer page via
  // fragments/scripts.jspf -- this page just reacts to the
  // 'bfs:notification' event it dispatches, so a farmer sitting on this page
  // when admin approves/rejects their payment sees the requests table update
  // without a manual refresh, and without a second competing WS connection
  // or a duplicate toast.
  function onLiveNotification(e) {
    var notification = e.detail;
    if (!notification || notification.relatedEntityType !== 'PAYMENT_TRANSACTION') return;
    loadPaymentRequests();
  }

  function showFarmerOnlyNotice() {
    var content = document.getElementById('premiumContent');
    content.innerHTML = '<div class="card empty-state">' +
      '<i class="bi bi-lock-fill"></i>' +
      '<p>Premium နှင့် ငွေပေးချေမှုကို တောင်သူအကောင့်များသာ အသုံးပြုနိုင်ပါသည်။</p>' +
      '</div>';
  }

  // Mirrors warning-section.js's markRelatedNotificationsRead -- a farmer who
  // reaches farm-management.jsp (this pane is present in the DOM regardless
  // of which tab is showing) should have their unread payment-response
  // notifications cleared, so the sidebar's #paymentNavBell doesn't keep
  // lighting up something they've already had the chance to see.
  function markRelatedNotificationsRead() {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return !n.isRead && (n.type === 'PAYMENT_APPROVED' || n.type === 'PAYMENT_REJECTED');
        });
        unread.forEach(function (n) {
          window.DashboardUI.authFetch('/api/v1/notifications/' + n.id + '/read', { method: 'POST', quiet: true }).catch(function () {});
        });
        if (unread.length && window.SidebarNotifications) window.SidebarNotifications.refreshPayment();
      })
      .catch(function () {});
  }

  // The only way anything outside this file opens the popup -- called by
  // my-batches-page.js's "ငွေပေးချေရန်" button and by this file's own
  // "ပြန်တင်မည်" resubmit button. See openForBatch()'s own comment for the
  // blocked-batch guard.
  window.PremiumPayment = { openForBatch: openForBatch };

  document.addEventListener('DOMContentLoaded', function () {
    var session = window.DashboardUI && window.DashboardUI.getSession();
    if (!session || !session.user || session.user.accountType !== 'FARMER') {
      showFarmerOnlyNotice();
      return;
    }

    var modalEl = document.getElementById('premiumPaymentModal');
    if (modalEl) premiumPaymentModal = new bootstrap.Modal(modalEl);

    initialLoadPromise = Promise.all([
      loadBatches().then(loadPaymentRequests),
      loadPaymentChannels(),
      loadPremiumFeeTiers()
    ]);
    initialLoadPromise.then(function () {
      // Legacy-link support: an old "ငွေပေးချေရန်" link (or a
      // notification-bell.js one) still carries ?tab=payment&batchId=... in
      // its href. The button itself no longer navigates there, but the link
      // may still be sitting in a farmer's bookmarks or an old notification,
      // so honour it once, after the data it needs to validate against has
      // actually loaded.
      var urlBatchId = getUrlBatchId();
      if (urlBatchId != null) openForBatch(urlBatchId);
    });
    markRelatedNotificationsRead();
    window.addEventListener('bfs:notification', onLiveNotification);

    on('premiumBatchSelect', 'change', updatePremiumAmountDisplay);
    on('submitPremiumBtn', 'click', submitPremiumPayment);
    on('premiumChannelOptions', 'change', onPremiumChannelChange);

    // Delegated, not bound per-row: renderPaymentRequests() rebuilds the
    // whole tbody on every load/poll, which would otherwise leak a fresh
    // listener onto the same button on every refresh.
    on('paymentRequestsTableBody', 'click', function (e) {
      var btn = e.target.closest('.resubmit-payment-btn');
      if (btn) openForBatch(Number(btn.getAttribute('data-batch-id')));
    });

    document.addEventListener('dashboardlangchange', function () {
      renderPaymentRequests();
      renderPremiumChannelOptions();
    });
  });
})();