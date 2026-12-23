/*Farmer page*/
/* ==========================================================================
   Broiler Farming System — Farmer: ကြက်ခြံစီမံခန့်ခွဲမှု (Farm Management)

   Owns ONLY the #farmManagementTabs strip and .farm-mgmt-pane show/hide --
   same shape as farmer/marketplace.jsp's #marketplaceTabs switchTab() and
   farmer/profile.jsp's #profileTabs switchProfileTab(). Everything INSIDE
   each pane (the batch grid, the premium payment form, the estimate
   calculator, the profit grid) is still owned entirely by
   my-batches-page.js / premium-page.js / estimate-page.js /
   inventory-page.js, loaded alongside this file and completely unmodified --
   this script never reaches into their DOM beyond toggling the pane that
   wraps it.

   ?tab=batches|payment|estimate|profit in the URL selects the initial tab,
   so the four old routes' redirects (see FarmerViewController,
   EstimationViewController) and every in-app link that used to point at
   /farmer/premium, /farmer/estimate or /farmer/inventory can still land on
   the right pane by pointing at /farmer/farm-management?tab=... instead.
   Switching tabs afterwards updates the URL via replaceState (no new
   history entry, no reload) so a refresh -- or copying the address bar --
   keeps the farmer on the same tab.

   No hash-scroll concern here unlike profile.jsp's tabs: nothing links to
   an anchor INSIDE one of these panes, only to the page with a ?tab= query
   param, so there is no display:none-ancestor-blocks-the-browser's-own-
   scroll problem to guard against.
   ========================================================================== */
(function () {
  var TABS_ID = 'farmManagementTabs';
  var VALID_TABS = ['batches', 'payment', 'estimate', 'profit'];
  var DEFAULT_TAB = 'batches';

  function switchTab(tab) {
    document.querySelectorAll('#' + TABS_ID + ' button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.farm-mgmt-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
  }

  function updateUrl(tab) {
    var url = new URL(window.location.href);
    if (tab === DEFAULT_TAB) {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', tab);
    }
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function initialTab() {
    var requested = new URLSearchParams(window.location.search).get('tab');
    return VALID_TABS.indexOf(requested) !== -1 ? requested : DEFAULT_TAB;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tabsEl = document.getElementById(TABS_ID);
    if (!tabsEl) return;

    switchTab(initialTab());

    tabsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      var tab = btn.getAttribute('data-tab');
      switchTab(tab);
      updateUrl(tab);
    });
  });
})();
