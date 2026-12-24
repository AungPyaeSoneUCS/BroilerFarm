/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Profile
   Warnings & appeals section (fragments/warning-section.jspf)

   Kept separate from profile-page.js, same reasoning as license-section.js:
   that file already owns the profile form and payment-methods CRUD, and
   this feature shares no state with either. Guards on its own root element
   (#warningsList), so it no-ops on any page that doesn't include the
   fragment.

   This is the page-embedded counterpart to shared/assets/js/warning-banner.js
   (the global banner+modal shown on every farmer/guest page). They
   deliberately duplicate a small amount of rendering logic rather than
   share it: the banner is a transient, dismiss-on-view alert meant to catch
   a farmer's attention wherever they are, while this is the permanent,
   always-visible record on the one page a farmer would come looking for it
   -- notification-bell.js links ADMIN_WARNING_ISSUED / USER_APPEAL_RESOLVED
   notifications here (#warningsSection), not to the banner.
   ========================================================================== */
(function () {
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
    return isNaN(d.getTime()) ? '-' : d.toLocaleString();
  }

  var STATUS_LABEL = { PENDING: 'အယူခံ စောင့်ဆိုင်းဆဲ', ACCEPTED: 'အယူခံ လက်ခံပြီး', REJECTED: 'အယူခံ ငြင်းပယ်ပြီး' };
  var STATUS_BADGE_CLASS = { PENDING: 'badge-gold', ACCEPTED: 'badge-emerald', REJECTED: 'badge-danger-soft' };

  function appealSectionHtml(w) {
    if (!w.appeal) {
      return (
        '<textarea class="form-control mb-2" rows="2" placeholder="အယူခံ စာသား..." data-appeal-input="' + w.id + '"></textarea>' +
        '<button type="button" class="btn btn-gold btn-sm" data-submit-appeal="' + w.id + '">' +
        '<i class="bi bi-send-fill"></i> <span>အယူခံ တင်သွင်းမည်</span></button>'
      );
    }
    var appeal = w.appeal;
    var badgeClass = STATUS_BADGE_CLASS[appeal.status] || 'badge-muted';
    return (
      '<div style="font-size:12.5px;">' +
      '<span class="badge ' + badgeClass + '">' + (STATUS_LABEL[appeal.status] || escapeHtml(appeal.status)) + '</span>' +
      '<div style="color:var(--muted);margin-top:6px;"><strong>ကျွန်ုပ်၏ အယူခံစာသား:</strong> ' + escapeHtml(appeal.message) + '</div>' +
      (appeal.adminResponse
        ? '<div style="margin-top:4px;"><strong>အက်ဒမင်၏ အကြောင်းပြန်ချက်:</strong> ' + escapeHtml(appeal.adminResponse) + '</div>'
        : '') +
      (appeal.resolvedAt
        ? '<div style="color:var(--muted);margin-top:4px;">ဖြေရှင်းသည့်ရက်: ' + escapeHtml(formatDate(appeal.resolvedAt)) + '</div>'
        : '') +
      '</div>'
    );
  }

  function warningItemHtml(w) {
    return (
      '<div style="padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
      '<div style="font-weight:700;color:#991b1b;">' + escapeHtml(w.reason) + '</div>' +
      '<div style="font-size:11.5px;color:var(--muted);white-space:nowrap;">' + escapeHtml(formatDate(w.createdAt)) + '</div>' +
      '</div>' +
      (w.adminUsername
        ? '<div style="font-size:11.5px;color:var(--muted);margin-bottom:8px;">ထုတ်ပြန်သူ: ' + escapeHtml(w.adminUsername) + '</div>'
        : '<div style="margin-bottom:8px;"></div>') +
      appealSectionHtml(w) +
      '</div>'
    );
  }

  function bindAppealForms(container) {
    container.querySelectorAll('button[data-submit-appeal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var warningId = btn.getAttribute('data-submit-appeal');
        var textarea = container.querySelector('textarea[data-appeal-input="' + warningId + '"]');
        submitAppeal(warningId, textarea ? textarea.value.trim() : '');
      });
    });
  }

  function loadWarnings() {
    var list = document.getElementById('warningsList');
    if (!list || !ui()) return;
    ui().authFetch('/api/v1/warnings/my')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (warnings) {
        if (!warnings || !warnings.length) {
          list.innerHTML = '<span style="font-size:12.5px;color:var(--muted);">သတိပေးချက် မရှိပါ။</span>';
          return;
        }
        list.innerHTML = warnings.map(warningItemHtml).join('');
        bindAppealForms(list);
      })
      .catch(function () {
        list.innerHTML = '<span style="font-size:12.5px;color:var(--muted);">သတိပေးချက်များ ရယူ၍မရပါ။</span>';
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

  // Mirrors warning-banner.js's markPendingNotificationsRead -- a farmer who
  // reaches this section by clicking the sidebar/profile link (not the
  // notification dropdown) should still have their unread warning/appeal
  // notifications cleared once they've actually seen this list, so the bell
  // badge doesn't keep counting something they already looked at.
  function markRelatedNotificationsRead() {
    if (!ui()) return;
    ui().authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return !n.isRead && (n.type === 'ADMIN_WARNING_ISSUED' || n.type === 'USER_APPEAL_RESOLVED');
        });
        unread.forEach(function (n) {
          ui().authFetch('/api/v1/notifications/' + n.id + '/read', { method: 'POST', quiet: true }).catch(function () {});
        });
        if (unread.length && window.NotificationBell) window.NotificationBell.refresh();
        if (unread.length && window.SidebarNotifications) window.SidebarNotifications.refreshProfile();
      })
      .catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('warningsList')) return;
    loadWarnings();
    markRelatedNotificationsRead();
  });
})();
