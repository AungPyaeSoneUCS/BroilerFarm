/**farmer page */
/* ==========================================================================
   Broiler Farming System — User Dashboard
   Feedback (feedback.jsp) — submit a ticket and list your own past tickets
   against /api/v1/feedback-tickets.
   ========================================================================== */

(function () {
  var tickets = [];
  var lastTicketsJson = null;

  var STATUS_LABELS = {
    PENDING: { my: 'ဆိုင်းငံ့ထား' },
    IN_PROGRESS: { my: 'လုပ်ဆောင်နေဆဲ' },
    ACCEPTED: { my: 'လက်ခံပြီး' },
    RESOLVED: { my: 'အကြောင်းပြန်ပြီး' },
    REJECTED: { my: 'ငြင်းပယ်ထားသည်' },
    CLOSED: { my: 'ပိတ်ပြီး' }
  };

  var STATUS_BADGE_CLASS = {
    PENDING: 'badge-gold',
    IN_PROGRESS: 'badge-gold',
    ACCEPTED: 'badge-emerald',
    RESOLVED: 'badge-emerald',
    REJECTED: 'badge-danger-soft',
    CLOSED: 'badge-muted'
  };

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function formatDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
  }

  function statusBadge(status) {
    var label = STATUS_LABELS[status] || { my: status };
    var cls = STATUS_BADGE_CLASS[status] || 'badge-muted';
    return '<span class="badge ' + cls + '">' + escapeHtml(label.my) + '</span>';
  }

  function render() {
    var container = document.getElementById('myFeedbackTickets');

    if (tickets.length === 0) {
      container.innerHTML = '<div class="card empty-state">' +
        '<i class="bi bi-chat-square-text"></i>' +
        '<p>သင် မည်သည့်အကြံပြုချက်မျှ မတင်ပြရသေးပါ။</p>' +
        '</div>';
      return;
    }

    container.innerHTML = tickets.map(function (t) {
      // Reject Reason / Reply Message ကို "အကြောင်းအရာ" အဖြစ် ထုတ်ပြရန်
      var replyHtml = '';
      if (t.rejectReason) {
        replyHtml = '<div style="margin-top:10px;padding:10px 14px;background-color:#f0f7ff;border-left:3px solid #0d6efd;border-radius:4px;font-size:13px;color:#1e3a8a;">' +
          '<strong>အကြောင်းအရာ:</strong> ' + escapeHtml(t.rejectReason) +
          '</div>';
      }

      return '<div class="card" style="padding:16px;margin-bottom:10px;">' +
        '<div class="d-flex justify-content-between align-items-start gap-2">' +
        '<p style="margin:0;color:#3d473f;font-size:13.5px;flex:1;">' + escapeHtml(t.content) + '</p>' +
        statusBadge(t.status) +
        '</div>' +
        replyHtml +
        '<div style="font-size:12px;color:var(--muted);margin-top:8px;">' +
        'တင်ပြသည့်ရက်: ' + formatDate(t.createdDate) +
        (t.resolvedDate ? (' &middot; အကြောင်းပြန်သည့်နေ့: ' + formatDate(t.resolvedDate)) : '') +
        '</div>' +
        '</div>';
    }).join('');
  }

  function loadTickets() {
    window.DashboardUI.authFetch('/api/v1/feedback-tickets')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastTicketsJson) return; // nothing changed -- skip re-render
        lastTicketsJson = json;
        tickets = data;
        render();
      })
      .catch(function () {
        window.DashboardUI.toast('တင်ပြချက်များ တင်ရန် မအောင်မြင်ပါ။', 'တင်ပြချက်များ တင်ရန် မအောင်မြင်ပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function submitFeedback() {
    var contentInput = document.getElementById('feedbackContentInput');
    var content = contentInput.value.trim();
    if (!content) {
      window.DashboardUI.toast('အကြောင်းအရာ ဖြည့်စွက်ပါ။', 'အကြောင်းအရာ ဖြည့်စွက်ပါ။', 'bi-exclamation-triangle-fill');
      return;
    }

    var submitBtn = document.getElementById('submitFeedbackBtn');
    submitBtn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/feedback-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('submit failed');
        contentInput.value = '';
        loadTickets();
        window.DashboardUI.toast('အကြံပြုချက် တင်ပြပြီးပါပြီ။', 'အကြံပြုချက် တင်ပြပြီးပါပြီ။');
      })
      .catch(function () {
        window.DashboardUI.toast('အကြံပြုချက် တင်ပြ၍ မရပါ။', 'အကြံပြုချက် တင်ပြ၍ မရပါ။', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  }

  // Mirrors warning-section.js's markRelatedNotificationsRead -- a farmer
  // who opens this page should have their unread FEEDBACK_TICKET_RESOLVED
  // notifications cleared, so the sidebar's #feedbackNavBell doesn't keep
  // lighting up a reply they've already had the chance to see.
  function markRelatedNotificationsRead() {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return !n.isRead && n.type === 'FEEDBACK_TICKET_RESOLVED';
        });
        unread.forEach(function (n) {
          window.DashboardUI.authFetch('/api/v1/notifications/' + n.id + '/read', { method: 'POST', quiet: true }).catch(function () {});
        });
        if (unread.length && window.SidebarNotifications) window.SidebarNotifications.refreshFeedback();
      })
      .catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadTickets();
    markRelatedNotificationsRead();
    document.getElementById('submitFeedbackBtn').addEventListener('click', submitFeedback);
    document.addEventListener('dashboardlangchange', render);

    setInterval(function () {
      if (document.hidden) return;
      loadTickets();
    }, 3000);
  });
})();