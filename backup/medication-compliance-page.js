/**admin page */
/* medication-compliance-page.js
   Admin-facing, read-only "missed task" / compliance monitoring dashboard.
   Backed by AdminMedicationTaskController (/api/v1/admin/medication-tasks).
   Follows the same window.AdminUI.{authFetch,toast} pattern already used by
   every other admin/assets/js/*-page.js file. */
(function () {
  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function statusBadge(status) {
    if (status === 'COMPLETED') return '<span class="badge badge-emerald"><i class="bi bi-check-circle-fill"></i> ပြီးစီး</span>';
    if (status === 'OVERDUE') return '<span class="badge badge-danger-soft"><i class="bi bi-exclamation-triangle-fill"></i> လွန်ကျော်</span>';
    return '<span class="badge badge-gold"><i class="bi bi-clock-fill"></i> ဆေးပေးရန်ရှိသည်</span>';
  }

  function complianceBadge(rate) {
    var cls = rate >= 90 ? 'badge-emerald' : (rate >= 70 ? 'badge-gold' : 'badge-danger-soft');
    return '<span class="badge ' + cls + '">' + rate.toFixed(1) + '%</span>';
  }

  function currentFilters() {
    return {
      from: document.getElementById('complianceFromInput').value || '',
      to: document.getElementById('complianceToInput').value || '',
      status: document.getElementById('complianceStatusFilter').value || ''
    };
  }

  function buildQuery(filters, includeStatus) {
    var params = [];
    if (filters.from) params.push('from=' + encodeURIComponent(filters.from));
    if (filters.to) params.push('to=' + encodeURIComponent(filters.to));
    if (includeStatus && filters.status) params.push('status=' + encodeURIComponent(filters.status));
    return params.length ? ('?' + params.join('&')) : '';
  }

  function loadSummary(filters) {
    var body = document.getElementById('complianceSummaryTableBody');
    window.AdminUI.authFetch('/api/v1/admin/medication-tasks/compliance-summary' + buildQuery(filters, false))
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        if (!rows || rows.length === 0) {
          body.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">ဒေတာ မရှိပါ။</td></tr>';
          return;
        }
        body.innerHTML = rows.map(function (r) {
          return '<tr>' +
            '<td>' + escapeHtml(r.batchName || ('#' + r.batchId)) + '</td>' +
            '<td>' + escapeHtml(r.farmerFullName || '') + '</td>' +
            '<td class="text-end">' + r.completedCount + '</td>' +
            '<td class="text-end">' + r.overdueCount + '</td>' +
            '<td class="text-end">' + r.dueCount + '</td>' +
            '<td class="text-end">' + complianceBadge(r.complianceRatePercent) + '</td>' +
            '</tr>';
        }).join('');
      })
      .catch(function () {
        window.AdminUI.toast('လိုက်နာမှု အကျဉ်းချုပ် ရယူ၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  function loadDetail(filters) {
    var body = document.getElementById('complianceDetailTableBody');
    window.AdminUI.authFetch('/api/v1/admin/medication-tasks' + buildQuery(filters, true))
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        if (!rows || rows.length === 0) {
          body.innerHTML = '<tr><td colspan="5" class="text-center" style="padding:30px;color:var(--muted);">ဒေတာ မရှိပါ။</td></tr>';
          return;
        }
        body.innerHTML = rows.map(function (r) {
          var t = r.task;
          return '<tr>' +
            '<td>' + escapeHtml(t.taskDate) + '</td>' +
            '<td>' + escapeHtml(t.batchName || ('#' + t.batchId)) + '</td>' +
            '<td>' + escapeHtml(r.farmerFullName || '') + '</td>' +
            '<td>' + escapeHtml(t.medicineName) + '</td>' +
            '<td class="text-center">' + statusBadge(t.status) + '</td>' +
            '</tr>';
        }).join('');
      })
      .catch(function () {
        window.AdminUI.toast('ဆေးဝါးအလုပ်စာရင်း ရယူ၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  function reload() {
    var filters = currentFilters();
    loadSummary(filters);
    loadDetail(filters);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('applyComplianceFilterBtn').addEventListener('click', reload);
    reload();
  });
})();
