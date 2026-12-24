/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend

   DESTINATION: src/main/webapp/admin/assets/js/admin-common.js

   Session/auth/toast now delegate to the shared ApiClient (see
   shared/assets/js/api.js, loaded just before this file in
   fragments/scripts.jspf); this file adds the admin-specific extras:
   profile display, language switch, mobile sidebar toggle, sidebar badges.
   window.AdminUI keeps its exact previous shape so every other admin page.js
   file is unaffected.
   The sidebar/topbar markup itself lives in the JSP fragments
   (WEB-INF/jsp/admin/fragments/*.jsp) and is rendered server-side.
   ========================================================================== */

(function () {
  var client = window.ApiClient.create({ prefix: 'admin', loginPath: '/admin/login', toastId: 'adminToast' });

  function renderProfileFallback(session) {
    if (!session || !session.user) return;
    var nameEl = document.querySelector('.admin-profile .name');
    var avatarEl = document.querySelector('.admin-profile .avatar');
    if (nameEl) nameEl.textContent = session.user.username;
    if (avatarEl) {
      var initials = session.user.username ? session.user.username.slice(0, 2).toUpperCase() : 'AD';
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
        var nameEl = document.querySelector('.admin-profile .name');
        var avatarEl = document.querySelector('.admin-profile .avatar');
        if (nameEl) nameEl.textContent = profile.fullName || profile.username;
        // window.Avatar (shared/assets/js/avatar.js) escapes the URL and falls
        // back to a role-appropriate default photo, then initials, both when
        // there is no photo AND when the photo fails to load -- the latter
        // used to render the browser's broken-image icon.
        if (avatarEl) {
          window.Avatar.render(avatarEl, profile.profileImageUrl,
              profile.fullName || profile.username || 'AD',
              window.Avatar.resolveType(profile.role, null));
        }
      })
      .catch(function () {
        renderProfileFallback(session);
      });
  }

  function initLogout() {
    document.querySelectorAll('.nav-link-logout').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var href = link.href;
        confirmAction({
          title: 'အကောင့်ထွက်မှာ သေချာပါသလား။',
          confirmLabel: 'ထွက်မည်',
          danger: false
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
    localStorage.setItem('admin_lang', lang);
    document.dispatchEvent(new CustomEvent('adminlangchange', { detail: { lang: lang } }));
  }

  function initLangSwitch() {
    var lang = localStorage.getItem('admin_lang') || 'my';
    document.querySelectorAll('.lang-switch button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLang(btn.getAttribute('data-lang'));
      });
    });
    applyLang(lang);
  }

  function initMobileToggle() {
    var toggle = document.querySelector('.menu-toggle');
    var sidebar = document.getElementById('adminSidebar');
    if (!toggle || !sidebar) return;
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
  }

  /* ---------- Shared "are you sure?" confirmation ----------
     Every genuinely destructive action in the admin panel used to gate
     itself on its OWN hand-rolled Bootstrap modal (FAQ/article/breed/
     tier/channel delete) or a native window.confirm() (verify
     licence, approve payment, bulk tier import) -- two duplicated patterns,
     and ban/unban had NEITHER, going straight from click to API call. This
     is the one shared implementation every page should call instead of
     rolling its own.

     Builds its modal on first use (same "inject my own DOM, no per-page
     JSP edits" approach as shared/assets/js/warning-banner.js on the
     farmer side), so no admin JSP needs its own copy of the markup.

     Returns a Promise<boolean> -- resolves true only if the confirm button
     was clicked, false for Cancel, the [x], a backdrop click, or Esc. This
     shape works with both idioms already in use across admin page.js files:
     confirmAction(...).then(...) in the older Promise-chain pages, and
     `if (!(await confirmAction(...))) return;` in the newer async/await
     ones. */
  var CONFIRM_MODAL_ID = 'adminConfirmModal';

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
        '<h3 class="h5 mb-2" id="adminConfirmTitle">သေချာပါသလား။</h3>' +
        '<p class="mb-0" id="adminConfirmMessage" style="color:var(--muted);"></p>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="btn btn-outline" data-bs-dismiss="modal" id="adminConfirmCancelBtn">မလုပ်တော့ပါ</button>' +
        '<button type="button" class="btn btn-danger" id="adminConfirmOkBtn"></button>' +
        '</div></div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  /**
   * @param {Object} options
   * @param {string} [options.title]        Modal heading. Defaults to a generic "are you sure".
   * @param {string} [options.message]      The specific consequence, e.g. naming who/what this acts on.
   *                                         Omit it to show only the title, e.g. a plain "sure you want
   *                                         to log out?" prompt with no consequence to spell out.
   * @param {string} [options.confirmLabel]  Text on the confirm button. Defaults to "အတည်ပြုမည်".
   * @param {boolean} [options.danger=true]  false renders the confirm button as btn-gold (a positive-but-still-
   *                                         worth-confirming action, e.g. approving a request) instead of btn-danger.
   * @returns {Promise<boolean>}
   */
  function confirmAction(options) {
    options = options || {};
    var el = getConfirmModal();
    document.getElementById('adminConfirmTitle').textContent = options.title || 'သေချာပါသလား။';
    var messageEl = document.getElementById('adminConfirmMessage');
    messageEl.textContent = options.message || '';
    messageEl.hidden = !options.message;
    var okBtn = document.getElementById('adminConfirmOkBtn');
    okBtn.textContent = options.confirmLabel || 'အတည်ပြုမည်';
    okBtn.className = 'btn ' + (options.danger === false ? 'btn-gold' : 'btn-danger');

    var modal = bootstrap.Modal.getOrCreateInstance(el);

    return new Promise(function (resolve) {
      var settled = false;

      function onConfirm() {
        settled = true;
        modal.hide();
        resolve(true);
      }
      // Fires for every dismissal path (Cancel, [x] is absent here but kept
      // defensive, backdrop click, Esc) as well as the programmatic hide()
      // above -- onConfirm already resolved by the time this runs for that
      // case, and `settled` stops it from resolving false over the top.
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

  /* ---------- Shared image lightbox ----------
     Click-a-thumbnail-for-the-full-image, built once and reused the same
     way confirmAction() is above: inject the markup into the DOM on first
     use, no per-page JSP copy needed. A plain Bootstrap modal underneath --
     clicking the dark backdrop or pressing Esc already dismisses it via
     Bootstrap's own behavior, so the only custom bit is stripping the modal
     chrome down to "dark overlay + centered image + a close button" (see
     .image-lightbox-modal in admin-theme.css). */
  var IMAGE_LIGHTBOX_ID = 'adminImageLightbox';

  function getImageLightbox() {
    var el = document.getElementById(IMAGE_LIGHTBOX_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = IMAGE_LIGHTBOX_ID;
      el.className = 'modal fade image-lightbox-modal';
      el.tabIndex = -1;
      el.innerHTML =
        '<div class="modal-dialog modal-dialog-centered">' +
        '<div class="modal-content">' +
        '<button type="button" class="btn-close btn-close-white image-lightbox-close" data-bs-dismiss="modal" aria-label="ပိတ်မည်"></button>' +
        '<img id="adminImageLightboxImg" src="" alt="">' +
        '</div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  /**
   * Opens a full-size view of `url` in a centered, dark-backdrop lightbox.
   * No-op for a falsy url. Safe to call while another admin modal (e.g. a
   * detail modal with a clickable thumbnail) is still open -- Bootstrap
   * appends each modal and its own backdrop to the end of <body> when
   * shown, so the lightbox (opened second) always paints above whatever
   * was already open, and closing it (backdrop click or the X) just
   * reveals that modal again, unchanged, underneath.
   *
   * getImageLightbox() must run before the #adminImageLightboxImg lookup:
   * that id only exists once getImageLightbox() has lazily built and
   * appended the modal. Looking it up first threw "Cannot set properties of
   * null" on every call before the element had ever been created -- and
   * since that throw happened before getImageLightbox() was ever reached,
   * it was NEVER created, so the lightbox silently failed on every click,
   * not just the first.
   */
  function showImageLightbox(url) {
    if (!url) return;
    var modalEl = getImageLightbox();
    modalEl.querySelector('#adminImageLightboxImg').src = url;
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  /* ---------- Client-side file-type validation ----------
     accept="" on <input type="file"> is a UI hint only -- most OS file
     pickers still let an admin override the filter and pick anything, so it
     is not enough on its own. This is the actual gate, called from each
     image/PDF input's change handler: checked by file extension
     (case-insensitive) since that is what the accept dialog showed the
     admin, unlike a MIME type which the browser/OS can get wrong or omit.
     Not a security boundary by itself -- the server re-validates on upload
     regardless -- this only turns a confusing server rejection into an
     immediate, friendly alert and clears the bad selection so the input
     does not silently hold a file that will never be accepted. */
  function isAllowedExtension(file, extensions) {
    if (!file) return true;
    var name = (file.name || '').toLowerCase();
    return extensions.some(function (ext) { return name.endsWith(ext); });
  }

  /**
   * @param {HTMLInputElement} input  a <input type="file">, checked via input.files[0]
   * @param {string[]} extensions     lower-case extensions with the dot, e.g. ['.jpg', '.jpeg', '.png']
   * @param {string} message          toast text shown when the file is rejected
   * @returns {boolean} true if there is no file or it matches; false if it was rejected
   *                    (input.value is reset to '' in that case)
   */
  function validateFileInput(input, extensions, message) {
    var file = input.files && input.files[0];
    if (isAllowedExtension(file, extensions)) return true;
    client.toast(message, null, 'bi-exclamation-triangle-fill');
    input.value = '';
    return false;
  }

  /* ---------- Sidebar pending badges ----------
     The sidebar is on every admin page, so counts are fetched here rather
     than in each page's own script. Each uses a dedicated COUNT endpoint
     instead of sizing the full list, and polls on a fast timer so every
     nav item's queue stays live without a manual refresh. Zero pending
     means the badge (and its bell) disappears entirely, so the sidebar
     stays quiet when there is nothing to review.

     Every one of these is a bell icon with a Viber/Telegram-style
     unread-count badge pinned to its own corner -- mirrors
     farmer/fragments/sidebar.jspf's #groupChatNavBell/#groupChatNavBadge
     pattern, now shared by all five nav items that carry a live count
     (posts, feedback, payments, licences, group chat) rather than just
     group chat, so every pending-review queue in the sidebar looks and
     behaves identically. Generalised into createBellBadge() so five
     hand-written copies of this don't quietly drift apart on the
     Burmese-digit conversion or the don't-clear-on-failure rule. */

  // 3s so every pending-review count stays live without the admin ever
  // refreshing the page -- deliberately fast since this is the admin's
  // at-a-glance queue of work waiting on them.
  var PENDING_BADGE_POLL_MS = 3000;

  /**
   * Wires one count endpoint to one bell+badge pair in the sidebar.
   *
   * @param bellId     the bell icon's wrapper <span> in sidebar.jspf --
   *                   hidden entirely while the count is zero
   * @param badgeId    the small corner <span> pinned to the bell, holding
   *                   the actual number
   * @param url        a count endpoint returning { <countField>: n }
   * @param ariaSuffix read out after the number by screen readers
   * @param countField the JSON field to read the count from -- defaults to
   *                    "pendingCount" (every existing badge is a
   *                    pending-work queue); the group-chat badge is the one
   *                    exception, reading "unreadCount" off the same
   *                    GroupChatSummaryResponse the farmer sidebar bell uses.
   * @returns a refresh function, safe to call when the elements are absent
   */
  function createBellBadge(bellId, badgeId, url, ariaSuffix, countField) {
    countField = countField || 'pendingCount';

    return function refresh() {
      var bell = document.getElementById(bellId);
      var badge = document.getElementById(badgeId);
      // Guard first: an admin page that does not render this badge should not
      // be polling its endpoint at all.
      if (!bell || !badge) return Promise.resolve();
      return client.apiFetch(url)
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (data) {
          var count = data ? data[countField] : 0;
          if (!count) {
            bell.style.display = 'none';
            return;
          }
          var shown = count > 99 ? '99+' : String(count);
          badge.textContent = window.BurmeseNumerals
            ? window.BurmeseNumerals.toBurmeseDigits(shown)
            : shown;
          // The raw ASCII count, not the Burmese rendering: a screen reader
          // announcing Myanmar digits inside an English phrase is worse than
          // either language on its own.
          badge.setAttribute('aria-label', count + ' ' + ariaSuffix);
          bell.style.display = 'inline-block';
        })
        // A failed poll leaves the previous state on screen rather than
        // flashing the bell away on one dropped request.
        .catch(function () {});
    };
  }

  var refreshPendingPaymentsBadge = createBellBadge(
      'paymentsNavBell', 'pendingPaymentsBadge',
      '/api/v1/admin/payment-transactions/pending-count',
      'pending payments awaiting review');

  // မွေးမြူရေး လိုင်စင် submissions sitting in PENDING_VERIFICATION. This is
  // the "a new licence request came in" signal: the count rises the moment a
  // farmer submits, with no extra write on the submission path.
  var refreshPendingLicensesBadge = createBellBadge(
      'licensesNavBell', 'pendingLicensesBadge',
      '/api/v1/admin/licenses/pending-count',
      'licences awaiting verification');

  // Sales posts + buy requests still sitting in PENDING (either kind, hence
  // the dashboard's own combined-count endpoint rather than two separate
  // badges). ?limit=0 skips fetching any post content -- both
  // listRecentPendingForAdmin() calls behind this endpoint short-circuit to
  // an empty list for limit<=0 -- so this poll is just the two COUNT queries.
  var refreshPostsBadge = createBellBadge(
      'postsNavBell', 'postsNavBadge',
      '/api/v1/admin/pending-posts?limit=0',
      'user posts awaiting review',
      'totalPending');

  // Feedback tickets still sitting in PENDING. Same ?limit=0 shortcut as the
  // posts badge above -- listRecentByStatus() also short-circuits to an
  // empty list for limit<=0, so this is just the one COUNT query.
  var refreshFeedbackBadge = createBellBadge(
      'feedbackNavBell', 'feedbackNavBadge',
      '/api/v1/admin/feedback-tickets/pending?limit=0',
      'feedback tickets awaiting review',
      'totalPending');

  // Unread group chat messages -- GET /api/v1/group-chats is the SAME
  // member-facing endpoint the farmer sidebar bell polls (an admin is a
  // group-chat member too, auto-joined the same way); unreadCount there is
  // driven off this admin's own GroupChatMember.lastReadAt, advanced by
  // AdminGroupChatController.getSharedGroup() every time this admin actually
  // views the group-chats page. Also refreshed instantly on a live push --
  // see group-chat-notifications.js.
  var refreshGroupChatBadge = createBellBadge(
      'groupChatNavBell', 'groupChatNavBadge',
      '/api/v1/group-chats',
      'unread group chat messages',
      'unreadCount');

  function refreshAllBadges() {
    return Promise.all([
      refreshPendingPaymentsBadge(),
      refreshPendingLicensesBadge(),
      refreshPostsBadge(),
      refreshFeedbackBadge(),
      refreshGroupChatBadge()
    ]);
  }

  function initPendingBadges() {
    refreshAllBadges();
    setInterval(function () {
      if (document.hidden) return;
      refreshAllBadges();
    }, PENDING_BADGE_POLL_MS);
    // Coming back to the tab shouldn't mean waiting out the rest of the
    // interval to see a count that may have moved.
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshAllBadges();
    });
  }

  window.AdminUI = {
    getSession: client.getSession,
    clearSession: client.clearSession,
    authFetch: client.apiFetch,
    toast: client.toast,
    // Let a page force an immediate update after it changes a count itself --
    // the payments screen calls this on approve/reject, and licenses-page.js
    // does the same on verify/reject/revoke, so the badge doesn't lag by up
    // to a full poll interval.
    refreshPendingPaymentsBadge: refreshPendingPaymentsBadge,
    refreshPendingLicensesBadge: refreshPendingLicensesBadge,
    refreshPostsBadge: refreshPostsBadge,
    refreshFeedbackBadge: refreshFeedbackBadge,
    refreshGroupChatBadge: refreshGroupChatBadge,
    confirmAction: confirmAction,
    showImageLightbox: showImageLightbox,
    validateFileInput: validateFileInput
  };

  document.addEventListener('DOMContentLoaded', function () {
    var session = client.requireSession();
    if (!session) return;
    initProfileDisplay(session);
    initLogout();
    initLangSwitch();
    initMobileToggle();
    initPendingBadges();
  });
})();
