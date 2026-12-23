/**guest page */
/* ==========================================================================
   Broiler Farming System — Guest Marketplace
   ========================================================================== */

(function () {
  function on(id, event, handler) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
  }

  var salesPosts = [];
  var saleLocationFilter = '';  // Division/State filter for the sell feed
  var buyRequests = [];
  var lastSalesPostsJson = null;
  var lastBuyRequestsJson = null;

  var postDetailModalEl = document.getElementById('postDetailModal');
  var postDetailModal = postDetailModalEl ? new bootstrap.Modal(postDetailModalEl) : null;
  var orderModalEl = document.getElementById('orderModal');
  var orderModal = orderModalEl ? new bootstrap.Modal(orderModalEl) : null;
  // NOTE: Buyers (Guest accounts) do not make offers -- only Sellers (Poultry
  // Farmers) offer on demand posts, from the Farmer marketplace. Buyers do
  // place *orders* against sell posts, which is what the order modal below is.

  // The sell post currently open in the detail modal -- the "အော်ဒါတင်မည်"
  // button needs it, and it's also what the order modal prices against.
  var detailPost = null;
  var orderPost = null;
  var buyerProfile = null;

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function initials(name) {
    return name ? name.trim().slice(0, 2).toUpperCase() : '?';
  }


  /**
   * Page size and pager container are declared by the JSP as data-page-size /
   * data-pager on the grid itself (4 for the guest pages), so this file holds no
   * magic number and a page that has not opted in is unaffected.
   *
   * Client-side: the location filter below is applied in the browser, and the
   * marketplace feed endpoints are shared with the farmer area, so paging them
   * server-side would change what farmer pages receive too.
   */
  function pagerFor(gridEl, onChange) {
    var size = gridEl ? Number(gridEl.getAttribute('data-page-size')) : 0;
    var container = gridEl ? gridEl.getAttribute('data-pager') : null;
    // document.querySelector, not just a truthy attribute: a typo'd data-pager
    // would otherwise build a live pager whose control can never render, which
    // slices the list down to one page with no way to reach the rest.
    if (!size || !container || !document.querySelector(container) || !window.AdminPagination) {
      return { paginate: function (rows) { return rows; } };
    }
    return window.AdminPagination.create({
      container: container, pageSize: size, scrollTarget: container, onChange: onChange
    });
  }

  var salesPager = null;
  var buyPager = null;

  // Thin wrapper over window.Avatar (shared/assets/js/avatar.js), kept so the
  // call sites below read unchanged. The gain is the onerror fallback: a post
  // whose author's photo file is missing shows their initials rather than a
  // broken-image icon.
  function renderAvatarHtml(imageUrl, username, type) {
    return window.Avatar.html(imageUrl, username, type);
  }

  // ယနေ့ / မနေ့က, then DD/MM/YYYY -- see shared/assets/js/post-date.js. The
  // name is kept so the call sites below read unchanged.
  function timeAgo(dateString) {
    return window.PostDate.format(dateString, '-');
  }

  function bnum(value) {
    if (value == null) return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : value;
  }

  function priceUnitLabel(unit) {
    if (unit === 'PER_BIRD') return lang() === 'en' ? 'per bird' : 'တစ်ကောင်';
    return lang() === 'en' ? 'per viss' : 'တစ်ပိဿာ';
  }

  function weightUnitLabel(unit) {
    if (unit === 'KG') return lang() === 'en' ? 'kg' : 'ကီလို';
    return lang() === 'en' ? 'viss' : 'ပိဿာ';
  }

  function bdate(dateString) {
    if (!dateString) return '-';
    var d = new Date(dateString);
    if (isNaN(d.getTime())) return '-';
    var iso = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
    return bnum(iso);
  }

  function gridErrorState(grid, message) {
    grid.innerHTML = '<div class="col-12 empty-state">' +
      '<i class="bi bi-exclamation-triangle-fill"></i>' +
      '<p>' + escapeHtml(message) + '</p>' +
      '</div>';
  }

  function renderSalesPosts() {
    var grid = document.getElementById('salesPostsGrid');
    if (grid && !salesPager) salesPager = pagerFor(grid, renderSalesPosts);
    if (!grid) return;

    var posts = saleLocationFilter
      ? salesPosts.filter(function (p) { return p.location === saleLocationFilter; })
      : salesPosts;
    if (posts.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-tag-fill"></i>' +
        '<p>' + (lang() === 'en' ? 'No sales posts yet.' : 'ရောင်းရန်ပို့စ် မရှိသေးပါ။') + '</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = salesPager.paginate(posts).map(renderProductCard).join('');
  }

  // An order needs a computable total; a per-viss post with no average
  // weight has none (see MarketplaceOrderServiceImpl.computeTotal), so the
  // detail view's order button stays hidden rather than failing after the
  // buyer has already transferred money.
  function isOrderablePost(p) {
    var priceable = p.price != null &&
      (p.priceUnit === 'PER_BIRD' || (p.averageWeight != null && Number(p.averageWeight) > 0));
    var inStock = p.quantity == null || p.quantity > 0;
    return priceable && inStock;
  }

  // One sell post as a .post-card -- the same markup/classes the farmer-side
  // marketplace feed uses (avatar, name/time, sale badge, description,
  // meta chips, a single "View details" action). Ordering is deliberately
  // NOT offered here: it only becomes available inside the post detail
  // modal (see showPostDetail's #postDetailOrderBtn toggle), matching the
  // farmer side's pattern of nesting actions inside the details view.
  function renderProductCard(p) {
    var en = lang() === 'en';

    var chips =
      chip('bi-tag-fill', (p.price != null ? money(p.price) : '-') + ' ' +
        (en ? 'MMK' : 'ကျပ်') + ' / ' + priceUnitLabel(p.priceUnit));
    if (p.quantity != null) {
      chips += chip('bi-boxes', (en ? 'Qty: ' : 'အရေအတွက်: ') +
        (p.quantity <= 10 ? '<span style="color:#b91c1c;font-weight:700;">' + bnum(p.quantity) + '</span>' : bnum(p.quantity)));
    }
    if (p.averageWeight != null) {
      chips += chip('bi-rulers', (en ? 'Avg wt: ' : 'ပျမ်းမျှ: ') + bnum(p.averageWeight) + ' ' + weightUnitLabel(p.weightUnit));
    }
    if (p.location) chips += chip('bi-geo-alt-fill', escapeHtml(p.location));

    return '<div class="col-12 col-lg-6">' +
      '<article class="post-card">' +
      '<div class="post-card-head">' +
      '<div class="post-avatar">' + renderAvatarHtml(p.creatorProfileImageUrl, p.creatorUsername, 'FARMER') + '</div>' +
      '<div class="post-user"><div class="name">' + escapeHtml(p.creatorUsername || '-') + '</div><div class="time">' + timeAgo(p.createdDate) + '</div></div>' +
      '<span class="post-type-badge sale">' + (en ? 'Sales Post' : 'ရောင်းရန်ပို့စ်') + '</span>' +
      '</div>' +
      '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(p.description || '') + '</p>' +
      '<div class="post-meta">' + chips + '</div>' +
      '<div class="post-card-footer">' +
      '<button type="button" class="btn btn-outline btn-sm post-detail-btn" data-type="sale" data-id="' + p.id + '">' +
      '<i class="bi bi-eye"></i> ' + (en ? 'View details' : 'အသေးစိတ်ကြည့်ရန်') + '</button>' +
      '</div>' +
      '</article>' +
      '</div>';
  }

  function renderBuyRequests() {
    var grid = document.getElementById('buyRequestsGrid');
    if (grid && !buyPager) buyPager = pagerFor(grid, renderBuyRequests);
    if (!grid) return;

    if (buyRequests.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-boxes"></i>' +
        '<p>' + (lang() === 'en' ? 'No buy requests yet.' : 'ဝယ်လိုမှု မရှိသေးပါ။') + '</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = buyPager.paginate(buyRequests).map(function (r) {
      var chips = chip('bi-boxes', buyQtyLabel(r));
      if (r.sizeWeight) chips += chip('bi-rulers', escapeHtml(r.sizeWeight));
      if (r.targetPrice != null) chips += chip('bi-tag-fill', (lang() === 'en' ? 'Target: ' : 'ရည်မှန်းစျေး: ') + bnum(r.targetPrice));
      if (r.requiredDate) chips += chip('bi-calendar-event', (lang() === 'en' ? 'By: ' : 'ရက်: ') + bdate(r.requiredDate));
      var offerNote = r.offerCount > 0
        ? '<span class="post-chip"><i class="bi bi-chat-dots"></i> ' +
          (lang() === 'en' ? 'Offers: ' : 'ကမ်းလှမ်းချက်: ') + bnum(r.offerCount) + '</span>'
        : '';
      return '<div class="col-12 col-lg-6">' +
        '<article class="post-card">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + renderAvatarHtml(r.creatorProfileImageUrl, r.creatorUsername, 'GUEST') + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(r.creatorUsername || '-') + '</div><div class="time">' + timeAgo(r.createdDate) + '</div></div>' +
        '<span class="post-type-badge request">' + (lang() === 'en' ? 'Buy Request' : 'ဝယ်လိုမှု') + '</span>' +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(r.description || '') + '</p>' +
        '<div class="post-meta">' + chips + offerNote + '</div>' +
        '<div class="post-card-footer">' +
        '<button type="button" class="btn btn-link btn-sm p-0 post-detail-btn" data-type="buy" data-id="' + r.id + '">' +
        (lang() === 'en' ? 'View details' : 'အသေးစိတ်ကြည့်ရန်') + '</button>' +
        '</div>' +
        '</article>' +
        '</div>';
    }).join('');
  }

  function chip(iconClass, label) {
    return '<span class="post-chip"><i class="bi ' + iconClass + '"></i> ' + label + '</span>';
  }

  // "Qty: 300" once nothing has been confirmed yet, or "Qty: 200 / 300" once
  // partial fulfillment has chipped away at the target -- see
  // BuyRequestResponse.remainingQuantity's javadoc. r.remainingQuantity is
  // absent (undefined) on payloads from before this field existed, so the
  // != null check also covers that case gracefully.
  function buyQtyLabel(r) {
    var en = lang() === 'en';
    var label = en ? 'Qty: ' : 'အရေအတွက်: ';
    if (r.quantity == null) return label + '-';
    if (r.remainingQuantity != null && r.remainingQuantity !== r.quantity) {
      return label + bnum(r.remainingQuantity) + ' / ' + bnum(r.quantity);
    }
    return label + bnum(r.quantity);
  }

  function showPostDetail(post, type) {
    if (!postDetailModal) return;

    var avatarEl = document.getElementById('postDetailAvatar');
    var authorEl = document.getElementById('postDetailAuthor');
    var timeEl = document.getElementById('postDetailTime');
    var badgeEl = document.getElementById('postDetailBadge');
    var descEl = document.getElementById('postDetailDescription');
    var chipsEl = document.getElementById('postDetailChips');

    if (avatarEl) avatarEl.innerHTML =
      renderAvatarHtml(post.creatorProfileImageUrl, post.creatorUsername, type === 'sale' ? 'FARMER' : 'GUEST');
    if (authorEl) authorEl.textContent = post.creatorUsername || '-';
    if (timeEl) timeEl.textContent = timeAgo(post.createdDate);
    if (badgeEl) {
      badgeEl.innerHTML = type === 'sale'
        ? '<span class="post-type-badge sale">' + (lang() === 'en' ? 'Sales Post' : 'ရောင်းရန်ပို့စ်') + '</span>'
        : '<span class="post-type-badge request">' + (lang() === 'en' ? 'Buy Request' : 'ဝယ်လိုမှု') + '</span>';
    }
    if (descEl) descEl.textContent = post.description || '';

    var photoEl = document.getElementById('postDetailPhoto');
    if (photoEl) {
      if (post.photoUrl) {
        photoEl.src = post.photoUrl;
        photoEl.style.display = '';
      } else {
        photoEl.removeAttribute('src');
        photoEl.style.display = 'none';
      }
    }

    var chips = '';
    chips += type === 'sale'
      ? chip('bi-tag-fill', (lang() === 'en' ? 'Price: ' : 'ဈေးနှုန်း: ') + (post.price != null ? bnum(post.price) : '-') + ' / ' + priceUnitLabel(post.priceUnit))
      : chip('bi-boxes', buyQtyLabel(post));
    if (type === 'sale') {
      if (post.quantity != null) chips += chip('bi-boxes', (lang() === 'en' ? 'Qty: ' : 'အရေအတွက်: ') + bnum(post.quantity));
      if (post.averageWeight != null) chips += chip('bi-rulers', (lang() === 'en' ? 'Avg wt: ' : 'ပျမ်းမျှ: ') + bnum(post.averageWeight) + ' ' + weightUnitLabel(post.weightUnit));
      if (post.farmAddress) chips += chip('bi-house', escapeHtml(post.farmAddress));
    }
    if (type === 'buy') {
      if (post.sizeWeight) chips += chip('bi-rulers', escapeHtml(post.sizeWeight));
      if (post.targetPrice != null) chips += chip('bi-tag-fill', (lang() === 'en' ? 'Target: ' : 'ရည်မှန်းစျေး: ') + bnum(post.targetPrice));
      if (post.requiredDate) chips += chip('bi-calendar-event', (lang() === 'en' ? 'Required by: ' : 'လိုအပ်သည့်ရက်: ') + bdate(post.requiredDate));
    }
    if (post.location) chips += chip('bi-geo-alt-fill', escapeHtml(post.location));
    if (post.contactPhone) chips += chip('bi-telephone-fill', escapeHtml(post.contactPhone));

    if (chipsEl) chipsEl.innerHTML = chips;

    detailPost = type === 'sale' ? post : null;
    var orderBtn = document.getElementById('postDetailOrderBtn');
    if (orderBtn) {
      // Sell posts only, and only while a total can be computed and there is
      // stock left to order -- see isOrderablePost().
      var orderable = type === 'sale' && isOrderablePost(post);
      orderBtn.style.display = orderable ? '' : 'none';
    }

    postDetailModal.show();
  }

  // ---- ordering ----------------------------------------------------------

  // Mirrors MarketplaceOrderServiceImpl.computeTotal exactly. If the two ever
  // drift, the server's number wins -- this is a preview so the buyer knows
  // what to transfer, not the figure the order is stored with.
  var KG_PER_VISS = 1.63293;

  // Wholesale/bulk platform -- mirrors
  // MarketplaceOrderServiceImpl.MIN_ORDER_QUANTITY.
  var MIN_ORDER_QUANTITY = 100;

  // The hard cap on an order's total -- mirrors
  // MarketplaceOrderServiceImpl.MAX_ORDER_TOTAL, which is the authoritative
  // check; this is the earlier, friendlier stop.
  var MAX_ORDER_TOTAL = 5000000;

  // KPay's own limit on a single transfer -- mirrors
  // MarketplaceOrderServiceImpl.PER_TRANSFER_LIMIT. An order above this has
  // to be split into multiple slip rows; renderSlipRows() uses it to decide
  // how many.
  var PER_TRANSFER_LIMIT = 1000000;

  function computeTotal(post, quantity) {
    if (!post || !quantity || post.price == null) return null;
    if (post.priceUnit === 'PER_BIRD') return Number(post.price) * quantity;
    if (post.averageWeight == null || Number(post.averageWeight) <= 0) return null;
    var weightInViss = post.weightUnit === 'KG'
      ? Number(post.averageWeight) / KG_PER_VISS
      : Number(post.averageWeight);
    return Number(post.price) * weightInViss * quantity;
  }

  function readOrderQuantity() {
    var el = document.getElementById('orderQuantityInput');
    var raw = el ? el.value.trim() : '';
    if (!raw) return null;
    var latin = window.BurmeseNumerals ? window.BurmeseNumerals.toLatinDigits(raw) : raw;
    var n = parseInt(latin, 10);
    return isNaN(n) || n <= 0 ? null : n;
  }

  function money(value) {
    if (value == null) return '-';
    return bnum(Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  // Minimum number of KPay transfers an order of this total could possibly
  // need -- mirrors MarketplaceOrderServiceImpl.requiredSlipCount exactly
  // (ceil(total / PER_TRANSFER_LIMIT), floored at 1). This is only a floor:
  // the buyer may need MORE rows than this if they don't split the total
  // evenly (e.g. a 27-lakh order paid as 7L + 5L + ... needs a 4th row,
  // since the 15L left after the first two rows can't fit in one <=10L
  // transfer) -- adjustSlipRowsForTotal() grows the table to match.
  function requiredSlipCount(total) {
    return Math.max(Math.ceil(total / PER_TRANSFER_LIMIT), 1);
  }

  // The order/offer total the slip table is currently being validated
  // against -- read by each row's amount-input listener (added in
  // buildSlipRow) so it can call adjustSlipRowsForTotal without needing to
  // be re-wired every time the total changes. null while the section is
  // hidden (no post/quantity chosen yet, or the total is over the cap).
  var currentSlipTotal = null;

  // Reads a slip row's amount as a plain number, treating anything blank or
  // non-positive as "not yet filled in" (0) -- this is what
  // adjustSlipRowsForTotal uses to tell an in-progress row from a completed
  // one.
  function getSlipRowAmount(tr) {
    var el = tr.querySelector('.order-slip-amount');
    if (!el || !el.value.trim()) return 0;
    var v = Number(el.value.trim());
    return isNaN(v) || v <= 0 ? 0 : v;
  }

  // Fixes up the "#." column after rows are added/removed dynamically.
  function renumberSlipRows(tbody) {
    var rows = tbody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var numTd = rows[i].querySelector('td');
      if (numTd) numTd.textContent = bnum(i + 1);
    }
  }

  // Grows or trims the slip table to match what the buyer has actually
  // entered so far, and keeps orderSlipCountHint showing the running
  // remaining balance. Called on every keystroke in any amount field (see
  // buildSlipRow) and once right after the table is (re)built.
  //
  // - If every row already holds a transfer but the rows don't yet sum to
  //   the total, one more empty row is appended -- this is what lets an
  //   uneven split (7L + 5L + ... on a 27L order) keep going past the
  //   equal-split minimum from requiredSlipCount.
  // - If the rows already sum to the total (or more -- collectSlipRows
  //   rejects that at submit time), any empty trailing rows are removed,
  //   except one the buyer currently has focus in.
  function adjustSlipRowsForTotal(total) {
    var tbody = document.getElementById('orderSlipRows');
    var hint = document.getElementById('orderSlipCountHint');
    if (!tbody) return;
    var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
    if (total == null || rows.length === 0) {
      if (hint) hint.textContent = '';
      return;
    }

    var sum = 0;
    var emptyCount = 0;
    for (var i = 0; i < rows.length; i++) {
      var amount = getSlipRowAmount(rows[i]);
      sum += amount;
      if (amount === 0) emptyCount++;
    }
    var remaining = total - sum;

    if (remaining > 0.5 && emptyCount === 0) {
      var newRow = buildSlipRow(rows.length);
      tbody.appendChild(newRow);
      rows.push(newRow);
    } else if (remaining <= 0.5 && emptyCount > 0) {
      for (var j = rows.length - 1; j >= 1; j--) {
        if (getSlipRowAmount(rows[j]) > 0) break;
        if (rows[j].contains(document.activeElement)) continue;
        tbody.removeChild(rows[j]);
        rows.pop();
      }
    }
    renderedSlipCount = rows.length;
    renumberSlipRows(tbody);

    if (hint) {
      // Three states: still short (remaining > 0), over-filled (remaining <
      // 0 -- the buyer typed more across the rows than the order actually
      // costs), or exactly matched. Only the middle one is an error --
      // collectSlipRows() also refuses this at submit time, but that toast
      // only fires after the buyer clicks the submit button, so this inline
      // warning catches it the moment it happens instead.
      var overBy = -remaining;
      hint.classList.toggle('text-danger', overBy > 0.5);
      hint.classList.toggle('text-muted', overBy <= 0.5);
      if (remaining > 0.5) {
        hint.textContent = 'အနည်းဆုံး ငွေလွှဲမှု ' + bnum(requiredSlipCount(total)) + ' ကြိမ် လိုအပ်ပါသည် (တစ်ကြိမ်လျှင် အများဆုံး ' +
          bnum(PER_TRANSFER_LIMIT) + ' ကျပ်)။ ယခုအထိ ' + money(sum) + ' ကျပ် ဖြည့်ပြီး — ကျန်ငွေ ' +
          money(remaining) + ' ကျပ်။';
      } else if (overBy > 0.5) {
        hint.textContent = 'ထည့်သွင်းထားသော ပမာဏသည် စုစုပေါင်းကျသင့်ငွေထက် ' + money(overBy) + ' ကျပ် ကျော်လွန်နေပါသည်။';
      } else {
        hint.textContent = 'ပြေစာများ စုစုပေါင်း ' + money(sum) + ' ကျပ် ပြည့်စုံပါပြီ။';
      }
    }
  }

  // Strips anything that isn't a digit as the buyer types (letters, symbols,
  // pasted junk) and flags amounts over PER_TRANSFER_LIMIT -- both live,
  // inline, on the row itself, on top of the authoritative checks
  // collectSlipRows still runs at submit time. amountInput.value already
  // reads/writes ASCII regardless of the Myanmar digits on screen (the
  // data-my-digits-input per-instance accessor -- see
  // shared/assets/js/myanmar-numeral-display.js), so this can sanitize
  // without fighting that override.
  function sanitizeSlipAmount(amountInput, errorEl) {
    var raw = amountInput.value;
    var cleaned = raw.replace(/[^0-9]/g, '');
    var hadInvalidChars = cleaned !== raw;
    if (hadInvalidChars) {
      var caretAtEnd = amountInput.selectionStart === raw.length;
      amountInput.value = cleaned;
      if (caretAtEnd) {
        try { amountInput.setSelectionRange(cleaned.length, cleaned.length); } catch (e) { /* unsupported type */ }
      }
    }

    var numeric = cleaned === '' ? null : Number(cleaned);
    var overLimit = numeric != null && numeric > PER_TRANSFER_LIMIT;

    if (errorEl) {
      if (hadInvalidChars) {
        errorEl.textContent = 'ဂဏန်းများသာ ရိုက်ထည့်ပါ။';
        errorEl.style.display = '';
      } else if (overLimit) {
        errorEl.textContent = 'ပမာဏသည် ၁၀ သိန်းထက် ကျော်လွန်နေပါသည်။ တစ်ကြိမ်လျှင် အများဆုံး ' +
          bnum(PER_TRANSFER_LIMIT) + ' ကျပ် (၁၀ သိန်း) သာ လွှဲနိုင်ပါသည်။';
        errorEl.style.display = '';
      } else {
        errorEl.style.display = 'none';
      }
    }
    amountInput.classList.toggle('is-invalid', hadInvalidChars || overLimit);
  }

  // One <tr> per KPay transfer: amount, transaction reference (last 6
  // digits only, same convention as the farmer-side Premium payment form's
  // transactionLast6 field), slip image. data-my-digits-input is enough on
  // its own -- shared/assets/js/myanmar-numeral-display.js wires it
  // automatically via its MutationObserver the moment this row is appended,
  // same as any statically-declared field.
  function buildSlipRow(index) {
    var tr = document.createElement('tr');

    var numTd = document.createElement('td');
    numTd.textContent = bnum(index + 1);

    var amountInput = document.createElement('input');
    amountInput.type = 'text';
    amountInput.inputMode = 'decimal';
    amountInput.setAttribute('data-my-digits-input', '');
    amountInput.className = 'form-control form-control-sm order-slip-amount';
    amountInput.placeholder = 'ဥပမာ - ၁၀၀၀၀၀၀';
    var amountError = document.createElement('div');
    amountError.className = 'slip-field-error';
    // Re-evaluates the row count/remaining-balance hint against
    // currentSlipTotal on every keystroke -- see adjustSlipRowsForTotal.
    amountInput.addEventListener('input', function () {
      sanitizeSlipAmount(amountInput, amountError);
      adjustSlipRowsForTotal(currentSlipTotal);
    });
    var amountTd = document.createElement('td');
    amountTd.appendChild(amountInput);
    amountTd.appendChild(amountError);

    var refInput = document.createElement('input');
    refInput.type = 'text';
    refInput.inputMode = 'numeric';
    refInput.maxLength = 6;
    refInput.setAttribute('data-my-digits-input', '');
    refInput.className = 'form-control form-control-sm order-slip-reference';
    refInput.placeholder = 'ဥပမာ - ၇၃၄၅၁၂';
    var refTd = document.createElement('td');
    refTd.appendChild(refInput);

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = window.ImageFileValidation ? window.ImageFileValidation.ACCEPT_ATTR : '.jpg,.jpeg,.png,image/jpeg,image/png';
    fileInput.className = 'form-control form-control-sm order-slip-file';
    var fileTd = document.createElement('td');
    fileTd.appendChild(fileInput);

    tr.appendChild(numTd);
    tr.appendChild(amountTd);
    tr.appendChild(refTd);
    tr.appendChild(fileTd);
    return tr;
  }

  // Rebuilds the slip table only when the minimum row COUNT changes -- not
  // on every keystroke of the quantity input -- so a buyer who has already
  // filled in several rows doesn't lose that work over a one-bird quantity
  // tweak that doesn't actually change how many transfers are needed at
  // minimum. adjustSlipRowsForTotal (called right after, from
  // applyOrderTotalGate) is what grows/trims the table beyond this minimum
  // as the buyer's entries change.
  var renderedSlipCount = 0;
  function renderSlipRows(count) {
    var tbody = document.getElementById('orderSlipRows');
    if (!tbody) return;
    if (count === renderedSlipCount) return;
    tbody.innerHTML = '';
    for (var i = 0; i < count; i++) tbody.appendChild(buildSlipRow(i));
    renderedSlipCount = count;
  }

  // Hides the payment/slip section and shows the "over the cap" notice once
  // the live total exceeds MAX_ORDER_TOTAL; otherwise (re)builds the slip
  // table for the current total. Returns whether the gate is currently
  // closed, so saveOrder() can refuse to submit even if this was somehow
  // bypassed client-side (the server re-checks authoritatively regardless).
  function applyOrderTotalGate(total) {
    var tooLarge = total != null && total > MAX_ORDER_TOTAL;
    var notice = document.getElementById('orderMaxAmountNotice');
    var fields = document.getElementById('orderCheckoutFields');
    var saveBtn = document.getElementById('saveOrderBtn');
    if (notice) notice.style.display = tooLarge ? '' : 'none';
    if (fields) fields.style.display = tooLarge ? 'none' : '';
    if (saveBtn) saveBtn.disabled = tooLarge;
    currentSlipTotal = tooLarge || total == null ? null : total;
    renderSlipRows(tooLarge || total == null ? 0 : requiredSlipCount(total));
    adjustSlipRowsForTotal(currentSlipTotal);
    return tooLarge;
  }

  function refreshOrderTotal() {
    var priceLine = document.getElementById('orderPriceLine');
    var totalLine = document.getElementById('orderTotalLine');
    if (!orderPost) return;

    if (priceLine) {
      var weightPart = orderPost.averageWeight != null
        ? ' • ပျမ်းမျှ ' + bnum(orderPost.averageWeight) + ' ' + weightUnitLabel(orderPost.weightUnit)
        : '';
      priceLine.textContent = 'ဈေးနှုန်း: ' + money(orderPost.price) + ' ကျပ် / ' +
        priceUnitLabel(orderPost.priceUnit) + weightPart;
    }

    var quantity = readOrderQuantity();
    var total = computeTotal(orderPost, quantity);
    if (totalLine) {
      totalLine.textContent = total == null
        ? 'စုစုပေါင်း: -'
        : 'စုစုပေါင်း: ' + money(total) + ' ကျပ်';
    }
    applyOrderTotalGate(total);
  }

  // The seller's saved payment methods for the post currently being ordered,
  // keyed by id so the dropdown's change handler can look one up without
  // another request.
  var orderPaymentMethods = [];

  function renderOrderPaymentMethods(methods) {
    var select = document.getElementById('orderPaymentMethodSelect');
    if (!select) return;
    orderPaymentMethods = methods || [];

    if (orderPaymentMethods.length === 0) {
      select.innerHTML = '<option value="">' +
        (methods === null ? 'တင်နေသည်...' : 'ရောင်းသူက ငွေလွှဲနည်းလမ်း သိမ်းမထားပါ') +
        '</option>';
      select.disabled = true;
      showOrderPaymentDetail(null);
      return;
    }

    select.disabled = false;
    select.innerHTML = '<option value="">ရွေးချယ်ပါ</option>' +
      orderPaymentMethods.map(function (m) {
        return '<option value="' + m.id + '">' + escapeHtml(m.methodName) + '</option>';
      }).join('');

    // Preselect when there is only one -- nothing to choose between.
    if (orderPaymentMethods.length === 1) {
      select.value = String(orderPaymentMethods[0].id);
      showOrderPaymentDetail(orderPaymentMethods[0]);
    } else {
      showOrderPaymentDetail(null);
    }
  }

  function showOrderPaymentDetail(method) {
    var box = document.getElementById('orderPaymentDetail');
    var numberEl = document.getElementById('orderPaymentNumber');
    var nameEl = document.getElementById('orderPaymentAccountName');
    if (!box) return;
    if (!method) {
      box.style.display = 'none';
      return;
    }
    if (numberEl) numberEl.textContent = bnum(method.accountNumber);
    if (nameEl) nameEl.textContent = method.accountName ? 'အမည် — ' + method.accountName : '';
    box.style.display = '';
  }

  function findPaymentMethod(id) {
    for (var i = 0; i < orderPaymentMethods.length; i++) {
      if (String(orderPaymentMethods[i].id) === String(id)) return orderPaymentMethods[i];
    }
    return null;
  }

  function loadBuyerProfile() {
    if (buyerProfile || !window.GuestUI || !window.GuestUI.authFetch) return Promise.resolve(null);
    return window.GuestUI.authFetch('/api/v1/users/me')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { buyerProfile = data; return data; })
      .catch(function () { return null; });
  }

  function openOrderModal(post) {
    if (!orderModal || !post) return;
    orderPost = post;

    var form = document.getElementById('orderForm');
    if (form) form.reset();
    var idEl = document.getElementById('orderSalesPostId');
    if (idEl) idEl.value = post.id;
    var titleEl = document.getElementById('orderTargetTitle');
    if (titleEl) titleEl.textContent = post.title || '';
    var hintEl = document.getElementById('orderStockHint');
    if (hintEl) {
      hintEl.textContent = post.quantity != null
        ? 'ကျန်ရှိ ' + bnum(post.quantity) + ' ကောင်'
        : '';
    }
    // Forces renderSlipRows() to rebuild from scratch for this post, rather
    // than reusing whatever row count/entries the previous post left behind.
    renderedSlipCount = -1;
    var slipRows = document.getElementById('orderSlipRows');
    if (slipRows) slipRows.innerHTML = '';
    renderOrderPaymentMethods(null);
    showOrderPaymentDetail(null);
    refreshOrderTotal();

    window.GuestUI.authFetch('/api/v1/sales-posts/' + post.id + '/payment-methods')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(renderOrderPaymentMethods)
      .catch(function () { renderOrderPaymentMethods([]); });

    loadBuyerProfile().then(function () {
      if (!buyerProfile) return;
      var nameEl = document.getElementById('orderBuyerNameInput');
      var phoneEl = document.getElementById('orderBuyerPhoneInput');
      var locEl = document.getElementById('orderBuyerLocationInput');
      if (nameEl && !nameEl.value) nameEl.value = buyerProfile.fullName || '';
      if (phoneEl && !phoneEl.value) phoneEl.value = buyerProfile.phoneNumber || '';
      if (locEl && !locEl.value) locEl.value = buyerProfile.location || '';
    });

    if (postDetailModal) postDetailModal.hide();
    orderModal.show();
  }

  // Reads and validates the current slip rows against the order's known
  // total. Returns { entries: [{transferAmount, transactionReference}, ...],
  // files: [File, ...] } on success (entries[i] pairs with files[i], the
  // same positional contract MarketplaceOrderServiceImpl.buildPaymentSlips
  // expects), or null (after toasting the specific reason) on failure.
  function collectSlipRows(total) {
    var rows = document.querySelectorAll('#orderSlipRows tr');
    if (rows.length === 0) {
      window.GuestUI.toast('ငွေလွှဲပြေစာ အချက်အလက် ဖြည့်ပါ။',
        'Fill in the payment slip details.', 'bi-exclamation-triangle-fill');
      return null;
    }

    var entries = [];
    var files = [];
    var sum = 0;

    for (var i = 0; i < rows.length; i++) {
      var rowNumber = i + 1;
      var amountEl = rows[i].querySelector('.order-slip-amount');
      var refEl = rows[i].querySelector('.order-slip-reference');
      var fileEl = rows[i].querySelector('.order-slip-file');

      // amountEl.value already reads back ASCII -- data-my-digits-input's
      // per-instance getter guarantees that regardless of the Myanmar digits
      // on screen (see shared/assets/js/myanmar-numeral-display.js).
      var amount = Number(amountEl ? amountEl.value.trim() : '');
      if (!amountEl || !amountEl.value.trim() || isNaN(amount) || amount <= 0) {
        window.GuestUI.toast('ပြေစာ ' + bnum(rowNumber) + ' — ပမာဏကို မှန်ကန်စွာ ဖြည့်ပါ။',
          'Slip ' + rowNumber + ': enter a valid amount.', 'bi-exclamation-triangle-fill');
        return null;
      }
      if (amount > PER_TRANSFER_LIMIT) {
        window.GuestUI.toast(
          'ပြေစာ ' + bnum(rowNumber) + ' — တစ်ကြိမ်လျှင် အများဆုံး ' + bnum(PER_TRANSFER_LIMIT) + ' ကျပ်သာ KPay ဖြင့် လွှဲနိုင်ပါသည်။',
          'Slip ' + rowNumber + ': a single KPay transfer cannot exceed ' + PER_TRANSFER_LIMIT + ' MMK.',
          'bi-exclamation-triangle-fill');
        return null;
      }

      var reference = refEl ? refEl.value.trim() : '';
      if (!reference) {
        window.GuestUI.toast('ပြေစာ ' + bnum(rowNumber) + ' — ငွေလွှဲနံပါတ် (နောက်ဆုံး ဂဏန်း ၆ လုံး) ဖြည့်ပါ။',
          'Slip ' + rowNumber + ': enter the last 6 digits of the transaction number.', 'bi-exclamation-triangle-fill');
        return null;
      }

      var file = fileEl && fileEl.files && fileEl.files[0];
      if (!file) {
        window.GuestUI.toast('ပြေစာ ' + bnum(rowNumber) + ' — ပြေစာပုံ တင်ပါ။',
          'Slip ' + rowNumber + ': upload the slip image.', 'bi-exclamation-triangle-fill');
        return null;
      }
      if (window.ImageFileValidation && !window.ImageFileValidation.isAllowedImage(file)) {
        window.GuestUI.toast('ပြေစာ ' + bnum(rowNumber) + ' — ' + window.ImageFileValidation.MY_ERROR,
          'Slip ' + rowNumber + ': ' + window.ImageFileValidation.EN_ERROR, 'bi-exclamation-triangle-fill');
        return null;
      }

      sum += amount;
      entries.push({ transferAmount: amount, transactionReference: reference });
      files.push(file);
    }

    // Half a kyat of slack absorbs plain-float arithmetic drift (computeTotal
    // and the amounts above are both ordinary JS numbers) without masking a
    // real mismatch -- MarketplaceOrderServiceImpl does the same comparison
    // in exact BigDecimal, so this is only ever looser, never the actual gate.
    if (Math.abs(sum - total) > 0.5) {
      window.GuestUI.toast(
        'ပြေစာများ၏ စုစုပေါင်း (' + money(sum) + ' ကျပ်) သည် အော်ဒါ စုစုပေါင်း (' + money(total) + ' ကျပ်) နှင့် မကိုက်ညီပါ။',
        'The slips total ' + sum + ' MMK, which does not match the order total of ' + total + ' MMK.',
        'bi-exclamation-triangle-fill');
      return null;
    }

    return { entries: entries, files: files };
  }

  function saveOrder() {
    if (!orderPost) return;

    var quantity = readOrderQuantity();
    if (!quantity) {
      window.GuestUI.toast('အရေအတွက်ကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid quantity.', 'bi-exclamation-triangle-fill');
      return;
    }
    // The platform is wholesale/bulk only -- mirrors
    // MarketplaceOrderServiceImpl.MIN_ORDER_QUANTITY, which is the
    // authoritative check; this just saves the buyer a round trip.
    if (quantity < MIN_ORDER_QUANTITY) {
      window.GuestUI.toast('အနည်းဆုံး ကြက် ' + bnum(MIN_ORDER_QUANTITY) + ' ကောင် မှစတင် မှာယူနိုင်ပါသည်။',
        'Minimum order quantity is ' + MIN_ORDER_QUANTITY + ' birds.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (orderPost.quantity != null && quantity > orderPost.quantity) {
      window.GuestUI.toast('ကျန်ရှိသည့် အရေအတွက်ထက် ပိုမတောင်းဆိုနိုင်ပါ။',
        'Quantity exceeds the stock left on this post.', 'bi-exclamation-triangle-fill');
      return;
    }

    var total = computeTotal(orderPost, quantity);
    // Belt-and-braces against applyOrderTotalGate somehow having been
    // bypassed (e.g. a stale total from before the quantity changed) --
    // MarketplaceOrderServiceImpl.MAX_ORDER_TOTAL is what actually enforces
    // this.
    if (applyOrderTotalGate(total)) {
      window.GuestUI.toast('အော်ဒါ စုစုပေါင်းသည် ၅၀ သိန်း ထက် ကျော်နေပါသည်။ ကျေးဇူးပြု၍ အရေအတွက် လျှော့ချပါ။',
        'Maximum order total is ' + MAX_ORDER_TOTAL + ' MMK. Please reduce the quantity.',
        'bi-exclamation-triangle-fill');
      return;
    }
    if (total == null) {
      window.GuestUI.toast('စုစုပေါင်း တွက်ချက်၍ မရပါ။', 'Could not compute the order total.', 'bi-exclamation-triangle-fill');
      return;
    }

    var slipData = collectSlipRows(total);
    if (!slipData) return;

    var nameEl = document.getElementById('orderBuyerNameInput');
    var phoneEl = document.getElementById('orderBuyerPhoneInput');
    var locEl = document.getElementById('orderBuyerLocationInput');
    var phone = phoneEl ? phoneEl.value.trim() : '';
    if (!phone) {
      window.GuestUI.toast('ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။', 'A contact phone number is required.', 'bi-exclamation-triangle-fill');
      return;
    }

    var methodSelect = document.getElementById('orderPaymentMethodSelect');
    var methodId = methodSelect ? methodSelect.value : '';
    // Only block when the seller actually published methods to choose from --
    // a seller with none on file is a valid (if inconvenient) case the server
    // accepts, so don't strand the buyer here.
    if (!methodId && orderPaymentMethods.length > 0) {
      window.GuestUI.toast('ငွေလွှဲရမည့် နည်းလမ်း ရွေးချယ်ပါ။',
        'Select the payment method you transferred to.', 'bi-exclamation-triangle-fill');
      return;
    }

    var formData = new FormData();
    formData.append('salesPostId', orderPost.id);
    formData.append('quantity', quantity);
    formData.append('paymentSlipsJson', JSON.stringify(slipData.entries));
    slipData.files.forEach(function (file) { formData.append('paymentSlipImages', file); });
    if (methodId) formData.append('sellerPaymentMethodId', methodId);
    if (nameEl && nameEl.value.trim()) formData.append('buyerName', nameEl.value.trim());
    formData.append('buyerPhone', phone);
    if (locEl && locEl.value.trim()) formData.append('buyerLocation', locEl.value.trim());

    var saveBtn = document.getElementById('saveOrderBtn');
    if (saveBtn) saveBtn.disabled = true;

    window.GuestUI.authFetch('/api/v1/marketplace-orders', { method: 'POST', body: formData })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'အော်ဒါ တင်၍ မရပါ။';
          window.GuestUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (orderModal) orderModal.hide();
        var form = document.getElementById('orderForm');
        if (form) form.reset();
        lastSalesPostsJson = null; // force a re-render: stock may have moved
        loadSalesPosts(false);
        window.GuestUI.toast('အော်ဒါ တင်ပြီးပါပြီ။ ရောင်းသူ၏ အတည်ပြုချက်ကို စောင့်ပါ။',
          'Order placed. Waiting for the seller to confirm.');
      })
      .catch(function () {
        window.GuestUI.toast('အော်ဒါ တင်၍ မရပါ။', 'Failed to place the order.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        if (saveBtn) saveBtn.disabled = false;
      });
  }

  function findPost(type, id) {
    var list = type === 'sale' ? salesPosts : buyRequests;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function loadSalesPosts(isInitialLoad) {
    var grid = document.getElementById('salesPostsGrid');
    if (!window.GuestUI || !window.GuestUI.authFetch) return;

    window.GuestUI.authFetch('/api/v1/sales-posts')
      .then(function (response) {
        if (!response.ok) throw new Error('Request failed: ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastSalesPostsJson) return;
        lastSalesPostsJson = json;
        salesPosts = data;
        renderSalesPosts();
      })
      .catch(function () {
        if (!isInitialLoad) return;
        salesPosts = [];
        if (grid) {
          gridErrorState(grid, lang() === 'en'
            ? 'Failed to load sales posts. Try again later.'
            : 'ရောင်းရန်ပို့စ်များ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
        }
      });
  }

  // Buy requests are readable by any authenticated account (SecurityConfig
  // leaves GET /api/v1/buy-requests to anyRequest().authenticated() --
  // Chicken Buyers are never blocked here), so this follows the exact same
  // load/diff/render shape as loadSalesPosts() above. An earlier version of
  // this function special-cased a 403 into a permanent "not available for
  // Chicken Buyer accounts" message; that response can no longer happen for
  // this endpoint, and hard-coding it as if it always could was actively
  // misleading -- a buyer with a genuinely empty feed saw the same "locked"
  // message as one who was actually being blocked. Any real failure now
  // falls through to the generic retry message below, same as every other
  // feed on this page.
  function loadBuyRequests(isInitialLoad) {
    var grid = document.getElementById('buyRequestsGrid');
    if (!window.GuestUI || !window.GuestUI.authFetch) return;

    window.GuestUI.authFetch('/api/v1/buy-requests')
      .then(function (response) {
        if (!response.ok) throw new Error('Request failed: ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastBuyRequestsJson) return;
        lastBuyRequestsJson = json;
        buyRequests = data;
        renderBuyRequests();
      })
      .catch(function () {
        if (!isInitialLoad) return;
        buyRequests = [];
        if (grid) {
          gridErrorState(grid, lang() === 'en'
            ? 'Failed to load buy requests. Try again later.'
            : 'ဝယ်လိုမှုများ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
        }
      });
  }

  function switchTab(tab) {
    document.querySelectorAll('#marketplaceTabs button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.marketplace-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var saleFilter = document.getElementById('salesLocationFilter');
    if (saleFilter && window.MyanmarLocations) {
      window.MyanmarLocations.populateSelect(saleFilter, { placeholder: 'တိုင်းဒေသကြီး/ပြည်နယ် အားလုံး' });
      saleFilter.addEventListener('change', function () {
        saleLocationFilter = this.value;
        renderSalesPosts();
      });
    }

    loadSalesPosts(true);
    loadBuyRequests(true);

    on('marketplaceTabs', 'click', function (e) {
      var btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    on('postDetailOrderBtn', 'click', function () {
      if (detailPost) openOrderModal(detailPost);
    });
    on('orderQuantityInput', 'input', refreshOrderTotal);
    on('saveOrderBtn', 'click', saveOrder);

    on('orderPaymentMethodSelect', 'change', function () {
      showOrderPaymentDetail(findPaymentMethod(this.value));
    });

    on('orderPaymentCopyBtn', 'click', function () {
      var method = findPaymentMethod(
        (document.getElementById('orderPaymentMethodSelect') || {}).value);
      if (!method || !navigator.clipboard) return;
      // Latin digits on the clipboard, not the Burmese ones on screen -- this
      // gets pasted into a wallet app, which only accepts ASCII.
      navigator.clipboard.writeText(method.accountNumber).then(function () {
        window.GuestUI.toast('ဖုန်းနံပါတ် ကူးယူပြီးပါပြီ။', 'Number copied.');
      }).catch(function () { /* clipboard blocked -- the number is on screen anyway */ });
    });


    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.post-detail-btn');
      if (!btn) return;
      e.preventDefault();
      var type = btn.getAttribute('data-type');
      var id = Number(btn.getAttribute('data-id'));
      var post = findPost(type, id);
      if (post) {
        showPostDetail(post, type);
      }
    });

    document.addEventListener('dashboardlangchange', function () {
      renderSalesPosts();
      if (buyRequests) renderBuyRequests();
    });

    setInterval(function () {
      if (document.hidden) return;
      loadSalesPosts(false);
      loadBuyRequests(false);
    }, 3000);
  });
})();