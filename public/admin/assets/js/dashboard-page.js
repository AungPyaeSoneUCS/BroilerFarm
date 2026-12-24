/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Dashboard overview (dashboard.jsp): live stat tiles, a short pending-posts
   preview, and a short pending-feedback preview.

   Both panels are deliberately previews, not lists: the posts feed shows at
   most POSTS_PREVIEW_LIMIT (2) still-pending posts and the feedback panel at
   most FEEDBACK_PREVIEW_LIMIT (3) pending tickets, each with a "View all"
   link carrying the count of what didn't fit. The caps are enforced on the
   server too -- /api/v1/admin/pending-posts and
   /api/v1/admin/feedback-tickets/pending take a ?limit= and return the
   totals alongside -- so the dashboard's 3-second poll fetches a handful of
   rows rather than the entire moderation queue and ticket history.

   The Posts stat tile is gone: it linked to the same page as this panel's
   "View all", so the panel is now the single route to User Posts.

   There is no admin-wide "list every batch" endpoint yet, so no Active
   Batches tile is shown rather than faking a number -- add a lightweight
   admin batch-count endpoint if that's wanted later.

   Monthly revenue chart (loadRevenueChart/renderRevenueChart): Jan-Dec of an
   admin-picked year's APPROVED payment-transaction amounts (premium /
   posting-extension fees -- the platform's own income, not marketplace order
   totals, which are farmer-to-buyer money this app never touches). Fetches
   the exact same /api/v1/admin/payment-transactions list
   loadPendingPaymentCount() above already fetches, ONCE, and keeps it in
   revenueTransactions -- the year <select> just re-slices that same array
   client-side rather than re-fetching, and there is no new aggregation
   endpoint at all: the dataset is small enough that summing client-side
   costs nothing, and it keeps this one page from needing a second source of
   truth for what "revenue" means. The initial load (and its chart draw) runs
   once, not on the 3s poll below: unlike a stat tile, redrawing a Chart.js
   instance is not free, and an admin approving a payment mid-session does
   not need to see the bar move within 3 seconds the way a pending-count
   badge does. Switching the year select re-renders instantly against the
   cached array, no network round trip.
   ========================================================================== */

(function () {

  var POSTS_PREVIEW_LIMIT = 2;
  var FEEDBACK_PREVIEW_LIMIT = 3;
  var revenueChart = null;
  var revenueTransactions = null;

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  function initials(text) {
    return text ? text.trim().slice(0, 2).toUpperCase() : '?';
  }

  function num(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // ယနေ့ / မနေ့က, then DD/MM/YYYY -- see shared/assets/js/post-date.js. Blank,
  // not '-', for a missing date: this fills a bare slot under the poster's
  // name, where a lone dash reads as content.
  function timeAgo(iso) {
    return window.PostDate.format(iso, '');
  }

  function setStat(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  // Appends "(+N)" to a panel's View-all link when the panel is hiding N
  // items, so the cap never looks like "that's all there is".
  function setViewAllOverflow(linkId, hiddenCount) {
    var link = document.getElementById(linkId);
    if (!link) return;
    var label = link.querySelector('span');
    if (!label) return;
    label.textContent = hiddenCount > 0
      ? 'အားလုံးကြည့်ရန် (+' + num(hiddenCount) + ')'
      : 'အားလုံးကြည့်ရန်';
  }

  function loadUserCount() {
    window.AdminUI.authFetch('/api/v1/admin/users?size=1')
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (page) {
        setStat('statTotalUsers', page ? num(page.totalElements) : '—');
      })
      .catch(function () { setStat('statTotalUsers', '—'); });
  }

  function loadPendingPaymentCount() {
    window.AdminUI.authFetch('/api/v1/admin/payment-transactions')
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (transactions) {
        var pending = transactions.filter(function (t) { return t.status === 'PENDING'; }).length;
        setStat('statPendingPayments', num(pending));
      })
      .catch(function () { setStat('statPendingPayments', '—'); });
  }

  function loadLocationsCount() {
    window.AdminUI.authFetch('/api/v1/admin/locations')
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (locations) {
        setStat('statLocationsCount', num((locations || []).length));
      })
      .catch(function () { setStat('statLocationsCount', '—'); });
  }

  function cssVar(name, fallback) {
    var value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return value && value.trim() ? value.trim() : fallback;
  }

  // Every calendar year that has at least one APPROVED payment, plus the
  // current year even if it has none yet (so a brand-new install still has
  // something selectable), newest first.
  function collectRevenueYears(transactions) {
    var years = {};
    years[new Date().getFullYear()] = true;
    transactions.forEach(function (t) {
      if (t.status === 'APPROVED' && t.transactionTimestamp) {
        years[new Date(t.transactionTimestamp).getFullYear()] = true;
      }
    });
    return Object.keys(years).map(Number).sort(function (a, b) { return b - a; });
  }

  // Populated once, when the transaction list first loads -- re-fetching on
  // every year switch would be pointless, since the list already covers
  // every year and switching is just a client-side re-slice.
  function populateRevenueYearSelect(years) {
    var select = document.getElementById('dashboardRevenueYearSelect');
    if (!select) return;
    var current = new Date().getFullYear();
    select.innerHTML = years.map(function (y) {
      return '<option value="' + y + '">' + num(y) + '</option>';
    }).join('');
    select.value = String(current);
  }

  function loadRevenueChart() {
    var canvas = document.getElementById('dashboardRevenueChart');
    if (!canvas || !window.Chart) return;

    window.AdminUI.authFetch('/api/v1/admin/payment-transactions')
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (transactions) {
        revenueTransactions = transactions || [];
        populateRevenueYearSelect(collectRevenueYears(revenueTransactions));
        var select = document.getElementById('dashboardRevenueYearSelect');
        renderRevenueChart(select ? Number(select.value) : new Date().getFullYear());
      })
      .catch(function () {
        revenueTransactions = [];
        renderRevenueChart(new Date().getFullYear());
      });
  }

  // Jan-Dec of `year` -- all 12 months always shown, so a quiet month reads
  // as "nothing collected" rather than silently vanishing from the chart.
  function renderRevenueChart(year) {
    var canvas = document.getElementById('dashboardRevenueChart');
    var empty = document.getElementById('dashboardRevenueEmpty');
    if (!canvas || !window.Chart) return;

    var totalsByMonth = {};
    (revenueTransactions || []).forEach(function (t) {
      if (t.status !== 'APPROVED' || !t.transactionTimestamp) return;
      var d = new Date(t.transactionTimestamp);
      if (d.getFullYear() !== year) return;
      var m = d.getMonth() + 1;
      totalsByMonth[m] = (totalsByMonth[m] || 0) + Number(t.amount || 0);
    });

    var labels = [];
    var data = [];
    for (var m = 1; m <= 12; m++) {
      labels.push(num(m));
      data.push(totalsByMonth[m] || 0);
    }
    var hasAny = data.some(function (v) { return v > 0; });

    if (empty) empty.style.display = hasAny ? 'none' : '';
    canvas.style.display = hasAny ? '' : 'none';

    if (revenueChart) {
      revenueChart.destroy();
      revenueChart = null;
    }
    if (!hasAny) return;

    var gold = cssVar('--gold-500', '#d4a017');
    var ink = cssVar('--ink', '#1c2b26');
    var line = cssVar('--line', '#e4dcc8');
    var white = cssVar('--white', '#ffffff');

    revenueChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'ဝင်ငွေ (ကျပ်)',
          data: data,
          backgroundColor: gold,
          borderRadius: 4,
          maxBarThickness: 40
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { ticks: { color: ink }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: {
              color: ink,
              callback: function (value) { return num(Number(value).toLocaleString('en-US')); }
            },
            grid: { color: line }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: white, titleColor: ink, bodyColor: ink,
            borderColor: line, borderWidth: 1, padding: 10,
            callbacks: {
              label: function (ctx) {
                return num(Number(ctx.parsed.y).toLocaleString('en-US')) + ' ကျပ်';
              }
            }
          }
        }
      }
    });
  }

  function loadPostsFeed() {
    window.AdminUI.authFetch('/api/v1/admin/pending-posts?limit=' + POSTS_PREVIEW_LIMIT)
      .then(function (r) {
        if (!r.ok) throw new Error('Failed to load pending posts');
        return r.json();
      })
      .then(function (feed) {
        // Each list already arrives newest-first and capped at the limit;
        // merging them needs one more sort + slice to keep the newest overall.
        var salesPosts = (feed.salesPosts || []).map(function (p) {
          return Object.assign({ postType: 'sale' }, p);
        });
        var buyRequests = (feed.buyRequests || []).map(function (p) {
          return Object.assign({ postType: 'request' }, p);
        });
        var newest = salesPosts.concat(buyRequests)
          .sort(function (a, b) { return new Date(b.createdDate) - new Date(a.createdDate); })
          .slice(0, POSTS_PREVIEW_LIMIT);

        renderPostsFeed(newest);
        setViewAllOverflow('dashboardPostsViewAll', (feed.totalPending || 0) - newest.length);
      })
      .catch(function () {
        var feed = document.getElementById('dashboardPostsFeed');
        if (feed) {
          feed.innerHTML = '<p class="text-center" style="padding:30px;color:var(--muted);">မကြာသေးမီက ပို့စ်များ ရယူ၍မရပါ။</p>';
        }
      });
  }

  function renderPostsFeed(items) {
    var feed = document.getElementById('dashboardPostsFeed');
    if (!feed) return;

    if (!items.length) {
      feed.innerHTML = '<p class="text-center" style="padding:30px;color:var(--muted);">စိစစ်ရန် စောင့်ဆိုင်းနေသော ပို့စ် မရှိသေးပါ။</p>';
      return;
    }

    feed.innerHTML = items.map(function (p) {
      var typeBadge = p.postType === 'sale'
        ? '<span class="post-type-badge sale">ရောင်းရန်ပို့စ်</span>'
        : '<span class="post-type-badge request">အဝယ်ပိုစ့်</span>';
      var meta = p.postType === 'sale'
        ? (p.price != null ? '<span class="post-chip"><i class="bi bi-tag-fill"></i> ' + escapeHtml(num(p.price)) + '</span>' : '')
        : '<span class="post-chip"><i class="bi bi-boxes"></i> အရေအတွက်: ' + escapeHtml(num(p.quantity)) + '</span>';
      var flags = '';
      if (p.creatorIsBanned) {
        flags += ' <span class="badge badge-danger-soft">ပိတ်ပင်</span>';
      } else if (p.creatorIsFlaggedForReview) {
        flags += ' <span class="badge badge-gold">အမှတ်အသား</span>';
      }

      return (
        '<div class="post-card">' +
        '<div class="post-card-head">' +
        // Was initials-only: this preview never rendered the author's photo at
        // all, so the same pending post showed a picture on Admin > Posts and
        // a grey monogram on the dashboard. Now that the admin DTOs carry
        // creatorProfileImageUrl it can draw the real thing, with
        // window.Avatar's fallback covering a missing file -- and, when there
        // is no photo at all, a role-appropriate default: a sale post's
        // creator is always a farmer, everything else a buyer.
        '<div class="post-avatar" style="overflow:hidden;">'
        + window.Avatar.html(p.creatorProfileImageUrl, p.creatorUsername,
              p.postType === 'sale' ? 'FARMER' : 'GUEST') + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(p.creatorUsername) + flags + '</div><div class="time">' + timeAgo(p.createdDate) + '</div></div>' +
        typeBadge + ' <span class="badge badge-gold">ဆိုင်းငံ့ထား</span>' +
        '</div>' +
        '<div class="post-meta">' + meta + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function loadFeedbackPanel() {
    window.AdminUI.authFetch('/api/v1/admin/feedback-tickets/pending?limit=' + FEEDBACK_PREVIEW_LIMIT)
      .then(function (r) {
        if (!r.ok) throw new Error('Failed to load pending feedback');
        return r.json();
      })
      .then(function (feed) {
        var items = feed.items || [];
        renderFeedbackPanel(items);
        setViewAllOverflow('dashboardFeedbackViewAll', (feed.totalPending || 0) - items.length);
      })
      .catch(function () {
        var panel = document.getElementById('dashboardFeedbackPanel');
        if (panel) {
          panel.innerHTML = '<p class="text-center" style="padding:20px;color:var(--muted);">ရယူ၍မရပါ။</p>';
        }
      });
  }

  function renderFeedbackPanel(tickets) {
    var panel = document.getElementById('dashboardFeedbackPanel');
    if (!panel) return;

    if (!tickets.length) {
      panel.innerHTML = '<p class="text-center" style="padding:20px;color:var(--muted);">စောင့်ဆိုင်းနေသော အကြံပြုချက် မရှိသေးပါ။</p>';
      return;
    }

    panel.innerHTML = tickets.map(function (t) {
      return '<div class="d-flex align-items-start gap-3 pb-3" style="border-bottom:1px dashed var(--line);">' +
        '<span class="badge badge-gold"><i class="bi bi-life-preserver"></i></span>' +
        '<div class="flex-grow-1">' +
        '<div style="font-weight:700;font-size:13.5px;">' + escapeHtml(t.submittedByFullName) + '</div>' +
        '<p class="mb-1" style="font-size:12.5px;color:var(--muted);">&quot;' + escapeHtml(t.content) + '&quot;</p>' +
        '<span class="badge badge-muted">စောင့်ဆိုင်းဆဲ</span>' +
        '</div></div>';
    }).join('');
  }

  function refreshDashboard() {
    loadUserCount();
    loadPendingPaymentCount();
    loadLocationsCount();
    loadPostsFeed();
    loadFeedbackPanel();
  }

  document.addEventListener('DOMContentLoaded', function () {
    refreshDashboard();
    // Drawn once, not on the 3s poll below -- see this file's header comment.
    loadRevenueChart();
    var revenueYearSelect = document.getElementById('dashboardRevenueYearSelect');
    if (revenueYearSelect) {
      revenueYearSelect.addEventListener('change', function () {
        renderRevenueChart(Number(this.value));
      });
    }

    // Live refresh -- re-fetch every 3s so new posts/payments/tickets show
    // up without a manual page reload. Skips the tick while the tab isn't
    // visible to avoid pointless background requests.
    setInterval(function () {
      if (document.hidden) return;
      refreshDashboard();
    }, 3000);
  });
})();
