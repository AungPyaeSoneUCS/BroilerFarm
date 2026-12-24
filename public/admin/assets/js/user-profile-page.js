/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   User Profile (user-profile.jsp) — full-page detail view backed by
   GET /api/v1/admin/users/{token}/profile, where {token} is an
   OpaqueIdCodec token (see getUserIdFromUrl below) rather than a raw
   database id, so the address bar never shows one. Reached by row-click
   from users.jsp, or by clicking a sender's name in group-chats.jsp.

   Two sections: a fixed identity card (photo, name, email, phone) that never
   moves, and a "Content & Activity" tab strip below it covering everything
   else tied to this user -- posts, feedback, farms, licenses, payments,
   warnings (no separate Batches tab -- a farm's batches are reached through
   that farm's own "အသေးစိတ်ကြည့်ရန်" button instead, see openFarmModal).

   Three rendering shapes share the tab strip:
     - Posts: full .post-card, matching the main feed exactly (posts-page.js)
       -- not collapsed, so a screenshot of this tab looks like the feed.
     - Farms: one card per farm with a button that opens a modal listing that
       farm's batches (name, start/end date, running/not).
     - Feedback / Licenses / Payments / Warnings: one-line accordion rows
       that expand in place to the record's full detail on click, so the
       admin can skim several records without losing their place in the list.

   MYANMAR NUMERALS: every digit rendered by this page goes through bnum() and
   every date through bdate(). That includes the phone number and every tab
   count -- there is no Latin digit anywhere on this screen.
   ========================================================================== */

(function () {

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function truncate(text, max) {
    if (!text) return '';
    return text.length > max ? text.slice(0, max) + '…' : text;
  }

  // Latin -> Myanmar digits. burmese-numerals.js is loaded for every admin
  // page (admin/fragments/scripts.jspf), but the guard keeps a missing script
  // from blanking the whole profile.
  function bnum(value) {
    if (value == null || value === '') return '';
    return window.BurmeseNumerals
      ? window.BurmeseNumerals.toBurmeseDigits(value)
      : String(value);
  }

  // ယနေ့ / မနေ့က / ၂၈/၀၇/၂၀၂၆ -- the shared formatter every other post date in
  // the system already uses, which emits Myanmar digits when
  // window.BurmeseNumerals is present.
  function bdate(iso) {
    if (!iso) return '-';
    return window.PostDate ? window.PostDate.format(iso, '-') : bnum(iso);
  }

  // /admin/users/{token} -- last path segment is the OpaqueIdCodec token,
  // not a raw id. Passed straight through to the API call below as an
  // opaque string; only the server ever decodes it.
  function getUserIdFromUrl() {
    var parts = window.location.pathname.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : null;
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function renderIdentity(profile) {
    // window.Avatar (shared/assets/js/avatar.js) covers both empty cases for
    // us: no photo uploaded, and a photo whose file is no longer on disk --
    // either way the admin sees a role-appropriate default photo (falling
    // back further to initials) rather than a broken image.
    window.Avatar.render(document.getElementById('profileAvatar'),
        profile.profileImageUrl, profile.fullName || profile.username,
        window.Avatar.resolveType(profile.role, profile.accountType));
    setText('profileName', profile.fullName || profile.username || '-');
    setText('profileEmail', profile.email || '-');
    // The phone is digits the admin reads off the screen, not one they paste
    // into a dialler, so it follows the same Myanmar-numeral rule as the rest.
    setText('profilePhone', profile.phoneNumber ? bnum(profile.phoneNumber) : '-');
  }

  // ------------------------------------------------------------------------
  // Status label/colour maps -- one per record type, each matching the exact
  // wording and badge colour used on that record's own dedicated admin/farmer
  // page, so a status never reads differently just because it's being viewed
  // from here.
  // ------------------------------------------------------------------------

  var POST_STATUS = {
    PENDING: { label: 'ဆိုင်းငံ့ထား', cls: 'badge-gold' },
    APPROVED: { label: 'အတည်ပြုပြီး', cls: 'badge-emerald' },
    REJECTED: { label: 'ငြင်းပယ်ပြီး', cls: 'badge-danger-soft' }
  };
  var FEEDBACK_STATUS = {
    PENDING: { label: 'ဆိုင်းငံ့ထား', cls: 'badge-gold' },
    IN_PROGRESS: { label: 'ဆောင်ရွက်ဆဲ', cls: 'badge-gold' },
    RESOLVED: { label: 'အကြောင်းပြန်ပြီး', cls: 'badge-emerald' },
    CLOSED: { label: 'ပိတ်ပြီး', cls: 'badge-muted' },
    REJECTED: { label: 'ငြင်းပယ်ခံရ', cls: 'badge-danger-soft' }
  };
  // Same five values/labels as admin/licenses.jsp (licenses-page.js) -- see
  // the memory of why REVOKED and EXPIRED both read as danger-soft there.
  var LICENSE_STATUS = {
    PENDING_VERIFICATION: { label: 'စစ်ဆေးရန်', cls: 'badge-gold' },
    ACTIVE: { label: 'အသုံးပြုနိုင်သည်', cls: 'badge-emerald' },
    EXPIRED: { label: 'သက်တမ်းကုန်', cls: 'badge-danger-soft' },
    REJECTED: { label: 'ငြင်းပယ်ထားသည်', cls: 'badge-danger-soft' },
    REVOKED: { label: 'ရုပ်သိမ်းထားသည်', cls: 'badge-danger-soft' }
  };
  var PAYMENT_STATUS = {
    PENDING: { label: 'ဆိုင်းငံ့ထား', cls: 'badge-gold' },
    APPROVED: { label: 'အတည်ပြုပြီး', cls: 'badge-emerald' },
    REJECTED: { label: 'ငြင်းပယ်ထားသည်', cls: 'badge-danger-soft' }
  };
  var PAYMENT_TYPE_LABEL = {
    BATCH_REGISTRATION: 'Premium အဆင့်တင်ရန်',
    POSTING_EXTENSION: 'ပို့စ်တင်ချိန် တိုးရန် ကြေး'
  };
  var APPEAL_STATUS = {
    PENDING: { label: 'အယူခံ ဆိုင်းငံ့', cls: 'badge-gold' },
    ACCEPTED: { label: 'အယူခံ လက်ခံပြီး', cls: 'badge-emerald' },
    REJECTED: { label: 'အယူခံ ငြင်းပယ်ပြီး', cls: 'badge-danger-soft' }
  };

  // An unrecognised status still renders -- as its own raw name in a muted
  // badge rather than an empty one -- so a newly-added enum value is visible
  // here before this map is updated.
  function statusBadge(map, status) {
    var s = map[status] || { label: status || '-', cls: 'badge-muted' };
    return '<span class="badge ' + s.cls + '">' + escapeHtml(s.label) + '</span>';
  }

  // Mirrors posts-page.js's isSoldOut/statusBadgeForPost: sold-out is
  // derived from quantity, not a stored status (same reasoning as
  // LicenseGuard.effectiveStatus() not trusting a stored expiry flag) --
  // the public feed already hides these server-side, this just makes that
  // fact visible here instead of showing a plain "approved, 0 left" card.
  function isSoldOut(p) {
    return p.postType === 'SALE' && p.status === 'APPROVED' && p.quantity != null && p.quantity <= 0;
  }

  function statusBadgeForPost(p) {
    if (isSoldOut(p)) {
      return '<span class="badge badge-muted"><i class="bi bi-x-octagon-fill"></i> ရောင်းကုန်</span>';
    }
    return statusBadge(POST_STATUS, p.status);
  }

  function postTypeBadge(postType) {
    return postType === 'SALE'
      ? '<span class="post-type-badge sale">ရောင်းရန်ပို့စ်</span>'
      : '<span class="post-type-badge request">အဝယ်ပိုစ့်</span>';
  }

  // Same shape as posts-page.js's own metaChip(): asking price + quantity for
  // a sale post, just a quantity for a buy request.
  function postMetaChips(p) {
    if (p.postType === 'SALE') {
      var price = p.price != null ? bnum(p.price) : '-';
      var html = '<span class="post-chip"><i class="bi bi-tag-fill"></i> တစ်ပိဿာ ' + price + '</span>';
      if (p.quantity != null) {
        html += '<span class="post-chip"><i class="bi bi-boxes"></i> ' + bnum(p.quantity) + '</span>';
      }
      return html;
    }
    return p.quantity != null
      ? '<span class="post-chip"><i class="bi bi-boxes"></i> အရေအတွက်: ' + bnum(p.quantity) + '</span>'
      : '';
  }

  function rejectionPanel(reasonLabel, reason) {
    if (!reason) return '';
    return '<div class="post-card-rejection"><i class="bi bi-exclamation-circle-fill"></i>' +
      '<span>' + escapeHtml(reasonLabel) + ': ' + escapeHtml(reason) + '</span></div>';
  }

  function detailGrid(fields) {
    // fields: [[label, value], ...]. A null/empty value still renders as
    // "-" -- a blank cell in a grid reads as a loading glitch, a dash reads
    // as "this field genuinely has nothing".
    return '<div class="profile-detail-grid">' + fields.map(function (f) {
      return '<div class="profile-detail-field"><span class="label">' + escapeHtml(f[0]) + '</span>' +
        '<span class="value">' + (f[1] != null && f[1] !== '' ? f[1] : '-') + '</span></div>';
    }).join('') + '</div>';
  }

  // ------------------------------------------------------------------------
  // Posts + Farms: rendered as cards (not accordion rows) -- see the file
  // header for why these two are different from the other four tabs.
  // ------------------------------------------------------------------------

  // Full .post-card, identical to the one posts-page.js renders on the main
  // admin Posts feed (same classes, same badges, same layout) -- just without
  // that feed's approve/reject footer, which belongs to the moderation queue,
  // not a read-only profile. Every post here was made by the same profile
  // owner, so the avatar/name come from the identity already loaded rather
  // than a per-post creator field.
  //
  // PENDING gets "is-inactive" (muted/greyed) because it isn't live on the
  // public feed yet. REJECTED keeps full colour but gets its reason attached
  // underneath. APPROVED renders exactly like the feed.
  function renderPostCards(profile, items) {
    var avatarHtml = window.Avatar.html(profile.profileImageUrl, profile.fullName || profile.username,
        window.Avatar.resolveType(profile.role, profile.accountType));
    var authorName = escapeHtml(profile.fullName || profile.username || '-');

    return items.map(function (p) {
      var rejection = rejectionPanel('ငြင်းပယ်ခြင်း အကြောင်းရင်း', p.status === 'REJECTED' ? p.rejectionReason : null);
      return '<article class="post-card' + (p.status === 'PENDING' || isSoldOut(p) ? ' is-inactive' : '') + '" style="margin-bottom:14px;">' +
        '<div class="post-card-head">' +
        '<div class="post-avatar">' + avatarHtml + '</div>' +
        '<div class="post-user"><div class="name">' + authorName + '</div><div class="time">' + bdate(p.createdDate) + '</div></div>' +
        postTypeBadge(p.postType) + statusBadgeForPost(p) +
        '</div>' +
        '<p class="post-content">' + escapeHtml(p.description || p.title || '-') + '</p>' +
        '<div class="post-meta">' + postMetaChips(p) + '</div>' +
        rejection +
        '</article>';
    }).join('');
  }

  // One card per farm; batches themselves live behind the "အသေးစိတ်ကြည့်ရန်"
  // button, which opens #farmBatchesModal (see openFarmModal) rather than
  // spelling every batch out on the card -- a farm with several runs would
  // otherwise make this tab as long as the Batches tab it replaced.
  function renderFarmCards(items) {
    return items.map(function (farm) {
      var batchCount = (farm.batches || []).length;
      return '<div class="card" style="padding:16px 18px;margin-bottom:12px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
        '<div>' +
        '<div style="font-weight:700;font-size:14.5px;color:var(--ink);">' + escapeHtml(farm.farmName || '-') + '</div>' +
        '<div style="font-size:12px;color:var(--muted);margin-top:2px;">' +
        bnum(batchCount) + ' ဘက်ခ် &middot; အစပြု ကြက် ' + bnum(farm.initialChickenCount) +
        ' &middot; မှတ်ပုံတင်ရက်: ' + bdate(farm.createdDate) +
        '</div></div>' +
        '<button type="button" class="btn btn-outline btn-sm" data-action="view-farm" data-farm-id="' + farm.id + '">' +
        '<i class="bi bi-search"></i> အသေးစိတ်ကြည့်ရန်</button>' +
        '</div></div>';
    }).join('');
  }

  // Batch running/end-date status for the farm modal. "လည်ပတ်နေဆဲ" only for a
  // batch that is both ACTIVE and started -- an approved-but-not-yet-started
  // batch is a different situation and gets its own label rather than being
  // folded into "running".
  function batchRunningBadge(b) {
    if (b.status === 'ACTIVE' && b.isStarted) return '<span class="badge badge-emerald">လည်ပတ်နေဆဲ</span>';
    if (b.status === 'COMPLETED') return '<span class="badge badge-muted">ပြီးဆုံးပြီး</span>';
    if (b.status === 'CANCELLED') return '<span class="badge badge-danger-soft">ပယ်ဖျက်ပြီး</span>';
    return '<span class="badge badge-gold">မစတင်သေးပါ</span>';
  }

  // cycleDurationDays counts start_date as day 1 (the same rule
  // PremiumExpiryCronJob.lastDayOfCycle uses server-side), so the last day is
  // start + (duration - 1), not start + duration.
  function batchEndDate(b) {
    if (!b.startDate || !b.cycleDurationDays) return null;
    var end = new Date(b.startDate + 'T00:00:00');
    end.setDate(end.getDate() + (b.cycleDurationDays - 1));
    return end;
  }

  function openFarmModal(farmId) {
    var farm = ((currentProfile && currentProfile.farms) || [])
      .find(function (f) { return String(f.id) === String(farmId); });
    if (!farm) return;

    setText('farmModalTitle', farm.farmName || '-');
    var body = document.getElementById('farmModalBody');
    var batches = farm.batches || [];

    body.innerHTML = batches.length
      ? batches.map(function (b) {
        var end = batchEndDate(b);
        // b.batchName is NOT a per-batch label -- it's denormalized from the
        // farm's own name at batch creation (see Batch.java), so every batch
        // in this list shares the exact same batchName as each other and as
        // the modal's own title above. b.batchNumber is the field that
        // actually distinguishes one run from the next: a real 1-based
        // sequential number assigned per farm and stored on the batch row
        // itself (batch_number column), not a UI-side counter.
        return '<div class="profile-subrow" style="align-items:flex-start;">' +
          '<div style="flex:1;min-width:0;">' +
          '<div style="font-weight:700;">' + 'ဘက်ခ် #' + bnum(b.batchNumber) + '</div>' +
          '<div style="font-size:12px;color:var(--muted);margin-top:2px;">' +
          'စတင်ရက်: ' + bdate(b.startDate) + (end ? ' &middot; ပြီးဆုံးမည့်ရက်: ' + bdate(end) : '') +
          '</div></div>' +
          batchRunningBadge(b) +
          '</div>';
      }).join('')
      : '<p style="color:var(--muted);font-size:13px;padding:12px 0;">ဤကြက်ခြံတွင် ဘက်ခ် မရှိသေးပါ။</p>';

    var modalEl = document.getElementById('farmBatchesModal');
    if (modalEl && window.bootstrap) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  // ------------------------------------------------------------------------
  // Feedback / Licenses / Payments / Warnings: accordion item builders. Each
  // returns { headerHtml, bodyHtml, inactive }: headerHtml is the
  // always-visible one-line summary (a badge or two, a short snippet, a
  // date); bodyHtml is the full detail shown only once the row is clicked
  // open; inactive adds the muted/dark treatment for a record that is not
  // currently in good standing (a lapsed licence, a rejected payment).
  // ------------------------------------------------------------------------

  function buildFeedbackItem(f) {
    var header =
      '<span class="profile-accordion-title">' + statusBadge(FEEDBACK_STATUS, f.status) +
      '<span class="profile-accordion-summary">' + escapeHtml(truncate(f.content, 70)) + '</span></span>' +
      '<span class="profile-accordion-date">' + bdate(f.createdDate) + '</span>';

    var body = '<p class="post-content" style="white-space:pre-wrap;">' + escapeHtml(f.content) + '</p>' +
      rejectionPanel('ငြင်းပယ်ချက်', f.status === 'REJECTED' ? f.rejectReason : null) +
      (f.resolvedDate
        ? '<div style="font-size:11.5px;color:var(--muted);margin-top:8px;">အဖြေပြန်ရက်: ' + bdate(f.resolvedDate) + '</div>'
        : '');

    return { headerHtml: header, bodyHtml: body, inactive: false };
  }

  function buildLicenseItem(l) {
    var header =
      '<span class="profile-accordion-title"><strong>' + escapeHtml(l.licenseNo || '-') + '</strong>' +
      statusBadge(LICENSE_STATUS, l.status) + '</span>' +
      '<span class="profile-accordion-date">' + bdate(l.expiryDate) + '</span>';

    var reasonLabel = l.status === 'REVOKED' ? 'ရုပ်သိမ်းရသည့် အကြောင်းရင်း' : 'ငြင်းပယ်ရသည့် အကြောင်းရင်း';
    var body = detailGrid([
      ['ဒေသ', escapeHtml(l.region || '-')],
      ['ကန့်သတ်ချက်', bnum(l.allocatedCapacity) + ' / ' + bnum(l.capacity)],
      ['ထုတ်ပေးရက်', bdate(l.issueDate)],
      ['သက်တမ်းကုန်ရက်', bdate(l.expiryDate)],
      ['ကြက်ခြံအရေအတွက်', bnum(l.farmCount)]
    ]) + rejectionPanel(reasonLabel, (l.status === 'REJECTED' || l.status === 'REVOKED') ? l.rejectionReason : null);

    return { headerHtml: header, bodyHtml: body, inactive: l.status === 'EXPIRED' || l.status === 'REVOKED' };
  }

  function buildPaymentItem(p) {
    var typeLabel = PAYMENT_TYPE_LABEL[p.paymentType] || p.paymentType || '-';
    var amount = p.amount != null ? bnum(p.amount) + ' ကျပ်' : '-';

    var header =
      '<span class="profile-accordion-title"><strong>' + escapeHtml(typeLabel) + '</strong>' +
      statusBadge(PAYMENT_STATUS, p.status) +
      '<span class="profile-accordion-summary">' + amount + '</span></span>' +
      '<span class="profile-accordion-date">' + bdate(p.transactionTimestamp) + '</span>';

    var body = detailGrid([
      ['ပမာဏ', amount],
      ['နည်းလမ်း', escapeHtml(p.paymentMethod || '-')],
      ['ဖုန်းနံပါတ်', p.paymentPhoneNumber ? bnum(p.paymentPhoneNumber) : '-'],
      ['ငွေလွှဲပြေစာ (နောက်ဆုံး ၆လုံး)', escapeHtml(p.transactionLast6 || '-')],
      ['ဘက်ခ်', escapeHtml(p.batchName || '-')]
    ]) +
      (p.screenshotUrl
        // Opens in window.AdminUI's shared lightbox (admin-common.js) instead
        // of a new tab -- same click-to-zoom viewer as the breeds grid.
        ? '<button type="button" class="btn btn-outline btn-sm" data-action="zoom-image" data-url="' +
          escapeHtml(p.screenshotUrl) + '"><i class="bi bi-image"></i> ငွေလွှဲပြေစာ ကြည့်ရန်</button>'
        : '') +
      rejectionPanel('ငြင်းပယ်ချက်', p.status === 'REJECTED' ? p.rejectionReason : null);

    return { headerHtml: header, bodyHtml: body, inactive: p.status === 'REJECTED' };
  }

  function buildWarningItem(w) {
    var appealBadge = w.appeal ? statusBadge(APPEAL_STATUS, w.appeal.status) : '';
    var header =
      '<span class="profile-accordion-title">' + appealBadge +
      '<span class="profile-accordion-summary">' + escapeHtml(truncate(w.reason, 70)) + '</span></span>' +
      '<span class="profile-accordion-date">' + bdate(w.createdAt) + '</span>';

    var body = '<p class="post-content">' + escapeHtml(w.reason) + '</p>' +
      '<div style="font-size:11.5px;color:var(--muted);">ပေးသော အက်ဒမင်: ' + escapeHtml(w.adminUsername || '-') + '</div>';

    if (w.appeal) {
      var a = w.appeal;
      body += '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line);">' +
        '<div style="margin-bottom:6px;">' + statusBadge(APPEAL_STATUS, a.status) + '</div>' +
        '<p class="post-content">' + escapeHtml(a.message) + '</p>' +
        (a.adminResponse
          ? '<div style="font-size:12.5px;color:var(--emerald-800);margin-top:6px;"><strong>အက်ဒမင်၏ အဖြေ:</strong> ' + escapeHtml(a.adminResponse) + '</div>'
          : '') +
        '</div>';
    }

    return { headerHtml: header, bodyHtml: body, inactive: false };
  }

  // ------------------------------------------------------------------------
  // Tabs
  // ------------------------------------------------------------------------

  // A generic accordion renderer shared by the four record types that use
  // it -- see the header comment for which four.
  function renderAccordion(items, builder) {
    return items.map(function (item) {
      var built = builder(item);
      return '<div class="profile-accordion-item' + (built.inactive ? ' is-inactive' : '') + '">' +
        '<button type="button" class="profile-accordion-header">' + built.headerHtml +
        '<i class="bi bi-chevron-down profile-accordion-caret"></i></button>' +
        '<div class="profile-accordion-body">' + built.bodyHtml + '</div>' +
        '</div>';
    }).join('');
  }

  // Each entry: which profile field it reads, the empty-state copy, and how
  // to render the list of items -- a full-HTML string, not a per-item
  // builder, since Posts/Farms don't use the accordion shape at all.
  // countEl ids are wired in the JSP as profile<Key>Count, driven off this
  // same key for the tab button.
  var TABS = {
    posts: {
      emptyText: 'ပို့စ် မရှိသေးပါ။',
      items: function (profile) { return profile.posts || []; },
      render: function (profile, items) { return renderPostCards(profile, items); }
    },
    feedback: {
      emptyText: 'Feedback မရှိသေးပါ။',
      items: function (profile) { return profile.feedback || []; },
      render: function (profile, items) { return renderAccordion(items, buildFeedbackItem); }
    },
    farms: {
      emptyText: 'ကြက်ခြံ မရှိသေးပါ။',
      items: function (profile) { return profile.farms || []; },
      render: function (profile, items) { return renderFarmCards(items); }
    },
    licenses: {
      emptyText: 'လိုင်စင် မရှိသေးပါ။',
      items: function (profile) { return profile.licenses || []; },
      render: function (profile, items) { return renderAccordion(items, buildLicenseItem); }
    },
    payments: {
      emptyText: 'ငွေပေးချေမှု မရှိသေးပါ။',
      items: function (profile) { return profile.payments || []; },
      render: function (profile, items) { return renderAccordion(items, buildPaymentItem); }
    },
    warnings: {
      emptyText: 'သတိပေးချက် မရှိသေးပါ။',
      items: function (profile) { return profile.warnings || []; },
      render: function (profile, items) { return renderAccordion(items, buildWarningItem); }
    }
  };

  var currentProfile = null;
  var activeTab = 'posts';

  function renderTabCounts(profile) {
    Object.keys(TABS).forEach(function (key) {
      setText('profile' + key.charAt(0).toUpperCase() + key.slice(1) + 'Count',
          bnum(TABS[key].items(profile).length));
    });
  }

  function renderActiveTab() {
    var list = document.getElementById('profileActivityList');
    if (!currentProfile || !list) return;

    var tab = TABS[activeTab];
    var items = tab.items(currentProfile);

    list.innerHTML = items.length === 0
      ? '<p style="color:var(--muted);font-size:13px;padding:8px 0;">' + tab.emptyText + '</p>'
      : tab.render(currentProfile, items);
  }

  function onTabClick(event) {
    var btn = event.target.closest('button[data-tab]');
    if (!btn) return;

    activeTab = btn.getAttribute('data-tab');
    document.querySelectorAll('#profileActivityTabs button').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    renderActiveTab();
  }

  // Expand/collapse is per-row (not accordion-exclusive) -- an admin
  // comparing two rejected records side by side shouldn't have opening the
  // second one close the first.
  function onListClick(event) {
    var farmBtn = event.target.closest('[data-action="view-farm"]');
    if (farmBtn) return openFarmModal(farmBtn.getAttribute('data-farm-id'));

    var zoomBtn = event.target.closest('[data-action="zoom-image"]');
    if (zoomBtn) return window.AdminUI.showImageLightbox(zoomBtn.getAttribute('data-url'));

    var header = event.target.closest('.profile-accordion-header');
    if (!header) return;
    header.closest('.profile-accordion-item').classList.toggle('open');
  }

  function loadProfile() {
    var userId = getUserIdFromUrl();
    if (!userId) return;

    window.AdminUI.authFetch('/api/v1/admin/users/' + userId + '/profile')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load profile');
        return response.json();
      })
      .then(function (profile) {
        currentProfile = profile;
        renderIdentity(profile);
        renderTabCounts(profile);
        renderActiveTab();
        document.getElementById('profileLoading').style.display = 'none';
        document.getElementById('profileContent').style.display = '';
      })
      .catch(function () {
        document.getElementById('profileLoading').innerHTML =
          '<span style="color:var(--danger);">ဤအသုံးပြုသူ၏ ပရိုဖိုင်ကို တင်ရန် မအောင်မြင်ပါ။</span>';
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadProfile();
    var tabs = document.getElementById('profileActivityTabs');
    if (tabs) tabs.addEventListener('click', onTabClick);
    var list = document.getElementById('profileActivityList');
    if (list) list.addEventListener('click', onListClick);
  });
})();
