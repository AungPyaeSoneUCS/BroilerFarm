/**farmer page */
(function () {
  var client = window.ApiClient.create({ prefix: 'farmer', loginPath: '/login', toastId: 'dashboardToast' });

  // UPDATED: "တောင်သူ" -> "ကြက်မွေးသူ" ("Poultry Farmer") per terminology change.
  // UPDATED: "ဧည့်သည်" ("Guest") -> "ကြက်ဝယ်သူ" ("Chicken Buyer") per terminology change.
  function accountTypeLabel(accountType) {
    if (accountType === 'FARMER') {
      return 'ကြက်မွေးသူ';
    }
    if (accountType === 'GUEST') {
      return 'ကြက်ဝယ်သူ';
    }
    return accountType || '-';
  }

  function renderProfileFallback(session) {
    if (!session || !session.user) return;
    var nameEl = document.querySelector('.admin-profile .name');
    var avatarEl = document.querySelector('.admin-profile .avatar');
    var roleEl = document.getElementById('dashboardAccountTypeLabel');
    if (nameEl) nameEl.textContent = session.user.username;
    if (avatarEl) {
      var initials = session.user.username ? session.user.username.slice(0, 2).toUpperCase() : '?';
      avatarEl.textContent = initials;
    }
    if (roleEl) roleEl.textContent = accountTypeLabel(session.user.accountType);
  }

  function initProfileDisplay(session) {
    if (!session || !session.user) return;
    client.apiFetch('/api/v1/users/me')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load profile');
        return response.json();
      })
      .then(function (profile) {
        // /users/me is authoritative. Fold the fresh role/accountType back into
        // the cached session so a premium upgrade takes effect on the next page
        // load instead of requiring a logout. Without this the browser keeps
        // reporting the role the farmer had when they logged in.
        if (client.updateCachedUser) {
          var changed = client.updateCachedUser({
            role: profile.role,
            accountType: profile.accountType
          });
          // Re-apply the role-dependent chrome against the corrected session.
          if (changed) applyAccountTypeVisibility(client.getSession());
        }

        var nameEl = document.querySelector('.admin-profile .name');
        var avatarEl = document.querySelector('.admin-profile .avatar');
        var roleEl = document.getElementById('dashboardAccountTypeLabel');
        if (nameEl) nameEl.textContent = profile.fullName || profile.username;
        // window.Avatar (shared/assets/js/avatar.js) escapes the URL and falls
        // back to initials both when there is no photo AND when the photo fails
        // to load -- the latter used to render the browser's broken-image icon.
        // Passing resolveType() here (missing before) is what lets an
        // un-uploaded photo fall back to the role-appropriate default avatar
        // image instead of skipping straight to bare initials. profile.role
        // (FREE/PAID/ADMIN) picks out a bootstrapped admin browsing this app;
        // ProfileResponse carries no accountType field at all (see the patch
        // above, which relies on updateCachedUser silently ignoring the
        // resulting undefined), so accountType comes from the cached session
        // instead -- same source line 66 below already reads it from.
        if (avatarEl) {
          window.Avatar.render(avatarEl, profile.profileImageUrl,
              profile.fullName || profile.username,
              window.Avatar.resolveType(profile.role, session.user.accountType));
        }
        if (roleEl) roleEl.textContent = accountTypeLabel(session.user.accountType);
      })
      .catch(function () {
        renderProfileFallback(session);
      });
  }

  function applyAccountTypeVisibility(session) {
    var premiumLink = document.getElementById('dashboardPremiumNavLink');
    if (!premiumLink || !session || !session.user) return;
    premiumLink.style.display = session.user.accountType === 'FARMER' ? '' : 'none';
  }

  /* ---------- Logout confirmation ----------
     Same shape as admin-common.js's confirmAction/getConfirmModal: the modal
     markup is injected into the DOM on first use rather than kept in every
     JSP, and confirmAction resolves true only on an explicit confirm click --
     Cancel, the backdrop, or Esc all resolve false, via 'hidden.bs.modal'
     rather than a second listener on the confirm button (which would double
     up if the modal were reopened after a Cancel). */
  var CONFIRM_MODAL_ID = 'dashboardConfirmModal';

  function getConfirmModal() {
    var el = document.getElementById(CONFIRM_MODAL_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = CONFIRM_MODAL_ID;
      el.className = 'modal fade';
      el.tabIndex = -1;
      el.innerHTML =
        '<div class="modal-dialog modal-dialog-centered">' +
        '<div class="modal-content">' +
        '<div class="modal-body p-4">' +
        '<h3 class="h5 mb-0" id="dashboardConfirmTitle">သေချာပါသလား။</h3>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>' +
        '<button type="button" class="btn btn-gold" id="dashboardConfirmOkBtn">အတည်ပြုမည်</button>' +
        '</div></div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  function confirmAction(options) {
    options = options || {};
    var el = getConfirmModal();
    document.getElementById('dashboardConfirmTitle').textContent = options.title || 'သေချာပါသလား။';
    var okBtn = document.getElementById('dashboardConfirmOkBtn');
    okBtn.textContent = options.confirmLabel || 'အတည်ပြုမည်';

    var modal = bootstrap.Modal.getOrCreateInstance(el);

    return new Promise(function (resolve) {
      var settled = false;

      function onConfirm() {
        settled = true;
        modal.hide();
        resolve(true);
      }
      function onHidden() {
        okBtn.removeEventListener('click', onConfirm);
        el.removeEventListener('hidden.bs.modal', onHidden);
        if (!settled) resolve(false);
      }

      okBtn.addEventListener('click', onConfirm);
      el.addEventListener('hidden.bs.modal', onHidden);
      modal.show();
    });
  }

  function initLogout() {
    document.querySelectorAll('.nav-link-logout').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var href = link.href;
        confirmAction({
          title: 'အကောင့်ထွက်မှာ သေချာပါသလား။',
          confirmLabel: 'ထွက်မည်'
        }).then(function (confirmed) {
          if (!confirmed) return;
          client.clearSession();
          window.location.href = href;
        });
      });
    });
  }

  function initMobileToggle() {
    var toggle = document.querySelector('.menu-toggle');
    var sidebar = document.getElementById('dashboardSidebar');
    if (!toggle || !sidebar) return;
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
  }

  window.DashboardUI = {
    getSession: client.getSession,
    clearSession: client.clearSession,
    authFetch: client.apiFetch,
    accountTypeLabel: accountTypeLabel,
    toast: client.toast,
    confirmAction: confirmAction
  };

  document.addEventListener('DOMContentLoaded', function () {
    var session = client.requireSession();
    if (!session) return;
    initProfileDisplay(session);
    applyAccountTypeVisibility(session);
    initLogout();
    initMobileToggle();

    // HTML localization default trigger
    document.documentElement.setAttribute('data-lang', 'my');
    document.querySelectorAll('.i18n').forEach(function (el) {
      var text = el.getAttribute('data-my');
      if (text !== null) el.textContent = text;
    });
  });
})();
