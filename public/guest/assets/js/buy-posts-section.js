/**guest page */
/* ==========================================================================
   Broiler Farming System — Guest Order History "ပိုစ့်များ" (Posts) tab
   (guest/fragments/buy-posts-section.jspf, included from
   guest/order-history.jsp)

   The buyer's own control centre for buy posts and the offers/bids received
   on them -- moved here from guest/profile.jsp so a buyer's placed orders,
   own buy posts, and the offers waiting on them all sit behind one sidebar
   entry ("ပိုစ့်နှင့်အော်ဒါများ"), the same way
   farmer/assets/js/my-sales-orders-page.js merges that role's orders, sales
   posts and submitted offers into one tabbed page. Before that it moved here
   from the former standalone my-buy-posts.jsp AND from marketplace.jsp's
   "+ ဝယ်လိုမှုအသစ်" button. Marketplace's buy pane stays browse-only (every
   public buy-post from every buyer) -- see marketplace-page.js's own header
   comment for that half of the split.

   There used to be a separate "ကမ်းလှမ်းချက်များ" tab, strictly the posts
   with an offer, offers pre-expanded (fragments/offers-received-section.jspf
   + renderOfferPosts() here) -- removed. A post and the offers on it are one
   thing to look at, not two: renderMyPosts() below renders EVERY post
   (any status; FULFILLED gets the "post-completed" class, dimmed, see
   order-history.jsp's <style>), each with its own offer count and an
   "Offers (N)" toggle (click-to-reveal, via toggleOffers()/loadOffersInto()).
   #postsTabBadge (order-history.jsp's Posts tab button) is what now surfaces
   "you have something new here" without a separate tab -- see
   order-history-page.js's pollPostsBadge()/markPostsSeen().

   Creating a post, and its modal, live in this same card.
   #offerCheckoutModal lives in its own fragments/offer-checkout-modal.jspf at
   the page level (not nested in this tab's pane) -- see that fragment's
   header comment for why.

   Endpoints (all under /api/v1/buy-requests, authenticated):
     POST /                         -> create a new buy post
     GET  /me                       -> my buy posts (any status)
     GET  /{id}/offers              -> offers on one of my posts (owner only)
     PATCH/{id}/fulfill             -> mark my post fulfilled
     POST /offers/{offerId}/accept|decline

   Requires shared/assets/js/burmese-numerals.js loaded first.
   ========================================================================== */

(function () {
  var myPosts = [];
  var offersByPost = {}; // requestId -> array of offers

  // Checkout state: the offer the buyer is accepting, and that seller's saved
  // payment methods (which arrive on the offer itself, so no extra request).
  var checkoutOffer = null;
  var checkoutMethods = [];
  var checkoutModal = null;
  var buyRequestModal = null;
  // Cached /users/me, for prefilling the new-post form and the checkout
  // delivery contact block.
  var buyerProfile = null;

  // The hard cap on an order's total -- mirrors
  // MarketplaceOrderServiceImpl.MAX_ORDER_TOTAL, which is the authoritative
  // check; this is the earlier, friendlier stop. Same value as
  // guest/assets/js/marketplace-page.js's constant of the same name.
  var MAX_ORDER_TOTAL = 5000000;

  // KPay's own limit on a single transfer -- mirrors
  // MarketplaceOrderServiceImpl.PER_TRANSFER_LIMIT. An offer whose (fixed,
  // server-computed) total exceeds this has to be paid in multiple slips;
  // renderSlipRows() uses it to decide how many.
  var PER_TRANSFER_LIMIT = 1000000;

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }
  function en() { return lang() === 'en'; }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function bnum(value) {
    if (value == null) return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : value;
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

  // ယနေ့ / မနေ့က, then DD/MM/YYYY -- see shared/assets/js/post-date.js. The
  // name is kept so the call sites below read unchanged.
  function timeAgo(dateString) {
    return window.PostDate.format(dateString, '-');
  }

  function initials(name) { return name ? name.trim().slice(0, 2).toUpperCase() : '?'; }

  // Delegates to window.Avatar (shared/assets/js/avatar.js) so a farmer whose
  // photo file is missing shows initials on their offer rather than a
  // broken-image icon.
  function avatar(imageUrl, username) {
    // 'FARMER' so a seller who hasn't uploaded a photo gets the role-appropriate
    // default avatar image (matches guest/assets/js/marketplace-page.js's
    // renderAvatarHtml) instead of falling straight to bare initials text --
    // every offer on this page is FROM a farmer, never another buyer.
    return window.Avatar.html(imageUrl, username, 'FARMER');
  }

  function pill(text, bg) {
    return '<span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;' +
      'font-weight:600;color:#fff;background:' + bg + ';">' + text + '</span>';
  }

  function chip(iconClass, label) {
    return '<span class="post-chip"><i class="bi ' + iconClass + '"></i> ' + label + '</span>';
  }

  // Combined moderation + demand status -> a single coloured pill.
  function postStatusPill(p) {
    if (p.status === 'REJECTED') return pill(en() ? 'Rejected' : 'ငြင်းပယ်ခံရ', '#c0392b');
    if (p.status === 'PENDING') return pill(en() ? 'Pending review' : 'စိစစ်ဆဲ', '#e08e0b');
    if (p.demandStatus === 'FULFILLED') return pill(en() ? 'Fulfilled' : 'ပြီးမြောက်', '#2c7be5');
    return pill(en() ? 'Buy Post' : 'အဝယ်ပိုစ့်', '#1e9e6a');
  }

  function offerStatusPill(o) {
    switch (o.status) {
      case 'ACCEPTED': return pill(en() ? 'Accepted' : 'လက်ခံပြီး', '#1e9e6a');
      case 'DECLINED': return pill(en() ? 'Declined' : 'ငြင်းပယ်ခံရ', '#c0392b');
      case 'WITHDRAWN': return pill(en() ? 'Withdrawn' : 'ရုပ်သိမ်းပြီး', '#7f8c8d');
      default: return pill(en() ? 'Pending' : 'စောင့်ဆိုင်းဆဲ', '#e08e0b');
    }
  }

  function emptyState(icon, msg) {
    return '<div class="col-12 empty-state"><i class="bi ' + icon + '"></i><p>' + escapeHtml(msg) + '</p></div>';
  }

  // ---------------------------------------------------------------------
  // Create a new buy post
  // ---------------------------------------------------------------------

  function loadBuyerProfile() {
    if (buyerProfile || !window.GuestUI || !window.GuestUI.authFetch) return Promise.resolve(buyerProfile);
    return window.GuestUI.authFetch('/api/v1/users/me')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { buyerProfile = data; return data; })
      .catch(function () { return null; });
  }

  // Fills the buy-post form's read-only location/phone from the buyer's
  // profile. Re-read every time the modal opens, so a profile edit is picked
  // up without a page reload.
  function fillBuyRequestProfileFields() {
    var locEl = document.getElementById('buyRequestLocationInput');
    var phoneEl = document.getElementById('buyRequestPhoneInput');
    return loadBuyerProfile().then(function (profile) {
      if (!profile) return null;
      if (locEl) locEl.value = profile.location || '';
      if (phoneEl) phoneEl.value = profile.phoneNumber || '';
      return profile;
    });
  }

  function saveBuyRequest() {
    var locEl = document.getElementById('buyRequestLocationInput');
    var phoneEl = document.getElementById('buyRequestPhoneInput');
    var qtyEl = document.getElementById('buyRequestQuantityInput');
    var targetEl = document.getElementById('buyRequestTargetPriceInput');

    // Location and phone are read-only, straight from the profile -- so an
    // empty one means the profile itself is incomplete, and that's where the
    // buyer has to go to fix it.
    var location = locEl ? locEl.value.trim() : '';
    var contactPhone = phoneEl ? phoneEl.value.trim() : '';
    if (!location || !contactPhone) {
      if (window.GuestUI) {
        window.GuestUI.toast(
          'ပရိုဖိုင်တွင် တည်နေရာနှင့် ဖုန်းနံပါတ် အရင်ဖြည့်ပါ။',
          'Set your location and phone in your profile first.', 'bi-exclamation-triangle-fill');
      }
      return;
    }
    // Read-only box -- nothing to focus and correct here. The server applies
    // the same phone rules to contactPhone, so an account whose phone predates
    // those rules would have its request rejected with no obvious cause; point
    // at the profile, which is where the fix actually is.
    var phoneCheck = window.PhoneValidation.validate(contactPhone);
    if (!phoneCheck.valid) {
      if (window.GuestUI) {
        window.GuestUI.toast(
          phoneCheck.message + ' ပရိုဖိုင်တွင် ပြင်ဆင်ပါ။',
          phoneCheck.message, 'bi-exclamation-triangle-fill');
      }
      return;
    }

    // The two fields the buyer actually fills in.
    var quantityRaw = qtyEl ? qtyEl.value.trim() : '';
    if (!quantityRaw || (window.BurmeseNumerals && !window.BurmeseNumerals.isValidNumber(quantityRaw))) {
      if (window.GuestUI) window.GuestUI.toast('လိုချင်သော အကောင်အရေအတွက်ကို မှန်ကန်စွာ ဖြည့်ပါ။',
        'Enter a valid quantity.', 'bi-exclamation-triangle-fill');
      return;
    }
    var targetRaw = targetEl ? targetEl.value.trim() : '';
    if (!targetRaw || (window.BurmeseNumerals && !window.BurmeseNumerals.isValidNumber(targetRaw))) {
      if (window.GuestUI) window.GuestUI.toast('ခြံဖမ်းဈေးကို မှန်ကန်စွာ ဖြည့်ပါ။',
        'Enter a valid farm-gate price.', 'bi-exclamation-triangle-fill');
      return;
    }

    // title/description/sizeWeight/requiredDate are not part of this form.
    // The server composes the post's title and description from the
    // quantity and price below, so nothing is synthesized here.
    var formData = new FormData();
    formData.append('location', location);
    formData.append('contactPhone', contactPhone);
    // Both are validated as present above, so no conditional append here.
    formData.append('quantity',
      window.BurmeseNumerals ? window.BurmeseNumerals.toLatinDigits(quantityRaw) : quantityRaw);
    formData.append('targetPrice',
      window.BurmeseNumerals ? window.BurmeseNumerals.toLatinDigits(targetRaw) : targetRaw);

    var saveBtn = document.getElementById('saveBuyRequestBtn');
    if (saveBtn) saveBtn.disabled = true;

    window.GuestUI.authFetch('/api/v1/buy-requests', {
      method: 'POST',
      body: formData
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'အဝယ်ပိုစ့် တင်၍ မရပါ။';
          if (window.GuestUI) window.GuestUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (buyRequestModal) buyRequestModal.hide();
        var form = document.getElementById('buyRequestForm');
        if (form) form.reset();
        loadMyPosts();
        if (window.GuestUI) window.GuestUI.toast('အဝယ်ပိုစ့် တင်ပြီးပါပြီ။', 'Buy post posted.');
      })
      .catch(function () {
        if (window.GuestUI) window.GuestUI.toast('အဝယ်ပိုစ့် တင်၍ မရပါ။', 'Failed to post the buy post.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        if (saveBtn) saveBtn.disabled = false;
      });
  }

  // ---------------------------------------------------------------------
  // My posts + their received offers
  // ---------------------------------------------------------------------

  function renderOfferRow(o, canAct) {
    var meta = '';
    if (o.offeredQuantity != null) meta += chip('bi-boxes', 'အရေအတွက်: ' + bnum(o.offeredQuantity) + ' ကောင်');
    if (o.averageWeight != null) meta += chip('bi-rulers', 'ပျမ်းမျှ: ' + bnum(o.averageWeight) + ' ' + weightUnitLabel(o.weightUnit));
    if (o.offeredPrice != null) meta += chip('bi-tag-fill', 'တစ်ပိဿာ: ' + money(o.offeredPrice) + ' ကျပ်');
    if (o.totalAmount != null) meta += chip('bi-cash-stack', 'စုစုပေါင်း: ' + money(o.totalAmount) + ' ကျပ်');
    if (o.farmAddress) meta += chip('bi-house', escapeHtml(o.farmAddress));
    if (o.farmerPhone) meta += chip('bi-telephone-fill', bnum(o.farmerPhone));
    if (o.batchName) meta += chip('bi-clipboard2-pulse', escapeHtml(o.batchName));

    var actions = '';
    if (canAct && o.status === 'PENDING') {
      // An offer with no computable total predates the quote fields and
      // cannot be checked out -- disable Accept rather than open a modal
      // that would show "-" for the amount to transfer.
      var acceptBtn = o.totalAmount != null
        ? '<button type="button" class="btn btn-primary btn-sm offer-accept-btn" data-offer="' + o.id + '">' +
          '<i class="bi bi-check-lg"></i> လက်ခံမည်</button>'
        : '<button type="button" class="btn btn-secondary btn-sm" disabled ' +
          'title="ဤကမ်းလှမ်းချက်တွင် ဈေးနှုန်း/ပျမ်းမျှပိဿာ မပြည့်စုံသဖြင့် စုစုပေါင်း တွက်၍မရပါ။">' +
          '<i class="bi bi-slash-circle"></i> လက်ခံ၍မရပါ</button>';
      actions = '<div class="d-flex gap-2 mt-2">' + acceptBtn +
        '<button type="button" class="btn btn-ghost btn-sm offer-decline-btn" data-offer="' + o.id + '">' +
        '<i class="bi bi-x-lg"></i> ငြင်းပယ်မည်</button>' +
        '</div>';
    }

    return '<div style="border:1px solid var(--border,#e5e7eb);border-radius:10px;padding:12px;margin-top:10px;">' +
      '<div class="d-flex align-items-center gap-2 mb-1">' +
      '<div class="post-avatar" style="width:32px;height:32px;overflow:hidden;">' + avatar(o.farmerProfileImageUrl, o.farmerUsername) + '</div>' +
      '<div style="flex:1;"><div style="font-weight:600;">' + escapeHtml(o.farmerUsername || '-') + '</div>' +
      '<div class="time" style="font-size:12px;color:var(--muted);">' + timeAgo(o.createdDate) + '</div></div>' +
      offerStatusPill(o) +
      '</div>' +
      (o.message ? '<p style="white-space:pre-wrap;margin:6px 0;">' + escapeHtml(o.message) + '</p>' : '') +
      (meta ? '<div class="post-meta">' + meta + '</div>' : '') +
      actions +
      '</div>';
  }

  var myPostsPager = null;

  // Size + container come from data-page-size / data-pager on the grid element.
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

  // "Qty: 300" once nothing has been confirmed yet, or "Qty: 200 / 300" once
  // partial fulfillment has chipped away at the target -- see
  // BuyRequestResponse.remainingQuantity's javadoc.
  function buyQtyLabel(p) {
    var label = en() ? 'Qty: ' : 'အရေအတွက်: ';
    if (p.quantity == null) return label + '-';
    if (p.remainingQuantity != null && p.remainingQuantity !== p.quantity) {
      return label + bnum(p.remainingQuantity) + ' / ' + bnum(p.quantity);
    }
    return label + bnum(p.quantity);
  }

  // Meta chips for a post card (renderMyPosts).
  function buildPostChips(p) {
    var chips = chip('bi-boxes', buyQtyLabel(p));
    if (p.sizeWeight) chips += chip('bi-rulers', escapeHtml(p.sizeWeight));
    if (p.targetPrice != null) chips += chip('bi-tag-fill', (en() ? 'Target: ' : 'ခြံဖမ်းဈေး: ') + bnum(p.targetPrice));
    if (p.requiredDate) chips += chip('bi-calendar-event', (en() ? 'By: ' : 'ရက်: ') + bdate(p.requiredDate));
    if (p.location) chips += chip('bi-geo-alt-fill', escapeHtml(p.location));
    return chips;
  }

  // "post-completed" (order-history.jsp's <style>) fades a FULFILLED post
  // rather than hiding it.
  function postCardClass(p) {
    return 'post-card' + (p.demandStatus === 'FULFILLED' ? ' post-completed' : '');
  }

  function renderMyPosts() {
    var grid = document.getElementById('myPostsGrid');
    if (grid && !myPostsPager) myPostsPager = pagerFor(grid, renderMyPosts);
    if (!grid) return;
    if (myPosts.length === 0) {
      grid.innerHTML = emptyState('bi-clipboard-check', en() ? 'You have no buy posts yet.' : 'အဝယ်ပိုစ့် မရှိသေးပါ။');
      return;
    }

    grid.innerHTML = myPostsPager.paginate(myPosts).map(function (p) {
      var chips = buildPostChips(p);

      var isActive = p.status === 'APPROVED' && p.demandStatus === 'OPEN';
      var footer = '<div class="post-card-footer d-flex gap-2 flex-wrap align-items-center">';
      if (isActive) {
        footer += '<button type="button" class="btn btn-link btn-sm p-0 toggle-offers-btn" data-id="' + p.id + '">' +
          '<i class="bi bi-chat-dots"></i> ' + (en() ? 'Offers' : 'ကမ်းလှမ်းချက်များ') +
          ' (' + bnum(p.offerCount || 0) + ')</button>';
        footer += '<button type="button" class="btn btn-primary btn-sm ms-auto fulfill-btn" data-id="' + p.id + '">' +
          '<i class="bi bi-check2-circle"></i> ' + (en() ? 'Mark fulfilled' : 'ပြီးမြောက်ကြောင်း မှတ်မည်') + '</button>';
      } else if (p.status === 'REJECTED' && p.rejectionReason) {
        footer += '<span class="text-danger" style="font-size:13px;">' +
          (en() ? 'Reason: ' : 'အကြောင်းရင်း: ') + escapeHtml(p.rejectionReason) + '</span>';
      }
      footer += '</div>';

      return '<div class="col-12 col-lg-6">' +
        '<article class="' + postCardClass(p) + '">' +
        '<div class="post-card-head">' +
        '<div class="post-user" style="flex:1;"><div class="name" style="font-weight:600;">' + escapeHtml(p.title) + '</div>' +
        '<div class="time" style="font-size:12px;color:var(--muted);">' + timeAgo(p.createdDate) + '</div></div>' +
        postStatusPill(p) +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(p.description || '') + '</p>' +
        '<div class="post-meta">' + chips + '</div>' +
        footer +
        '<div class="offers-container" id="offers-' + p.id + '" style="display:none;"></div>' +
        '</article>' +
        '</div>';
    }).join('');
  }

  function loadMyPosts() {
    window.GuestUI.authFetch('/api/v1/buy-requests/me')
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (data) {
        myPosts = Array.isArray(data) ? data : [];
        renderMyPosts();
      })
      .catch(function () {
        var grid = document.getElementById('myPostsGrid');
        if (grid) grid.innerHTML = emptyState('bi-exclamation-triangle-fill',
          en() ? 'Failed to load your buy posts.' : 'အဝယ်ပိုစ့်များ တင်ရန် မအောင်မြင်ပါ။');
      });
  }

  // Fetches one post's offers into an arbitrary container -- factored out of
  // toggleOffers() below so a future caller isn't forced into the single
  // fixed "offers-<id>" container name.
  function loadOffersInto(requestId, containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '<p style="color:var(--muted);margin-top:10px;">' + (en() ? 'Loading...' : 'တင်နေသည်...') + '</p>';
    window.GuestUI.authFetch('/api/v1/buy-requests/' + requestId + '/offers')
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (data) {
        offersByPost[requestId] = Array.isArray(data) ? data : [];
        if (offersByPost[requestId].length === 0) {
          container.innerHTML = '<p style="color:var(--muted);margin-top:10px;">' +
            (en() ? 'No offers yet.' : 'ကမ်းလှမ်းချက် မရှိသေးပါ။') + '</p>';
          return;
        }
        container.innerHTML = offersByPost[requestId].map(function (o) { return renderOfferRow(o, true); }).join('');
      })
      .catch(function () {
        container.innerHTML = '<p class="text-danger" style="margin-top:10px;">' +
          (en() ? 'Failed to load offers.' : 'ကမ်းလှမ်းချက်များ တင်ရန် မအောင်မြင်ပါ။') + '</p>';
      });
  }

  function toggleOffers(requestId) {
    var container = document.getElementById('offers-' + requestId);
    if (!container) return;
    if (container.style.display !== 'none') { container.style.display = 'none'; return; }
    container.style.display = '';
    loadOffersInto(requestId, 'offers-' + requestId);
  }


  // ---------------------------------------------------------------------
  // ကမ်းလှမ်းချက် လက်ခံပြီး ငွေလွှဲခြင်း (Accept + checkout)
  // ---------------------------------------------------------------------

  function weightUnitLabel(unit) { return unit === 'KG' ? 'ကီလို' : 'ပိဿာ'; }

  function money(value) {
    if (value == null) return '-';
    var n = Number(value);
    if (isNaN(n)) return '-';
    return bnum(n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  }

  function findOfferById(offerId) {
    for (var key in offersByPost) {
      if (!Object.prototype.hasOwnProperty.call(offersByPost, key)) continue;
      var list = offersByPost[key] || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === offerId) return list[i];
      }
    }
    return null;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function showCheckoutPaymentDetail(method) {
    var box = document.getElementById('checkoutPaymentDetail');
    if (!box) return;
    if (!method) {
      box.style.display = 'none';
      return;
    }
    setText('checkoutPaymentNumber', bnum(method.accountNumber));
    setText('checkoutPaymentAccountName', method.accountName ? 'အမည် — ' + method.accountName : '');
    box.style.display = '';
  }

  function findCheckoutMethod(id) {
    for (var i = 0; i < checkoutMethods.length; i++) {
      if (String(checkoutMethods[i].id) === String(id)) return checkoutMethods[i];
    }
    return null;
  }

  // The buyer's own demand post that this offer was made against -- already
  // loaded for the cards, so the requested quantity needs no extra request.
  function findMyPostById(requestId) {
    for (var i = 0; i < myPosts.length; i++) {
      if (myPosts[i].id === requestId) return myPosts[i];
    }
    return null;
  }

  // Quantity comes from the offer, because that is the number the server
  // prices and records (MarketplaceOrderServiceImpl.placeOrderFromOffer reads
  // offer.getOfferedQuantity() and ignores any client value). When the farmer
  // offered fewer birds than the post asked for, say so rather than letting
  // the buyer assume they are getting the full amount they requested.
  function fillCheckoutQuantity(offer) {
    var input = document.getElementById('checkoutQuantityInput');
    if (input) input.value = bnum(offer.offeredQuantity);

    var hint = document.getElementById('checkoutQuantityHint');
    if (!hint) return;
    var post = findMyPostById(offer.buyRequestId);
    var requested = post ? post.quantity : null;
    if (requested != null && offer.offeredQuantity != null && requested !== offer.offeredQuantity) {
      hint.textContent = 'သင်တောင်းဆိုထားသည်မှာ ' + bnum(requested) +
        ' ကောင် — ဤကမ်းလှမ်းချက်က ' + bnum(offer.offeredQuantity) + ' ကောင်သာ ဖြစ်ပါသည်။';
    } else {
      hint.textContent = 'ကမ်းလှမ်းချက်အတိုင်း အလိုအလျောက် ဖြည့်ထားပါသည်။';
    }
  }

  function prefillCheckoutContact() {
    loadBuyerProfile().then(function () {
      if (!buyerProfile) return;
      var nameEl = document.getElementById('checkoutBuyerNameInput');
      var phoneEl = document.getElementById('checkoutBuyerPhoneInput');
      var locEl = document.getElementById('checkoutBuyerLocationInput');
      if (nameEl && !nameEl.value) nameEl.value = buyerProfile.fullName || '';
      if (phoneEl && !phoneEl.value) phoneEl.value = buyerProfile.phoneNumber || '';
      if (locEl && !locEl.value) locEl.value = buyerProfile.location || '';
    });
  }

  // Minimum number of KPay transfers an offer of this total could possibly
  // need -- mirrors MarketplaceOrderServiceImpl.requiredSlipCount exactly.
  // This is only a floor: see the identical note on
  // guest/assets/js/marketplace-page.js's requiredSlipCount for why an
  // uneven split can need more rows than this.
  function requiredSlipCount(total) {
    return Math.max(Math.ceil(total / PER_TRANSFER_LIMIT), 1);
  }

  // The offer total the slip table is currently being validated against --
  // see guest/assets/js/marketplace-page.js's currentSlipTotal.
  var currentSlipTotal = null;

  function getSlipRowAmount(tr) {
    var el = tr.querySelector('.checkout-slip-amount');
    if (!el || !el.value.trim()) return 0;
    var v = Number(el.value.trim());
    return isNaN(v) || v <= 0 ? 0 : v;
  }

  function renumberSlipRows(tbody) {
    var rows = tbody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var numTd = rows[i].querySelector('td');
      if (numTd) numTd.textContent = bnum(i + 1);
    }
  }

  // Grows or trims the slip table to match what the buyer has actually
  // entered so far -- identical logic to
  // guest/assets/js/marketplace-page.js's adjustSlipRowsForTotal, see that
  // file's comment for the reasoning.
  function adjustSlipRowsForTotal(total) {
    var tbody = document.getElementById('checkoutSlipRows');
    var hint = document.getElementById('checkoutSlipCountHint');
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
      // 0 -- the buyer typed more across the rows than the offer actually
      // costs), or exactly matched. Identical to
      // guest/assets/js/marketplace-page.js's adjustSlipRowsForTotal.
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

  // Strips anything that isn't a digit as the buyer types and flags amounts
  // over PER_TRANSFER_LIMIT, live and inline -- identical to
  // guest/assets/js/marketplace-page.js's sanitizeSlipAmount, see that
  // file's comment for the .value/data-my-digits-input reasoning.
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

  // One <tr> per KPay transfer -- identical shape to
  // guest/assets/js/marketplace-page.js's buildSlipRow.
  function buildSlipRow(index) {
    var tr = document.createElement('tr');

    var numTd = document.createElement('td');
    numTd.textContent = bnum(index + 1);

    var amountInput = document.createElement('input');
    amountInput.type = 'text';
    amountInput.inputMode = 'decimal';
    amountInput.setAttribute('data-my-digits-input', '');
    amountInput.className = 'form-control form-control-sm checkout-slip-amount';
    amountInput.placeholder = 'ဥပမာ - ၁၀၀၀၀၀၀';
    var amountError = document.createElement('div');
    amountError.className = 'slip-field-error';
    amountInput.addEventListener('input', function () {
      sanitizeSlipAmount(amountInput, amountError);
      adjustSlipRowsForTotal(currentSlipTotal);
    });
    var amountTd = document.createElement('td');
    amountTd.appendChild(amountInput);
    amountTd.appendChild(amountError);

    var refInput = document.createElement('input');
    refInput.type = 'text';
    // Last 6 digits only -- same convention as the farmer-side Premium
    // payment form's transactionLast6 field and
    // guest/assets/js/marketplace-page.js's own slip-reference field.
    refInput.inputMode = 'numeric';
    refInput.maxLength = 6;
    refInput.setAttribute('data-my-digits-input', '');
    refInput.className = 'form-control form-control-sm checkout-slip-reference';
    refInput.placeholder = 'ဥပမာ - ၇၃၄၅၁၂';
    var refTd = document.createElement('td');
    refTd.appendChild(refInput);

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = window.ImageFileValidation ? window.ImageFileValidation.ACCEPT_ATTR : '.jpg,.jpeg,.png,image/jpeg,image/png';
    fileInput.className = 'form-control form-control-sm checkout-slip-file';
    var fileTd = document.createElement('td');
    fileTd.appendChild(fileInput);

    tr.appendChild(numTd);
    tr.appendChild(amountTd);
    tr.appendChild(refTd);
    tr.appendChild(fileTd);
    return tr;
  }

  // Rebuilds only when the minimum row count changes -- see the identical
  // note on guest/assets/js/marketplace-page.js's renderSlipRows.
  var renderedSlipCount = 0;
  function renderSlipRows(count) {
    var tbody = document.getElementById('checkoutSlipRows');
    if (!tbody) return;
    if (count === renderedSlipCount) return;
    tbody.innerHTML = '';
    for (var i = 0; i < count; i++) tbody.appendChild(buildSlipRow(i));
    renderedSlipCount = count;
  }

  // Hides the payment/slip section and shows the "over the cap" notice when
  // the offer's (server-computed, fixed) total exceeds MAX_ORDER_TOTAL;
  // otherwise (re)builds the slip table for that total. Returns whether the
  // gate is currently closed, so submitOfferOrder() can refuse to submit
  // even if this was somehow bypassed client-side (the server re-checks
  // authoritatively regardless).
  function applyOrderTotalGate(offer) {
    var tooLarge = !!(offer && offer.totalAmount != null && offer.totalAmount > MAX_ORDER_TOTAL);
    var notice = document.getElementById('checkoutMaxAmountNotice');
    var fields = document.getElementById('checkoutFields');
    var saveBtn = document.getElementById('submitOfferOrderBtn');
    if (notice) notice.style.display = tooLarge ? '' : 'none';
    if (fields) fields.style.display = tooLarge ? 'none' : '';
    if (saveBtn) saveBtn.disabled = tooLarge;
    currentSlipTotal = tooLarge || !offer || offer.totalAmount == null ? null : offer.totalAmount;
    renderSlipRows(tooLarge || !offer || offer.totalAmount == null ? 0 : requiredSlipCount(offer.totalAmount));
    adjustSlipRowsForTotal(currentSlipTotal);
    return tooLarge;
  }

  function openCheckout(offerId) {
    var offer = findOfferById(offerId);
    if (!offer) return;
    checkoutOffer = offer;
    checkoutMethods = offer.sellerPaymentMethods || [];

    var form = document.getElementById('offerCheckoutForm');
    if (form) form.reset();
    // Forces renderSlipRows() to rebuild from scratch for this offer, rather
    // than reusing whatever row count/entries the previous offer left behind.
    renderedSlipCount = -1;
    var slipRows = document.getElementById('checkoutSlipRows');
    if (slipRows) slipRows.innerHTML = '';
    var idEl = document.getElementById('checkoutOfferId');
    if (idEl) idEl.value = offer.id;

    setText('checkoutOfferTitle', offer.buyRequestTitle || '');
    setText('checkoutSellerName', offer.farmerUsername || '-');
    setText('checkoutSellerPhone', bnum(offer.farmerPhone));
    setText('checkoutFarmAddress', offer.farmAddress || offer.farmerLocation || '-');
    setText('checkoutWeight', offer.averageWeight != null
      ? bnum(offer.averageWeight) + ' ' + weightUnitLabel(offer.weightUnit) : '-');
    setText('checkoutUnitPrice', money(offer.offeredPrice) + ' ကျပ်');
    // Server-computed, so the amount shown here is exactly what the order
    // will record -- no client arithmetic to drift.
    setText('checkoutTotal', money(offer.totalAmount) + ' ကျပ်');

    fillCheckoutQuantity(offer);
    prefillCheckoutContact();
    applyOrderTotalGate(offer);

    var select = document.getElementById('checkoutPaymentMethodSelect');
    var preselected = null;
    if (select) {
      if (checkoutMethods.length === 0) {
        select.innerHTML = '<option value="">ရောင်းသူက ငွေလွှဲနည်းလမ်း သိမ်းမထားပါ</option>';
        select.disabled = true;
      } else {
        select.disabled = false;
        select.innerHTML = '<option value="">ရွေးချယ်ပါ</option>' +
          checkoutMethods.map(function (m) {
            return '<option value="' + m.id + '">' + escapeHtml(m.methodName) + '</option>';
          }).join('');
        // Only one wallet to pay into -- pick it, so the buyer sees the
        // transfer number without having to open the dropdown first.
        if (checkoutMethods.length === 1) {
          select.value = String(checkoutMethods[0].id);
          preselected = checkoutMethods[0];
        }
      }
    }
    showCheckoutPaymentDetail(preselected);

    // Without this the Accept button populated a modal that never opened.
    if (checkoutModal) checkoutModal.show();
  }

  // Reads and validates the current slip rows against the offer's known
  // (fixed, server-computed) total. Identical contract and error-tolerance
  // reasoning as guest/assets/js/marketplace-page.js's collectSlipRows --
  // see that function's comment.
  function collectSlipRows(total) {
    var rows = document.querySelectorAll('#checkoutSlipRows tr');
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
      var amountEl = rows[i].querySelector('.checkout-slip-amount');
      var refEl = rows[i].querySelector('.checkout-slip-reference');
      var fileEl = rows[i].querySelector('.checkout-slip-file');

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

    if (Math.abs(sum - total) > 0.5) {
      window.GuestUI.toast(
        'ပြေစာများ၏ စုစုပေါင်း (' + money(sum) + ' ကျပ်) သည် အော်ဒါ စုစုပေါင်း (' + money(total) + ' ကျပ်) နှင့် မကိုက်ညီပါ။',
        'The slips total ' + sum + ' MMK, which does not match the order total of ' + total + ' MMK.',
        'bi-exclamation-triangle-fill');
      return null;
    }

    return { entries: entries, files: files };
  }

  function submitOfferOrder() {
    if (!checkoutOffer) return;

    // Belt-and-braces against applyOrderTotalGate somehow having been
    // bypassed -- MarketplaceOrderServiceImpl.MAX_ORDER_TOTAL is what
    // actually enforces this.
    if (applyOrderTotalGate(checkoutOffer)) {
      window.GuestUI.toast('အော်ဒါ စုစုပေါင်းသည် ၅၀ သိန်း ထက် ကျော်နေသဖြင့် လက်ခံ၍ မရပါ။',
        'Maximum order total is ' + MAX_ORDER_TOTAL + ' MMK. This offer cannot be checked out.',
        'bi-exclamation-triangle-fill');
      return;
    }

    var slipData = collectSlipRows(checkoutOffer.totalAmount);
    if (!slipData) return;

    var select = document.getElementById('checkoutPaymentMethodSelect');
    var methodId = select ? select.value : '';
    if (!methodId && checkoutMethods.length > 0) {
      window.GuestUI.toast('ငွေလွှဲနည်းလမ်း ရွေးချယ်ပါ။',
        'Select the payment method you transferred to.', 'bi-exclamation-triangle-fill');
      return;
    }

    // Same contact rule as the standard order form: the seller has to be able
    // to reach the buyer, so a phone number is mandatory even though the
    // server would otherwise fall back to the profile's.
    var nameEl = document.getElementById('checkoutBuyerNameInput');
    var phoneEl = document.getElementById('checkoutBuyerPhoneInput');
    var locEl = document.getElementById('checkoutBuyerLocationInput');
    // Was a bare non-empty check, which let "12345" or a number with a
    // sequential run through to a 400 from the server. check() applies the
    // same rules as register/profile, shows the reason under the field and
    // focuses it -- and rewrites the box to canonical digits, which the
    // data-my-digits-input attribute then displays as Myanmar numerals.
    if (window.PhoneValidation && phoneEl && !window.PhoneValidation.check(phoneEl)) {
      return;
    }
    var phone = phoneEl ? phoneEl.value.trim() : '';
    if (!phone) {
      window.GuestUI.toast('ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။',
        'A contact phone number is required.', 'bi-exclamation-triangle-fill');
      return;
    }

    var formData = new FormData();
    formData.append('offerId', checkoutOffer.id);
    formData.append('paymentSlipsJson', JSON.stringify(slipData.entries));
    slipData.files.forEach(function (file) { formData.append('paymentSlipImages', file); });
    if (methodId) formData.append('sellerPaymentMethodId', methodId);
    if (nameEl && nameEl.value.trim()) formData.append('buyerName', nameEl.value.trim());
    formData.append('buyerPhone', phone);
    if (locEl && locEl.value.trim()) formData.append('buyerLocation', locEl.value.trim());

    var btn = document.getElementById('submitOfferOrderBtn');
    if (btn) btn.disabled = true;

    window.GuestUI.authFetch('/api/v1/marketplace-orders/from-offer', { method: 'POST', body: formData })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          return { ok: r.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || 'အော်ဒါ တင်၍ မရပါ။';
          window.GuestUI.toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        if (checkoutModal) checkoutModal.hide();
        checkoutOffer = null;
        loadMyPosts();
        if (window.SidebarNotifications) window.SidebarNotifications.refresh();
        window.GuestUI.toast('အော်ဒါ တင်ပြီးပါပြီ။ ရောင်းသူ၏ အတည်ပြုချက်ကို စောင့်ပါ။',
          'Order placed. Waiting for the seller to confirm.');
      })
      .catch(function () {
        window.GuestUI.toast('အော်ဒါ တင်၍ မရပါ။', 'Failed to place the order.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        if (btn) btn.disabled = false;
      });
  }

  function offerAction(offerId, action, okMy, okEn, reload) {
    window.GuestUI.authFetch('/api/v1/buy-requests/offers/' + offerId + '/' + action, { method: 'POST' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || (en() ? 'Action failed.' : 'မအောင်မြင်ပါ။');
          window.GuestUI.toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        window.GuestUI.toast(okMy, okEn);
        (reload || loadMyPosts)();
      })
      .catch(function () {
        window.GuestUI.toast(en() ? 'Action failed.' : 'မအောင်မြင်ပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
      });
  }

  function markFulfilled(requestId) {
    window.GuestUI.authFetch('/api/v1/buy-requests/' + requestId + '/fulfill', { method: 'PATCH' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (result) {
        if (!result.ok) {
          var m = (result.body && result.body.message) || (en() ? 'Could not mark fulfilled.' : 'မှတ်၍ မရပါ။');
          window.GuestUI.toast(m, m, 'bi-exclamation-triangle-fill');
          return;
        }
        window.GuestUI.toast('ပြီးမြောက်ကြောင်း မှတ်ပြီးပါပြီ။', 'Marked as fulfilled.');
        loadMyPosts();
      })
      .catch(function () {
        window.GuestUI.toast(en() ? 'Could not mark fulfilled.' : 'မှတ်၍ မရပါ။', 'Could not mark fulfilled.', 'bi-exclamation-triangle-fill');
      });
  }

  // ---------------------------------------------------------------------
  // Wiring
  // ---------------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    // This whole section is absent from a page that doesn't include the
    // fragment (there is none such today, but guards nothing here).
    if (!document.getElementById('myPostsGrid')) return;

    loadMyPosts();

    var buyRequestModalEl = document.getElementById('buyRequestModal');
    if (buyRequestModalEl) buyRequestModal = new bootstrap.Modal(buyRequestModalEl);

    var addBtn = document.getElementById('addBuyRequestBtn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var form = document.getElementById('buyRequestForm');
        if (form) form.reset();
        // form.reset() blanks the read-only fields too, so refill them after.
        fillBuyRequestProfileFields();
        if (buyRequestModal) buyRequestModal.show();
      });
    }

    var saveBtn = document.getElementById('saveBuyRequestBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveBuyRequest);

    var checkoutEl = document.getElementById('offerCheckoutModal');
    if (checkoutEl) checkoutModal = new bootstrap.Modal(checkoutEl);

    var checkoutSelect = document.getElementById('checkoutPaymentMethodSelect');
    if (checkoutSelect) {
      checkoutSelect.addEventListener('change', function () {
        showCheckoutPaymentDetail(findCheckoutMethod(this.value));
      });
    }

    var copyBtn = document.getElementById('checkoutPaymentCopyBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var m = findCheckoutMethod((document.getElementById('checkoutPaymentMethodSelect') || {}).value);
        if (!m || !navigator.clipboard) return;
        // Latin digits on the clipboard -- this gets pasted into a wallet app.
        navigator.clipboard.writeText(m.accountNumber).then(function () {
          window.GuestUI.toast('ဖုန်းနံပါတ် ကူးယူပြီးပါပြီ။', 'Number copied.');
        }).catch(function () {});
      });
    }

    if (window.PhoneValidation) {
      window.PhoneValidation.attach(document.getElementById('checkoutBuyerPhoneInput'));
    }

    var submitBtn = document.getElementById('submitOfferOrderBtn');
    if (submitBtn) submitBtn.addEventListener('click', submitOfferOrder);

    document.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('.toggle-offers-btn'))) { toggleOffers(Number(t.getAttribute('data-id'))); return; }
      if ((t = e.target.closest('.fulfill-btn'))) {
        var fulfillId = Number(t.getAttribute('data-id'));
        window.GuestUI.confirmAction({
          title: en() ? 'Mark this buy post as fulfilled?' : 'ဤအဝယ်ပိုစ့်ကို ပြီးမြောက်ကြောင်း မှတ်မလား?',
          confirmLabel: en() ? 'Confirm' : 'အတည်ပြုမည်',
          danger: false
        }).then(function (confirmed) {
          if (confirmed) markFulfilled(fulfillId);
        });
        return;
      }
      if ((t = e.target.closest('.offer-accept-btn'))) {
        // Accepting and paying are one step (see
        // MarketplaceOrderServiceImpl.placeOrderFromOffer): nothing is
        // committed until the buyer submits the checkout below, so an
        // abandoned payment leaves the demand post open for other offers.
        openCheckout(Number(t.getAttribute('data-offer')));
        return;
      }
      if ((t = e.target.closest('.offer-decline-btn'))) {
        offerAction(Number(t.getAttribute('data-offer')), 'decline', 'ကမ်းလှမ်းချက် ငြင်းပယ်ပြီးပါပြီ။', 'Offer declined.');
        return;
      }
    });

    document.addEventListener('dashboardlangchange', function () {
      renderMyPosts();
    });
  });
})();
