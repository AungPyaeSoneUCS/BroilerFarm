/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Profile

   DESTINATION: src/main/webapp/farmer/assets/js/profile-page.js
   NOT the admin or guest profile-page.js -- those are separate files with the
   same name that use AdminUI / GuestUI instead of DashboardUI.

   Loads /api/v1/users/me and wires Change Photo / Cancel / Save Changes, plus
   the payment-methods card (PAID farmers only) to the real backend via
   DashboardUI.authFetch.

   PAYMENT METHODS: full CRUD across multiple rows, one per saved wallet/bank
   account, each restricted to a fixed dropdown of accepted channels. Each
   table row tracks its own id/view/edit state independently (data-id="" is
   the trailing always-open "add new" row) -- see the "Payment methods"
   section below for details.
   ========================================================================== */

(function () {
  var currentProfile = null;

  var ROLE_LABEL = {
    FREE: 'အခမဲ့',
    PAID: 'ငွေပေးဝယ်ယူသူ',
    ADMIN: 'အက်ဒမင်'
  };

  var ROLE_BADGE_CLASS = {
    FREE: 'badge-muted',
    PAID: 'badge-gold',
    ADMIN: 'badge-emerald'
  };

  // Delegates to window.Avatar (shared/assets/js/avatar.js) so a photo that
  // 404s falls back to initials instead of the browser's broken-image icon.
  // Note this now shows TWO initials where it used to show one -- matching
  // every other avatar in the app, including this page's own topbar.
  //
  // The 'FARMER' passed here (via resolveType) was MISSING before -- without
  // it, a farmer with no uploaded photo fell straight to bare initials on
  // this big avatar card while the topbar avatar right next to it (see
  // farmer-common.js, which already passes resolveType(role, accountType))
  // showed the proper default farmer photo instead. Same account, same
  // page, two different-looking avatars -- what actually reads as "the
  // profile picture isn't rendering", since most accounts here have no
  // uploaded photo yet. role is still passed through resolveType first (not
  // hardcoded 'FARMER' outright) so a bootstrapped ADMIN account browsing
  // this route still gets the admin photo, matching every other call site.
  function renderAvatar(profile) {
    window.Avatar.render(document.getElementById('profileAvatar'),
        profile.profileImageUrl, profile.fullName || profile.username,
        window.Avatar.resolveType(profile.role, 'FARMER'));
  }

  function renderProfile(profile) {
    currentProfile = profile;

    renderAvatar(profile);
    document.getElementById('profileFullName').textContent = profile.fullName || profile.username || '-';
    document.getElementById('profileEmail').textContent = profile.email || '-';

    var roleBadge = document.getElementById('profileRole');
    roleBadge.textContent = ROLE_LABEL[profile.role] || profile.role || '-';
    roleBadge.className = 'badge mx-auto ' + (ROLE_BADGE_CLASS[profile.role] || 'badge-muted');
    roleBadge.style.width = 'fit-content';

    document.getElementById('profileUserIdValue').textContent = profile.id != null ? profile.id : '-';

    document.getElementById('fullNameInput').value = profile.fullName || '';
    document.getElementById('usernameInput').value = profile.username || '';
    document.getElementById('emailInput').value = profile.email || '';
    document.getElementById('phoneInput').value = profile.phoneNumber || '';

    // တည်နေရာကို Read-only အဖြစ် ပြသခြင်း (JSP တွင် readonly ထည့်ရန်မမေ့ပါနှင့်)
    document.getElementById('locationInput').value = profile.location || 'တည်နေရာမရှိပါ';

    // Payment methods are only for premium (PAID), admin-approved farmers.
    // #paymentMethodsCard itself is now a #profileTabs PANE -- its own
    // display is switchProfileTab()'s job alone. This toggles what's INSIDE
    // it instead (#paymentMethodsContent vs. the locked note), so the two
    // mechanisms never fight over the same element's style.display.
    var pmContent = document.getElementById('paymentMethodsContent');
    var pmLockedNote = document.getElementById('paymentMethodsLockedNote');
    if (pmContent) {
      if (profile.role === 'PAID') {
        pmContent.style.display = '';
        if (pmLockedNote) pmLockedNote.style.display = 'none';
        loadPaymentMethods();
      } else {
        // Role can drop back to FREE mid-session (premium expiry). Close any
        // half-open edit form so a stale editingPaymentMethodId can't be
        // submitted from a hidden card.
        closePaymentMethodForm();
        pmContent.style.display = 'none';
        if (pmLockedNote) pmLockedNote.style.display = '';
      }
    }
  }

  // ---------------------------------------------------------------------
  // #profileTabs -- ငွေလွှဲနည်းလမ်း / သတိပေးချက်များ / လိုင်စင်များ / ပိုစ့်များ
  //
  // Same shape as farmer/marketplace.jsp's #marketplaceTabs switchTab(): one
  // .profile-tab-pane visible at a time, the rest style.display='none'.
  //
  // The one thing marketplace's tabs don't need and this page does: two of
  // these panes are notification-bell.js deep-link targets
  // (/farmer/profile#warningsSection, /farmer/profile#licenseCard). Every
  // non-default pane starts display:none in the JSP, so the browser's own
  // hash-scroll -- which runs once, at initial paint -- lands on a hidden,
  // zero-height element and silently does nothing. Resolving the hash to a
  // tab BEFORE that first paint (via HASH_TO_TAB below) and re-running the
  // scroll ourselves once the right pane is visible is what makes those
  // links actually land somewhere.
  // ---------------------------------------------------------------------

  var HASH_TO_TAB = {
    warningsSection: 'warnings',
    licenseCard: 'licenses'
  };

  function switchProfileTab(tab) {
    document.querySelectorAll('#profileTabs button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.profile-tab-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
  }

  function initProfileTabs() {
    var tabsEl = document.getElementById('profileTabs');
    if (!tabsEl) return;

    tabsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      switchProfileTab(btn.getAttribute('data-tab'));
    });

    var hashId = (window.location.hash || '').replace('#', '');
    var initialTab = HASH_TO_TAB[hashId];
    if (initialTab) {
      switchProfileTab(initialTab);
      // The browser already tried and failed to scroll to a display:none
      // target once, at initial paint -- now that its pane is visible, do
      // it ourselves. rAF, not a plain call: the pane's style.display was
      // just flipped this same tick, and scrollIntoView needs the browser
      // to have laid it out first.
      var target = document.getElementById(hashId);
      if (target) {
        requestAnimationFrame(function () { target.scrollIntoView({ block: 'start' }); });
      }
    }
    // Else: default markup already has data-tab="payments" / data-pane="payments"
    // as the only pane without an inline display:none -- nothing to do.
  }

  // ---- Payment methods (PAID farmers only) ----
  //
  // KBZ Pay is the only channel a farmer can save here -- the buyer side pays
  // into it across one or more transfers per order (KPay's own 10-lakh
  // per-transfer limit is why; see PER_TRANSFER_LIMIT in
  // guest/assets/js/marketplace-page.js and buy-posts-section.js for the
  // multi-slip checkout this feeds), so bank accounts and other wallets have
  // no reason to be a saved online payment method any more. Rows are rebuilt
  // with DOM APIs (never innerHTML string interpolation) because
  // accountName/accountNumber are farmer-entered text and must not be
  // treated as HTML.
  //
  // #paymentMethodsBody always ends with one extra "new" row (data-id="")
  // that never leaves edit mode until it is saved, so a farmer can add
  // another account without a separate "+ Add" click (e.g. a second KBZ Pay
  // number). Every other row starts in 'view' (inputs locked, Edit + Delete
  // shown) and can be switched into 'edit' (unlocked, only Save shown)
  // independently -- there is no single shared "currently editing" id, so
  // editing one row does not disturb another mid-edit.
  //
  // The method field is a fixed, always-readonly value rather than a
  // dropdown, since there is only ever one channel to pick. A row saved
  // under some other value (from before the channel list was trimmed down
  // to just this one) still shows and submits its own stored value rather
  // than being silently overwritten to "KBZ Pay".
  var DEFAULT_PAYMENT_METHOD = 'KBZ Pay';

  // The rows exactly as the API returned them, used to look up a row's data
  // when its Edit button is clicked -- never re-read from the DOM (the global
  // Myanmar-numeral sweep rewrites the account number in the rendered text to
  // ၀၉..., so scraping it back out would send Myanmar digits to the server).
  var currentPaymentMethods = [];

  function buildMethodField(selectedValue) {
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control form-control-sm pm-method-select';
    input.readOnly = true;
    input.value = selectedValue || DEFAULT_PAYMENT_METHOD;
    return input;
  }

  // method === null builds the trailing always-open "add new" row.
  function buildPaymentMethodRow(method) {
    var isView = !!method;

    var tr = document.createElement('tr');
    tr.dataset.id = method ? method.id : '';

    var methodTd = document.createElement('td');
    var methodField = buildMethodField(method ? method.methodName : '');
    methodTd.appendChild(methodField);

    var numberInput = document.createElement('input');
    numberInput.type = 'text';
    numberInput.inputMode = 'numeric';
    numberInput.setAttribute('data-my-digits-input', '');
    numberInput.className = 'form-control form-control-sm pm-number-input';
    numberInput.maxLength = 50;
    numberInput.placeholder = '09xxxxxxxxx';
    numberInput.readOnly = isView;
    // Assigning through .value is what makes data-my-digits-input display
    // ၀၉... while el.value still reads back as ASCII on save.
    numberInput.value = method ? (method.accountNumber || '') : '';
    var numberTd = document.createElement('td');
    numberTd.appendChild(numberInput);

    var nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'form-control form-control-sm pm-name-input';
    nameInput.maxLength = 100;
    nameInput.readOnly = isView;
    nameInput.value = method ? (method.accountName || '') : '';
    var nameTd = document.createElement('td');
    nameTd.appendChild(nameInput);

    var actionTd = document.createElement('td');
    actionTd.className = 'text-end';
    actionTd.style.whiteSpace = 'nowrap';

    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-gold btn-sm pm-save-btn';
    saveBtn.textContent = 'သိမ်းရန်';
    saveBtn.style.display = isView ? 'none' : '';

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-outline btn-sm pm-edit-btn';
    editBtn.textContent = 'ပြင်ရန်';
    editBtn.style.display = isView ? '' : 'none';

    var deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-outline btn-sm text-danger pm-delete-btn';
    deleteBtn.textContent = 'ဖျက်ရန်';
    deleteBtn.style.display = isView ? '' : 'none';

    actionTd.appendChild(saveBtn);
    actionTd.appendChild(editBtn);
    actionTd.appendChild(deleteBtn);

    tr.appendChild(methodTd);
    tr.appendChild(numberTd);
    tr.appendChild(nameTd);
    tr.appendChild(actionTd);
    return tr;
  }

  function renderPaymentMethods(methods) {
    currentPaymentMethods = methods || [];
    var body = document.getElementById('paymentMethodsBody');
    if (!body) return;

    body.innerHTML = '';
    currentPaymentMethods.forEach(function (m) { body.appendChild(buildPaymentMethodRow(m)); });
    body.appendChild(buildPaymentMethodRow(null));
  }

  function loadPaymentMethods() {
    return window.DashboardUI.authFetch('/api/v1/users/me/payment-methods')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (methods) { renderPaymentMethods(methods); })
      .catch(function () { renderPaymentMethods([]); });
  }

  // Unlocks one row in place, without touching any other row's state.
  // The method field is left out on purpose -- it is a fixed value (see
  // buildMethodField), never user-editable even while the rest of the row is.
  function setRowEditing(tr) {
    tr.querySelector('.pm-number-input').readOnly = false;
    tr.querySelector('.pm-name-input').readOnly = false;
    tr.querySelector('.pm-save-btn').style.display = '';
    tr.querySelector('.pm-edit-btn').style.display = 'none';
    tr.querySelector('.pm-delete-btn').style.display = 'none';
  }

  // One save path for both add and edit -- PUTs when the row's data-id
  // already holds a saved row's id (an existing row switched into edit
  // mode), POSTs otherwise (the trailing "new" row).
  function savePaymentMethodRow(tr) {
    var id = tr.dataset.id;
    var methodName = tr.querySelector('.pm-method-select').value;
    var accountNumber = tr.querySelector('.pm-number-input').value.trim();
    var accountName = tr.querySelector('.pm-name-input').value.trim();

    if (!methodName) {
      window.DashboardUI.toast('ငွေလွှဲနည်းလမ်း ရွေးချယ်ပါ။',
        'Choose a payment method.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (!accountNumber) {
      window.DashboardUI.toast('အကောင့်နံပါတ် ဖြည့်ပါ။',
        'Account number is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (!accountName) {
      window.DashboardUI.toast('အကောင့် နာမည် ဖြည့်ပါ။',
        'Account name is required.', 'bi-exclamation-triangle-fill');
      return;
    }

    var isEdit = !!id;
    var url = '/api/v1/users/me/payment-methods' + (isEdit ? '/' + id : '');
    var saveBtn = tr.querySelector('.pm-save-btn');
    saveBtn.disabled = true;

    window.DashboardUI.authFetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ methodName: methodName, accountName: accountName, accountNumber: accountNumber })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (result) {
        if (!result.ok) {
          // The server's own message is the useful one here (403 not premium,
          // 404 already deleted, 400 too long, 400 over the 10-method cap);
          // the generic string below is only a fallback for a body that
          // failed to parse.
          var message = (result.body && result.body.message) ||
            (isEdit ? 'ပြင်ဆင်၍ မရပါ။' : 'ထည့်၍ မရပါ။');
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        loadPaymentMethods();
        window.DashboardUI.toast(
          isEdit ? 'ငွေလွှဲနည်းလမ်း ပြင်ဆင်ပြီးပါပြီ။' : 'ငွေလွှဲနည်းလမ်း ထည့်ပြီးပါပြီ။',
          isEdit ? 'Payment method updated.' : 'Payment method added.');
      })
      .catch(function () {
        window.DashboardUI.toast('သိမ်းဆည်း၍ မရပါ။', 'Failed to save.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { saveBtn.disabled = false; });
  }

  function deletePaymentMethodRow(tr) {
    var id = tr.dataset.id;
    if (!id) return;

    var deleteBtn = tr.querySelector('.pm-delete-btn');
    deleteBtn.disabled = true;
    window.DashboardUI.authFetch('/api/v1/users/me/payment-methods/' + id, { method: 'DELETE' })
      .then(function (r) {
        if (!r.ok) throw new Error();
        loadPaymentMethods();
        window.DashboardUI.toast('ဖျက်ပြီးပါပြီ။', 'Removed.');
      })
      .catch(function () {
        window.DashboardUI.toast('ဖျက်၍ မရပါ။', 'Failed to remove.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { deleteBtn.disabled = false; });
  }

  // ---- Profile fields / password / photo ----

  function clearPasswordFields() {
    document.getElementById('currentPasswordInput').value = '';
    document.getElementById('newPasswordInput').value = '';
    document.getElementById('confirmPasswordInput').value = '';
  }

  function loadProfile() {
    // quiet: true -- this is the page's own first-paint data load, not a
    // user-initiated action; a floating toast on top of a page that hasn't
    // finished rendering yet isn't actionable, so failures here are silent.
    return window.DashboardUI.authFetch('/api/v1/users/me', { quiet: true })
      .then(function (response) { return response.json(); })
      .then(renderProfile)
      .catch(function () {});
  }

  // တည်နေရာကို Update လုပ်မည့်စာရင်းမှ ဖယ်ထုတ်ထားခြင်း
  function saveProfileFields() {
    var body = {
      fullName: document.getElementById('fullNameInput').value.trim(),
      phoneNumber: document.getElementById('phoneInput').value.trim()
      // location ကို ဖယ်ရှားလိုက်ပါသည်
    };

    return window.DashboardUI.authFetch('/api/v1/users/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (respBody) {
        return { ok: response.ok, body: respBody };
      });
    });
  }

  function changePassword() {
    var currentPassword = document.getElementById('currentPasswordInput').value;
    var newPassword = document.getElementById('newPasswordInput').value;
    var confirmPassword = document.getElementById('confirmPasswordInput').value;

    if (!currentPassword && !newPassword && !confirmPassword) {
      return Promise.resolve({ ok: true, skipped: true });
    }
    if (!currentPassword || !newPassword || !confirmPassword) {
      window.DashboardUI.toast(
        'စကားဝှက် ပြောင်းလဲရန် ကွက်လပ်အားလုံးကို ဖြည့်စွက်ပါ။',
        'စကားဝှက် ပြောင်းလဲရန် ကွက်လပ်အားလုံးကို ဖြည့်စွက်ပါ။',
        'bi-exclamation-triangle-fill');
      return Promise.resolve({ ok: false });
    }
    if (newPassword !== confirmPassword) {
      window.DashboardUI.toast('စကားဝှက်အသစ်များ မတူညီပါ။', 'စကားဝှက်အသစ်များ မတူညီပါ။', 'bi-exclamation-triangle-fill');
      return Promise.resolve({ ok: false });
    }

    return window.DashboardUI.authFetch('/api/v1/users/me/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword })
    }).then(function (response) {
      if (response.status === 204) return { ok: true };
      return response.json().catch(function () { return {}; }).then(function (respBody) {
        return { ok: response.ok, body: respBody };
      });
    });
  }

  function onSubmit(event) {
    event.preventDefault();

    // ဖုန်းနံပါတ် စစ်ဆေးခြင်း -- ၀၉ ဖြင့်စတင်ရမည်၊ ဆက်တိုက်ဂဏန်းစဉ် မဖြစ်ရ။
    // Returning here leaves the form untouched and the caret in the phone box
    // with the reason shown underneath. Runs before the button is disabled so
    // a rejected submit doesn't leave the user with a dead Save button.
    if (!window.PhoneValidation.check(document.getElementById('phoneInput'))) {
      return;
    }

    var saveBtn = document.getElementById('saveChangesBtn');
    saveBtn.disabled = true;

    saveProfileFields()
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ပရိုဖိုင် သိမ်း၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return Promise.reject(new Error('profile save failed'));
        }
        renderProfile(result.body);
        return changePassword();
      })
      .then(function (pwResult) {
        if (!pwResult) return;
        if (!pwResult.ok && !pwResult.skipped) {
          var message = (pwResult.body && pwResult.body.message) || 'စကားဝှက် ပြောင်း၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        clearPasswordFields();
        window.DashboardUI.toast('ပရိုဖိုင် သိမ်းဆည်းပြီးပါပြီ။', 'ပရိုဖိုင် သိမ်းဆည်းပြီးပါပြီ။');
      })
      .catch(function () { /* already toasted above */ })
      .finally(function () {
        saveBtn.disabled = false;
      });
  }

  function onCancel() {
    if (currentProfile) renderProfile(currentProfile);
    clearPasswordFields();
  }

  function onPhotoSelected(event) {
    var file = event.target.files[0];
    if (!file) return;

    if (window.ImageFileValidation && !window.ImageFileValidation.isAllowedImage(file)) {
      window.DashboardUI.toast(window.ImageFileValidation.MY_ERROR, window.ImageFileValidation.EN_ERROR, 'bi-exclamation-triangle-fill');
      event.target.value = '';
      return;
    }

    var formData = new FormData();
    formData.append('photo', file);

    window.DashboardUI.authFetch('/api/v1/users/me/photo', { method: 'POST', body: formData })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ပုံ တင်ရန် မအောင်မြင်ပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        renderProfile(result.body);
        window.DashboardUI.toast('ပုံ ပြောင်းလဲပြီးပါပြီ။', 'ပုံ ပြောင်းလဲပြီးပါပြီ။');
      })
      .catch(function () {
        window.DashboardUI.toast('ပုံ တင်ရန် မအောင်မြင်ပါ။', 'ပုံ တင်ရန် မအောင်မြင်ပါ။', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        event.target.value = '';
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadProfile();
    initProfileTabs();

    document.getElementById('profileForm').addEventListener('submit', onSubmit);
    window.PhoneValidation.attachById('phoneInput');
    document.getElementById('cancelBtn').addEventListener('click', onCancel);
    document.getElementById('changePhotoBtn').addEventListener('click', function () {
      document.getElementById('photoInput').click();
    });
    document.getElementById('photoInput').addEventListener('change', onPhotoSelected);

    // Payment methods (only interactive when the PAID card is shown).
    // Delegated, because the rows are fully rebuilt on every load/save/delete.
    var pmBody = document.getElementById('paymentMethodsBody');
    if (pmBody) {
      pmBody.addEventListener('click', function (e) {
        var tr = e.target.closest('tr');
        if (!tr) return;

        if (e.target.closest('.pm-save-btn')) {
          savePaymentMethodRow(tr);
          return;
        }
        if (e.target.closest('.pm-edit-btn')) {
          setRowEditing(tr);
          return;
        }
        if (e.target.closest('.pm-delete-btn')) {
          deletePaymentMethodRow(tr);
        }
      });
    }
  });
})();
