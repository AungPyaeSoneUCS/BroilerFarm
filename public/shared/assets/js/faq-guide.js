/**shared page */
/* ==========================================================================
   Broiler Farming System — shared read-only FAQ guide.

   Third member of the shared guide family alongside breed-guide.js and
   article-guide.js, and it exists for the same reason: the public /faq page
   needs the accordion that guest/assets/js/faqs-page.js already renders, but
   that file calls window.GuestUI.authFetch directly and therefore cannot run
   without a signed-in buyer session.

   This version goes through GuideCommon.getJson, which falls back to a plain
   unauthenticated fetch when no dashboard helper is on the page -- so the same
   module works signed-in or not. The rendered markup is kept identical to
   faqs-page.js so the public and buyer accordions look the same.

   Requires: guide-common.js, and #faqAccordion in the page.
   ========================================================================== */
(function () {
  var ENDPOINT = '/api/v1/faqs';
  var REFRESH_MS = 30000;

  var lastJson = null;

  function container() {
    return document.getElementById('faqAccordion');
  }

  function render(faqs) {
    var host = container();
    if (!host) return;

    if (!faqs.length) {
      host.innerHTML = GuideCommon.emptyState(
        'bi-patch-question',
        'မေးခွန်း မရှိသေးပါ။',
        'မေးလေ့ရှိသောမေးခွန်းများ ထည့်သွင်းပြီးပါက ဤနေရာတွင် ပေါ်လာမည်။');
      return;
    }

    host.innerHTML = faqs.map(function (faq, index) {
      var collapseId = 'faq' + faq.id;
      var open = index === 0; // first item expanded, same as the buyer page
      return '<div class="accordion-item" data-id="' + faq.id + '">' +
        '<h2 class="accordion-header">' +
        '<button class="accordion-button' + (open ? '' : ' collapsed') + '" type="button" ' +
        'data-bs-toggle="collapse" data-bs-target="#' + collapseId + '">' +
        GuideCommon.escapeHtml(faq.question) +
        '</button>' +
        '</h2>' +
        '<div id="' + collapseId + '" class="accordion-collapse collapse' + (open ? ' show' : '') + '" ' +
        'data-bs-parent="#faqAccordion">' +
        '<div class="accordion-body" style="font-size:13.5px;color:var(--muted);">' +
        GuideCommon.escapeHtml(faq.answer) +
        '</div>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  function load() {
    return GuideCommon.getJson(ENDPOINT)
      .then(function (data) {
        var json = JSON.stringify(data);
        // Skip the re-render when nothing changed, so a poll tick cannot snap
        // shut an item the reader has open -- same guard as faqs-page.js.
        if (json === lastJson) return;
        lastJson = json;
        render(data.slice().sort(function (a, b) { return b.id - a.id; }));
      })
      .catch(function () {
        var host = container();
        // No toast here: there is no dashboard toast host on a public page, and
        // an inline message is what a first-time visitor can actually act on.
        if (host && !lastJson) {
          host.innerHTML = GuideCommon.gridMessage(
            'မေးခွန်းစာရင်း တင်ရန် မအောင်မြင်ပါ။ ခေတ္တနေပြီး ပြန်စမ်းပါ။', 'var(--danger)');
        }
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    load();
    // Slower than the buyer page's 3s poll: this is public, uncached, anonymous
    // traffic, and FAQ content changes rarely.
    setInterval(function () {
      if (document.hidden) return;
      load();
    }, REFRESH_MS);
  });
})();
