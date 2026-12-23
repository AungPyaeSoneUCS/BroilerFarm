/**guest page */
/* ==========================================================================
   Broiler Farming System — User Dashboard
   Feedback (feedback.jsp) — submit a ticket and list your own past tickets
   against /api/v1/feedback-tickets.
   ========================================================================== */

(function () {
  var tickets = [];
  var lastTicketsJson = null;

  var STATUS_LABELS = {
    PENDING: { my: 'စောင့်ဆိုင်းဆဲ', en: 'Pending' },
    IN_PROGRESS: { my: 'လုပ်ဆောင်နေဆဲ', en: 'In Progress' },
    RESOLVED: { my: 'အကြောင်းပြန်ပြီး', en: 'Resolved' },
    CLOSED: { my: 'ပိတ်ပြီး', en: 'Closed' }
  };

  var STATUS_BADGE_CLASS = {
    PENDING: 'badge-gold',
    IN_PROGRESS: 'badge-gold',
    RESOLVED: 'badge-emerald',
    CLOSED: 'badge-muted'
  };

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }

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
    var label = STATUS_LABELS[status] || { my: status, en: status };
    var cls = STATUS_BADGE_CLASS[status] || 'badge-muted';
    return '<span class="badge ' + cls + '">' + escapeHtml(lang() === 'en' ? label.en : label.my) + '</span>';
  }

  function render() {
    var container = document.getElementById('myFeedbackTickets');

    if (tickets.length === 0) {
      container.innerHTML = '<div class="card empty-state">' +
        '<i class="bi bi-chat-square-text"></i>' +
        '<p>' + (lang() === 'en' ? 'You have not submitted any feedback yet.' : 'သင် မည်သည့်အကြံပြုချက်မျှ မတင်ပြရသေးပါ။') + '</p>' +
        '</div>';
      return;
    }

    container.innerHTML = tickets.map(function (t) {
      return '<div class="card" style="padding:16px;margin-bottom:10px;">' +
        '<div class="d-flex justify-content-between align-items-start gap-2">' +
        '<p style="margin:0;color:#3d473f;font-size:13.5px;flex:1;">' + escapeHtml(t.content) + '</p>' +
        statusBadge(t.status) +
        '</div>' +
        '<div style="font-size:12px;color:var(--muted);margin-top:8px;">' +
        (lang() === 'en' ? 'Submitted: ' : 'တင်ပြသည့်ရက်စွဲ - ') + formatDate(t.createdDate) +
        (t.resolvedDate ? (' &middot; ' + (lang() === 'en' ? 'Resolved: ' : 'ဖြေရှင်းသည့်ရက်စွဲ - ') + formatDate(t.resolvedDate)) : '') +
        '</div>' +
        '</div>';
    }).join('');
  }

  function loadTickets() {
    window.GuestUI.authFetch('/api/v1/feedback-tickets')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastTicketsJson) return; // nothing changed -- skip re-render
        lastTicketsJson = json;
        tickets = data.slice().sort(function (a, b) { return b.id - a.id; });
        render();
      })
      .catch(function () {
        window.GuestUI.toast('တင်ပြချက်များ တင်ရန် မအောင်မြင်ပါ။', 'Failed to load your tickets.', 'bi-exclamation-triangle-fill');
      });
  }

  function submitFeedback() {
    var contentInput = document.getElementById('feedbackContentInput');
    var content = contentInput.value.trim();
    if (!content) {
      window.GuestUI.toast('အကြောင်းအရာ ဖြည့်စွက်ပါ။', 'Content is required.', 'bi-exclamation-triangle-fill');
      return;
    }

    var submitBtn = document.getElementById('submitFeedbackBtn');
    submitBtn.disabled = true;

    window.GuestUI.authFetch('/api/v1/feedback-tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('submit failed');
        contentInput.value = '';
        loadTickets();
        window.GuestUI.toast('အကြံပြုချက် တင်ပြပြီးပါပြီ။', 'Feedback submitted.');
      })
      .catch(function () {
        window.GuestUI.toast('အကြံပြုချက် တင်ပြ၍ မရပါ။', 'Could not submit feedback.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadTickets();
    document.getElementById('submitFeedbackBtn').addEventListener('click', submitFeedback);
    document.addEventListener('dashboardlangchange', render);

    // Live refresh -- re-fetch every 3s so admin status updates on your
    // tickets show up without a manual page reload. Skips the tick while
    // the tab isn't visible, and only re-renders if the data changed.
    setInterval(function () {
      if (document.hidden) return;
      loadTickets();
    }, 3000);
  });
})();