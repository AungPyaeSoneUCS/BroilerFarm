/**farmer page */
/* ==========================================================================
   Broiler Farming System — Seller: အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ

   Two tabs:
     အော်ဒါများ        -- orders buyers placed against this seller's posts.
                          Accept/Reject live ONLY inside the detail modal now
                          (#detailAcceptBtn/#detailRejectBtn) -- the row
                          itself carries no action but "အသေးစိတ်ကြည့်ရန်"
                          (view details), which opens that modal. The modal
                          also shows the payment slip and offers a per-order
                          print-to-PDF voucher.
     ကမ်းလှမ်းချက်များ -- offers this farmer has submitted on buyers' Buy
                          Requests (from the Marketplace page's Buy tab), with
                          Withdraw while still PENDING. GET .../offers/me and
                          POST .../offers/{id}/withdraw already existed on the
                          server; this pane is the first UI to call either for
                          a farmer -- previously an offer, once sent, was
                          untrackable and unwithdrawable.

   There used to be a third tab, "မိမိ၏အရောင်းမှတ်တမ်းများ" (the seller's own
   sell posts and what's left on each) -- removed. Managing a sell post
   (closing/hiding it) was already Profile > ပို့စ်များ's job, not this
   page's, so this tab only ever offered a read-only view of data the
   farmer's own posts-section.jspf already shows; GET /api/v1/sales-posts/me
   is unchanged and still backs that page.

   Opening the page marks every order seen, which clears the sidebar bell
   (fragments/sidebar.jspf #salesOrdersNavBell) without forcing the seller to
   answer anything yet.
   ========================================================================== */

(function () {
  var POLL_MS = 15000;

  var orders = [];
  var offers = [];
  var statusFilter = '';
  var activeTab = 'orders';
  var lastOrdersJson = null;
  var lastOffersJson = null;

  var slipModal = null;
  var rejectModal = null;
  var detailModal = null;
  // The order currently open in the detail modal, so its footer buttons and
  // the poll-driven re-render both know what they're acting on.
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

  // Thousands separators first, then Burmese digits -- a bare 1425000 is
  // unreadable as a money figure in either script.
  function bmoney(value) {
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

  // PENDING falls through to the default: the buyer has transferred and
  // uploaded their slip, and it's now on the seller to manually verify it
  // against their own bank statement before Accept/Reject -- "Pending
  // Verification", matching order-history-page.js's buyer-side label.
  function statusLabel(status) {
    if (status === 'ACCEPTED') return 'လက်ခံပြီး';
    if (status === 'REJECTED') return 'ငြင်းပယ်ပြီး';
    return 'စိစစ်ရန် စောင့်ဆိုင်းဆဲ';
  }

  function postStatusLabel(status) {
    if (status === 'APPROVED') return 'အတည်ပြုပြီး';
    if (status === 'REJECTED') return 'ငြင်းပယ်ပြီး';
    return 'စိစစ်ဆဲ';
  }

  function offerStatusLabel(status) {
    if (status === 'ACCEPTED') return 'လက်ခံပြီး';
    if (status === 'DECLINED') return 'ငြင်းပယ်ခံရ';
    if (status === 'WITHDRAWN') return 'ရုပ်သိမ်းပြီး';
    return 'စောင့်ဆိုင်းဆဲ';
  }

  function toast(my, en, icon) {
    if (window.DashboardUI) window.DashboardUI.toast(my, en || my, icon);
  }

  function findOrder(id) {
    for (var i = 0; i < orders.length; i++) {
      if (orders[i].id === id) return orders[i];
    }
    return null;
  }

  // Both panes are tables now, so an empty/error state has to be a row that
  // spans them -- a bare <div> dropped into a <tbody> gets hoisted out of the
  // table by the HTML parser and renders above it.
  function emptyRow(colspan, icon, message) {
    return '<tr><td colspan="' + colspan + '" class="text-center" style="padding:36px;color:var(--muted);">' +
      '<div><i class="bi ' + icon + '" style="font-size:28px;"></i></div>' +
      '<p class="mb-0 mt-2">' + escapeHtml(message) + '</p></td></tr>';
  }

  var ORDER_COLSPAN = 8;
  var OFFER_COLSPAN = 7;

  function detailButton(cssClass, id) {
    return '<button type="button" class="btn btn-sm btn-ghost ' + cssClass + '" data-id="' + id + '">' +
      '<i class="bi bi-eye"></i> <span>အသေးစိတ်ကြည့်ရန်</span></button>';
  }

  // ---- orders tab --------------------------------------------------------

  function renderOrders() {
    var list = document.getElementById('ordersList');
    if (!list) return;

    var shown = statusFilter
      ? orders.filter(function (o) { return o.status === statusFilter; })
      : orders;

    if (shown.length === 0) {
      list.innerHTML = emptyRow(ORDER_COLSPAN, 'bi-receipt', 'အော်ဒါ မရှိသေးပါ။');
      return;
    }

    // One row per order. Accept/Reject no longer sit on the row -- both
    // moved into the detail modal's footer, shown there only while the order
    // is PENDING (see showOrderDetail()). The row's only action is
    // "အသေးစိတ်ကြည့်ရန်", which opens that modal.
    list.innerHTML = shown.map(function (o) {
      return '<tr' + (o.seenBySeller ? '' : ' class="order-unseen"') + '>' +
        '<td>' + bdatetime(o.orderedAt) + '</td>' +
        '<td class="wrap">' + escapeHtml(o.salesPostTitle || '-') +
        (o.seenBySeller ? '' : '<span class="unread-pill">အသစ်</span>') + '</td>' +
        '<td class="wrap">' + escapeHtml(o.farmName || '-') + '</td>' +
        '<td class="wrap">' + escapeHtml(o.buyerName || o.buyerUsername || '-') + '</td>' +
        '<td class="num">' + bnum(o.quantity) + ' ကောင်</td>' +
        '<td class="num"><strong>' + bmoney(o.totalAmount) + ' ကျပ်</strong></td>' +
        '<td><span class="order-status ' + escapeHtml(o.status) + '">' + statusLabel(o.status) + '</span></td>' +
        '<td class="text-end">' + detailButton('order-detail-btn', o.id) + '</td>' +
        '</tr>';
    }).join('');
  }

  function renderTabCount() {
    var el = document.getElementById('ordersTabCount');
    if (!el) return;
    var pending = orders.filter(function (o) { return o.status === 'PENDING'; }).length;
    if (!pending) {
      el.style.display = 'none';
      return;
    }
    el.textContent = bnum(pending);
    el.style.display = '';
  }

  // ---- sales-record tab --------------------------------------------------

  function renderPosts() {
    var list = document.getElementById('myPostsList');
    if (!list) return;

    if (posts.length === 0) {
      list.innerHTML = emptyRow(POST_COLSPAN, 'bi-tag', 'ရောင်းရန်ပို့စ် မရှိသေးပါ။');
      return;
    }

    list.innerHTML = posts.map(function (p) {
      var t = postTotals(p);

      return '<tr>' +
        '<td>' + bdatetime(p.createdDate) + '</td>' +
        '<td class="wrap">' + escapeHtml(p.title || '-') + '</td>' +
        '<td class="wrap">' + escapeHtml(p.farmName || p.batchName || '-') + '</td>' +
        '<td class="num">' + bmoney(p.price) + '</td>' +
        // ကျန်ရှိအရေအတွက်ကို ဂဏန်းသက်သက်သာ ပြသည် -- "ကောင်" နှင့်
        // "(ကုန်သွားပြီ)" တံဆိပ်ကို ဖယ်ရှားထားသည်။
        '<td class="num">' + (p.quantity != null ? bnum(p.quantity) : '-') + '</td>' +
        '<td class="num">' + bnum(t.sold) + ' ကောင်</td>' +
        '<td class="num"><strong>' + bmoney(t.revenue) + ' ကျပ်</strong></td>' +
        '<td><span class="order-status ' +
        (p.status === 'APPROVED' ? 'ACCEPTED' : p.status === 'REJECTED' ? 'REJECTED' : 'PENDING') + '">' +
        postStatusLabel(p.status) + '</span></td>' +
        // Read-only here -- closing/hiding a post is Profile > ပို့စ်များ's
        // job now (farmer/fragments/posts-section.jspf), so this row only
        // offers the view-detail button.
        '<td class="text-end">' + detailButton('post-detail-btn', p.id) + '</td>' +
        '</tr>';
    }).join('');
  }

  // Sold count and revenue for one post, derived from its ACCEPTED orders.
  // Shared by the row and the detail modal so the two can't disagree.
  function postTotals(post) {
    var accepted = orders.filter(function (o) {
      return o.salesPostId === post.id && o.status === 'ACCEPTED';
    });
    return {
      sold: accepted.reduce(function (sum, o) { return sum + (o.quantity || 0); }, 0),
      revenue: accepted.reduce(function (sum, o) { return sum + Number(o.totalAmount || 0); }, 0)
    };
  }

  function findPost(id) {
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].id === id) return posts[i];
    }
    return null;
  }

  // ---- offers tab ---------------------------------------------------------

  function renderOffers() {
    var list = document.getElementById('offersList');
    if (!list) return;

    if (offers.length === 0) {
      list.innerHTML = emptyRow(OFFER_COLSPAN, 'bi-send', 'ကမ်းလှမ်းချက် ပေးပို့ထားခြင်း မရှိသေးပါ။');
      return;
    }

    // Withdraw is the only action a farmer can take here, and only while the
    // offer is still PENDING -- once the buyer has accepted or declined it,
    // the outcome is fixed (see BuyRequestOfferServiceImpl.requirePendingOffer).
    list.innerHTML = offers.map(function (o) {
      var actions = o.status === 'PENDING'
        ? '<button type="button" class="btn btn-sm btn-danger offer-withdraw-btn" data-id="' + o.id + '">' +
          '<i class="bi bi-arrow-counterclockwise"></i> <span>ရုပ်သိမ်းမည်</span></button>'
        : '';

      return '<tr>' +
        '<td>' + bdatetime(o.createdDate) + '</td>' +
        '<td class="wrap">' + escapeHtml(o.buyRequestTitle || '-') + '</td>' +
        '<td class="wrap">' + escapeHtml(o.batchName || '-') + '</td>' +
        '<td class="num">' + bnum(o.offeredQuantity) + ' ကောင်</td>' +
        '<td class="num"><strong>' + bmoney(o.totalAmount) + ' ကျပ်</strong></td>' +
        '<td><span class="order-status ' + escapeHtml(o.status) + '">' + offerStatusLabel(o.status) + '</span></td>' +
        '<td class="text-end">' + actions + '</td>' +
        '</tr>';
    }).join('');
  }

  // ---- order detail ------------------------------------------------------

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  /**
   * Fills #detailSlipList with one row per MarketplaceOrderPaymentSlip --
   * amount, full transaction reference, and a thumbnail (class="slip-btn",
   * data-id + data-slip-index) that opens enlarged in #slipModal via the
   * delegated click handler below. This is the seller's actual verification
   * tool: checking each row's amount and reference against their own KPay
   * statement is how an order gets confirmed as genuinely paid before Accept.
   *
   * Falls back to the legacy single paymentScreenshotUrl/transactionLast6
   * pair (no data-slip-index -- the click handler tells the two apart by its
   * presence) for an order placed before the multi-slip workflow shipped.
   * Hides the whole panel, not just its contents, when an order has neither
   * -- a heading with nothing under it reads as a broken empty column beside
   * the rest of the details.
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
          '<span>#' + bnum(i + 1) + '</span><strong>' + bmoney(s.transferAmount) + ' ကျပ်</strong>' +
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

  function showOrderDetail(order) {
    if (!detailModal || !order) return;
    detailOrderId = order.id;

    setText('detailPostTitle', order.salesPostTitle || '-');
    setText('detailOrderId', bnum(order.id));

    var statusEl = document.getElementById('detailStatus');
    if (statusEl) {
      statusEl.textContent = statusLabel(order.status);
      statusEl.className = 'order-status ' + order.status;
    }

    setText('detailOrderedAt', bdatetime(order.orderedAt));
    setText('detailBuyerName', order.buyerName || order.buyerUsername || '-');
    setText('detailBuyerPhone', bnum(order.buyerPhone));
    setText('detailBuyerLocation', order.buyerLocation || '-');

    setText('detailFarmName', order.farmName || '-');
    setText('detailQuantity', bnum(order.quantity) + ' ကောင်');
    setText('detailWeight', order.averageWeight != null
      ? bnum(order.averageWeight) + ' ' + weightUnitLabel(order.weightUnit) : '-');
    setText('detailUnitPrice', bmoney(order.unitPrice));

    setText('detailTotal', bmoney(order.totalAmount) + ' ကျပ်');
    setText('detailPaymentMethod', order.paymentMethodName
      ? order.paymentMethodName + (order.paymentAccountNumber
        ? ' (' + bnum(order.paymentAccountNumber) + ')' : '')
      : '-');

    var reasonWrap = document.getElementById('detailReasonWrap');
    if (reasonWrap) {
      var hasReason = order.status === 'REJECTED' && !!order.rejectionReason;
      reasonWrap.style.display = hasReason ? '' : 'none';
      if (hasReason) setText('detailReason', order.rejectionReason);
    }

    renderSlipDetail(order);

    // Accept/reject only make sense while the order is still unanswered.
    var pending = order.status === 'PENDING';
    var acceptBtn = document.getElementById('detailAcceptBtn');
    var rejectBtn = document.getElementById('detailRejectBtn');
    if (acceptBtn) acceptBtn.style.display = pending ? '' : 'none';
    if (rejectBtn) rejectBtn.style.display = pending ? '' : 'none';

    // Only an ACCEPTED order is a document worth issuing: a pending one is not a
    // deal yet, a rejected one is not a receipt. This mirrors what
    // order-history-page.js already did for the buyer's copy -- previously the
    // seller's modal offered a voucher for every order, so the same order
    // produced a receipt on one side of the transaction and not the other.
    //
    // It also settles the footer ordering. Accept/reject appear only for
    // PENDING and the voucher pair only for ACCEPTED, so the two sets never
    // share the footer: a seller sees [ပိတ်မည်][ငြင်းပယ်][လက်ခံ] or
    // [ပိတ်မည်][PDF][ပရင့်] -- the latter identical to the buyer's footer.
    var outputWrap = document.getElementById('detailOutputWrap');
    if (outputWrap) outputWrap.style.display = order.status === 'ACCEPTED' ? '' : 'none';

    detailModal.show();
  }

  function showPostDetail(post) {
    if (!postDetailModal || !post) return;
    detailPostId = post.id;
    var t = postTotals(post);

    setText('postDetailTitle', post.title || '-');
    setText('postDetailId', bnum(post.id));

    var statusEl = document.getElementById('postDetailStatus');
    if (statusEl) {
      statusEl.textContent = postStatusLabel(post.status);
      statusEl.className = 'order-status ' +
        (post.status === 'APPROVED' ? 'ACCEPTED' : post.status === 'REJECTED' ? 'REJECTED' : 'PENDING');
    }

    setText('postDetailCreatedAt', bdatetime(post.createdDate));
    setText('postDetailFarmName', post.farmName || post.batchName || '-');
    setText('postDetailFarmAddress', post.farmAddress || '-');
    setText('postDetailLocation', post.location || '-');
    setText('postDetailPhone', bnum(post.contactPhone));

    setText('postDetailPrice', bmoney(post.price));
    setText('postDetailWeight', post.averageWeight != null
      ? bnum(post.averageWeight) + ' ' + weightUnitLabel(post.weightUnit) : '-');
    setText('postDetailRemaining', post.quantity != null ? bnum(post.quantity) : '-');
    setText('postDetailSold', bnum(t.sold) + ' ကောင်');
    setText('postDetailRevenue', bmoney(t.revenue) + ' ကျပ်');
    setText('postDetailDescription', post.description || '-');

    var reasonWrap = document.getElementById('postDetailReasonWrap');
    if (reasonWrap) {
      var hasReason = post.status === 'REJECTED' && !!post.rejectionReason;
      reasonWrap.style.display = hasReason ? '' : 'none';
      if (hasReason) setText('postDetailReason', post.rejectionReason);
    }

    var photoWrap = document.getElementById('postPhotoWrap');
    if (photoWrap) photoWrap.style.display = post.photoUrl ? '' : 'none';

    var photo = document.getElementById('postDetailPhoto');
    if (photo) {
      photo.src = post.photoUrl || '';
      photo.style.display = post.photoUrl ? '' : 'none';
    }

    postDetailModal.show();
  }

  // ---- print-to-PDF ------------------------------------------------------

  function printRow(label, value) {
    return '<tr><th>' + escapeHtml(label) + '</th><td>' + value + '</td></tr>';
  }

  /**
   * Renders a voucher into #orderPrintSheet and hands it to VoucherOutput.
   *
   * The sheet is display:none on screen (only the @media print block in
   * my-sales-orders.jsp reveals it). VoucherOutput handles that for a download:
   * it moves the node off-screen so html2canvas has real dimensions to
   * rasterise, then restores it. Read the header of
   * shared/assets/js/voucher-output.js for why a "download" can still land on
   * the print dialog and how to enable a true one-click file save.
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
    console.error('my-sales-orders-page.js: voucher-output.js did not load.');
    if (asDownload) {
      window.DashboardUI.toast('PDF ဖိုင် ပြင်ဆင်ရန် လိုအပ်သော ဖိုင်များ ရယူ၍ မရပါ။' +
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
      ' &nbsp;|&nbsp; ရက်စွဲ: ' + bdatetime(order.orderedAt) + '</div>' +
      '<table>' +
      printRow('ရောင်းသူ', escapeHtml(order.sellerUsername || '-')) +
      // ကြက်ခြံအမည် sits directly under the seller: on a printed receipt the
      // farm is what identifies the goods, and a seller running several farms
      // would otherwise hand out vouchers that look identical. Omitted rather
      // than printed blank when the order has no traceable farm (offer orders).
      (order.farmName ? printRow('ကြက်ခြံအမည်', escapeHtml(order.farmName)) : '') +
      printRow('ရောင်းရန်ပို့စ်', escapeHtml(order.salesPostTitle || '-')) +
      printRow('ဝယ်သူအမည်', escapeHtml(order.buyerName || order.buyerUsername || '-')) +
      printRow('ဖုန်းနံပါတ်', escapeHtml(order.buyerPhone || '-')) +
      printRow('တည်နေရာ', escapeHtml(order.buyerLocation || '-')) +
      printRow('တောင်းဆိုအရေအတွက်', bnum(order.quantity) + ' ကောင်') +
      printRow('ပျမ်းမျှ အလေးချိန်', order.averageWeight != null
        ? bnum(order.averageWeight) + ' ' + weightUnitLabel(order.weightUnit) : '-') +
      printRow('တစ်ပိဿာဈေး', bmoney(order.unitPrice)) +
      printRow('စုစုပေါင်း', '<strong>' + bmoney(order.totalAmount) + ' ကျပ်</strong>') +
      printRow('ငွေလွှဲနည်းလမ်း', order.paymentMethodName
        ? escapeHtml(order.paymentMethodName) + (order.paymentAccountNumber
          ? ' (' + bnum(order.paymentAccountNumber) + ')' : '') : '-') +
      printRow('အခြေအနေ', statusLabel(order.status)) +
      '</table>' +
      slipsVoucherHtml(order);
  }

  /**
   * The payment-proof section of the voucher: a table of every KPay transfer
   * (amount + full reference + thumbnail) for an order placed after the
   * multi-slip workflow shipped, or the single legacy screenshot for one
   * placed before it. Shared between the seller's voucher (this file) and
   * the buyer's (order-history-page.js's identical copy) so both sides print
   * the same proof.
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
            bmoney(s.transferAmount) + ' ကျပ် — ' + escapeHtml(bnum(s.transactionReference)));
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
   * false goes straight to paper.
   *
   * The filename is ASCII on purpose: Myanmar filenames survive modern browsers
   * but get mangled by some Windows tools and email clients, and this is a
   * document sellers forward to buyers.
   */
  function printOrder(order, asDownload) {
    openPrintSheet(orderVoucherHtml(order), 'order-voucher-' + order.id, asDownload);
  }

  // The အရောင်းမှတ်တမ်း equivalent: what this post sold and earned, rather
  // than one buyer's transaction.
  function postVoucherHtml(post) {
    var t = postTotals(post);
    return '<h2 style="margin:0 0 4px;font-size:18px;">အရောင်းမှတ်တမ်း</h2>' +
      '<div style="font-size:12px;margin-bottom:14px;">ပို့စ်နံပါတ်: ' + bnum(post.id) +
      ' &nbsp;|&nbsp; တင်သည့်ရက်: ' + bdatetime(post.createdDate) + '</div>' +
      '<table>' +
      printRow('ခေါင်းစဉ်', escapeHtml(post.title || '-')) +
      (post.farmName || post.batchName
        ? printRow('ကြက်ခြံအမည်', escapeHtml(post.farmName || post.batchName)) : '') +
      printRow('ခြံလိပ်စာ', escapeHtml(post.farmAddress || '-')) +
      printRow('တည်နေရာ', escapeHtml(post.location || '-')) +
      printRow('ဆက်သွယ်ရန်ဖုန်း', bnum(post.contactPhone)) +
      printRow('တစ်ပိဿာဈေး', bmoney(post.price)) +
      printRow('ပျမ်းမျှ အလေးချိန်', post.averageWeight != null
        ? bnum(post.averageWeight) + ' ' + weightUnitLabel(post.weightUnit) : '-') +
      printRow('ကျန်ရှိအရေအတွက်', post.quantity != null ? bnum(post.quantity) : '-') +
      printRow('ရောင်းပြီးအရေအတွက်', bnum(t.sold) + ' ကောင်') +
      printRow('ရရှိငွေ စုစုပေါင်း', '<strong>' + bmoney(t.revenue) + ' ကျပ်</strong>') +
      printRow('အခြေအနေ', postStatusLabel(post.status)) +
      '</table>';
  }

  function printPost(post, asDownload) {
    openPrintSheet(postVoucherHtml(post), 'sales-record-' + post.id, asDownload);
  }

  // ---- data --------------------------------------------------------------

  function loadOrders(isInitial) {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/marketplace-orders/seller')
      .then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastOrdersJson) return;
        lastOrdersJson = json;
        orders = data || [];
        renderOrders();
        renderTabCount();
        renderPosts(); // sold/revenue totals are derived from orders
      })
      .catch(function () {
        if (!isInitial) return;
        var list = document.getElementById('ordersList');
        if (list) list.innerHTML = emptyRow(ORDER_COLSPAN, 'bi-exclamation-triangle-fill',
          'အော်ဒါများ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
      });
  }

  function loadPosts(isInitial) {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/sales-posts/me')
      .then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastPostsJson) return;
        lastPostsJson = json;
        posts = data || [];
        renderPosts();
      })
      .catch(function () {
        if (!isInitial) return;
        var list = document.getElementById('myPostsList');
        if (list) list.innerHTML = emptyRow(POST_COLSPAN, 'bi-exclamation-triangle-fill',
          'ပို့စ်များ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
      });
  }

  function loadOffers(isInitial) {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/buy-requests/offers/me')
      .then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastOffersJson) return;
        lastOffersJson = json;
        offers = data || [];
        renderOffers();
      })
      .catch(function () {
        if (!isInitial) return;
        var list = document.getElementById('offersList');
        if (list) list.innerHTML = emptyRow(OFFER_COLSPAN, 'bi-exclamation-triangle-fill',
          'ကမ်းလှမ်းချက်များ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
      });
  }

  function withdrawOffer(offerId) {
    window.DashboardUI.authFetch('/api/v1/buy-requests/offers/' + offerId + '/withdraw', { method: 'POST' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ရုပ်သိမ်း၍ မရပါ။';
          toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        lastOffersJson = null;
        loadOffers(false);
        toast('ကမ်းလှမ်းချက်ကို ရုပ်သိမ်းလိုက်ပါပြီ။', 'Offer withdrawn.');
      })
      .catch(function () {
        toast('ရုပ်သိမ်း၍ မရပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
      });
  }

  function markSeen() {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/marketplace-orders/seller/mark-seen', { method: 'POST' })
      .then(function () {
        if (window.SidebarNotifications) window.SidebarNotifications.refreshOrders();
      })
      .catch(function () { /* the badge just stays until the next poll */ });
  }

  function respond(orderId, action, body) {
    var url = '/api/v1/marketplace-orders/' + orderId + '/' + action;
    var options = { method: 'POST' };
    if (body) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    return window.DashboardUI.authFetch(url, options)
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: r.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ဆောင်ရွက်၍ မရပါ။';
          toast(message, message, 'bi-exclamation-triangle-fill');
          return false;
        }
        lastOrdersJson = null;
        lastPostsJson = null;
        loadOrders(false);
        loadPosts(false);
        if (window.SidebarNotifications) window.SidebarNotifications.refreshOrders();
        return true;
      })
      .catch(function () {
        toast('ဆောင်ရွက်၍ မရပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
        return false;
      });
  }

  // ---- tabs / events -----------------------------------------------------

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('#salesOrdersTabs button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.sales-orders-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
  }

  var detailModalEl = null;

  document.addEventListener('DOMContentLoaded', function () {
    var slipEl = document.getElementById('slipModal');
    if (slipEl) slipModal = new bootstrap.Modal(slipEl);
    var rejectEl = document.getElementById('rejectOrderModal');
    if (rejectEl) rejectModal = new bootstrap.Modal(rejectEl);
    detailModalEl = document.getElementById('orderDetailModal');
    if (detailModalEl) detailModal = new bootstrap.Modal(detailModalEl);
    var postDetailEl = document.getElementById('postDetailModal');
    if (postDetailEl) postDetailModal = new bootstrap.Modal(postDetailEl);

    loadOrders(true);
    loadPosts(true);
    loadOffers(true);
    markSeen();

    on('salesOrdersTabs', 'click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (btn) switchTab(btn.getAttribute('data-tab'));
    });

    on('orderStatusFilter', 'change', function () {
      statusFilter = this.value;
      renderOrders();
    });

    on('confirmRejectOrderBtn', 'click', function () {
      var idEl = document.getElementById('rejectOrderId');
      var reasonEl = document.getElementById('rejectOrderReason');
      var id = idEl ? Number(idEl.value) : 0;
      if (!id) return;
      var btn = this;
      btn.disabled = true;
      respond(id, 'reject', { reason: reasonEl ? reasonEl.value.trim() : '' })
        .then(function (ok) {
          if (ok) {
            if (rejectModal) rejectModal.hide();
            toast('အော်ဒါကို ငြင်းပယ်လိုက်ပါပြီ။', 'Order rejected.');
          }
        })
        .finally(function () { btn.disabled = false; });
    });

    document.addEventListener('click', function (e) {
      // .slip-btn -- the same class order-history-page.js delegates on, so the
      // two pages share one selector name for the same control.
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
            ? (slipOrder.buyerName || '-') + ' • ' + bmoney(slip.transferAmount) + ' ကျပ် • Transaction No.: ' + bnum(slip.transactionReference)
            : (slipOrder.buyerName || '-') + ' • ငွေလွှဲနံပါတ် နောက်ဆုံး ၆ လုံး: ' + bnum(slipOrder.transactionLast6);
          document.getElementById('slipModalImage').src = url;
          document.getElementById('slipModalLink').href = url || '#';
          document.getElementById('slipModalDownload').href = url || '#';
          document.getElementById('slipModalCaption').textContent = caption;
          slipModal.show();
        }
        return;
      }

      var acceptBtn = e.target.closest('.order-accept-btn');
      if (acceptBtn) {
        acceptBtn.disabled = true;
        respond(Number(acceptBtn.getAttribute('data-id')), 'accept', null)
          .then(function (ok) {
            if (ok) toast('အော်ဒါကို လက်ခံလိုက်ပါပြီ။ ကြက်အရေအတွက် နုတ်ပြီးပါပြီ။', 'Order accepted.');
          })
          .finally(function () { acceptBtn.disabled = false; });
        return;
      }

      var rejectBtn = e.target.closest('.order-reject-btn');
      if (rejectBtn) {
        var rejectIdEl = document.getElementById('rejectOrderId');
        var reasonEl = document.getElementById('rejectOrderReason');
        if (rejectIdEl) rejectIdEl.value = rejectBtn.getAttribute('data-id');
        if (reasonEl) reasonEl.value = '';
        if (rejectModal) rejectModal.show();
        return;
      }

      // အသေးစိတ်ကြည့်ရန် -- an explicit button now, rather than the whole
      // card being clickable. The rows carry accept/reject controls, and a
      // wholly-clickable row would make every near-miss on those open a modal.
      var orderDetailBtn = e.target.closest('.order-detail-btn');
      if (orderDetailBtn) {
        var detailOrder = findOrder(Number(orderDetailBtn.getAttribute('data-id')));
        if (detailOrder) showOrderDetail(detailOrder);
        return;
      }

      var postDetailBtn = e.target.closest('.post-detail-btn');
      if (postDetailBtn) {
        var detailPost = findPost(Number(postDetailBtn.getAttribute('data-id')));
        if (detailPost) showPostDetail(detailPost);
        return;
      }

      var withdrawBtn = e.target.closest('.offer-withdraw-btn');
      if (withdrawBtn) {
        var withdrawId = Number(withdrawBtn.getAttribute('data-id'));
        window.DashboardUI.confirmAction({
          title: 'ဤကမ်းလှမ်းချက်ကို ရုပ်သိမ်းမလား?',
          confirmLabel: 'ရုပ်သိမ်းမည်'
        }).then(function (confirmed) {
          if (confirmed) withdrawOffer(withdrawId);
        });
      }
    });

    on('detailAcceptBtn', 'click', function () {
      if (!detailOrderId) return;
      var btn = this;
      btn.disabled = true;
      respond(detailOrderId, 'accept', null)
        .then(function (ok) {
          if (ok) {
            if (detailModal) detailModal.hide();
            toast('အော်ဒါကို လက်ခံလိုက်ပါပြီ။ ကြက်အရေအတွက် နုတ်ပြီးပါပြီ။', 'Order accepted.');
          }
        })
        .finally(function () { btn.disabled = false; });
    });

    on('detailRejectBtn', 'click', function () {
      if (!detailOrderId) return;
      var rejectIdEl = document.getElementById('rejectOrderId');
      var reasonEl = document.getElementById('rejectOrderReason');
      if (rejectIdEl) rejectIdEl.value = detailOrderId;
      if (reasonEl) reasonEl.value = '';
      // Two Bootstrap modals must not overlap -- close this one first, then
      // open the reason prompt once its hide transition has finished.
      if (detailModal) {
        detailModalEl.addEventListener('hidden.bs.modal', function once() {
          detailModalEl.removeEventListener('hidden.bs.modal', once);
          if (rejectModal) rejectModal.show();
        });
        detailModal.hide();
      } else if (rejectModal) {
        rejectModal.show();
      }
    });

    // The open modal is hidden from print by the @media print rules, but its
    // backdrop would still darken the sheet in some browsers -- so close it
    // first and let the hide transition finish before opening the dialog.
    function afterModalHidden(modal, run) {
      if (modal) modal.hide();
      setTimeout(run, 200);
    }

    // Two buttons per modal, wired directly -- the order-history arrangement.
    //
    // This replaces a single trigger that opened a two-option picker. With both
    // choices visible in the footer the picker earned nothing but an extra
    // click, so it is gone from this page (and its markup from the JSP).
    //
    // afterModalHidden still runs first, for two separate reasons: a print
    // dialog opened over a live modal shows its backdrop in the preview, and an
    // html2canvas capture would rasterise that same dimmed overlay into the PDF.
    on('detailDownloadBtn', 'click', function () {
      var order = findOrder(detailOrderId);
      if (!order) return;
      afterModalHidden(detailModal, function () { printOrder(order, true); });
    });

    on('detailPrintBtn', 'click', function () {
      var order = findOrder(detailOrderId);
      if (!order) return;
      afterModalHidden(detailModal, function () { printOrder(order, false); });
    });

    on('postDownloadBtn', 'click', function () {
      var post = findPost(detailPostId);
      if (!post) return;
      afterModalHidden(postDetailModal, function () { printPost(post, true); });
    });

    on('postPrintBtn', 'click', function () {
      var post = findPost(detailPostId);
      if (!post) return;
      afterModalHidden(postDetailModal, function () { printPost(post, false); });
    });

    setInterval(function () {
      if (document.hidden) return;
      loadOrders(false);
      if (activeTab === 'posts') loadPosts(false);
      if (activeTab === 'offers') loadOffers(false);
    }, POLL_MS);
  });
})();
