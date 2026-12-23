/**shared page */
/* ==========================================================================
   Broiler Farming System — shared read-only "guide" helpers.

   The farmer and buyer dashboards show the same two reference guides
   (ကြက်မျိုးစိတ်များ and ဗဟုသုတဆောင်းပါးများ) with the same card design and the
   same filter tabs as the admin panel -- the only difference is that neither
   may write. Rather than keeping four near-identical page scripts in step by
   hand, both guides are one module each (breed-guide.js, article-guide.js) and
   this file holds what they share.

   Loaded before those two in the farmer/guest scripts.jspf.
   ========================================================================== */

(function () {

  // Farmer pages expose DashboardUI, buyer pages expose GuestUI. Same shape
  // either way; the guides do not care which dashboard they are running in.
  function ui() {
    return window.DashboardUI || window.GuestUI || window.AdminUI || null;
  }

  function authFetch(url) {
    var helper = ui();
    if (helper && helper.authFetch) return helper.authFetch(url);
    return fetch(url, { credentials: 'include' });
  }

  // Read-only: every guide request is a GET, so a failure is always "could not
  // load" rather than "could not save".
  function getJson(url) {
    return authFetch(url).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    });
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function myaNum(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // grid-column:1/-1 so a status line spans the whole grid instead of sitting
  // in the first cell of it -- same helper the admin pages use.
  function gridMessage(text, color) {
    return '<p class="text-center" style="grid-column:1/-1;padding:30px;color:' +
      (color || 'var(--muted)') + ';">' + escapeHtml(text) + '</p>';
  }

  function emptyState(icon, title, body) {
    return '<div class="empty-state">' +
      '<i class="bi ' + icon + '"></i>' +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<p>' + escapeHtml(body) + '</p>' +
      '</div>';
  }

  /**
   * The filter tab strip, identical in markup to the admin one (same
   * .filter-tabs / .tab-count classes, so it picks up the same CSS).
   *
   * groups: [{ key, label, icon }] -- already including "all" and any
   * "unclassified" pseudo-tab the caller wants offered.
   * countFor: key -> number.
   */
  function renderTabs(host, groups, activeKey, countFor) {
    if (!host) return;
    var html = groups.map(function (tab) {
      return '<button type="button" data-key="' + escapeHtml(tab.key) + '"' +
        (tab.key === activeKey ? ' class="active"' : '') + '>' +
        '<i class="bi ' + tab.icon + '"></i>' +
        '<span>' + escapeHtml(tab.label) + '</span>' +
        '<span class="tab-count">' + myaNum(countFor(tab.key)) + '</span>' +
        '</button>';
    }).join('');
    if (host.innerHTML !== html) host.innerHTML = html;
  }

  function showModal(id) {
    var el = document.getElementById(id);
    if (el && window.bootstrap) bootstrap.Modal.getOrCreateInstance(el).show();
  }

  /**
   * Click-to-zoom lightbox for guide photos (breed cards, the breed detail
   * modal's thumbnail, ...). Same "dark overlay + centered image + close
   * button" design as admin-common.js's showImageLightbox
   * (.image-lightbox-modal, admin-theme.css) -- that CSS is already loaded
   * on every page this file runs on (farmer/guest dashboards and the public
   * site all load admin-theme.css for .breed-card/.filter-tabs etc.), so no
   * new styling is needed here, only a shared implementation these
   * read-only audiences can call.
   *
   * Built once and reused: the element is created lazily on first use and
   * left in the DOM, same pattern as the admin version. Safe to call while
   * another modal (e.g. breedDetailsModal) is already open -- Bootstrap
   * stacks each modal and its backdrop at the end of <body>, so this one
   * paints above whatever was already open and closing it just reveals that
   * modal again, unchanged, underneath.
   */
  var IMAGE_LIGHTBOX_ID = 'guideImageLightbox';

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
        '<img id="guideImageLightboxImg" src="" alt="">' +
        '</div></div>';
      document.body.appendChild(el);
    }
    return el;
  }

  // No-op for a falsy url or a page that somehow has no Bootstrap loaded --
  // callers do not need to guard either case themselves.
  //
  // getImageLightbox() MUST run before the #guideImageLightboxImg lookup,
  // not after: that id only exists once getImageLightbox() has lazily built
  // and appended the modal. Looking it up first (as admin-common.js's own
  // showImageLightbox does) throws "Cannot set properties of null" on every
  // call before that element has ever been created -- which, since the
  // throw happens before getImageLightbox() is ever reached, means it is
  // NEVER created, so every click silently fails forever, not just the
  // first. Querying the img from the element getImageLightbox() just
  // returned (instead of a second independent getElementById) guarantees
  // it's there.
  function showImageLightbox(url) {
    if (!url || !window.bootstrap) return;
    var modalEl = getImageLightbox();
    modalEl.querySelector('#guideImageLightboxImg').src = url;
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }


  /**
   * OPT-IN pagination for a guide grid.
   *
   * breed-guide.js and article-guide.js are shared by six pages across three
   * audiences (farmer, guest, and the public site). Hard-coding a page size in
   * them would silently repaginate all six, so the size is declared by the PAGE
   * instead, as data-page-size on the grid element:
   *
   *     <section class="breed-grid" id="breedGrid"
   *              data-page-size="4"
   *              data-pager="#breedPagination"> ... </section>
   *
   * With no data-page-size the function returns a pass-through stub, so a page
   * that has not opted in renders exactly as before -- which is why adding this
   * cannot affect the farmer or public guides.
   *
   * Client-side on purpose: the filter tabs above these grids count the WHOLE
   * collection per family/category (see countIn() in breed-guide.js). Paging in
   * the database would leave those tabs counting only the four cards on screen.
   */
  function optionalPager(gridEl, onChange) {
    var size = gridEl ? Number(gridEl.getAttribute('data-page-size')) : 0;
    var container = gridEl ? gridEl.getAttribute('data-pager') : null;

    // document.querySelector, not just a truthy attribute: a typo'd data-pager
    // would otherwise build a live pager whose control can never render, which
    // slices the list down to one page with no way to reach the rest.
    if (!size || !container || !document.querySelector(container) || !window.AdminPagination) {
      // Pass-through: hand back every row, draw no control.
      return { paginate: function (rows) { return rows; }, reset: function () {} };
    }
    return window.AdminPagination.create({
      container: container,
      pageSize: size,
      scrollTarget: container,
      onChange: onChange
    });
  }

  window.GuideCommon = {
    getJson: getJson,
    escapeHtml: escapeHtml,
    myaNum: myaNum,
    gridMessage: gridMessage,
    emptyState: emptyState,
    renderTabs: renderTabs,
    optionalPager: optionalPager,
    showModal: showModal,
    showImageLightbox: showImageLightbox
  };
})();
