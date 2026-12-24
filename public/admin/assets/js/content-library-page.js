/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Content Library (content-library.jsp) — outer section switcher only.

   Breeds, FAQs and Articles keep their own independent scripts (breeds-page.js,
   faqs-page.js, articles-page.js) completely unchanged and untouched by this
   file -- each still owns its own data, modals and DOM ids exactly as it did
   as a standalone page. This script's only job is showing the one <section>
   panel that matches the clicked tab and hiding the other two.

   All three panels' data loads up front on page load (each script runs its
   own DOMContentLoaded fetch regardless of which panel is visible), so
   switching tabs is instant with no extra round trip. That costs three GETs
   on every page load instead of one, which is an acceptable trade for admin-
   only, low-traffic reference-content lists -- not worth the complexity of
   lazy-loading a tab's data on first activation.
   ========================================================================== */
(function () {
  var PANELS = ['breeds', 'faqs', 'articles'];

  function activate(panel) {
    PANELS.forEach(function (name) {
      document.getElementById(name + 'Panel').hidden = name !== panel;
    });
    document.querySelectorAll('#contentLibraryTabs button').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.panel === panel);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('contentLibraryTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-panel]');
      if (btn) activate(btn.dataset.panel);
    });
  });
})();
