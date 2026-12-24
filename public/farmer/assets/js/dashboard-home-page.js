/**farmer page */
(function () {
  function setWelcome(name) {
    var el = document.getElementById('dashboardWelcomeName');
    if (!el) return;
    el.textContent = 'မင်္ဂလာပါ ' + name + '!';
  }

  // NOTE: the persistent arrival-water reminder cards (BATCH_ARRIVAL_CARE_TASK)
  // were deliberately moved OFF the main dashboard -- start-batch reminders now
  // live only on their own page (my-batches). See my-batches-page.js.

  // ---- ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက် -------------------------------
  // Only running batches already past the admin's threshold come back from
  // /variance-warnings, so anything in the response is worth interrupting for.

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function bnum(value) {
    if (value == null || value === '') return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function money(value) {
    var n = Number(value);
    if (value == null || isNaN(n)) return '-';
    return bnum(n.toLocaleString('en-US', { maximumFractionDigits: 0 }));
  }

  function renderCostWarnings(reports) {
    var stack = document.getElementById('costWarningStack');
    if (!stack) return;

    var list = reports || [];
    if (list.length === 0) {
      // Stays hidden rather than rendering an "all clear" box: the dashboard
      // should be quiet when nothing needs the farmer's attention.
      stack.style.display = 'none';
      stack.innerHTML = '';
      return;
    }

    stack.innerHTML = list.map(function (v) {
      var href = '/farmer/batch-cost?batchId=' + encodeURIComponent(v.batchId);
      return '<a class="cost-alert" href="' + href + '" role="alert">' +
        '<i class="bi bi-exclamation-triangle-fill"></i>' +
        '<div class="cost-alert-body">' +
          '<div class="cost-alert-title">' + escapeHtml(v.batchName) +
            ' — ကုန်ကျစရိတ် ကျော်လွန်နေပါသည်</div>' +
          '<div class="cost-alert-text">' +
            'ခန့်မှန်းချက် ' + money(v.totalEstimatedCost) + ' ကျပ် • ' +
            'အမှန်တကယ် ' + money(v.totalActualCost) + ' ကျပ် • ' +
            'ပိုကုန် ' + money(v.totalVariance) + ' ကျပ်' +
            ' (ကန့်သတ်ချက် ' + bnum(v.warningThresholdPercent) + '%)' +
          '</div>' +
          '<div class="cost-alert-cta">အသေးစိတ် ကြည့်ရန် နှိပ်ပါ →</div>' +
        '</div>' +
        // The percentage is spelled with a "+" as well as coloured red, so
        // colour is never the only thing saying "over".
        '<div class="cost-alert-pct">+' + bnum(v.totalVariancePercent) + '%</div>' +
        '</a>';
    }).join('');
    stack.style.display = '';
  }

  function loadCostWarnings() {
    window.DashboardUI.authFetch('/api/v1/batches/variance-warnings')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(renderCostWarnings)
      // A failed warning lookup must not blank the dashboard -- the rest of
      // the page is still useful, so this stays silent.
      .catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    var session = window.DashboardUI && window.DashboardUI.getSession();
    if (!session) return;

    loadCostWarnings();

    window.DashboardUI.authFetch('/api/v1/users/me')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load profile');
        return response.json();
      })
      .then(function (profile) {
        setWelcome(profile.fullName || profile.username);
      })
      .catch(function () {
        if (session.user) setWelcome(session.user.username);
      });
  });
})();
