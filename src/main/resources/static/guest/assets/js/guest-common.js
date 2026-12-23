/**guest page */
/* ==========================================================================
   Broiler Farming System — Guest Dashboard
   Session/auth/toast delegate to the shared ApiClient
   ========================================================================== */

(function () {
  var client = window.ApiClient.create({ prefix: 'guest', loginPath: '/login', toastId: 'guestToast' });

  function renderProfileFallback(session) {
    if (!session || !session.user) return;
    var nameEl = document.querySelector('.admin-profile .name');
    var avatarEl = document.querySelector('.admin-profile .avatar');
    if (nameEl) nameEl.textContent = session.user.username;
    if (avatarEl) {
      var initials = session.user.username ? session.user.username.slice(0, 2).toUpperCase() : '?';
      avatarEl.textContent = initials;
    }
  }

  function initProfileDisplay(session) {
    if (!session || !session.user) return;
    client.apiFetch('/api/v1/users/me')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load profile');
        return response.json();
      })
      .then(function (profile) {
        // /users/me is authoritative; storeSession() only ever runs at login, so
        // without this the browser keeps reporting whatever the account was when
        // the buyer signed in. The transition that still matters is role
        // FREE -> PAID, which happens when an admin approves a premium payment
        // mid-session.
        //
        // accountType can no longer change at all: Buyer -> Farmer upgrades were
        // removed and an account's type is fixed at registration. It is still
        // read back and cached so the client cannot drift from the server, but
        // it is no longer expected to move.
        //
        // Deliberately does not redirect. Cross-area navigation is handled
        // server-side by PageAccessDeniedHandler, which sends a /guest/** denial
        // to the caller's own area.
        if (client.updateCachedUser) {
          client.updateCachedUser({
            role: profile.role,
            accountType: profile.accountType
          });
        }

        var nameEl = document.querySelector('.admin-profile .name');
        var avatarEl = document.querySelector('.admin-profile .avatar');
        if (nameEl) nameEl.textContent = profile.fullName || profile.username;
        // window.Avatar (shared/assets/js/avatar.js) escapes the URL and falls
        // back to initials both when there is no photo AND when the photo fails
        // to load -- the latter used to render the browser's broken-image icon.
        // Passing resolveType() here (missing before, unlike farmer-common.js)
        // is what lets a buyer with no uploaded photo fall back to the
        // role-appropriate default avatar image (Buyer.png) instead of
        // skipping straight to bare initials.
        if (avatarEl) {
          window.Avatar.render(avatarEl, profile.profileImageUrl,
              profile.fullName || profile.username,
              window.Avatar.resolveType(profile.role, session.user.accountType));
        }
      })
      .catch(function () {
        renderProfileFallback(session);
      });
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

  function applyLang(lang) {
    document.documentElement.setAttribute('data-lang', lang);
    document.querySelectorAll('.i18n').forEach(function (el) {
      var text = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-my');
      if (text !== null) el.textContent = text;
    });
    document.querySelectorAll('.lang-switch button').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
    localStorage.setItem('dashboard_lang', lang);
    document.dispatchEvent(new CustomEvent('dashboardlangchange', { detail: { lang: lang } }));
  }

  function initLangSwitch() {
    var lang = localStorage.getItem('dashboard_lang') || 'my';
    document.querySelectorAll('.lang-switch button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLang(btn.getAttribute('data-lang'));
      });
    });
    applyLang(lang);
  }

  function initMobileToggle() {
    var toggle = document.querySelector('.menu-toggle');
    var sidebar = document.getElementById('dashboardSidebar');
    if (!toggle || !sidebar) return;
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
  }

  window.GuestUI = {
    getSession: client.getSession,
    clearSession: client.clearSession,
    authFetch: client.apiFetch,
    toast: client.toast,
    confirmAction: confirmAction
  };

  document.addEventListener('DOMContentLoaded', function () {
    var session = client.requireSession();
    if (!session) return;
    initProfileDisplay(session);
    initLogout();
    initLangSwitch();
    initMobileToggle();
  });
})();