/**guest page */
/* ==========================================================================
   Broiler Farming System — Guest Dashboard
   Learn (learn.jsp) — outer section switcher only.

   Breeds, FAQs and Articles keep their own independent scripts
   (shared/assets/js/breed-guide.js, guest/assets/js/faqs-page.js,
   shared/assets/js/article-guide.js) completely unchanged and untouched by
   this file -- each still owns its own data and DOM ids exactly as it did as
   a standalone page. This script's only job is showing the one <section>
   panel that matches the active tab and hiding the other two. Same pattern
   as farmer/assets/js/learn-page.js (the farmer counterpart of this merge).
   ========================================================================== */
(function () {
  var PANELS = ['breeds', 'faqs', 'articles'];

  function activate(panel) {
    PANELS.forEach(function (name) {
      document.getElementById(name + 'Panel').hidden = name !== panel;
    });
    document.querySelectorAll('#learnTabs button').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.panel === panel);
    });
  }

  // The old standalone routes (/guest/breeds, /guest/faqs, /guest/articles)
  // now redirect here with ?tab=... (GuestViewController) so the dashboard's
  // quick links and any existing bookmark still land on the tab that used to
  // be its own page.
  function initialPanel() {
    var requested = new URLSearchParams(window.location.search).get('tab');
    return PANELS.indexOf(requested) !== -1 ? requested : PANELS[0];
  }

  document.addEventListener('DOMContentLoaded', function () {
    activate(initialPanel());
    document.getElementById('learnTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-panel]');
      if (btn) activate(btn.dataset.panel);
    });
  });
})();
