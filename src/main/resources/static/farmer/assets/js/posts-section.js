/*Farmer page*/
/* ==========================================================================
   Broiler Farming System — Farmer Profile: ပို့စ်များ (My Posts)

   The one place a farmer creates, reviews, and closes their own sales
   posts. Moved here from farmer/marketplace.jsp (creation) and
   my-sales-orders.jsp (closing) so both live in exactly one place --
   see farmer/fragments/posts-section.jspf's header comment.

   A post created here still lands PENDING and only appears on the public
   Marketplace feed once an Admin approves it (SalesPostServiceImpl has no
   posting-privilege gate -- visibility is admin-approval only). Closing a
   post (POST /api/v1/sales-posts/{id}/close) sets its quantity to 0, the
   same "sold out" signal the system already uses elsewhere -- it stays
   visible here and in the admin audit trail, it just drops off the public
   feed.

   Wired to farmer/fragments/posts-section.jspf:
     #addSalesPostBtn  #salesPostModal  #salesPostForm
     #salesPostLocationInput (select) #salesPostPhoneInput
     #salesPostBatchInput #salesPostFarmAddressInput
     #salesPostDescriptionInput #salesPostQuantityInput
     #salesPostPriceInput #salesPostPhotoInput #saveSalesPostBtn
     (no Title field -- a short title is auto-derived from the description
     on submit, see autoTitleFromDescription())
     #myPostsGrid  .post-detail-btn / .post-close-btn per card
     #myPostDetailModal

   #myPostsGrid renders the SAME .post-card markup as the public Marketplace
   feed (farmer/assets/js/marketplace-page.js's renderSalesPosts()) -- avatar,
   name, time, content, price/quantity chips -- so a farmer's own listing
   looks exactly like what a buyer sees, plus a status badge and (for a
   rejected post) an inline reason panel, neither of which the public feed
   needs. Kept as its own render function rather than importing
   marketplace-page.js's: the two files are loaded on different pages and
   duplicating ~20 lines of template is simpler than wiring a shared module
   for markup this small (the same tradeoff escapeHtml()/bnum()/chip() below
   already make -- each is its own copy, not an import).

   Guards on #myPostsSection so it is a no-op on any page that does not
   include this fragment. Needs shared/assets/js/burmese-numerals.js and
   shared/assets/js/phone-validation.js, both already loaded on every
   farmer page -- NOT window.MyanmarLocations, since the sell-post form's
   regions come from GET /api/v1/licenses/me, not that shared list.
   ========================================================================== */

(function () {
  if (!document.getElementById('myPostsSection')) return;

  // Wholesale/bulk platform -- mirrors SalesPostServiceImpl.MIN_POST_QUANTITY.
  var MIN_POST_QUANTITY = 100;

  var myPosts = [];
  var sellableBatches = [];       // for the sell-post batch dropdown
  var sellerPaymentMethods = [];  // seller's saved payment methods (read-only fill)

  var salesPostModalEl = document.getElementById('salesPostModal');
  var salesPostModal = salesPostModalEl ? new bootstrap.Modal(salesPostModalEl) : null;
  var postDetailModalEl = document.getElementById('myPostDetailModal');
  var postDetailModal = postDetailModalEl ? new bootstrap.Modal(postDetailModalEl) : null;

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function bnum(value) {
    if (value == null || value === '') return '-';
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function weightUnitLabel(unit) { return unit === 'KG' ? 'ကီလို' : 'ပိဿာ'; }
  function priceUnitLabel(unit) { return unit === 'PER_BIRD' ? 'တစ်ကောင်' : 'တစ်ပိဿာ'; }

  // ယနေ့ / မနေ့က, then DD/MM/YYYY -- see shared/assets/js/post-date.js. Same
  // relative-date wording the public Marketplace feed uses on its cards
  // (marketplace-page.js's timeAgo()), so a farmer's own post reads the same
  // "posted when" as it will once it's live there.
  function timeAgo(dateString) {
    return window.PostDate.format(dateString, '-');
  }

  // badge/badge-emerald etc. are the globally-loaded (admin-theme.css) status
  // pill classes profile.jsp already uses for #profileRole -- unlike
  // my-sales-orders.jsp's .order-status, which is scoped to that page's own
  // <style> block and is not available here.
  function statusBadgeClass(status) {
    if (status === 'APPROVED') return 'badge badge-emerald';
    if (status === 'REJECTED') return 'badge badge-danger-soft';
    return 'badge badge-gold';
  }

  function statusLabel(status) {
    if (status === 'APPROVED') return 'အတည်ပြုပြီး';
    if (status === 'REJECTED') return 'ငြင်းပယ်ပြီး';
    return 'စိစစ်ဆဲ';
  }

  function toast(my, en, icon) {
    if (window.DashboardUI) window.DashboardUI.toast(my, en || my, icon);
  }

  function findPost(id) {
    for (var i = 0; i < myPosts.length; i++) {
      if (myPosts[i].id === id) return myPosts[i];
    }
    return null;
  }

  // ---------------------------------------------------------------------
  // Card grid -- same .post-card markup as the public Marketplace feed
  // (see the file header comment for why this isn't a shared import).
  // ---------------------------------------------------------------------

  function chip(iconClass, label) {
    return '<span class="post-chip"><i class="bi ' + iconClass + '"></i> ' + label + '</span>';
  }

  // A PENDING post isn't live on the public feed yet, and an already-zeroed
  // one (sold out, or closed by the farmer) has nothing left to sell --
  // both get the same muted ".is-inactive" treatment admin's own
  // read-only post cards use for the same two states (see
  // admin/assets/js/user-profile-page.js's renderPostCards). REJECTED stays
  // full colour: it's a past post, not currently "off", and its own
  // rejection panel below already says why.
  function isCardInactive(p) {
    return p.status === 'PENDING' || (p.status === 'APPROVED' && p.quantity != null && p.quantity <= 0);
  }

  function rejectionPanel(p) {
    if (p.status !== 'REJECTED' || !p.rejectionReason) return '';
    return '<div class="post-card-rejection"><i class="bi bi-exclamation-circle-fill"></i>' +
      '<span>ငြင်းပယ်ရသည့်အကြောင်းရင်း -- ' + escapeHtml(p.rejectionReason) + '</span></div>';
  }

  function renderMyPostsGrid() {
    var grid = document.getElementById('myPostsGrid');
    if (!grid) return;

    if (myPosts.length === 0) {
      grid.innerHTML = '<div class="col-12 empty-state">' +
        '<i class="bi bi-tag-fill"></i>' +
        '<p>ရောင်းရန်ပို့စ် မရှိသေးပါ။</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = myPosts.map(function (p) {
      var qtyChip = p.quantity != null ? chip('bi-boxes', 'အရေအတွက်: ' + bnum(p.quantity)) : '';
      // Close is only offered on a live listing: APPROVED and still showing
      // stock. Already-zeroed (sold out, or previously closed) and
      // PENDING/REJECTED posts have nothing to close.
      var closeBtn = p.status === 'APPROVED' && (p.quantity == null || p.quantity > 0)
        ? '<button type="button" class="btn btn-danger btn-sm post-close-btn" data-id="' + p.id + '">' +
          '<i class="bi bi-x-circle"></i> <span>ပိတ်မည်</span></button>'
        : '';
      return '<div class="col-12 col-lg-6">' +
        '<article class="post-card' + (isCardInactive(p) ? ' is-inactive' : '') + '">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + window.Avatar.html(p.creatorProfileImageUrl, p.creatorUsername, 'FARMER') + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(p.creatorUsername || '-') + '</div><div class="time">' + timeAgo(p.createdDate) + '</div></div>' +
        '<span class="' + statusBadgeClass(p.status) + '">' + statusLabel(p.status) + '</span>' +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(p.description || '') + '</p>' +
        '<div class="post-meta">' +
        '<span class="post-chip"><i class="bi bi-tag-fill"></i> ' + (p.price != null ? bnum(p.price) : '-') + '</span>' +
        qtyChip +
        '</div>' +
        rejectionPanel(p) +
        '<div class="post-card-footer d-flex gap-2">' +
        closeBtn +
        '<button type="button" class="btn btn-outline btn-sm post-detail-btn ms-auto" data-id="' + p.id + '">' +
        '<i class="bi bi-eye"></i> <span>ကြည့်ရန်</span></button>' +
        '</div>' +
        '</article>' +
        '</div>';
    }).join('');
  }

  function loadMyPosts() {
    window.DashboardUI.authFetch('/api/v1/sales-posts/me')
      .then(function (r) {
        if (!r.ok) throw new Error('Request failed: ' + r.status);
        return r.json();
      })
      .then(function (data) {
        myPosts = Array.isArray(data) ? data : [];
        renderMyPostsGrid();
      })
      .catch(function () {
        var grid = document.getElementById('myPostsGrid');
        if (grid) {
          grid.innerHTML = '<div class="col-12 empty-state">' +
            '<i class="bi bi-exclamation-triangle-fill"></i>' +
            '<p>ပို့စ်များ တင်ရန် မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားကြည့်ပါ။</p>' +
            '</div>';
        }
      });
  }

  // ---------------------------------------------------------------------
  // Post detail (read-only) -- chip() is defined above, shared with the grid.
  // ---------------------------------------------------------------------

  function showPostDetail(post) {
    if (!postDetailModal) return;

    document.getElementById('myPostDetailTitle').textContent = post.title || '';
    var statusEl = document.getElementById('myPostDetailStatus');
    if (statusEl) {
      statusEl.className = statusBadgeClass(post.status);
      statusEl.textContent = statusLabel(post.status);
    }
    var reasonEl = document.getElementById('myPostDetailRejectionReason');
    if (reasonEl) {
      if (post.status === 'REJECTED' && post.rejectionReason) {
        reasonEl.textContent = 'ငြင်းပယ်ရသည့်အကြောင်းရင်း -- ' + post.rejectionReason;
        reasonEl.style.display = '';
      } else {
        reasonEl.style.display = 'none';
      }
    }
    document.getElementById('myPostDetailDescription').textContent = post.description || '';

    var photoEl = document.getElementById('myPostDetailPhoto');
    if (post.photoUrl) {
      photoEl.src = post.photoUrl;
      photoEl.style.display = '';
    } else {
      photoEl.removeAttribute('src');
      photoEl.style.display = 'none';
    }

    var chips = chip('bi-tag-fill', 'ဈေးနှုန်း: ' + (post.price != null ? bnum(post.price) : '-') + ' / ' + priceUnitLabel(post.priceUnit));
    if (post.quantity != null) chips += chip('bi-boxes', 'အရေအတွက်: ' + bnum(post.quantity));
    if (post.averageWeight != null) chips += chip('bi-rulers', 'ပျမ်းမျှ: ' + bnum(post.averageWeight) + ' ' + weightUnitLabel(post.weightUnit));
    if (post.farmAddress) chips += chip('bi-house', escapeHtml(post.farmAddress));
    if (post.location) chips += chip('bi-geo-alt-fill', escapeHtml(post.location));
    if (post.contactPhone) chips += chip('bi-telephone-fill', escapeHtml(post.contactPhone));
    document.getElementById('myPostDetailChips').innerHTML = chips;

    postDetailModal.show();
  }

  // Closes the farmer's own live post (quantity -> 0) once its birds are
  // gone some other way -- sold at the farm gate, say -- so it stops
  // quoting stock on the public feed that no longer exists.
  function closePost(postId) {
    window.DashboardUI.authFetch('/api/v1/sales-posts/' + postId + '/close', { method: 'POST' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ပိတ်၍ မရပါ။';
          toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        loadMyPosts();
        toast('ပို့စ်ကို ပိတ်လိုက်ပါပြီ။', 'Post closed.');
      })
      .catch(function () {
        toast('ပိတ်၍ မရပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
      });
  }

  // ---------------------------------------------------------------------
  // Sales Post creation (moved from farmer/assets/js/marketplace-page.js)
  // ---------------------------------------------------------------------

  function autoTitleFromDescription(description) {
    // No Title field on the Sell Post form -- derive a short title from
    // the description so CreateSalesPostRequest's title still gets a
    // value. Trims to 40 chars on a word boundary where possible.
    var trimmed = description.trim();
    if (trimmed.length <= 40) return trimmed;
    var cut = trimmed.slice(0, 40);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > 20) cut = cut.slice(0, lastSpace);
    return cut + '…';
  }

  // Finds one of the currently-fetched sellable batches by id -- shared by
  // the address auto-fill below and the stock re-check in saveSalesPost().
  function findSellableBatch(batchId) {
    for (var i = 0; i < sellableBatches.length; i++) {
      if (String(sellableBatches[i].batchId) === String(batchId)) return sellableBatches[i];
    }
    return null;
  }

  // #salesPostBatchInput starts (and returns to, on a region change) empty
  // and disabled -- a batch can only be chosen once its region has been,
  // so the two selects never disagree about which region a chosen batch
  // belongs to.
  function resetSalesBatchSelect() {
    var batchSel = document.getElementById('salesPostBatchInput');
    var batchHint = document.getElementById('salesPostBatchHint');
    if (batchSel) {
      batchSel.disabled = true;
      batchSel.innerHTML = '<option value="">အရင်ဆုံး ဒေသ ရွေးချယ်ပါ</option>';
    }
    if (batchHint) batchHint.textContent = '';
    var addressEl = document.getElementById('salesPostFarmAddressInput');
    if (addressEl) addressEl.value = '';
  }

  // Rebuilds #salesPostBatchInput from sellableBatches whose farm sits in
  // the chosen region -- called on #salesPostLocationInput's change event.
  function filterBatchesByLocation(region) {
    if (!region) {
      resetSalesBatchSelect();
      return;
    }
    var batchSel = document.getElementById('salesPostBatchInput');
    var batchHint = document.getElementById('salesPostBatchHint');
    var matches = sellableBatches.filter(function (b) { return b.region === region; });
    if (batchSel) {
      batchSel.disabled = false;
      batchSel.innerHTML = '<option value="">ကြက်ခြံ/Batch ရွေးချယ်ပါ</option>' +
        matches.map(function (b) {
          // The option label shows remainingCount -- the batch's true
          // up-to-date stock (physical count minus actual online/offline
          // sales and mortality), NOT availableCount, which is also shrunk
          // by this farmer's own other live posts even though nothing has
          // sold yet. availableCount is still what quantity is validated
          // against, see saveSalesPost().
          var remaining = b.remainingCount != null ? b.remainingCount : b.availableCount;
          var c = remaining != null ? ' (' + bnum(remaining) + ' ကောင်)' : '';
          return '<option value="' + b.batchId + '">' + escapeHtml(b.label || ('Batch ' + b.batchId)) + c + '</option>';
        }).join('');
    }
    // sellableBatches already only holds batches BatchAvailabilityService
    // considers sellable AND old enough (see openSalesModal() and
    // SalesPostServiceImpl.listSellableBatches on the backend) -- so an
    // empty match list here does not mean the region has no batches at
    // all. The likeliest reason is the 40-day (app.batch.min-sell-age-days)
    // minimum selling age: a batch can be ACTIVE and started, with birds
    // on hand, and still be too young to list. Saying "no active batch"
    // would tell a farmer checking on a real, growing flock that it does
    // not exist.
    if (batchHint) batchHint.textContent = matches.length === 0
      ? 'ဤဒေသတွင် ရောင်းရန် အသင့်ဖြစ်နေသော ကြက်ခြံ/Batch မရှိပါ။ ကြက်ခြံ ရှိနေသော်လည်း ' +
        'ရောင်းချရန် လိုအပ်သည့် အနည်းဆုံးရက်အရွယ် မပြည့်သေးခြင်း ဖြစ်နိုင်ပါသည်။'
      : '';
    var addressEl = document.getElementById('salesPostFarmAddressInput');
    if (addressEl) addressEl.value = '';
  }

  // Copies the chosen batch's farm address straight into the "exact
  // address" box. Left editable afterwards (not readonly): a farm with an
  // incomplete address on file should not force the field to stay blank.
  // Called on #salesPostBatchInput's change event.
  function fillFarmAddressFromBatch(batchId) {
    var addressEl = document.getElementById('salesPostFarmAddressInput');
    if (!addressEl) return;
    var picked = findSellableBatch(batchId);
    addressEl.value = (picked && picked.exactAddress) || '';
  }

  // Auto-fill the sell-post modal from the seller's profile (phone, payment
  // methods -- read-only), their licensed regions (Location select) and
  // their sellable batches (filtered by whichever region is chosen). Called
  // each time the modal opens so edits to the profile/licenses/batches are
  // reflected.
  function openSalesModal() {
    document.getElementById('salesPostForm').reset();
    var locEl = document.getElementById('salesPostLocationInput');
    var locHint = document.getElementById('salesPostLocationHint');
    var phoneEl = document.getElementById('salesPostPhoneInput');
    var payEl = document.getElementById('salesPostPaymentMethods');
    if (payEl) payEl.innerHTML = '<span style="color:var(--muted);">...</span>';
    if (locEl) locEl.innerHTML = '<option value="">-- ဒေသ ရွေးချယ်ပါ --</option>';
    if (locHint) locHint.textContent = '';
    resetSalesBatchSelect();

    window.DashboardUI.authFetch('/api/v1/users/me')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) {
        if (p && phoneEl) phoneEl.value = p.phoneNumber || '';
      }).catch(function () {});

    window.DashboardUI.authFetch('/api/v1/users/me/payment-methods')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (methods) {
        sellerPaymentMethods = Array.isArray(methods) ? methods : [];
        if (!payEl) return;
        if (sellerPaymentMethods.length === 0) {
          payEl.innerHTML = '<span style="color:var(--muted);font-size:13px;">' +
            'ငွေလွှဲနည်းလမ်း မထည့်ရသေးပါ (အောက်ရှိ ငွေလွှဲနည်းလမ်းများတွင် ထည့်ပါ)။</span>';
          return;
        }
        payEl.innerHTML = sellerPaymentMethods.map(function (m) {
          return '<div>' + escapeHtml(m.methodName) +
            (m.accountName ? ' — ' + escapeHtml(m.accountName) : '') +
            ' : ' + escapeHtml(m.accountNumber) + '</div>';
        }).join('');
      }).catch(function () {});

    // Location options are restricted to the farmer's own licensed regions
    // (distinct, non-REJECTED licenses only -- a refused document never
    // authorised anything) rather than the fixed Myanmar-wide list the
    // marketplace feed's search filter uses.
    window.DashboardUI.authFetch('/api/v1/licenses/me')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (licenses) {
        var regions = [];
        (Array.isArray(licenses) ? licenses : []).forEach(function (l) {
          if (l.status === 'REJECTED' || !l.region) return;
          if (regions.indexOf(l.region) === -1) regions.push(l.region);
        });
        if (locEl) {
          locEl.innerHTML = '<option value="">-- ဒေသ ရွေးချယ်ပါ --</option>' +
            regions.map(function (r) { return '<option value="' + escapeHtml(r) + '">' + escapeHtml(r) + '</option>'; }).join('');
        }
        if (locHint) locHint.textContent = regions.length === 0
          ? 'အတည်ပြုပြီးသော လိုင်စင် ဒေသ မရှိသေးပါ။' : '';
      }).catch(function () {});

    // sellableBatches is fetched in full up front but rendered into
    // #salesPostBatchInput only once a region is picked -- see
    // filterBatchesByLocation() above.
    window.DashboardUI.authFetch('/api/v1/sales-posts/sellable-batches')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (batches) {
        sellableBatches = Array.isArray(batches) ? batches : [];
      }).catch(function () { sellableBatches = []; });

    if (salesPostModal) salesPostModal.show();
  }

  function saveSalesPost() {
    var description = document.getElementById('salesPostDescriptionInput').value.trim();
    if (!description) {
      toast('အသေးစိတ်အချက်အလက် ဖြည့်စွက်ပါ။', 'Detailed information is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    // Location is now picked from the farmer's licensed regions (see
    // openSalesModal()), not mirrored from the profile -- validated on its
    // own so this message doesn't send someone to the wrong screen to fix it.
    var location = document.getElementById('salesPostLocationInput').value.trim();
    if (!location) {
      toast('တည်နေရာ ရွေးချယ်ပါ။', 'Select a location.', 'bi-exclamation-triangle-fill');
      return;
    }
    var contactPhone = document.getElementById('salesPostPhoneInput').value.trim();
    if (!contactPhone) {
      toast('ပရိုဖိုင်တွင် ဖုန်းနံပါတ် ဖြည့်ထားပါ။',
        'Set your phone number in your profile first.', 'bi-exclamation-triangle-fill');
      return;
    }
    // This box is read-only -- the number comes from the profile, so there is
    // nothing here to focus and correct. The server applies the same rules to
    // contactPhone, so an account whose phone predates those rules would have
    // its post rejected with no obvious cause; say where the fix is instead.
    var phoneCheck = window.PhoneValidation.validate(contactPhone);
    if (!phoneCheck.valid) {
      toast(phoneCheck.message + ' ပရိုဖိုင်တွင် ပြင်ဆင်ပါ။', phoneCheck.message, 'bi-exclamation-triangle-fill');
      return;
    }
    var batchId = document.getElementById('salesPostBatchInput').value;
    if (!batchId) {
      toast('ကြက်ခြံ/Batch ရွေးချယ်ပါ။', 'Select a farm/batch.', 'bi-exclamation-triangle-fill');
      return;
    }
    var priceRaw = document.getElementById('salesPostPriceInput').value.trim();
    if (!priceRaw || !window.BurmeseNumerals.isValidNumber(priceRaw)) {
      toast('ဈေးနှုန်းကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။', 'Enter a valid price.', 'bi-exclamation-triangle-fill');
      return;
    }
    var quantityRaw = document.getElementById('salesPostQuantityInput').value.trim();
    if (!quantityRaw || !window.BurmeseNumerals.isValidNumber(quantityRaw)) {
      toast('အရေအတွက်ကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။', 'Enter a valid quantity.', 'bi-exclamation-triangle-fill');
      return;
    }
    // Client-side guard against exceeding the batch's available birds (the
    // server re-validates authoritatively).
    var qtyNum = Number(window.BurmeseNumerals.toLatinDigits(quantityRaw));
    // Wholesale/bulk platform -- mirrors SalesPostServiceImpl.MIN_POST_QUANTITY.
    if (qtyNum < MIN_POST_QUANTITY) {
      toast('အနည်းဆုံး ကြက် ' + bnum(MIN_POST_QUANTITY) + ' ကောင် မှစတင် ပို့စ်တင်နိုင်ပါသည်။',
        'Minimum post quantity is ' + MIN_POST_QUANTITY + ' birds.', 'bi-exclamation-triangle-fill');
      return;
    }
    var picked = findSellableBatch(batchId);
    if (picked && picked.availableCount != null && qtyNum > picked.availableCount) {
      toast('အရေအတွက်သည် အသုတ်တွင် ရှိသည့် ကြက်အရေအတွက်ထက် မကျော်ရပါ။',
        'Quantity exceeds the batch’s available birds (' + picked.availableCount + ').', 'bi-exclamation-triangle-fill');
      return;
    }
    var weightRaw = document.getElementById('salesPostWeightInput').value.trim();
    if (weightRaw && !window.BurmeseNumerals.isValidNumber(weightRaw)) {
      toast('အလေးချိန်ကို မှန်ကန်စွာ ဖြည့်ပါ။', 'Enter a valid weight.', 'bi-exclamation-triangle-fill');
      return;
    }
    var farmAddress = document.getElementById('salesPostFarmAddressInput').value.trim();
    var photoInput = document.getElementById('salesPostPhotoInput');
    var photo = photoInput && photoInput.files ? photoInput.files[0] : null;
    if (!photo) {
      toast('ဓာတ်ပုံ ရွေးချယ်ပါ။', 'A photo is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    if (window.ImageFileValidation && !window.ImageFileValidation.isAllowedImage(photo)) {
      toast(window.ImageFileValidation.MY_ERROR, window.ImageFileValidation.EN_ERROR, 'bi-exclamation-triangle-fill');
      return;
    }

    var formData = new FormData();
    formData.append('title', autoTitleFromDescription(description));
    formData.append('description', description);
    formData.append('location', location);
    formData.append('contactPhone', contactPhone);
    formData.append('price', window.BurmeseNumerals.toLatinDigits(priceRaw));
    formData.append('priceUnit', document.getElementById('salesPostPriceUnitInput').value);
    formData.append('quantity', window.BurmeseNumerals.toLatinDigits(quantityRaw));
    formData.append('batchId', batchId);
    if (farmAddress) formData.append('farmAddress', farmAddress);
    if (weightRaw) formData.append('averageWeight', window.BurmeseNumerals.toLatinDigits(weightRaw));
    formData.append('weightUnit', document.getElementById('salesPostWeightUnitInput').value);
    formData.append('photo', photo);

    var saveBtn = document.getElementById('saveSalesPostBtn');
    saveBtn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/sales-posts', { method: 'POST', body: formData })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'ပို့စ် တင်၍ မရပါ။';
          toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        if (salesPostModal) salesPostModal.hide();
        document.getElementById('salesPostForm').reset();
        loadMyPosts();
        toast(
          'ပို့စ်ကို တင်ပြီးပါပြီ။ အက်ဒမင် အတည်ပြုပြီးမှ အားလုံးမြင်ရပါမည်။',
          'Submitted. It will appear publicly once an Admin approves it.'
        );
      })
      .catch(function () {
        toast('ပို့စ် တင်၍ မရပါ။', 'Failed to submit post.', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        saveBtn.disabled = false;
      });
  }

  // Mirrors warning-section.js's markRelatedNotificationsRead -- a farmer
  // who opens the posts tab should have their unread SALES_POST_APPROVED/
  // SALES_POST_REJECTED notifications cleared, so the sidebar's
  // #profileNavBell doesn't keep lighting up something they've already had
  // the chance to see.
  function markRelatedNotificationsRead() {
    if (!window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) {
        var unread = (page.content || []).filter(function (n) {
          return !n.isRead && (n.type === 'SALES_POST_APPROVED' || n.type === 'SALES_POST_REJECTED');
        });
        unread.forEach(function (n) {
          window.DashboardUI.authFetch('/api/v1/notifications/' + n.id + '/read', { method: 'POST', quiet: true }).catch(function () {});
        });
        if (unread.length && window.SidebarNotifications) window.SidebarNotifications.refreshProfile();
      })
      .catch(function () {});
  }

  // ---------------------------------------------------------------------
  // Wiring
  // ---------------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    loadMyPosts();
    markRelatedNotificationsRead();

    var addBtn = document.getElementById('addSalesPostBtn');
    if (addBtn) addBtn.addEventListener('click', openSalesModal);

    var saveBtn = document.getElementById('saveSalesPostBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveSalesPost);

    var locationSelect = document.getElementById('salesPostLocationInput');
    if (locationSelect) {
      locationSelect.addEventListener('change', function () {
        filterBatchesByLocation(this.value);
      });
    }
    var batchSelect = document.getElementById('salesPostBatchInput');
    if (batchSelect) {
      batchSelect.addEventListener('change', function () {
        fillFarmAddressFromBatch(this.value);
      });
    }

    var grid = document.getElementById('myPostsGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        var detailBtn = e.target.closest('.post-detail-btn');
        if (detailBtn) {
          var post = findPost(Number(detailBtn.getAttribute('data-id')));
          if (post) showPostDetail(post);
          return;
        }
        var closeBtn = e.target.closest('.post-close-btn');
        if (closeBtn) {
          var closePostId = Number(closeBtn.getAttribute('data-id'));
          window.DashboardUI.confirmAction({
            title: 'ဤပို့စ်ကို ပိတ်မလား? ပိတ်လိုက်ပါက ဝယ်ယူသူများအား ထပ်မံ မမြင်ရတော့ပါ။',
            confirmLabel: 'ပိတ်မည်'
          }).then(function (confirmed) {
            if (confirmed) closePost(closePostId);
          });
        }
      });
    }
  });
})();
