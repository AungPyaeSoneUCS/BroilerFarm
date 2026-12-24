/*Farmer page*/
/* ==========================================================================
   Broiler Farming System — Farmer (Poultry Farmer) Marketplace
   Farmers can create BOTH Sales Posts and Buy Requests. Both go to
   PENDING and only become publicly visible after Admin approval
   (SalesPostServiceImpl / BuyRequestServiceImpl have no posting-privilege
   gate anymore -- visibility is controlled by admin approval instead).

   Wired directly to the real farmer/marketplace.jsp markup:
     Sales:  browse-only feed (#salesPostsGrid) + #postDetailModal. Creating
             a new sales post no longer happens here -- see
             farmer/fragments/posts-section.jspf and
             farmer/assets/js/posts-section.js, reached from Profile >
             ပို့စ်များ, which also owns closing/hiding a post.
     Buy:    #addBuyRequestBtn  #buyRequestModal  #buyRequestForm
             #buyRequestLocationInput (select) #buyRequestPhoneInput
             #buyRequestDescriptionInput #buyRequestQuantityInput
             #buyRequestSizeInput #buyRequestTargetPriceInput
             #buyRequestRequiredDateInput #buyRequestPhotoInput (optional)
             #saveBuyRequestBtn (title auto-derived from description)
     Offer:  #offerModal #offerForm #offerBatchInput (batch match)
             #offerPriceInput #offerQuantityInput #offerMessageInput
             #saveOfferBtn (+ .make-offer-btn on each demand card)
   No DOM injection -- previous versions of this file guessed at markup
   that didn't match the real JSP and built a second, duplicate "New
   Sales Post" button/modal instead of wiring up the real one. Removed.

   Requires shared/assets/js/myanmar-locations.js and
   shared/assets/js/burmese-numerals.js loaded before this file (for the
   Location dropdowns and Quantity/Price Burmese-numeral input).
   ========================================================================== */

(function () {
  // Wholesale/bulk platform -- mirrors
  // BuyRequestOfferServiceImpl.MIN_ORDER_QUANTITY.
  var MIN_ORDER_QUANTITY = 100;

  var salesPosts = [];
  var buyRequests = [];
  var lastSalesPostsJson = null;
  var lastBuyRequestsJson = null;
  var saleLocationFilter = '';    // Division/State filter for the sell feed

  // NOTE: Sellers (Poultry Farmers) view buy/demand posts in read-only mode and
  // cannot create them -- buy-post creation lives in the Guest/Buyer shell.
  var postDetailModalEl = document.getElementById('postDetailModal');
  var postDetailModal = postDetailModalEl ? new bootstrap.Modal(postDetailModalEl) : null;
  var offerModalEl = document.getElementById('offerModal');
  var offerModal = offerModalEl ? new bootstrap.Modal(offerModalEl) : null;
  var myBatches = [];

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

  function chip(iconClass, label) {
    return '<span class="post-chip"><i class="bi ' + iconClass + '"></i> ' + label + '</span>';
  }

  function bnum(value) {
    // Safe Burmese-digit formatter -- falls back to the raw value if
    // BurmeseNumerals somehow isn't loaded, instead of throwing.
    if (value == null) return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : value;
  }

  function bdate(dateString) {
    if (!dateString) return '-';
    var d = new Date(dateString);
    if (isNaN(d.getTime())) return '-';
    // yyyy-mm-dd in Burmese digits.
    var iso = d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
    return bnum(iso);
  }

  function priceUnitLabel(unit) {
    if (unit === 'PER_BIRD') return lang() === 'en' ? 'per bird' : 'တစ်ကောင်';
    return lang() === 'en' ? 'per viss' : 'တစ်ပိဿာ';
  }

  function weightUnitLabel(unit) {
    if (unit === 'KG') return lang() === 'en' ? 'kg' : 'ကီလို';
    return lang() === 'en' ? 'viss' : 'ပိဿာ';
  }

  // ---------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------

  function gridErrorState(grid, message) {
    grid.innerHTML = '<div class="col-12 empty-state">' +
      '<i class="bi bi-exclamation-triangle-fill"></i>' +
      '<p>' + escapeHtml(message) + '</p>' +
      '</div>';
  }

  function filteredSalesPosts() {
    if (!saleLocationFilter) return salesPosts;
    return salesPosts.filter(function (p) { return p.location === saleLocationFilter; });
  }

  function renderSalesPosts() {
    var grid = document.getElementById('salesPostsGrid');
    if (!grid) return;

    var posts = filteredSalesPosts();
    if (posts.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-tag-fill"></i>' +
        '<p>' + (lang() === 'en' ? 'No sales posts yet.' : 'ရောင်းရန်ပို့စ် မရှိသေးပါ။') + '</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = posts.map(function (p) {
      var qtyChip = p.quantity != null
        ? chip('bi-boxes', (lang() === 'en' ? 'Qty: ' : 'အရေအတွက်: ') + bnum(p.quantity))
        : '';
      return '<div class="col-12 col-lg-6">' +
        '<article class="post-card">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + renderAvatarHtml(p.creatorProfileImageUrl, p.creatorUsername, 'FARMER') + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(p.creatorUsername || '-') + '</div><div class="time">' + timeAgo(p.createdDate) + '</div></div>' +
        '<span class="post-type-badge sale">' + (lang() === 'en' ? 'Sales Post' : 'ရောင်းရန်ပို့စ်') + '</span>' +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(p.description || '') + '</p>' +
        '<div class="post-meta">' +
        '<span class="post-chip"><i class="bi bi-tag-fill"></i> ' + (p.price != null ? bnum(p.price) : '-') + '</span>' +
        qtyChip +
        '</div>' +
        '<div class="post-card-footer">' +
        '<button type="button" class="btn btn-outline btn-sm post-detail-btn" data-type="sale" data-id="' + p.id + '">' +
        '<i class="bi bi-eye"></i> ' + (lang() === 'en' ? 'View details' : 'အသေးစိတ်ကြည့်ရန်') + '</button>' +
        '</div>' +
        '</article>' +
        '</div>';
    }).join('');
  }

  function renderBuyRequests() {
    var grid = document.getElementById('buyRequestsGrid');
    if (!grid) return;

    if (buyRequests.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-boxes"></i>' +
        '<p>' + (lang() === 'en' ? 'No buy requests yet.' : 'ဝယ်လိုမှု မရှိသေးပါ။') + '</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = buyRequests.map(function (r) {
      var chips = '<span class="post-chip"><i class="bi bi-boxes"></i> ' +
        (lang() === 'en' ? 'Qty: ' : 'အရေအတွက်: ') + (r.quantity != null ? bnum(r.quantity) : '-') + '</span>';
      if (r.sizeWeight) chips += chip('bi-rulers', escapeHtml(r.sizeWeight));
      if (r.targetPrice != null) chips += chip('bi-tag-fill', (lang() === 'en' ? 'Target: ' : 'ရည်မှန်းစျေး: ') + bnum(r.targetPrice));
      if (r.requiredDate) chips += chip('bi-calendar-event', (lang() === 'en' ? 'By: ' : 'ရက်: ') + bdate(r.requiredDate));
      var activeBadge = '<span class="post-type-badge request">' + (lang() === 'en' ? 'Buy Post' : 'အဝယ်ပိုစ့်') + '</span>';
      var offerNote = r.offerCount > 0
        ? '<span class="post-chip"><i class="bi bi-chat-dots"></i> ' +
          (lang() === 'en' ? 'Offers: ' : 'ကမ်းလှမ်းချက်: ') + bnum(r.offerCount) + '</span>'
        : '';
      return '<div class="col-12 col-lg-6">' +
        '<article class="post-card">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + renderAvatarHtml(r.creatorProfileImageUrl, r.creatorUsername, 'GUEST') + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(r.creatorUsername || '-') + '</div><div class="time">' + timeAgo(r.createdDate) + '</div></div>' +
        activeBadge +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(r.description || '') + '</p>' +
        '<div class="post-meta">' + chips + offerNote + '</div>' +
        '<div class="post-card-footer d-flex gap-2">' +
        '<button type="button" class="btn btn-outline btn-sm post-detail-btn" data-type="buy" data-id="' + r.id + '">' +
        '<i class="bi bi-eye"></i> ' + (lang() === 'en' ? 'View details' : 'အသေးစိတ်ကြည့်ရန်') + '</button>' +
        '<button type="button" class="btn btn-gold btn-sm ms-auto make-offer-btn" data-id="' + r.id + '">' +
        '<i class="bi bi-send"></i> ' + (lang() === 'en' ? 'Make offer' : 'ကမ်းလှမ်းရန်') + '</button>' +
        '</div>' +
        '</article>' +
        '</div>';
    }).join('');
  }

  function showPostDetail(post, type) {
    if (!postDetailModal) return;

    document.getElementById('postDetailAvatar').innerHTML =
      renderAvatarHtml(post.creatorProfileImageUrl, post.creatorUsername, type === 'sale' ? 'FARMER' : 'GUEST');
    document.getElementById('postDetailAuthor').textContent = post.creatorUsername || '-';
    document.getElementById('postDetailTime').textContent = timeAgo(post.createdDate);
    document.getElementById('postDetailBadge').innerHTML = type === 'sale'
      ? '<span class="post-type-badge sale">' + (lang() === 'en' ? 'Sales Post' : 'ရောင်းရန်ပို့စ်') + '</span>'
      : '<span class="post-type-badge request">' + (lang() === 'en' ? 'Buy Request' : 'ဝယ်လိုမှု') + '</span>';
    document.getElementById('postDetailDescription').textContent = post.description || '';

    var photoEl = document.getElementById('postDetailPhoto');
    if (post.photoUrl) {
      photoEl.src = post.photoUrl;
      photoEl.style.display = '';
    } else {
      photoEl.removeAttribute('src');
      photoEl.style.display = 'none';
    }

    var chips = '';
    chips += type === 'sale'
      ? chip('bi-tag-fill', (lang() === 'en' ? 'Price: ' : 'ဈေးနှုန်း: ') + (post.price != null ? bnum(post.price) : '-') + ' / ' + priceUnitLabel(post.priceUnit))
      : chip('bi-boxes', (lang() === 'en' ? 'Qty: ' : 'အရေအတွက်: ') + (post.quantity != null ? bnum(post.quantity) : '-'));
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
    document.getElementById('postDetailChips').innerHTML = chips;

    postDetailModal.show();
  }

  function findPost(type, id) {
    var list = type === 'sale' ? salesPosts : buyRequests;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  // ---------------------------------------------------------------------
  // Data loading -- on failure this now shows a real error state instead
  // of leaving the "တင်နေသည်..." placeholder stuck forever.
  // ---------------------------------------------------------------------

  function loadSalesPosts(isInitialLoad) {
    var grid = document.getElementById('salesPostsGrid');
    window.DashboardUI.authFetch('/api/v1/sales-posts')
      .then(function (response) {
        if (!response.ok) throw new Error('Request failed: ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastSalesPostsJson) return; // nothing changed -- skip re-render
        lastSalesPostsJson = json;
        salesPosts = data;
        renderSalesPosts();
      })
      .catch(function () {
        // Only show an error state / toast on the very first load -- a
        // poll tick failing quietly (e.g. one dropped request) shouldn't
        // spam a toast every 3 seconds or wipe out a still-good grid.
        if (!isInitialLoad) return;
        salesPosts = [];
        if (grid) {
          gridErrorState(grid, lang() === 'en'
            ? 'Failed to load sales posts. Pull to refresh or try again later.'
            : 'ရောင်းရန်ပို့စ်များ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
        }
        window.DashboardUI.toast('ရောင်းရန်ပို့စ်များ တင်ရန် မအောင်မြင်ပါ။', 'Failed to load sales posts.', 'bi-exclamation-triangle-fill');
      });
  }

  function loadBuyRequests(isInitialLoad) {
    var grid = document.getElementById('buyRequestsGrid');
    window.DashboardUI.authFetch('/api/v1/buy-requests')
      .then(function (response) {
        if (!response.ok) throw new Error('Request failed: ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var json = JSON.stringify(data);
        if (json === lastBuyRequestsJson) return; // nothing changed -- skip re-render
        lastBuyRequestsJson = json;
        buyRequests = data;
        renderBuyRequests();
      })
      .catch(function () {
        if (!isInitialLoad) return;
        buyRequests = [];
        if (grid) {
          gridErrorState(grid, lang() === 'en'
            ? 'Failed to load buy requests. Pull to refresh or try again later.'
            : 'ဝယ်လိုမှုများ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။');
        }
        window.DashboardUI.toast('ဝယ်လိုမှုများ တင်ရန် မအောင်မြင်ပါ။', 'Failed to load buy requests.', 'bi-exclamation-triangle-fill');
      });
  }

  // ---------------------------------------------------------------------
  // Make Offer (farmer -> a buyer's demand post)
  // ---------------------------------------------------------------------

  // Returns a promise so the offer modal can re-fetch on open: remaining stock
  // moves as the farmer logs mortality and as their other orders are accepted,
  // so a list loaded once at page load goes stale and would quote birds that
  // are no longer there.
  function loadMyBatches() {
    return window.DashboardUI.authFetch('/api/v1/buy-requests/match/my-batches')
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (data) { myBatches = Array.isArray(data) ? data : []; })
      .catch(function () { myBatches = []; });
  }

  function findBatch(batchId) {
    for (var i = 0; i < myBatches.length; i++) {
      if (String(myBatches[i].batchId) === String(batchId)) return myBatches[i];
    }
    return null;
  }

  // Mirrors the same auto-fill posts-section.js's sell-post form does --
  // copies the chosen batch's farm address straight into the offer form's
  // "exact address" box. Left editable afterwards: a farm with an
  // incomplete address on file should not force the field blank. Called on
  // #offerBatchInput's change event.
  function fillOfferFarmAddressFromBatch(batchId) {
    var addressEl = document.getElementById('offerFarmAddressInput');
    if (!addressEl) return;
    var picked = findBatch(batchId);
    addressEl.value = (picked && picked.exactAddress) || '';
  }

  function batchAvailable(batch) {
    return batch && batch.availableCount != null ? Number(batch.availableCount) : 0;
  }

  // The batch's true physical stock right now -- initial count minus
  // mortality, minus birds actually sold online or at the farm gate (see
  // BatchAvailabilityService.deliverableCount / BuyRequestMatchBatchResponse
  // .remainingCount). Unlike batchAvailable() above, this is NOT reduced by
  // a live sell post, and not by another PENDING offer either -- an offer is
  // a quote, not a claim, until a buyer accepts it (see
  // BatchAvailabilityService's class javadoc). This is what
  // #offerBatchStockHint displays, so the farmer sees genuine available
  // stock rather than a figure already shrunk by their own other listings.
  function batchRemaining(batch) {
    if (!batch) return 0;
    return batch.remainingCount != null ? Number(batch.remainingCount) : batchAvailable(batch);
  }

  // A batch is eligible for the picker only once BOTH gates the server also
  // enforces (submitOffer() -> BatchAvailabilityService) are clear: stock on
  // hand, and old enough to sell (sellableByAge, from
  // BuyRequestMatchBatchResponse -- backed by app.batch.min-sell-age-days).
  function batchEligible(batch) {
    return !!batch && batchAvailable(batch) > 0 && !!batch.sellableByAge;
  }

  // availableCount is the farm's REMAINING birds (mortality and already-sold
  // stock deducted server-side -- see BatchAvailabilityService), not the
  // day-one flock size. A farm with none left, or one still under the
  // minimum selling age, is listed but disabled, so the farmer can see why
  // they cannot offer from it instead of wondering where it went -- or, for
  // the age case, filling out the whole form only to be refused at the very
  // end for a reason they were never shown.
  function populateBatchSelect() {
    var select = document.getElementById('offerBatchInput');
    if (!select) return;

    var head = '<option value="">' +
      (lang() === 'en' ? 'Select a farm' : 'ကြက်ခြံ ရွေးပါ') + '</option>';

    select.innerHTML = head + myBatches.map(function (b) {
      var left = batchAvailable(b);
      var soldOut = left <= 0;
      var tooYoung = !soldOut && !b.sellableByAge;
      // The option label itself stays clean -- just the farm/batch name,
      // plus a reason when it's disabled. The remaining bird count is shown
      // separately, in #offerBatchStockHint below the select (see
      // refreshBatchStockHint()), not appended here.
      var suffix = soldOut
        ? (lang() === 'en' ? ' (out of stock)' : ' (ကြက်ကုန်နေသည်)')
        : tooYoung
          ? (lang() === 'en' ? ' (not old enough to sell yet)' : ' (ရောင်းရန်အသက် မပြည့်သေးပါ)')
          : '';
      return '<option value="' + b.batchId + '"' + ((soldOut || tooYoung) ? ' disabled' : '') + '>' +
        escapeHtml(b.label || ('Batch ' + b.batchId)) + suffix + '</option>';
    }).join('');

    refreshBatchStockHint();
  }

  // Mirrors what the server will decide, so the farmer finds out before they
  // fill the rest of the form rather than on submit.
  function refreshBatchStockHint() {
    var hint = document.getElementById('offerBatchStockHint');
    if (!hint) return;

    // No farm at all, or every farm either sold out or under age: requirement
    // 4 -- having the farmer role is not enough to sell.
    var sellable = myBatches.filter(batchEligible);
    if (!myBatches.length) {
      hint.textContent = 'ကြက်ခြံ မရှိသေးပါ။ ကမ်းလှမ်းချက် မပေးပို့နိုင်ပါ။';
      hint.style.color = 'var(--danger,#c0392b)';
      return;
    }
    if (!sellable.length) {
      hint.textContent = 'ကြက်ခြံအားလုံးတွင် ရောင်းရန် ကြက် မကျန်တော့ပါ သို့မဟုတ် ရောင်းရန်အသက် မပြည့်သေးပါ။ ' +
        'ကမ်းလှမ်းချက် မပေးပို့နိုင်ပါ။';
      hint.style.color = 'var(--danger,#c0392b)';
      return;
    }

    var selectEl = document.getElementById('offerBatchInput');
    var batch = selectEl ? findBatch(selectEl.value) : null;
    if (!batch) {
      hint.textContent = 'ရောင်းမည့် ကြက်ခြံကို ရွေးချယ်ပါ။';
      hint.style.color = 'var(--muted)';
      return;
    }

    // The true remaining stock (initial - mortality - online sold - offline
    // sold), NOT batchAvailable() -- that figure is also reduced by this
    // farmer's other live posts, which have not actually sold anything yet
    // and so must not read as "gone" here.
    var left = batchRemaining(batch);
    var qtyRaw = (document.getElementById('offerQuantityInput') || {}).value || '';
    var qty = window.BurmeseNumerals.isValidNumber(qtyRaw)
      ? Number(window.BurmeseNumerals.toLatinDigits(qtyRaw))
      : null;

    if (qty != null && qty > left) {
      hint.textContent = 'ကျန်ရှိ ' + bnum(left) + ' ကောင်သာ ရှိပါသည်။ ကမ်းလှမ်းချက် ' + bnum(qty) + ' ကောင် များနေပါသည်။';
      hint.style.color = 'var(--danger,#c0392b)';
      return;
    }
    hint.textContent = 'ကျန်ရှိ ' + bnum(left) + ' ကောင်';
    hint.style.color = 'var(--muted)';
  }

  // Distinct constraint from refreshBatchStockHint() above: that one is about
  // the SELLING farm's own stock, this one is about how much of the BUY
  // POST's target is still unfulfilled. Partial fulfillment
  // (BuyRequestOfferServiceImpl.submitOffer's remainingCapacity() check)
  // means a post can already have some of its quantity covered by other
  // farmers' confirmed orders, so remainingQuantity can be less than the
  // post's original quantity -- the server enforces this authoritatively;
  // this is only the same "find out before filling the rest of the form"
  // preview refreshBatchStockHint() already gives for farm stock.
  function refreshOfferRemainingCapacityHint() {
    var hint = document.getElementById('offerRemainingCapacityHint');
    if (!hint) return;

    var requestId = Number(document.getElementById('offerBuyRequestId').value);
    var req = requestId ? findPost('buy', requestId) : null;
    if (!req) {
      hint.textContent = '';
      return;
    }
    // remainingQuantity is absent (undefined) on a payload from before this
    // field existed -- fall back to the full original quantity in that case,
    // same as "nothing confirmed against it yet".
    var remaining = req.remainingQuantity != null ? req.remainingQuantity : req.quantity;
    if (remaining == null) {
      hint.textContent = '';
      return;
    }

    var qtyRaw = (document.getElementById('offerQuantityInput') || {}).value || '';
    var qty = window.BurmeseNumerals.isValidNumber(qtyRaw)
      ? Number(window.BurmeseNumerals.toLatinDigits(qtyRaw))
      : null;

    if (qty != null && qty > remaining) {
      hint.textContent = 'ဤ ဝယ်လိုမှု ပို့စ်တွင် ကြက် ' + bnum(remaining) + ' ကောင်သာ ကျန်ပါသည်။ ကမ်းလှမ်းချက် ' +
        bnum(qty) + ' ကောင် များနေပါသည်။';
      hint.style.color = 'var(--danger,#c0392b)';
      return;
    }
    hint.textContent = 'ဤ ဝယ်လိုမှု ပို့စ်တွင် ကြက် ' + bnum(remaining) + ' ကောင် လိုအပ်နေသေးသည်။';
    hint.style.color = 'var(--muted)';
  }

  // The offer form's location, phone and payment methods mirror the seller's
  // profile read-only -- the same contract the sell-post form uses, and the
  // same one the server enforces (SubmitOfferRequest deliberately carries none
  // of them). Refetched on every open so a profile edit is picked up without
  // a page reload.
  function fillOfferProfileFields() {
    var locEl = document.getElementById('offerLocationInput');
    var phoneEl = document.getElementById('offerPhoneInput');
    var payEl = document.getElementById('offerPaymentMethods');
    if (payEl) payEl.innerHTML = '<span style="color:var(--muted);font-size:13px;">တင်နေသည်...</span>';

    window.DashboardUI.authFetch('/api/v1/users/me')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) {
        if (!p) return;
        if (locEl) locEl.value = p.location || '';
        if (phoneEl) phoneEl.value = p.phoneNumber || '';
      })
      .catch(function () {});

    window.DashboardUI.authFetch('/api/v1/users/me/payment-methods')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (methods) {
        if (!payEl) return;
        var list = Array.isArray(methods) ? methods : [];
        if (list.length === 0) {
          payEl.innerHTML = '<span style="color:var(--muted);font-size:13px;">' +
            'ငွေလွှဲနည်းလမ်း မထည့်ရသေးပါ (ပရိုဖိုင်တွင် ထည့်ပါ)။</span>';
          return;
        }
        payEl.innerHTML = list.map(function (m) {
          return '<div style="font-size:13px;"><strong>' + escapeHtml(m.methodName) + '</strong> — ' +
            bnum(m.accountNumber) + (m.accountName ? ' (' + escapeHtml(m.accountName) + ')' : '') + '</div>';
        }).join('');
      })
      .catch(function () {
        if (payEl) payEl.innerHTML = '<span style="color:var(--muted);font-size:13px;">-</span>';
      });
  }

  // Mirrors MarketplacePricing.computeTotal so the farmer sees the figure the
  // buyer will be asked to pay before committing to the quote. The server's
  // number is authoritative; this is a preview.
  function refreshOfferTotal() {
    var el = document.getElementById('offerTotalLine');
    if (!el) return;
    var priceRaw = (document.getElementById('offerPriceInput') || {}).value || '';
    var qtyRaw = (document.getElementById('offerQuantityInput') || {}).value || '';
    var weightRaw = (document.getElementById('offerWeightInput') || {}).value || '';

    var price = Number(window.BurmeseNumerals.toLatinDigits(priceRaw.trim()));
    var qty = parseInt(window.BurmeseNumerals.toLatinDigits(qtyRaw.trim()), 10);
    var weight = Number(window.BurmeseNumerals.toLatinDigits(weightRaw.trim()));

    if (!price || !qty || !weight || isNaN(price) || isNaN(qty) || isNaN(weight)) {
      el.textContent = '-';
      return;
    }
    // The form has no unit selection -- ပျမ်းမျှအလေးချိန် is always ပိဿာ.
    var total = price * weight * qty;
    el.textContent = bnum(total.toLocaleString('en-US', { maximumFractionDigits: 2 })) + ' ကျပ်';
  }

  function openOfferModal(requestId) {
    var req = findPost('buy', requestId);
    document.getElementById('offerForm').reset();
    document.getElementById('offerBuyRequestId').value = requestId;
    document.getElementById('offerTargetTitle').textContent = req ? (req.title || '') : '';
    // Prefill with whatever is still needed -- the post's remaining capacity
    // if it's already partially fulfilled by other farmers, otherwise the
    // full original quantity. The farmer can still change it (down, or the
    // form will refuse it going over -- see refreshOfferRemainingCapacityHint
    // and saveOffer()).
    if (req) {
      var prefillQty = req.remainingQuantity != null ? req.remainingQuantity : req.quantity;
      if (prefillQty != null) {
        document.getElementById('offerQuantityInput').value = bnum(prefillQty);
      }
    }
    // Re-fetch rather than reuse the page-load copy -- stock moves.
    populateBatchSelect();
    loadMyBatches().then(populateBatchSelect);
    fillOfferProfileFields();
    refreshOfferTotal();
    refreshOfferRemainingCapacityHint();
    if (offerModal) offerModal.show();
  }

  function saveOffer() {
    var requestId = Number(document.getElementById('offerBuyRequestId').value);
    if (!requestId) return;
    // An offer is a firm quote the buyer checks out against, so price,
    // quantity, average weight and farm address are all required -- the
    // server enforces the same set in BuyRequestOfferServiceImpl.submitOffer.
    var priceRaw = document.getElementById('offerPriceInput').value.trim();
    if (!priceRaw || !window.BurmeseNumerals.isValidNumber(priceRaw)) {
      window.DashboardUI.toast('တစ်ပိဿာဈေးကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid price per viss.', 'bi-exclamation-triangle-fill');
      return;
    }
    var qtyRaw = document.getElementById('offerQuantityInput').value.trim();
    if (!qtyRaw || !window.BurmeseNumerals.isValidNumber(qtyRaw)) {
      window.DashboardUI.toast('အရေအတွက်ကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid quantity.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (Number(window.BurmeseNumerals.toLatinDigits(qtyRaw)) < MIN_ORDER_QUANTITY) {
      window.DashboardUI.toast('အနည်းဆုံး ကြက် ' + bnum(MIN_ORDER_QUANTITY) + ' ကောင် မှစတင် ကမ်းလှမ်းနိုင်ပါသည်။',
        'Minimum order quantity is ' + MIN_ORDER_QUANTITY + ' birds.', 'bi-exclamation-triangle-fill');
      return;
    }
    // Partial fulfillment: this buy post may already have some of its target
    // covered by other farmers' confirmed orders. The server is the
    // authoritative check (BuyRequestOfferServiceImpl.submitOffer's
    // remainingCapacity()) -- this only saves the round trip, same as the
    // batch-stock check further down.
    var offerQuantityWanted = Number(window.BurmeseNumerals.toLatinDigits(qtyRaw));
    var buyRequest = findPost('buy', requestId);
    var requestRemaining = buyRequest
      ? (buyRequest.remainingQuantity != null ? buyRequest.remainingQuantity : buyRequest.quantity)
      : null;
    if (requestRemaining != null && offerQuantityWanted > requestRemaining) {
      window.DashboardUI.toast(
        'ဤ ဝယ်လိုမှု ပို့စ်တွင် ကြက် ' + bnum(requestRemaining) + ' ကောင်သာ ကျန်ပါသည်။',
        'Only ' + requestRemaining + ' bird(s) are still needed on this buy post.',
        'bi-exclamation-triangle-fill');
      return;
    }
    var weightRaw = document.getElementById('offerWeightInput').value.trim();
    if (!weightRaw || !window.BurmeseNumerals.isValidNumber(weightRaw)) {
      window.DashboardUI.toast('ပျမ်းမျှပိဿာကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid average weight.', 'bi-exclamation-triangle-fill');
      return;
    }
    var farmAddress = document.getElementById('offerFarmAddressInput').value.trim();
    if (!farmAddress) {
      window.DashboardUI.toast('ကြက်ခြံ၏နေရပ်လိပ်စာ ဖြည့်ပါ။', 'Enter the exact farm address.', 'bi-exclamation-triangle-fill');
      return;
    }
    var locEl = document.getElementById('offerLocationInput');
    var phoneEl = document.getElementById('offerPhoneInput');
    if (!locEl.value.trim() || !phoneEl.value.trim()) {
      window.DashboardUI.toast('ပရိုဖိုင်တွင် တည်နေရာနှင့် ဖုန်းနံပါတ် အရင်ဖြည့်ပါ။',
        'Set your location and phone in your profile first.', 'bi-exclamation-triangle-fill');
      return;
    }

    // ကြက်ခြံ and its stock. The server enforces all three of these in
    // BuyRequestOfferServiceImpl.submitOffer -- these checks only save the
    // farmer a round trip and give the reason in the same place they'd fix it.
    var batchVal = document.getElementById('offerBatchInput').value;
    if (!batchVal) {
      var anySellable = myBatches.some(batchEligible);
      window.DashboardUI.toast(
        anySellable
          ? 'ကမ်းလှမ်းချက် မပေးပို့မီ ကြက်ခြံ ရွေးချယ်ပါ။'
          : 'ကြက်ခြံ မရှိသေးပါ၊ ရောင်းရန် ကြက် ကုန်နေခြင်း သို့မဟုတ် ရောင်းရန်အသက် မပြည့်သေးခြင်း ဖြစ်နိုင်ပါသည်။ ' +
            'ကမ်းလှမ်းချက် မပေးပို့နိုင်ပါ။',
        anySellable ? 'Select a farm first.' : 'You have no farm eligible to offer from.',
        'bi-exclamation-triangle-fill');
      return;
    }

    var selectedBatch = findBatch(batchVal);
    var available = batchAvailable(selectedBatch);
    var quantity = Number(window.BurmeseNumerals.toLatinDigits(qtyRaw));
    if (available <= 0) {
      window.DashboardUI.toast('ဤကြက်ခြံတွင် ရောင်းရန် ကြက် မကျန်တော့ပါ။',
        'That farm has no birds left to sell.', 'bi-exclamation-triangle-fill');
      return;
    }
    // Re-checked here too even though the option is disabled in the picker --
    // same defense-in-depth as the stock check just above.
    if (selectedBatch && !selectedBatch.sellableByAge) {
      window.DashboardUI.toast('ဤကြက်ခြံသည် ရောင်းရန်အသက် မပြည့်သေးပါ။',
        'That farm has not reached the minimum selling age yet.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (quantity > available) {
      window.DashboardUI.toast(
        'ဤကြက်ခြံတွင် ကြက် ' + bnum(available) + ' ကောင်သာ ကျန်ပါသည်။',
        'Only ' + available + ' bird(s) are left in that farm.',
        'bi-exclamation-triangle-fill');
      return;
    }

    var message = document.getElementById('offerMessageInput').value.trim();

    var payload = {
      offeredPrice: Number(window.BurmeseNumerals.toLatinDigits(priceRaw)),
      offeredQuantity: quantity,
      averageWeight: Number(window.BurmeseNumerals.toLatinDigits(weightRaw)),
      farmAddress: farmAddress,
      batchId: Number(batchVal)
    };
    if (message) payload.message = message;

    var saveBtn = document.getElementById('saveOfferBtn');
    saveBtn.disabled = true;
    window.DashboardUI.authFetch('/api/v1/buy-requests/' + requestId + '/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          return { ok: response.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ကမ်းလှမ်းချက် ပေးပို့၍ မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (offerModal) offerModal.hide();
        loadBuyRequests(false);
        window.DashboardUI.toast('ကမ်းလှမ်းချက် ပေးပို့ပြီးပါပြီ။', 'Offer sent.');
      })
      .catch(function () {
        window.DashboardUI.toast('ကမ်းလှမ်းချက် ပေးပို့၍ မရပါ။', 'Failed to send offer.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () { saveBtn.disabled = false; });
  }

  // ---------------------------------------------------------------------
  // Tabs + wiring
  // ---------------------------------------------------------------------

  function switchTab(tab) {
    document.querySelectorAll('#marketplaceTabs button[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.marketplace-pane').forEach(function (pane) {
      pane.style.display = pane.getAttribute('data-pane') === tab ? '' : 'none';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Location is now auto-filled read-only from the profile (no dropdown).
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

    var tabsEl = document.getElementById('marketplaceTabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-tab]');
        if (!btn) return;
        switchTab(btn.getAttribute('data-tab'));
      });
    }

    var saveOfferBtn = document.getElementById('saveOfferBtn');
    if (saveOfferBtn) saveOfferBtn.addEventListener('click', saveOffer);

    ['offerPriceInput', 'offerQuantityInput', 'offerWeightInput']
      .forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', refreshOfferTotal);
      });

    // The stock hint tracks both halves of the comparison: which farm is
    // selected, and how many birds are being promised out of it. The address
    // auto-fill runs on the same event, same as the sell-post form's batch
    // select.
    var batchSelect = document.getElementById('offerBatchInput');
    if (batchSelect) {
      batchSelect.addEventListener('change', function () {
        fillOfferFarmAddressFromBatch(this.value);
        refreshBatchStockHint();
      });
    }
    var offerQty = document.getElementById('offerQuantityInput');
    if (offerQty) {
      offerQty.addEventListener('input', refreshBatchStockHint);
      offerQty.addEventListener('input', refreshOfferRemainingCapacityHint);
    }

    loadMyBatches();

    document.addEventListener('click', function (e) {
      var offerBtn = e.target.closest('.make-offer-btn');
      if (offerBtn) {
        openOfferModal(Number(offerBtn.getAttribute('data-id')));
        return;
      }
      var btn = e.target.closest('.post-detail-btn');
      if (!btn) return;
      var post = findPost(btn.getAttribute('data-type'), Number(btn.getAttribute('data-id')));
      if (post) showPostDetail(post, btn.getAttribute('data-type'));
    });

    document.addEventListener('dashboardlangchange', function () {
      renderSalesPosts();
      renderBuyRequests();
    });

    // Live refresh -- re-fetch every 3s so newly approved/rejected posts
    // (or new posts from other farmers) show up without a manual page
    // reload. Skips the tick while the tab isn't visible, only re-renders
    // if the data actually changed, and stays quiet on poll failures
    // (isInitialLoad=false) so a dropped request doesn't spam a toast or
    // wipe out an already-good grid.
    setInterval(function () {
      if (document.hidden) return;
      loadSalesPosts(false);
      loadBuyRequests(false);
    }, 3000);
  });
})();