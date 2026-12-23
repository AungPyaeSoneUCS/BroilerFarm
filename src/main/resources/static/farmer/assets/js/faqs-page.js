/**farmer page */
(function () {
  var faqs = [];
  var lastFaqsJson = null;

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function render() {
    var container = document.getElementById('faqAccordion');

    if (faqs.length === 0) {
      container.innerHTML = '<div class="card text-center" style="padding:30px;color:var(--muted);">' +
        'မေးခွန်း မရှိသေးပါ။</div>';
      return;
    }

    container.innerHTML = faqs.map(function (f, index) {
      var collapseId = 'faq' + f.id;
      return '<div class="accordion-item" data-id="' + f.id + '">' +
        '<h2 class="accordion-header">' +
        '<button class="accordion-button' + (index === 0 ? '' : ' collapsed') + '" type="button" data-bs-toggle="collapse" data-bs-target="#' + collapseId + '">' +
        escapeHtml(f.question) +
        '</button>' +
        '</h2>' +
        '<div id="' + collapseId + '" class="accordion-collapse collapse' + (index === 0 ? ' show' : '') + '" data-bs-parent="#faqAccordion">' +
        '<div class="accordion-body" style="font-size:13.5px;color:var(--muted);">' +
        escapeHtml(f.answer) +
        '</div>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  function loadFaqs() {
    window.DashboardUI.authFetch('/api/v1/faqs')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastFaqsJson) return; // nothing changed -- skip re-render so an
        lastFaqsJson = json;                // open accordion item doesn't snap shut
        faqs = data;
        render();
      })
      .catch(function () {
        window.DashboardUI.toast('မေးခွန်းစာရင်း တင်ရန် မအောင်မြင်ပါ။', '', 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadFaqs();

    // Live refresh -- re-fetch every 3s so new/edited FAQs show up without
    // a manual page reload. Skips the tick while the tab isn't visible.
    // The unchanged-data guard above matters a lot here specifically --
    // render() rebuilds the whole accordion's HTML, which would otherwise
    // collapse whichever item the person currently has open every 3s even
    // when nothing actually changed.
    setInterval(function () {
      if (document.hidden) return;
      loadFaqs();
    }, 3000);
  });
})();