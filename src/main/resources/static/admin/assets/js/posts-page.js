/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   User Posts Management (posts.jsp)
   ========================================================================== */

(function () {
  var posts = [];
  // One merged tab strip, so one filter at a time: 'all', a post type
  // ('sale'/'request'), or a moderation status ('PENDING'/'APPROVED'/
  // 'REJECTED'). Type and status used to be independent strips, but that
  // meant two "အားလုံး" buttons sitting next to each other.
  var currentFilter = 'all';
  var TYPE_FILTERS = { sale: true, request: true };
  var currentSearch = '';
  var postDetailModalEl = document.getElementById('postDetailModal');
  var postDetailModal = postDetailModalEl ? new bootstrap.Modal(postDetailModalEl) : null;
  var rejectPostContext = null;
  var rejectPostModalInstance = null;

  // The feed is a responsive card grid (2-3 across on a desktop), so the page
  // size is a multiple of both.
  var pager = window.AdminPagination.create({
    container: '#postsPagination',
    pageSize: 6,
    pageSizeOptions: [6, 12, 24],
    scrollTarget: '#postsFeed',
    onChange: function () { render(); }
  });

  var STATUS_LABELS = { PENDING: 'ဆိုင်းငံ့ထား', APPROVED: 'အတည်ပြုပြီး', REJECTED: 'ငြင်းပယ်ပြီး' };
  var STATUS_BADGE_CLASS = { PENDING: 'badge-gold', APPROVED: 'badge-emerald', REJECTED: 'badge-danger-soft' };

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  function toMyaNum(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // Thin wrapper over window.Avatar (shared/assets/js/avatar.js). Besides the
  // onerror fallback (a post whose author's photo file is missing shows a
  // fallback rather than a broken-image icon), a post with no author photo
  // uploaded at all falls back further to a role-appropriate default photo:
  // a SalesPost's author is always a farmer, a BuyRequest's is always a
  // buyer -- postType alone is enough to know which, no user lookup needed.
  function renderAvatarHtml(imageUrl, username, postType) {
    var avatarType = postType === 'sale' ? 'FARMER' : 'GUEST';
    return window.Avatar.html(imageUrl, username, avatarType);
  }

  // ယနေ့ / မနေ့က, then DD/MM/YYYY -- see shared/assets/js/post-date.js. Blank,
  // not '-', for a missing date: this fills a bare slot under the poster's
  // name, where a lone dash reads as content.
  function timeAgo(iso) {
    return window.PostDate.format(iso, '');
  }

  function typeBadge(type) {
    if (type === 'sale') return '<span class="post-type-badge sale">ရောင်းရန်ပို့စ်</span>';
    return '<span class="post-type-badge request">အဝယ်ပိုစ့်</span>';
  }

  function statusBadge(status) {
    var label = STATUS_LABELS[status] || status;
    var cls = STATUS_BADGE_CLASS[status] || 'badge-muted';
    return '<span class="badge ' + cls + '">' + escapeHtml(label) + '</span>';
  }

  // Sold-out is not a stored status -- an APPROVED sale post whose stock has
  // run out (quantity 0) is already excluded from the public marketplace
  // feed server-side (SalesPostServiceImpl.listPosts), the same
  // don't-trust-a-stored-flag pattern LicenseGuard.effectiveStatus() uses
  // for license expiry. This just makes that same fact visible wherever an
  // admin still sees the post (moderation feed, a user's profile) instead of
  // it silently reading as a normal "approved" post with 0 left.
  function isSoldOut(post) {
    return post.type === 'sale' && post.status === 'APPROVED' && post.quantity != null && post.quantity <= 0;
  }

  function statusBadgeForPost(post) {
    if (isSoldOut(post)) {
      return '<span class="badge badge-muted"><i class="bi bi-x-octagon-fill"></i> ရောင်းကုန်</span>';
    }
    return statusBadge(post.status);
  }

  // "တစ်ပိဿာ" (per viss) was hardcoded here regardless of what the seller
  // actually chose -- SalesPost.priceUnit can also be PER_BIRD, in which
  // case that label was flatly wrong, not just imprecise.
  function priceUnitLabel(priceUnit) {
    return priceUnit === 'PER_BIRD' ? 'တစ်ကောင်' : 'တစ်ပိဿာ';
  }

  function weightUnitLabel(weightUnit) {
    return weightUnit === 'KG' ? 'kg' : 'ပိဿာ';
  }

  function metaChip(post) {
    if (post.type === 'sale') {
      var price = post.price != null ? toMyaNum(post.price) : '-';
      var html = '<span class="post-chip"><i class="bi bi-tag-fill"></i> ' + priceUnitLabel(post.priceUnit) + ' ' + price + '</span>';
      if (post.quantity != null) {
        html += '<span class="post-chip"><i class="bi bi-boxes"></i> ' + toMyaNum(post.quantity) + '</span>';
      }
      return html;
    }
    return '<span class="post-chip"><i class="bi bi-boxes"></i> အရေအတွက်: ' + toMyaNum(post.quantity) + '</span>';
  }

  function authorBadges(post) {
    var html = '';
    if (post.creatorIsBanned) html += ' <span class="badge badge-danger-soft">ပိတ်ပင်</span>';
    if (post.creatorIsFlaggedForReview) html += ' <span class="badge badge-gold">အမှတ်အသား</span>';
    return html;
  }

  function chip(iconClass, label) {
    return '<span class="post-chip"><i class="bi ' + iconClass + '"></i> ' + label + '</span>';
  }

  // fields: [[label, value], ...]. A null/empty value still renders as "-"
  // rather than being skipped, so an admin sees that a field is genuinely
  // empty (the seller left it blank) rather than wondering if it silently
  // failed to load.
  function detailGrid(fields) {
    return '<div class="profile-detail-grid">' + fields.map(function (f) {
      return '<div class="profile-detail-field"><span class="label">' + escapeHtml(f[0]) + '</span>' +
        '<span class="value">' + (f[1] != null && f[1] !== '' ? f[1] : '-') + '</span></div>';
    }).join('') + '</div>';
  }

  // Every field the seller/buyer actually entered, beyond what the compact
  // chip row above it already shows -- the full "thorough review" view.
  function postDetailFields(post) {
    if (post.type === 'sale') {
      return detailGrid([
        ['ဈေးနှုန်း အမျိုးအစား', priceUnitLabel(post.priceUnit) + 'ဈေး'],
        ['ပျမ်းမျှ အလေးချိန်', post.averageWeight != null ? (toMyaNum(post.averageWeight) + ' ' + weightUnitLabel(post.weightUnit)) : null],
        ['ကြက်ခြံ တည်နေရာ (အတိအကျ)', post.farmAddress ? escapeHtml(post.farmAddress) : null]
      ]);
    }
    return detailGrid([
      ['လိုချင်သော အရွယ်အစား/အလေးချိန်', post.sizeWeight ? escapeHtml(post.sizeWeight) : null],
      ['ပစ်မှတ်ဈေးနှုန်း', post.targetPrice != null ? (toMyaNum(post.targetPrice) + ' ကျပ်') : null],
      ['လိုအပ်သည့်ရက်စွဲ', post.requiredDate ? escapeHtml(post.requiredDate) : null]
    ]);
  }

  function moderationActions(post) {
    if (post.status !== 'PENDING') {
      return '<span style="color:var(--muted);font-size:12px;">' + (STATUS_LABELS[post.status] || post.status) + '</span>';
    }
    return '<button type="button" class="btn btn-gold btn-sm btn-approve" data-id="' + post.id + '" data-type="' + post.type + '">' +
      '<i class="bi bi-check-lg"></i> လက်ခံမည်</button> ' +
      '<button type="button" class="btn btn-outline btn-sm btn-reject" data-id="' + post.id + '" data-type="' + post.type + '">' +
      '<i class="bi bi-x-lg"></i> ငြင်းပယ်မည်</button>';
  }

  function showPostDetail(post) {
    if (!postDetailModal) return;

    document.getElementById('postDetailAvatar').innerHTML = renderAvatarHtml(post.avatar, post.name, post.type);
    document.getElementById('postDetailAuthor').innerHTML = escapeHtml(post.name) + authorBadges(post);
    document.getElementById('postDetailTime').textContent = timeAgo(post.time);
    document.getElementById('postDetailBadge').innerHTML = typeBadge(post.type) + ' ' + statusBadgeForPost(post);

    // No separate title element -- SalesPost.title is generally just a
    // truncated echo of the description (as seen here), so showing both
    // read as duplicated text at the top of the modal. The full text is
    // already in postDetailDescription below.
    document.getElementById('postDetailDescription').textContent = post.content || '';

    var photoEl = document.getElementById('postDetailPhoto');
    if (photoEl) {
      if (post.photoUrl) {
        photoEl.src = post.photoUrl;
        photoEl.style.display = '';
        photoEl.classList.add('post-detail-photo-clickable');
        photoEl.title = 'ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်';
        // Deliberately does NOT hide postDetailModal first. An earlier
        // version hid it, waited for its 'hidden.bs.modal' event, THEN
        // opened the lightbox -- if that event was ever slow or didn't
        // fire, the lightbox call it gated never ran, which looked exactly
        // like the click doing nothing. Leaving postDetailModal open and
        // stacking the lightbox on top of it is simpler and has nothing to
        // wait on: Bootstrap appends each modal + its own backdrop to the
        // end of <body> when shown, so the lightbox (opened second) always
        // paints above the still-open detail modal. Closing the lightbox
        // (backdrop click or the X) just removes it, revealing
        // postDetailModal exactly as it was underneath -- no re-show step
        // needed since it was never hidden.
        photoEl.onclick = function () {
          window.AdminUI.showImageLightbox(post.photoUrl);
        };
      } else {
        photoEl.removeAttribute('src');
        photoEl.style.display = 'none';
        photoEl.classList.remove('post-detail-photo-clickable');
        photoEl.onclick = null;
      }
    }

    var chips = metaChip(post);
    if (post.location) chips += chip('bi-geo-alt-fill', escapeHtml(post.location));
    if (post.contactPhone) chips += chip('bi-telephone-fill', escapeHtml(post.contactPhone));
    document.getElementById('postDetailChips').innerHTML = chips;

    var fieldsEl = document.getElementById('postDetailFields');
    if (fieldsEl) fieldsEl.innerHTML = postDetailFields(post);

    if (post.status === 'REJECTED' && post.rejectionReason) {
      document.getElementById('postDetailChips').innerHTML +=
        '<div style="width:100%;margin-top:8px;color:var(--danger);font-size:12.5px;">' +
        '<i class="bi bi-exclamation-circle-fill"></i> ငြင်းပယ်ခြင်း အကြောင်းရင်း: ' + escapeHtml(post.rejectionReason) + '</div>';
    }

    postDetailModal.show();
  }

  function findPost(type, id) {
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].type === type && Number(posts[i].id) === Number(id)) return posts[i];
    }
    return null;
  }

  function loadPosts(isInitialLoad) {
    var feed = document.getElementById('postsFeed');
    if (isInitialLoad) {
      feed.innerHTML = '<p class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</p>';
    }

    Promise.all([
      window.AdminUI.authFetch('/api/v1/admin/sales-posts').then(function (r) { return r.ok ? r.json() : []; }),
      window.AdminUI.authFetch('/api/v1/admin/buy-requests').then(function (r) { return r.ok ? r.json() : []; })
    ]).then(function (results) {
      var salesPosts = results[0].map(function (p) {
        return {
          id: p.id, type: 'sale', name: p.creatorUsername, avatar: p.creatorProfileImageUrl,
          creatorIsBanned: p.creatorIsBanned, creatorIsFlaggedForReview: p.creatorIsFlaggedForReview,
          time: p.createdDate, title: p.title, content: p.description, price: p.price, priceUnit: p.priceUnit,
          quantity: p.quantity, averageWeight: p.averageWeight, weightUnit: p.weightUnit,
          location: p.location, farmAddress: p.farmAddress, photoUrl: p.photoUrl, contactPhone: p.contactPhone,
          status: p.status, rejectionReason: p.rejectionReason
        };
      });
      var buyRequests = results[1].map(function (p) {
        return {
          id: p.id, type: 'request', name: p.creatorUsername, avatar: p.creatorProfileImageUrl,
          creatorIsBanned: p.creatorIsBanned, creatorIsFlaggedForReview: p.creatorIsFlaggedForReview,
          time: p.createdDate, title: p.title, content: p.description, quantity: p.quantity,
          sizeWeight: p.sizeWeight, targetPrice: p.targetPrice, requiredDate: p.requiredDate,
          location: p.location, photoUrl: p.photoUrl, contactPhone: p.contactPhone,
          status: p.status, rejectionReason: p.rejectionReason
        };
      });
      posts = salesPosts.concat(buyRequests).sort(function (a, b) {
        return new Date(b.time) - new Date(a.time);
      });
      render();
    }).catch(function () {
      if (isInitialLoad) {
        feed.innerHTML = '<p class="text-center" style="padding:30px;color:var(--muted);">ပို့စ်များ ရယူ၍မရပါ။</p>';
      }
    });
  }

  // 'all' matches everything; a type value matches on post.type, anything
  // else is a moderation status and matches on post.status.
  function matchesFilter(post) {
    if (currentFilter === 'all') return true;
    if (TYPE_FILTERS[currentFilter]) return post.type === currentFilter;
    return post.status === currentFilter;
  }

  function render() {
    var feed = document.getElementById('postsFeed');
    var filtered = posts.filter(function (p) {
      var haystack = (p.name + ' ' + (p.content || '')).toLowerCase();
      var matchesSearch = haystack.indexOf(currentSearch.toLowerCase()) !== -1;
      return matchesFilter(p) && matchesSearch;
    });

    // Burmese digits, same as every other number the page renders (prices and
    // quantities already go through toMyaNum in metaChip).
    document.getElementById('resultsCount').textContent =
      'စုစုပေါင်းပိုစ့် ' + toMyaNum(filtered.length) + ' ခု ရှိပါသည်';

    // paginate() also draws the control and clamps the page index, so a
    // filter change or a moderated-away post can't strand us on a page that
    // no longer exists.
    var pageItems = pager.paginate(filtered);

    if (filtered.length === 0) {
      feed.innerHTML =
        '<div class="empty-state">' +
        '<i class="bi bi-inbox"></i>' +
        '<h3>ပို့စ်များ မတွေ့ရှိပါ</h3>' +
        '<p>အခြား ဇစ်ခွဲ သို့မဟုတ် ရှာဖွေမှုစကားလုံးဖြင့် ထပ်မံစမ်းကြည့်ပါ။</p>' +
        '</div>';
      return;
    }

    feed.innerHTML = pageItems.map(function (p) {
      return (
        '<article class="post-card' + (isSoldOut(p) ? ' is-inactive' : '') + '" data-id="' + p.id + '" data-type="' + p.type + '">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + renderAvatarHtml(p.avatar, p.name, p.type) + '</div>' +
        '<div class="post-user"><div class="name">' + escapeHtml(p.name) + authorBadges(p) + '</div><div class="time">' + timeAgo(p.time) + '</div></div>' +
        typeBadge(p.type) + ' ' + statusBadgeForPost(p) +
        '</div>' +
        '<p class="post-content" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(p.content) + '</p>' +
        '<div class="post-meta">' + metaChip(p) + '</div>' +
        '<div class="post-card-footer">' +
        '<button type="button" class="btn btn-outline btn-sm post-detail-btn" data-id="' + p.id + '" data-type="' + p.type + '">' +
        '<i class="bi bi-eye"></i> အသေးစိတ်ကြည့်ရန်</button>' +
        '<div class="post-card-actions">' + moderationActions(p) + '</div>' +
        '</div>' +
        '</article>'
      );
    }).join('');
  }

  function endpointBaseFor(type) {
    return type === 'sale' ? '/api/v1/admin/sales-posts' : '/api/v1/admin/buy-requests';
  }

  function approvePost(type, id) {
    window.AdminUI.authFetch(endpointBaseFor(type) + '/' + id + '/approve', { method: 'POST' })
      .then(function (response) {
        if (!response.ok) throw new Error('approve failed');
        window.AdminUI.toast('ပို့စ်ကို လက်ခံလိုက်ပါပြီ။ ယခု အားလုံးမြင်ရပါပြီ။', null, 'bi-check-circle-fill');
        loadPosts(false);
        window.AdminUI.refreshPostsBadge?.();
      })
      .catch(function () {
        window.AdminUI.toast('လက်ခံခြင်း မအောင်မြင်ပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  // Opens #rejectPostModal (posts.jsp) instead of window.prompt() -- same
  // reason-entry-then-confirm shape as payments-page.js's openRejectModal.
  // The reason is optional (server accepts null), so unlike the payment/
  // license reject flows there is no blank-reason guard on submit.
  function rejectPost(type, id) {
    rejectPostContext = { type: type, id: id };
    var input = document.getElementById('rejectPostReasonInput');
    input.value = '';

    var modalEl = document.getElementById('rejectPostModal');
    rejectPostModalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
    rejectPostModalInstance.show();
    modalEl.addEventListener('shown.bs.modal', function () { input.focus(); }, { once: true });
  }

  function submitPostRejection() {
    if (!rejectPostContext) return;
    var type = rejectPostContext.type;
    var id = rejectPostContext.id;
    var reason = document.getElementById('rejectPostReasonInput').value.trim();

    window.AdminUI.authFetch(endpointBaseFor(type) + '/' + id + '/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason || null })
    })
      .then(function (response) {
        if (!response.ok) throw new Error('reject failed');
        rejectPostModalInstance?.hide();
        rejectPostContext = null;
        window.AdminUI.toast('ပို့စ်ကို ငြင်းပယ်လိုက်ပါပြီ။', null, 'bi-x-circle-fill');
        loadPosts(false);
        window.AdminUI.refreshPostsBadge?.();
      })
      .catch(function () {
        window.AdminUI.toast('ငြင်းပယ်ခြင်း မအောင်မြင်ပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadPosts(true);

    var confirmRejectPostBtn = document.getElementById('confirmRejectPostBtn');
    if (confirmRejectPostBtn) confirmRejectPostBtn.addEventListener('click', submitPostRejection);

    var filterTabs = document.getElementById('filterTabs');
    if (filterTabs) {
      filterTabs.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-filter]');
        if (!btn) return;
        currentFilter = btn.getAttribute('data-filter');
        filterTabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b === btn); });
        pager.reset();
        render();
      });
    }

    var searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        currentSearch = e.target.value;
        pager.reset();
        render();
      });
    }

    var postsFeed = document.getElementById('postsFeed');
    if (postsFeed) {
      postsFeed.addEventListener('click', function (e) {
        var detailBtn = e.target.closest('.post-detail-btn');
        if (detailBtn) {
          var post = findPost(detailBtn.getAttribute('data-type'), Number(detailBtn.getAttribute('data-id')));
          if (post) showPostDetail(post);
          return;
        }
        var approveBtn = e.target.closest('.btn-approve');
        if (approveBtn) {
          var type = approveBtn.getAttribute('data-type');
          var id = Number(approveBtn.getAttribute('data-id'));
          window.AdminUI.confirmAction({
            title: 'ပို့စ် အတည်ပြုမည်',
            message: 'ဤပို့စ်ကို အတည်ပြုမှာ သေချာပါသလား။ ချက်ချင်း အားလုံးမြင်နိုင်ပါမည်။',
            confirmLabel: 'အတည်ပြုမည်',
            danger: false
          }).then(function (confirmed) {
            if (confirmed) approvePost(type, id);
          });
          return;
        }
        var rejectBtn = e.target.closest('.btn-reject');
        if (rejectBtn) {
          rejectPost(rejectBtn.getAttribute('data-type'), Number(rejectBtn.getAttribute('data-id')));
          return;
        }
      });
    }

    // Live refresh -- re-fetch every 3s so new/updated posts show up
    // without a manual page reload. Skips the tick while the tab isn't
    // visible, and doesn't show the loading placeholder on poll ticks
    // (only on first load) to avoid flicker.
    setInterval(function () {
      if (document.hidden) return;
      loadPosts(false);
    }, 3000);
  });
})();