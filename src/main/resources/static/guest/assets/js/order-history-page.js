/**guest page */
/* ==========================================================================
   Broiler Farming System — Buyer: ပိုစ့်နှင့်အော်ဒါများ (Posts & Orders)

   "အော်ဒါများ" tab: every order this buyer has placed, newest first, with
   the seller's answer. Rows whose answer the buyer hasn't read yet are
   highlighted; opening the page marks them read, which is HALF of what
   clears the sidebar badge (fragments/sidebar.jspf #orderHistoryNavBadge) --
   see markSeen() below.

   "ပိုစ့်များ" tab: owned by fragments/buy-posts-section.jspf +
   guest/assets/js/buy-posts-section.js. This file only owns that tab's OWN
   badge (#postsTabBadge, on the tab button) and the OTHER half of the
   sidebar bell -- see pollPostsBadge()/markPostsSeen() below.

   An approved order can be printed as a PDF voucher -- see the @media print
   block in order-history.jsp for why that goes through the browser rather
   than the server-side renderer.
   ========================================================================== */

(function () {
  var POLL_MS = 20000;
  // Kept identical to sidebar-notifications.js's POSTS_NOTIFICATION_TYPES --
  // whatever lights that sidebar bell for a "ပိုစ့်များ" event must be exactly
  // what this tab's own badge watches and what markPostsSeen() clears, or the
  // two would drift out of sync (sidebar lit, tab badge dark, or vice versa).
  var POSTS_NOTIFICATION_TYPES = ['BUY_REQUEST_OFFER_RECEIVED', 'BUY_REQUEST_APPROVED', 'BUY_REQUEST_REJECTED'];

  var orders = [];
  var statusFilter = '';
  var lastOrdersJson = null;
  // Snapshot of which rows were unread when the page loaded. markSeen() clears
  // the flag server-side immediately, so without this the highlight would
  // vanish on the very next poll -- before the buyer has had a chance to look.
  var unreadAtLoad = null;
  var slipModal = null;
  // The detail modal and the id it is currently showing. Held as an id rather
  // than the order object so the 20s poll can refresh the underlying data
  // without the footer buttons printing a stale copy.
  var detailModal = null;
  var detailOrderId = null;

  // ---- helpers -----------------------------------------------------------

  function on(id, event, handler) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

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
    if (value == null) return '-';
    var n = Number(value);
    if (isNaN(n)) return '-';
    return bnum(n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  function bdatetime(value) {
    if (!value) return '-';
    var d = new Date(value);
    if (isNaN(d.getTime())) return '-';
    var s = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0') + ' ' +
      String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0');
    return bnum(s);
  }

  function weightUnitLabel(unit) { return unit === 'KG' ? 'ကီလို' : 'ပိဿာ'; }

  // ---- tabs ---------------------------------------------------------------
  // Orders / Posts, same .filter-tabs "data-tab"/"data-pane" wiring as
  // guest/assets/js/marketplace-page.js's switchTab(). The posts pane's own
  // content (fragments/buy-posts-section.jspf + buy-posts-section.js) loads
  // itself independently on DOMContentLoaded, so switching tabs here only
  // needs to toggle visibility -- plus clearing that tab's own badge the
  // moment the buyer actually opens it.
  function switchTab(tab) {
    document.querySelectorAll('#orderHistoryTabs button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.order-history-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
    if (tab === 'posts') markPostsSeen();
  }

  // ---- posts tab badge ----------------------------------------------------
  // New offer / post approved / post rejected -- see this file's own header
  // comment and sidebar-notifications.js's matching poll(). Bell-glyph style
  // (a dot, no count) throughout this app's guest side -- see
  // fragments/sidebar.jspf's #orderHistoryNavBadge for the same convention.

  function postsTypesQueryString() {
    return POSTS_NOTIFICATION_TYPES.map(function (t) { return 'types=' + t; }).join('&');
  }

  function pollPostsBadge() {
    var badge = document.getElementById('postsTabBadge');
    if (!badge || !window.GuestUI || !window.GuestUI.authFetch) return;
    window.GuestUI.authFetch('/api/v1/notifications/unread-count-by-type?' + postsTypesQueryString(), { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { count: 0 }; })
      .then(function (data) { badge.style.display = (data && data.count) ? '' : 'none'; })
      .catch(function () { /* badge just stays until the next poll */ });
  }

  function markPostsSeen() {
    if (!window.GuestUI || !window.GuestUI.authFetch) return;
    window.GuestUI.authFetch('/api/v1/notifications/mark-read-by-type', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(POSTS_NOTIFICATION_TYPES)
    })
      .then(function () {
        var badge = document.getElementById('postsTabBadge');
        if (badge) badge.style.display = 'none';
        if (window.SidebarNotifications) window.SidebarNotifications.refresh();
      })
      .catch(function () { /* the badge just stays until the next open */ });
  }

  // PENDING falls through to the default: the buyer has transferred and
  // uploaded their slip, and it now sits waiting for the seller to manually
  // verify it against their own bank statement before accepting -- "Pending
  // Verification", not just a generic queue wait.
  function statusLabel(status) {
    if (status === 'ACCEPTED') return 'လက်ခံပြီး';
    if (status === 'REJECTED') return 'ငြင်းပယ်ပြီး';
    return 'စိစစ်ရန် စောင့်ဆိုင်းဆဲ';
  }

  function findOrder(id) {
    for (var i = 0; i < orders.length; i++) {
      if (orders[i].id === id) return orders[i];
    }
    return null;
  }

  function isUnread(order) {
    // Answered, and either still flagged unread server-side or flagged when
    // this page first loaded (see unreadAtLoad above).
    if (order.status === 'PENDING') return false;
    if (order.responseSeenByBuyer === false) return true;
    return !!(unreadAtLoad && unreadAtLoad[order.id]);
  }

  // ---- rendering ---------------------------------------------------------

  function renderTable() {
    var body = document.getElementById('orderHistoryBody');
    if (!body) return;

    var shown = statusFilter
      ? orders.filter(function (o) { return o.status === statusFilter; })
      : orders;

    if (shown.length === 0) {
      body.innerHTML = '<tr><td colspan="10" class="text-center" style="padding:36px;color:var(--muted);">' +
        '<div><i class="bi bi-receipt" style="font-size:28px;"></i></div>' +
        '<p class="mb-0 mt-2">အော်ဒါ မှတ်တမ်း မရှိသေးပါ။</p></td></tr>';
      return;
    }

    body.innerHTML = shown.map(function (o) {
      var unread = isUnread(o);
      var rowClass = unread
        ? 'unread ' + (o.status === 'ACCEPTED' ? 'accepted' : o.status === 'REJECTED' ? 'rejected' : '')
        : '';

      // ---- action cell -------------------------------------------------
      // One button, matching my-sales-orders' detailButton() helper exactly:
      // btn btn-sm btn-ghost with a bi-eye icon and the same label. The slip
      // and PDF/print controls that used to sit here now live INSIDE the
      // detail modal, which is what makes this table readable -- it scrolls
      // horizontally on a phone, and every control in the last column pushed
      // the figures further out of view.
      var detailBtn = '<button type="button" class="btn btn-sm btn-ghost order-detail-btn" data-id="' +
        o.id + '"><i class="bi bi-eye"></i> <span>အသေးစိတ်ကြည့်ရန်</span></button>';

      var reason = o.status === 'REJECTED' && o.rejectionReason
        ? '<div style="font-size:11px;color:#991b1b;white-space:normal;">' +
          escapeHtml(o.rejectionReason) + '</div>'
        : '';

      return '<tr class="' + rowClass + '">' +
        '<td>' + bdatetime(o.orderedAt) + '</td>' +
        '<td class="wrap">' + escapeHtml(o.salesPostTitle || '-') +
        (unread ? '<span class="unread-pill">အသစ်</span>' : '') + '</td>' +
        '<td>' + escapeHtml(o.sellerUsername || '-') +
        (o.sellerPhone ? '<div style="font-size:11px;color:var(--muted);">' + bnum(o.sellerPhone) + '</div>' : '') +
        '</td>' +
        '<td>' + bnum(o.quantity) + ' ကောင်</td>' +
        '<td>' + (o.averageWeight != null
          ? bnum(o.averageWeight) + ' ' + weightUnitLabel(o.weightUnit) : '-') + '</td>' +
        '<td>' + money(o.unitPrice) + '</td>' +
        '<td><strong>' + money(o.totalAmount) + '</strong></td>' +
        '<td>' + bnum(o.transactionLast6) + '</td>' +
        '<td><span class="order-status ' + escapeHtml(o.status) + '">' + statusLabel(o.status) + '</span>' +
        reason + '</td>' +
        '<td class="text-end">' + detailBtn + '</td>' +
        '</tr>';
    }).join('');
  }

  // ---- detail modal ------------------------------------------------------

  function setDetailText(id, text) {
    var node = document.getElementById(id);
    if (node) node.textContent = text;
  }

  /**
   * Fills #detailSlipList with one row per MarketplaceOrderPaymentSlip --
   * amount, full transaction reference, and a thumbnail (class="slip-btn",
   * data-id + data-slip-index) that opens enlarged in #slipModal via the
   * delegated click handler below, so a buyer can see exactly what they
   * submitted for this order. Identical to
   * my-sales-orders-page.js's renderSlipDetail -- see that copy's comment
   * for the legacy single-slip fallback and the whole-panel-hidden reasoning.
   */
  function renderSlipDetail(order) {
    var wrap = document.getElementById('detailSlipWrap');
    var list = document.getElementById('detailSlipList');
    if (!list) return;

    var slips = order.paymentSlips || [];
    if (slips.length === 0 && !order.paymentScreenshotUrl) {
      if (wrap) wrap.style.display = 'none';
      list.innerHTML = '';
      return;
    }
    if (wrap) wrap.style.display = '';

    if (slips.length > 0) {
      list.innerHTML = slips.map(function (s, i) {
        return '<div style="border:1px solid var(--border,#e5e7eb);border-radius:8px;padding:8px;margin-bottom:8px;">' +
          '<div class="d-flex justify-content-between" style="font-size:12.5px;">' +
          '<span>#' + bnum(i + 1) + '</span><strong>' + money(s.transferAmount) + ' ကျပ်</strong>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Transaction No. — ' + escapeHtml(bnum(s.transactionReference)) + '</div>' +
          '<img src="' + escapeHtml(s.slipImageUrl) + '" alt="ငွေလွှဲပြေစာ ' + bnum(i + 1) + '" class="slip-btn" ' +
          'data-id="' + order.id + '" data-slip-index="' + i + '" ' +
          'style="width:100%;max-height:220px;object-fit:contain;border:1px solid var(--border,#e5e7eb);border-radius:8px;cursor:zoom-in;background:#f8f9fa;">' +
          '</div>';
      }).join('') +
        '<div class="text-muted" style="font-size:11.5px;"><i class="bi bi-zoom-in"></i> ချဲ့ကြည့်ရန် ပုံကို နှိပ်ပါ</div>';
      return;
    }

    // Legacy single-slip order.
    list.innerHTML =
      '<img src="' + escapeHtml(order.paymentScreenshotUrl) + '" alt="ငွေလွှဲပြေစာ" class="slip-btn" data-id="' + order.id + '" ' +
      'style="width:100%;max-height:320px;object-fit:contain;border:1px solid var(--border,#e5e7eb);border-radius:10px;cursor:zoom-in;background:#f8f9fa;">' +
      '<div style="font-size:12px;color:var(--muted);margin-top:6px;">Transaction No. နောက်ဆုံး ၆ လုံး — ' + bnum(order.transactionLast6) + '</div>' +
      '<div class="text-muted mt-1" style="font-size:11.5px;"><i class="bi bi-zoom-in"></i> ချဲ့ကြည့်ရန် ပုံကို နှိပ်ပါ</div>';
  }

  /**
   * Fills and opens #orderDetailModal.
   *
   * Mirrors my-sales-orders-page.js openDetail(): same field order, same
   * fallbacks, same status pill handling. The labels are the buyer's side of the
   * same transaction -- seller name and phone where the seller's copy shows the
   * buyer's -- but a buyer and seller comparing screens see the same layout.
   */
  function openDetail(order) {
    if (!order || !detailModal) return;
    detailOrderId = order.id;

    setDetailText('detailPostTitle', order.salesPostTitle || '-');
    setDetailText('detailOrderId', bnum(order.id));

    var statusEl = document.getElementById('detailStatus');
    if (statusEl) {
      // className reset wholesale: leaving the previous order's status class
      // behind would colour a REJECTED order with an ACCEPTED pill.
      statusEl.className = 'order-status ' + (order.status || '');
      statusEl.textContent = statusLabel(order.status);
    }

    setDetailText('detailSellerName', order.sellerUsername || '-');
    setDetailText('detailSellerPhone', order.sellerPhone ? bnum(order.sellerPhone) : '-');
    setDetailText('detailFarmName', order.farmName || '-');

    setDetailText('detailOrderedAt', bdatetime(order.orderedAt));
    setDetailText('detailQuantity', bnum(order.quantity) + ' ကောင်');
    setDetailText('detailWeight', order.averageWeight != null
      ? bnum(order.averageWeight) + ' ' + weightUnitLabel(order.weightUnit) : '-');
    setDetailText('detailUnitPrice', money(order.unitPrice));

    setDetailText('detailTotal', money(order.totalAmount) + ' ကျပ်');
    setDetailText('detailPaymentMethod', order.paymentMethodName
      ? order.paymentMethodName + (order.paymentAccountNumber
        ? ' (' + bnum(order.paymentAccountNumber) + ')' : '')
      : '-');
    setDetailText('detailRespondedAt', order.respondedAt ? bdatetime(order.respondedAt) : '-');

    var reasonWrap = document.getElementById('detailReasonWrap');
    if (reasonWrap) {
      var hasReason = order.status === 'REJECTED' && !!order.rejectionReason;
      reasonWrap.style.display = hasReason ? '' : 'none';
      setDetailText('detailReason', hasReason ? order.rejectionReason : '');
    }

    renderSlipDetail(order);

    // Only an ACCEPTED order is a document worth issuing: a pending one is not
    // a deal yet, a rejected one is not a receipt. Hiding the pair here is what
    // replaces the old per-row status check.
    var outputWrap = document.getElementById('detailOutputWrap');
    if (outputWrap) outputWrap.style.display = order.status === 'ACCEPTED' ? '' : 'none';

    detailModal.show();
  }

  // ---- print-to-PDF ------------------------------------------------------

  function printRow(label, value) {
    return '<tr><th>' + escapeHtml(label) + '</th><td>' + value + '</td></tr>';
  }

  /**
   * Fills #orderPrintSheet, then hands the sheet to VoucherOutput.
   *
   * The sheet is display:none on screen (only @media print reveals it), which
   * VoucherOutput handles: for a download it moves the node off-screen so
   * html2canvas has something with real dimensions to rasterise, then puts it
   * back. See shared/assets/js/voucher-output.js -- including why a "download"
   * may still land on the print dialog and how to enable a true file save.
   */
  function openPrintSheet(html, filename, asDownload) {
    var sheet = document.getElementById('orderPrintSheet');
    if (!sheet) return;
    sheet.innerHTML = html;

    if (window.VoucherOutput) {
      window.VoucherOutput.deliver(sheet, filename, asDownload);
      return;
    }

    // voucher-output.js absent. For a PRINT request the dialog is still the
    // right answer, so open it. For a DOWNLOAD request it is not: a printer
    // dialog is exactly the confusing outcome this replaced, so report instead.
    console.error('order-history-page.js: voucher-output.js did not load.');
    if (asDownload) {
      window.GuestUI.toast('PDF ဖိုင် ပြင်ဆင်ရန် လိုအပ်သော ဖိုင်များ ရယူ၍ မရပါ။' +
        ' “ပရင့်ထုတ်မည်” ကို အသုံးပြု၍ ထုတ်ယူနိုင်ပါသည်။', null, 'bi-exclamation-triangle-fill');
      return;
    }
    var img = sheet.querySelector('img');
    if (img && !img.complete) {
      img.addEventListener('load', function () { window.print(); });
      img.addEventListener('error', function () { window.print(); });
      return;
    }
    window.print();
  }

  function orderVoucherHtml(order) {
    return '<h2 style="margin:0 0 4px;font-size:18px;">အော်ဒါ ပြေစာ</h2>' +
      '<div style="font-size:12px;margin-bottom:14px;">အော်ဒါနံပါတ်: ' + bnum(order.id) +
      ' &nbsp;|&nbsp; ရက်စွဲ: ' + bdatetime(order.orderedAt) +
      ' &nbsp;|&nbsp; အခြေအနေ: ' + statusLabel(order.status) + '</div>' +
      '<table>' +
      printRow('ရောင်းသူ', escapeHtml(order.sellerUsername || '-') +
        (order.sellerPhone ? ' — ' + bnum(order.sellerPhone) : '')) +
      // ကြက်ခြံအမည် -- the same line the seller's own copy of this voucher
      // carries, so the two receipts for one order match. Omitted rather than
      // printed blank when the order has no traceable farm (offer orders).
      (order.farmName ? printRow('ကြက်ခြံအမည်', escapeHtml(order.farmName)) : '') +
      printRow('ရောင်းရန်ပို့စ်', escapeHtml(order.salesPostTitle || '-')) +
      printRow('ဝယ်သူအမည်', escapeHtml(order.buyerName || order.buyerUsername || '-')) +
      printRow('ဖုန်းနံပါတ်', bnum(order.buyerPhone)) +
      printRow('တည်နေရာ', escapeHtml(order.buyerLocation || '-')) +
      printRow('အရေအတွက်', bnum(order.quantity) + ' ကောင်') +
      printRow('ပျမ်းမျှ အလေးချိန်', order.averageWeight != null
        ? bnum(order.averageWeight) + ' ' + weightUnitLabel(order.weightUnit) : '-') +
      printRow('တစ်ပိဿာဈေး', money(order.unitPrice)) +
      printRow('စုစုပေါင်း', '<strong>' + money(order.totalAmount) + ' ကျပ်</strong>') +
      printRow('ငွေလွှဲနည်းလမ်း', order.paymentMethodName
        ? escapeHtml(order.paymentMethodName) + (order.paymentAccountNumber
          ? ' (' + bnum(order.paymentAccountNumber) + ')' : '') : '-') +
      printRow('ရောင်းသူ အတည်ပြုသည့်ရက်', bdatetime(order.respondedAt)) +
      '</table>' +
      slipsVoucherHtml(order);
  }

  /**
   * The payment-proof section of the voucher -- identical to
   * my-sales-orders-page.js's slipsVoucherHtml, see that copy's comment.
   * Kept as a separate copy (not a shared file) because these two pages
   * already duplicate every other voucher/print helper rather than share a
   * module.
   */
  function slipsVoucherHtml(order) {
    var slips = order.paymentSlips || [];
    if (slips.length > 0) {
      return '<div style="margin-top:16px;">' +
        '<div style="font-size:12px;margin-bottom:6px;">ငွေလွှဲ ပြေစာများ (' + bnum(slips.length) + ' ကြိမ်)</div>' +
        '<table>' +
        printRow('#', 'ပမာဏ / Transaction No.') +
        slips.map(function (s, i) {
          return printRow(bnum(i + 1),
            money(s.transferAmount) + ' ကျပ် — ' + escapeHtml(bnum(s.transactionReference)));
        }).join('') +
        '</table>' +
        slips.map(function (s, i) {
          return '<div style="margin-top:8px;font-size:11px;">ပြေစာ ' + bnum(i + 1) + '</div>' +
            '<img src="' + escapeHtml(s.slipImageUrl) + '" alt="ငွေလွှဲပြေစာ ' + bnum(i + 1) + '">';
        }).join('') +
        '</div>';
    }
    if (order.paymentScreenshotUrl) {
      return '<div style="margin-top:16px;">' +
        '<div style="font-size:12px;margin-bottom:6px;">ငွေလွှဲ ပြေစာ — Transaction No. နောက်ဆုံး ၆ လုံး: ' +
        bnum(order.transactionLast6) + '</div>' +
        '<img src="' + escapeHtml(order.paymentScreenshotUrl) + '" alt="ငွေလွှဲပြေစာ"></div>';
    }
    return '';
  }

  /**
   * asDownload=true saves a file (or falls back to a seeded print dialog);
   * asDownload=false goes straight to paper.
   *
   * The filename is ASCII on purpose: Myanmar filenames survive modern browsers
   * but get mangled by some Windows tools and email clients, and a buyer
   * forwards this receipt.
   */
  function printOrder(order, asDownload) {
    openPrintSheet(orderVoucherHtml(order), 'order-voucher-' + order.id, asDownload);
  }

  // ---- data --------------------------------------------------------------

  function loadOrders(isInitial) {
    if (!window.GuestUI || !window.GuestUI.authFetch) return;
    window.GuestUI.authFetch('/api/v1/marketplace-orders/buyer')
      .then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastOrdersJson) return;
        lastOrdersJson = json;
        orders = data || [];

        if (unreadAtLoad === null) {
          unreadAtLoad = {};
          orders.forEach(function (o) {
            if (o.status !== 'PENDING' && o.responseSeenByBuyer === false) unreadAtLoad[o.id] = true;
          });
          // Only clear the badge once we actually have the rows to show for it.
          markSeen();
        }

        renderTable();
      })
      .catch(function () {
        if (!isInitial) return;
        var body = document.getElementById('orderHistoryBody');
        if (body) {
          body.innerHTML = '<tr><td colspan="10" class="text-center" style="padding:36px;color:var(--muted);">' +
            '<div><i class="bi bi-exclamation-triangle-fill" style="font-size:28px;"></i></div>' +
            '<p class="mb-0 mt-2">အော်ဒါများ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။</p></td></tr>';
        }
      });
  }

  function markSeen() {
    window.GuestUI.authFetch('/api/v1/marketplace-orders/buyer/mark-seen', { method: 'POST' })
      .then(function () {
        if (window.SidebarNotifications) window.SidebarNotifications.refresh();
      })
      .catch(function () { /* the badge just stays until the next poll */ });
  }

  // ---- events ------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    var slipEl = document.getElementById('slipModal');
    if (slipEl) slipModal = new bootstrap.Modal(slipEl);

    var detailEl = document.getElementById('orderDetailModal');
    if (detailEl) {
      detailModal = new bootstrap.Modal(detailEl);
      // Forget the order once the modal closes, so a later click cannot print a
      // document the buyer is no longer looking at.
      detailEl.addEventListener('hidden.bs.modal', function () { detailOrderId = null; });
    } else {
      console.error('order-history-page.js: #orderDetailModal is missing from' +
        ' order-history.jsp -- the JSP and this script are out of sync.');
    }

    loadOrders(true);
    pollPostsBadge();

    on('orderStatusFilter', 'change', function () {
      statusFilter = this.value;
      renderTable();
    });

    on('orderHistoryTabs', 'click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (btn) switchTab(btn.getAttribute('data-tab'));
    });

    // ---- detail modal footer ---------------------------------------------
    // Two buttons, wired directly -- no picker popup. Bound ONCE here rather
    // than re-bound per open: each handler reads detailOrderId at click time and
    // re-looks-up the order, so the 20s poll can replace the orders array
    // underneath an open modal without either button issuing a stale copy.
    function outputCurrent(asDownload) {
      var order = findOrder(detailOrderId);
      if (!order) return;
      // Close the modal first. A print dialog opened over a live modal shows its
      // backdrop in the preview, and an html2canvas capture would rasterise that
      // same dimmed overlay into the PDF.
      if (detailModal) detailModal.hide();
      setTimeout(function () { printOrder(order, asDownload); }, 220);
    }

    on('detailDownloadBtn', 'click', function () { outputCurrent(true); });
    on('detailPrintBtn', 'click', function () { outputCurrent(false); });

    document.addEventListener('click', function (e) {
      // ချဲ့ကြည့်ရန် -- the slip image inside the detail modal. Stacked modals
      // are avoided by closing the detail one first, matching how the farmer
      // page sequences the same pair.
      var slipBtn = e.target.closest('.slip-btn');
      if (slipBtn) {
        var slipOrder = findOrder(Number(slipBtn.getAttribute('data-id')));
        var slipIndexAttr = slipBtn.getAttribute('data-slip-index');
        if (slipOrder && slipModal) {
          // A multi-slip row (data-slip-index present) shows that one slip's
          // own amount/reference; a legacy order falls back to the single
          // paymentScreenshotUrl/transactionLast6 pair it was saved with.
          var slip = slipIndexAttr != null && slipOrder.paymentSlips
            ? slipOrder.paymentSlips[Number(slipIndexAttr)] : null;
          var url = slip ? slip.slipImageUrl : (slipOrder.paymentScreenshotUrl || '');
          var caption = slip
            ? (slipOrder.salesPostTitle || '-') + ' • ' + money(slip.transferAmount) + ' ကျပ် • Transaction No.: ' + bnum(slip.transactionReference)
            : (slipOrder.salesPostTitle || '-') + ' • ငွေလွှဲနံပါတ် နောက်ဆုံး ၆ လုံး: ' + bnum(slipOrder.transactionLast6);
          document.getElementById('slipModalImage').src = url;
          document.getElementById('slipModalLink').href = url || '#';
          document.getElementById('slipModalDownload').href = url || '#';
          document.getElementById('slipModalCaption').textContent = caption;
          if (detailModal) detailModal.hide();
          setTimeout(function () { slipModal.show(); }, 220);
        }
        return;
      }

      // အသေးစိတ်ကြည့်ရန် -- the only control left on the row.
      var detailBtn = e.target.closest('.order-detail-btn');
      if (detailBtn) {
        openDetail(findOrder(Number(detailBtn.getAttribute('data-id'))));
      }
    });

    setInterval(function () {
      if (document.hidden) return;
      loadOrders(false);
      pollPostsBadge();
    }, POLL_MS);
  });
})();
