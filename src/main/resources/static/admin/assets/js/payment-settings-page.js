/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Payment Rules (payment-settings.jsp) — manages:
     - Premium fee tiers: /api/v1/admin/premium-fee-tiers
     - Payment channels: /api/v1/admin/payment-channels
   ========================================================================== */

(function () {
  function on(id, event, handler) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

  // ==========================================
  // NUMBER CONVERSION
  // ==========================================
  // The local toEngNum()/toMyaNum() copies that used to live here are gone.
  // shared/assets/js/burmese-numerals.js is the single source of truth and is
  // loaded for every admin page by fragments/scripts.jspf.
  //
  // Input fields are NOT converted here either. Every numeric field in
  // payment-settings.jsp now carries data-my-digits-input, so
  // myanmar-numeral-display.js shows Myanmar digits while el.value still
  // reads back as ASCII -- which is why the assignments and payload reads
  // below are plain, with no conversion wrapper.
  function toMya(value) {
    if (value == null) return '—';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  var tiers = [];
  var channels = [];
  var deletingTierId = null;
  var editingTierId = null;
  var deletingChannelId = null;
  var editingChannelId = null;
  // displayOrder has no input in channelModal anymore (see the JSP's
  // comment on that form) but the backend's update() still overwrites it on
  // every save -- applyFields() in PaymentChannelServiceImpl has no partial-
  // update path, so a request that omits displayOrder resets it to 0. This
  // remembers the value being edited so saveChannel() can send it back
  // unchanged; a brand-new channel has none yet, so it saves at 0.
  var editingChannelDisplayOrder = 0;

  var tierModalEl = document.getElementById('tierModal');
  var tierModal = tierModalEl ? new bootstrap.Modal(tierModalEl) : null;
  var deleteTierModalEl = document.getElementById('deleteTierModal');
  var deleteTierModal = deleteTierModalEl ? new bootstrap.Modal(deleteTierModalEl) : null;

  var channelModalEl = document.getElementById('channelModal');
  var channelModal = channelModalEl ? new bootstrap.Modal(channelModalEl) : null;
  var deleteChannelModalEl = document.getElementById('deleteChannelModal');
  var deleteChannelModal = deleteChannelModalEl ? new bootstrap.Modal(deleteChannelModalEl) : null;

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  /* ---------------- Premium Fee Tiers ---------------- */

  function renderTiers() {
    var tbody = document.getElementById('feeTiersTableBody');
    if (!tbody) return;
    if (tiers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">' +
        (lang() === 'en' ? 'No tiers configured yet.' : 'အပိုင်းအခြား မသတ်မှတ်ရသေးပါ။') + '</td></tr>';
      return;
    }
    tbody.innerHTML = tiers.map(function (t) {
      return '<tr data-id="' + t.id + '">' +
        '<td data-label="အနည်းဆုံးကြက်အရေအတွက်">' + toMya(t.minChickenCount) + '</td>' +
        '<td data-label="အများဆုံးကြက်အရေအတွက်">' + toMya(t.maxChickenCount) + '</td>' +
        '<td data-label="အခကြေးငွေ">' + toMya(t.feeAmount) + '</td>' +
        '<td class="text-end" data-label="">' +
        '<button class="btn btn-outline btn-sm btn-edit-tier" data-id="' + t.id + '"><i class="bi bi-pencil-fill"></i></button> ' +
        '<button class="btn btn-danger btn-sm btn-delete-tier" data-id="' + t.id + '"><i class="bi bi-trash-fill"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  }

  function loadTiers() {
    window.AdminUI.authFetch('/api/v1/admin/premium-fee-tiers')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        tiers = data;
        renderTiers();
      })
      .catch(function () {
        window.AdminUI.toast('အပိုင်းအခြားများ တင်ရန် မအောင်မြင်ပါ။', 'Failed to load fee tiers.', 'bi-exclamation-triangle-fill');
      });
  }

  function openAddTierModal() {
    editingTierId = null;
    document.getElementById('tierModalTitle').textContent = lang() === 'en' ? 'Add Tier' : 'အပိုင်းအခြားထည့်ရန်';
    document.getElementById('tierIdInput').value = '';
    document.getElementById('tierMinInput').value = '';
    document.getElementById('tierMaxInput').value = '';
    document.getElementById('tierFeeInput').value = '';
    if (tierModal) tierModal.show();
  }

  function openEditTierModal(tier) {
    editingTierId = tier.id;
    document.getElementById('tierModalTitle').textContent = lang() === 'en' ? 'Edit Tier' : 'အပိုင်းအခြား ပြင်ဆင်ရန်';
    document.getElementById('tierIdInput').value = tier.id;
    document.getElementById('tierMinInput').value = tier.minChickenCount != null ? tier.minChickenCount : '';
    document.getElementById('tierMaxInput').value = tier.maxChickenCount != null ? tier.maxChickenCount : '';
    document.getElementById('tierFeeInput').value = tier.feeAmount != null ? tier.feeAmount : '';
    if (tierModal) tierModal.show();
  }

  function saveTier() {
    var body = {
      minChickenCount: Number(document.getElementById('tierMinInput').value) || 0,
      maxChickenCount: Number(document.getElementById('tierMaxInput').value) || 0,
      feeAmount: parseFloat(document.getElementById('tierFeeInput').value) || 0
    };
    var url = editingTierId ? '/api/v1/admin/premium-fee-tiers/' + editingTierId : '/api/v1/admin/premium-fee-tiers';
    var method = editingTierId ? 'PUT' : 'POST';
    var btn = document.getElementById('saveTierBtn');
    btn.disabled = true;

    window.AdminUI.authFetch(url, {
      method: method,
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
          var message = (result.body && result.body.message) ||
            (lang() === 'en' ? 'Could not save tier.' : 'အပိုင်းအခြား သိမ်းဆည်း၍ မရပါ။');
          window.AdminUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (tierModal) tierModal.hide();
        loadTiers();
        window.AdminUI.toast('အပိုင်းအခြား သိမ်းဆည်းပြီးပါပြီ။', 'Tier saved.', 'bi-check-circle-fill');
      })
      .catch(function () {
        window.AdminUI.toast('အပိုင်းအခြား သိမ်းဆည်း၍ မရပါ။', 'Could not save tier.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  function confirmDeleteTier() {
    if (deletingTierId == null) return;
    window.AdminUI.authFetch('/api/v1/admin/premium-fee-tiers/' + deletingTierId, { method: 'DELETE' })
      .then(function (response) {
        if (!response.ok) throw new Error('delete failed');
        if (deleteTierModal) deleteTierModal.hide();
        loadTiers();
        window.AdminUI.toast('အပိုင်းအခြားကို ဖျက်ပြီးပါပြီ။', 'Tier deleted.', 'bi-trash-fill');
      })
      .catch(function () {
        window.AdminUI.toast('ဖျက်၍ မရပါ။', 'Could not delete tier.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { deletingTierId = null; });
  }

  function importTiersBulk() {
    var rawText = document.getElementById('feeTiersBulkInput').value;
    if (!rawText.trim()) {
      window.AdminUI.toast('စာသား ဖြည့်စွက်ပါ။', 'Paste some tier lines first.', 'bi-exclamation-triangle-fill');
      return;
    }
    window.AdminUI.confirmAction({
      title: lang() === 'en'
        ? 'This replaces the ENTIRE tier table above with what you pasted. Continue?'
        : 'ဤလုပ်ဆောင်ချက်သည် အထက်ပါဇယားတစ်ခုလုံးကို အစားထိုးပါမည်။ ဆက်လုပ်မလား?',
      confirmLabel: lang() === 'en' ? 'Continue' : 'ဆက်လုပ်မည်'
    }).then(function (confirmed) {
      if (!confirmed) return;

      var btn = document.getElementById('importTiersBtn');
      btn.disabled = true;

      // The bulk box is a <textarea>, which myanmar-numeral-display.js skips by
      // design (SKIP_TAGS) and which cannot take data-my-digits-input -- so this
      // is the one place on the page whose raw text really can contain Myanmar
      // digits and really does need converting before it is sent.
      var convertedText = window.BurmeseNumerals
        ? window.BurmeseNumerals.toLatinDigits(rawText)
        : rawText;

      window.AdminUI.authFetch('/api/v1/admin/premium-fee-tiers/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: convertedText })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (respBody) {
            return { ok: response.ok, body: respBody };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            var message = (result.body && result.body.message) ||
              (lang() === 'en' ? 'Import failed -- check the format of each line.' : 'တင်သွင်း၍ မရပါ -- စာကြောင်းတစ်ခုချင်း ပုံစံကို စစ်ဆေးပါ။');
            window.AdminUI.toast(message, message, 'bi-exclamation-triangle-fill');
            return;
          }
          document.getElementById('feeTiersBulkInput').value = '';
          loadTiers();
          window.AdminUI.toast('တင်သွင်းပြီးပါပြီ။', 'Tiers imported.', 'bi-check-circle-fill');
        })
        .catch(function () {
          window.AdminUI.toast('တင်သွင်း၍ မရပါ။', 'Import failed.', 'bi-exclamation-triangle-fill');
        })
        .finally(function () { btn.disabled = false; });
    });
  }

  /* ---------------- Payment Channels ---------------- */

  function renderChannels() {
    var tbody = document.getElementById('channelsTableBody');
    if (!tbody) return;
    if (channels.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">' +
        (lang() === 'en' ? 'No payment channels yet.' : 'ငွေပေးချေမှုနည်းလမ်း မရှိသေးပါ။') + '</td></tr>';
      return;
    }
    tbody.innerHTML = channels.map(function (c) {
      return '<tr data-id="' + c.id + '">' +
        '<td data-label="နည်းလမ်းအမည်" style="font-weight:600;">' + escapeHtml(c.methodName) + '</td>' +
        // ဖုန်းနံပါတ်ကို မြန်မာဂဏန်းဖြင့် ပြသမည်
        '<td data-label="ဖုန်းနံပါတ်">' + escapeHtml(toMya(c.phoneNumber)) + '</td>' +
        '<td data-label="အသုံးပြုနေသည်">' + (c.isActive
          ? '<span class="badge badge-emerald">' + (lang() === 'en' ? 'Active' : 'အသုံးပြုနေသည်') + '</span>'
          : '<span class="badge badge-muted">' + (lang() === 'en' ? 'Inactive' : 'ရပ်ဆိုင်းထား') + '</span>') + '</td>' +
        // displayOrder has no UI control anywhere on this page anymore (see
        // editingChannelDisplayOrder above) but still exists on the backend
        // and still drives real sort order elsewhere -- only its display
        // here and its input in the add/edit modal were removed.
        '<td class="text-end" data-label="">' +
        '<button class="btn btn-outline btn-sm btn-edit-channel" data-id="' + c.id + '"><i class="bi bi-pencil-fill"></i></button> ' +
        '<button class="btn btn-danger btn-sm btn-delete-channel" data-id="' + c.id + '"><i class="bi bi-trash-fill"></i></button>' +
        '</td>' +
        '</tr>';
    }).join('');
  }

  function loadChannels() {
    window.AdminUI.authFetch('/api/v1/admin/payment-channels')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        channels = data;
        renderChannels();
      })
      .catch(function () {
        window.AdminUI.toast('နည်းလမ်းများ တင်ရန် မအောင်မြင်ပါ။', 'Failed to load payment channels.', 'bi-exclamation-triangle-fill');
      });
  }

  if (window.PhoneValidation) {
    window.PhoneValidation.attachById('channelPhoneNumberInput');
  }

  function openAddChannelModal() {
    editingChannelId = null;
    editingChannelDisplayOrder = 0;
    document.getElementById('channelModalTitle').textContent = lang() === 'en' ? 'နည်းလမ်းအသစ်ထည့်ရန်' : 'နည်းလမ်းအသစ်ထည့်ရန်';
    document.getElementById('channelIdInput').value = '';
    document.getElementById('channelMethodNameInput').value = '';
    document.getElementById('channelPhoneNumberInput').value = '';
    document.getElementById('channelActiveInput').checked = true;
    if (channelModal) channelModal.show();
  }

  function openEditChannelModal(channel) {
    editingChannelId = channel.id;
    editingChannelDisplayOrder = channel.displayOrder != null ? channel.displayOrder : 0;
    document.getElementById('channelModalTitle').textContent = lang() === 'en' ? 'Edit Channel' : 'နည်းလမ်း ပြင်ဆင်ရန်';
    document.getElementById('channelIdInput').value = channel.id;
    document.getElementById('channelMethodNameInput').value = channel.methodName;
    // Edit Modal တွင် ဖုန်းနံပါတ်ကို မြန်မာဂဏန်းဖြင့် ထည့်သွင်းပေးမည်
    document.getElementById('channelPhoneNumberInput').value = channel.phoneNumber || '';
    document.getElementById('channelActiveInput').checked = !!channel.isActive;
    if (channelModal) channelModal.show();
  }

  function saveChannel() {
    var phoneEl = document.getElementById('channelPhoneNumberInput');
    // This number is shown to every farmer on the premium and checkout screens
    // and gets copied into a wallet app, so a typo here breaks payments for
    // everyone. It was previously accepted as any non-empty string; now it
    // goes through the same rules as register/profile. check() rewrites the
    // box to canonical digits, which data-my-digits-input displays as Myanmar
    // numerals while .value below stays ASCII.
    if (window.PhoneValidation && phoneEl && !window.PhoneValidation.check(phoneEl)) {
      return;
    }

    var methodName = document.getElementById('channelMethodNameInput').value.trim();
    // Input မှ ဖုန်းနံပါတ်ကို ယူ၍ Backend သို့ ပို့ရန် အင်္ဂလိပ်ဂဏန်း သို့ ပြောင်းမည်
    var rawPhone = document.getElementById('channelPhoneNumberInput').value.trim();
    var phoneNumber = rawPhone;

    if (!methodName || !phoneNumber) {
      window.AdminUI.toast('နည်းလမ်းအမည်နှင့် ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။', 'Method name and phone number are required.', 'bi-exclamation-triangle-fill');
      return;
    }

    var body = {
      methodName: methodName,
      phoneNumber: phoneNumber,
      isActive: document.getElementById('channelActiveInput').checked,
      // No input for this anymore -- send back whatever it already was
      // (0 for a new channel) so the backend's full-overwrite update()
      // doesn't silently reset an existing channel's order to 0.
      displayOrder: editingChannelDisplayOrder
    };
    var url = editingChannelId ? '/api/v1/admin/payment-channels/' + editingChannelId : '/api/v1/admin/payment-channels';
    var method = editingChannelId ? 'PUT' : 'POST';
    var btn = document.getElementById('saveChannelBtn');
    btn.disabled = true;

    window.AdminUI.authFetch(url, {
      method: method,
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
          var message = (result.body && result.body.message) ||
            (lang() === 'en' ? 'Could not save channel.' : 'နည်းလမ်း သိမ်းဆည်း၍ မရပါ။');
          window.AdminUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (channelModal) channelModal.hide();
        loadChannels();
        window.AdminUI.toast('နည်းလမ်း သိမ်းဆည်းပြီးပါပြီ။', 'Payment channel saved.', 'bi-check-circle-fill');
      })
      .catch(function () {
        window.AdminUI.toast('သိမ်းဆည်း၍ မရပါ။', 'Could not save channel.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { btn.disabled = false; });
  }

  function confirmDeleteChannel() {
    if (deletingChannelId == null) return;
    window.AdminUI.authFetch('/api/v1/admin/payment-channels/' + deletingChannelId, { method: 'DELETE' })
      .then(function (response) {
        if (!response.ok) throw new Error('delete failed');
        if (deleteChannelModal) deleteChannelModal.hide();
        loadChannels();
        window.AdminUI.toast('နည်းလမ်းကို ဖျက်ပြီးပါပြီ။', 'Payment channel deleted.', 'bi-trash-fill');
      })
      .catch(function () {
        window.AdminUI.toast('ဖျက်၍ မရပါ။', 'Could not delete channel.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { deletingChannelId = null; });
  }

  /* ---------------- Wiring ---------------- */

  document.addEventListener('DOMContentLoaded', function () {
    loadTiers();
    loadChannels();

    on('addTierBtn', 'click', openAddTierModal);
    on('saveTierBtn', 'click', saveTier);
    on('confirmDeleteTier', 'click', confirmDeleteTier);
    on('importTiersBtn', 'click', importTiersBulk);

    on('feeTiersTableBody', 'click', function (e) {
      var editBtn = e.target.closest('.btn-edit-tier');
      if (editBtn) {
        var tier = tiers.find(function (t) { return t.id === Number(editBtn.getAttribute('data-id')); });
        if (tier) openEditTierModal(tier);
        return;
      }
      var delBtn = e.target.closest('.btn-delete-tier');
      if (delBtn && deleteTierModal) {
        deletingTierId = Number(delBtn.getAttribute('data-id'));
        deleteTierModal.show();
      }
    });

    on('addChannelBtn', 'click', openAddChannelModal);
    on('saveChannelBtn', 'click', saveChannel);
    on('confirmDeleteChannel', 'click', confirmDeleteChannel);

    on('channelsTableBody', 'click', function (e) {
      var editBtn = e.target.closest('.btn-edit-channel');
      if (editBtn) {
        var channel = channels.find(function (c) { return c.id === Number(editBtn.getAttribute('data-id')); });
        if (channel) openEditChannelModal(channel);
        return;
      }
      var delBtn = e.target.closest('.btn-delete-channel');
      if (delBtn && deleteChannelModal) {
        deletingChannelId = Number(delBtn.getAttribute('data-id'));
        deleteChannelModal.show();
      }
    });

    document.addEventListener('adminlangchange', function () {
      renderTiers();
      renderChannels();
    });
  });
})();