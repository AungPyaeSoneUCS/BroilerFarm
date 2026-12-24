/**shared page */
/* ==========================================================================
   Broiler Farming System — Admin Warning Banner
   Loaded on every farmer/guest page (via fragments/scripts.jspf). Shows a
   dismissible-but-persistent banner when the signed-in user has an unread
   ADMIN_WARNING_ISSUED notification, and lets them view every warning
   they've received and submit an appeal against one, via a small modal built
   on demand -- following the same "inject my own DOM, no per-page JSP edits"
   pattern used throughout the farmer/guest static assets.

   "Dismissed" here means the underlying notification was marked read via
   POST /api/v1/notifications/{id}/read, not a local flag -- so the banner
   stays gone across devices/browsers, the same way an unread count would.
   ========================================================================== */
(function () {
  var MODAL_ID = 'warningBannerModal';
  var pendingNotificationIds = [];

  function ui() {
    return window.DashboardUI;
  }

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  function formatDate(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleDateString();
  }

  // Styled entirely inline -- this script runs on every farmer/guest page,
  // not just dashboard.jsp, so it can't rely on that page's local
  // .cost-alert <style> block being present.
  function injectBanner() {
    if (document.getElementById('warningBanner')) return;
    var main = document.querySelector('main.content');
    if (!main) return;

    var banner = document.createElement('a');
    banner.id = 'warningBanner';
    banner.href = '#';
    banner.style.cssText =
      'display:flex;align-items:flex-start;gap:12px;background:#fef2f2;border:1px solid #fecaca;' +
      'border-left:4px solid #dc2626;border-radius:12px;padding:14px 16px;margin-bottom:16px;' +
      'text-decoration:none;color:inherit;';
    banner.innerHTML =
      '<i class="bi bi-exclamation-triangle-fill" style="color:#dc2626;font-size:22px;line-height:1.1;"></i>' +
      '<div style="flex:1 1 auto;min-width:0;">' +
      '<div style="font-weight:800;color:#991b1b;">အက်ဒမင်ထံမှ သတိပေးချက် ရရှိထားပါသည်</div>' +
      '<div style="font-size:13px;color:#7f1d1d;">အသေးစိတ် ကြည့်ရှုရန်နှင့် တုံ့ပြန်ရန် နှိပ်ပါ</div>' +
      '</div>' +
      '<span style="font-size:12px;color:#991b1b;font-weight:600;white-space:nowrap;">ကြည့်ရှုမည် &rarr;</span>';
    banner.addEventListener('click', function (e) {
      e.preventDefault();
      openModal();
    });
    main.insertBefore(banner, main.firstChild);
  }

  function hideBanner() {
    var banner = document.getElementById('warningBanner');
    if (banner) banner.remove();
  }

  function getModal() {
    var el = document.getElementById(MODAL_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = MODAL_ID;
      el.className = 'modal fade';
      el.tabIndex = -1;
      el.innerHTML =
        '<div class="modal-dialog modal-dialog-centered">' +
        '<div class="modal-content">' +
        '<div class="modal-body p-4">' +
        '<h3 class="h5 mb-3">ရရှိထားသည့် သတိပေးချက်များ</h3>' +
        '<div id="warningBannerModalBody"><span style="color:var(--muted, #7a7a7a);">တင်နေသည်...</span></div>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="btn btn-outline" data-bs-dismiss="modal">ပိတ်မည်</button>' +
        '</div></div></div>';
      document.body.appendChild(el);
    }
    return bootstrap.Modal.getOrCreateInstance(el);
  }

  function statusLabel(status) {
    return { PENDING: 'အယူခံ စောင့်ဆိုင်းဆဲ', ACCEPTED: 'အယူခံ လက်ခံပြီး', REJECTED: 'အယူခံ ငြင်းပယ်ပြီး' }[status] || '';
  }

  function warningItemHtml(w) {
    var appealSection;
    if (!w.appeal) {
      appealSection =
        '<textarea class="form-control mb-2" rows="2" placeholder="အယူခံ စာသား..." data-appeal-input="' + w.id + '"></textarea>' +
        '<button type="button" class="btn btn-gold btn-sm" data-submit-appeal="' + w.id + '">အယူခံ တင်သွင်းမည်</button>';
    } else {
      appealSection =
        '<div style="font-size:12.5px;"><strong>' + statusLabel(w.appeal.status) + '</strong>' +
        '<div style="color:var(--muted, #7a7a7a);margin-top:2px;">' + escapeHtml(w.appeal.message) + '</div>' +
        (w.appeal.adminResponse
          ? '<div style="margin-top:4px;"><strong>အက်ဒမင်၏ အကြောင်းပြန်ချက်:</strong> ' + escapeHtml(w.appeal.adminResponse) + '</div>'
          : '') +
        '</div>';
    }
    return (
      '<div style="padding:10px 12px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;margin-bottom:10px;">' +
      '<div style="font-weight:600;color:#991b1b;">' + escapeHtml(w.reason) + '</div>' +
      '<div style="font-size:12px;color:var(--muted, #7a7a7a);margin-bottom:8px;">' + formatDate(w.createdAt) + '</div>' +
      appealSection +
      '</div>'
    );
  }

  function loadWarnings() {
    var body = document.getElementById('warningBannerModalBody');
    if (!body || !ui()) return;
    ui().authFetch('/api/v1/warnings/my')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (warnings) {
        if (!warnings || !warnings.length) {
          body.innerHTML = '<span style="color:var(--muted, #7a7a7a);">သတိပေးချက် မရှိပါ။</span>';
          return;
        }
        body.innerHTML = warnings.map(warningItemHtml).join('');
        body.querySelectorAll('button[data-submit-appeal]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var warningId = btn.getAttribute('data-submit-appeal');
            var textarea = body.querySelector('textarea[data-appeal-input="' + warningId + '"]');
            submitAppeal(warningId, textarea ? textarea.value.trim() : '');
          });
        });
      })
      .catch(function () {
        body.innerHTML = '<span style="color:var(--muted, #7a7a7a);">သတိပေးချက်များ ရယူ၍မရပါ။</span>';
      });
  }

  function submitAppeal(warningId, message) {
    if (!message) {
      ui().toast('အယူခံ စာသား ဖြည့်ပါ။', 'An appeal message is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    ui().authFetch('/api/v1/warnings/' + warningId + '/appeal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message })
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().catch(function () { return null; }).then(function (b) {
            ui().toast('အယူခံ ပေးပို့၍မရပါ။', (b && b.message) || 'Failed to submit appeal.', 'bi-exclamation-triangle-fill');
          });
        }
        ui().toast('အယူခံ တင်သွင်းလိုက်ပါပြီ', 'Appeal submitted', 'bi-check-circle-fill');
        loadWarnings();
      })
      .catch(function () {
        ui().toast('အယူခံ ပေးပို့၍မရပါ။', 'Failed to submit appeal.', 'bi-exclamation-triangle-fill');
      });
  }

  function markPendingNotificationsRead() {
    if (!ui()) return;
    pendingNotificationIds.forEach(function (id) {
      ui().authFetch('/api/v1/notifications/' + id + '/read', { method: 'POST', quiet: true }).catch(function () {});
    });
    pendingNotificationIds = [];
    hideBanner();
  }

  function openModal() {
    getModal().show();
    loadWarnings();
    markPendingNotificationsRead();
  }

  function checkForWarnings() {
    if (!ui()) return;
    ui().authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return n.type === 'ADMIN_WARNING_ISSUED' && !n.isRead;
        });
        if (!unread.length) return;
        pendingNotificationIds = unread.map(function (n) { return n.id; });
        injectBanner();
      })
      .catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    var session = ui() && ui().getSession();
    if (!session || !session.user) return;
    checkForWarnings();
  });
})();
