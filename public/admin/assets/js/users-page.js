/**admin page */
(function () {
  var PAGE_SIZE = 200;
  var users = [];
  var currentFilter = 'all';
  var currentSearch = '';
  var reviewUserId = null;
  var warnUserId = null;

  // The filter tabs and the search box run over the full `users` array, so
  // paging stays client-side too -- see admin-pagination.js.
  var pager = window.AdminPagination.create({
    container: '#usersPagination',
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
    scrollTarget: '#usersTableCard',
    onChange: function () { render(); }
  });

  function getReviewModal() {
    var el = document.getElementById('reviewModal');
    return el ? bootstrap.Modal.getOrCreateInstance(el) : null;
  }

  function getWarnModal() {
    var el = document.getElementById('warnModal');
    return el ? bootstrap.Modal.getOrCreateInstance(el) : null;
  }

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  // Matches every other admin/farmer page's date rendering (bdate() in
  // user-profile-page.js, etc.): DD/MM/YYYY with Myanmar digits and
  // Today/Yesterday relative wording, via the one shared formatter. The
  // previous d.toLocaleDateString() rendered the BROWSER's locale format
  // (en-US MM/DD/YYYY on a US-locale machine) in plain ASCII digits --
  // neither this app's date order nor its numeral convention, and not
  // something the sitewide Myanmar-digit sweep can fix either, since that
  // sweep only swaps digit characters and cannot reorder MM/DD into DD/MM.
  function formatDate(iso) {
    return window.PostDate ? window.PostDate.format(iso, '-') : (iso || '-');
  }

  function bnum(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // The အခန်းကဏ္ဍ column. Two DIFFERENT fields decide what belongs here and
  // this used to read only one of them:
  //
  //   role        FREE | PAID | ADMIN   -- what the account may do
  //   accountType GUEST | FARMER        -- which side of the marketplace it is
  //
  // The old accountTypeBadge() branched purely on accountType, so an admin --
  // whose accountType is FARMER, set when AdminBootstrapRunner creates them --
  // was labelled "ကြက်မွေးသူ". The name said accountType, the column header
  // said role, and nothing ever looked at u.role.
  //
  // ADMIN wins when present. Admins are excluded from this list server-side
  // now, so this branch should not fire on the Users page at all -- it is kept
  // because it is the correct mapping, and a badge that silently mislabels an
  // account is worse than one that never renders.
  //
  // UPDATED: "တောင်သူ" -> "ကြက်မွေးသူ" ("Poultry Farmer") per terminology change.
  // UPDATED: "ဧည့်သည်" ("Guest") -> "ကြက်ဝယ်သူ" ("Chicken Buyer") per terminology
  // change -- matches the "ကြက်ဝယ်သူ" filter tab, which already used the new term.
  function roleBadge(u) {
    if (u.role === 'ADMIN') {
      return '<span class="badge badge-danger-soft">အက်ဒမင်</span>';
    }
    if (u.accountType === 'FARMER') {
      return '<span class="badge badge-emerald">ကြက်မွေးသူ</span>';
    }
    return '<span class="badge badge-muted">ကြက်ဝယ်သူ</span>';
  }

  function statusBadges(u) {
    var html = u.isBanned
      ? '<span class="badge badge-danger-soft"><i class="bi bi-slash-circle-fill"></i> ပိတ်ပင်ထားသည်</span>'
      : '<span class="badge badge-emerald"><i class="bi bi-check-circle-fill"></i> အသုံးပြုနိုင်သည်</span>';
    if (u.isFlaggedForReview) {
      html += ' <span class="badge badge-gold"><i class="bi bi-flag-fill"></i> အမှတ်အသား</span>';
    }
    // Kept visible even once banned -- it's still useful context on the
    // Banned tab ("this ban followed N warnings").
    if (u.warningCount > 0) {
      html += ' <span class="badge badge-gold"><i class="bi bi-exclamation-triangle-fill"></i> သတိပေး x' + u.warningCount + '</span>';
    }
    return html;
  }

  function actionButtons(u) {
    var btns = '';
    if (u.role !== 'ADMIN') {
      if (u.isFlaggedForReview) {
        btns += '<button class="btn btn-outline btn-sm" onclick="window.openReviewModal(' + u.id + ', event)"><i class="bi bi-search"></i> စစ်ဆေးရန်</button> ';
      }
      // A ban is permanent -- there is no unban action, so a banned user gets
      // no warn/ban buttons here at all; nothing on this row can change their
      // status again. See AdminUserService.banUser().
      if (!u.isBanned) {
        btns += '<button class="btn btn-outline btn-sm" onclick="window.openWarnModal(' + u.id + ', event)"><i class="bi bi-exclamation-triangle"></i> သတိပေးမည်</button> ';
        if (u.warningCount > 0) {
          btns += '<button class="btn btn-danger btn-sm" onclick="window.banUser(' + u.id + ', event)"><i class="bi bi-slash-circle"></i> ပိတ်ပင်မည်</button>';
        } else {
          // Warning-first moderation: banning is gated on at least one prior
          // warning, enforced again server-side in AdminUserServiceImpl.banUser().
          btns += '<button class="btn btn-danger btn-sm" disabled title="အရင်ဆုံး သတိပေးချက်တစ်ခု ထုတ်ပြန်ပါ" data-my-title="အရင်ဆုံး သတိပေးချက်တစ်ခု ထုတ်ပြန်ပါ" data-en-title="Issue a warning before banning this user"><i class="bi bi-slash-circle"></i> ပိတ်ပင်မည်</button>';
        }
      }
    } else {
      btns = '<span style="color:var(--muted);font-size:12px;">အက်ဒမင်အကောင့်</span>';
    }
    return btns;
  }

  function getAvatarHtml(u) {
    // window.Avatar supplies the onerror fallback: a user row whose photo
    // file is gone now shows a fallback rather than a broken-image icon
    // repeated down the whole list. When there is no uploaded photo at all,
    // it falls back further to a role-appropriate default photo
    // (admin/farmer/buyer) before ever reaching bare initials -- see
    // avatar.js's resolveType()/defaultPhotoFor().
    var type = window.Avatar.resolveType(u.role, u.accountType);
    return '<div class="post-avatar" style="width:34px;height:34px;font-size:12px;overflow:hidden;">'
      + window.Avatar.html(u.profileImageUrl, u.fullName || u.username, type) + '</div>';
  }

  function loadUsers() {
    var body = document.getElementById('usersTableBody');
    if (!body) return;
    body.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>';

    window.AdminUI.authFetch('/api/v1/admin/users?size=' + PAGE_SIZE)
      .then(function (response) { return response.ok ? response.json() : { content: [] }; })
      .then(function (page) {
        users = page.content || [];
        renderStats();
        render();
      })
      .catch(function () {
        body.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">အသုံးပြုသူများ ရယူ၍မရပါ။</td></tr>';
      });
  }

  function renderStats() {
    var setStat = function (id, value) {
      var el = document.getElementById(id);
      if (el) el.textContent = bnum(value);
    };
    setStat('statTotalUsersCount', users.length);
    setStat('statPaidUsersCount', users.filter(function (u) { return u.role === 'PAID'; }).length);
    setStat('statFlaggedUsersCount', users.filter(function (u) { return u.isFlaggedForReview; }).length);
    setStat('statWarnedUsersCount', users.filter(function (u) { return u.warningCount > 0 && !u.isBanned; }).length);
    setStat('statBannedUsersCount', users.filter(function (u) { return u.isBanned; }).length);
  }

  function render() {
    var body = document.getElementById('usersTableBody');
    if (!body) return;

    var filtered = users.filter(function (u) {
      var matchesFilter = currentFilter === 'all' ||
        (currentFilter === 'farmer' && u.accountType === 'FARMER') ||
        (currentFilter === 'guest' && u.accountType === 'GUEST') ||
        (currentFilter === 'paid' && u.role === 'PAID') ||
        // Warned tab is deliberately its own bucket, kept separate from both
        // the default list and the Banned tab -- a banned user drops off it.
        (currentFilter === 'warned' && u.warningCount > 0 && !u.isBanned) ||
        (currentFilter === 'banned' && u.isBanned);
      var haystack = ((u.fullName || '') + ' ' + (u.email || '')).toLowerCase();
      var matchesSearch = haystack.indexOf(currentSearch.toLowerCase()) !== -1;
      return matchesFilter && matchesSearch;
    });

    var resultsCountEl = document.getElementById('userResultsCount');
    if (resultsCountEl) {
      resultsCountEl.textContent = bnum(filtered.length) + ' ဦး ရှိပါသည်';
    }

    var pageItems = pager.paginate(filtered);

    if (filtered.length === 0) {
      body.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="bi bi-people"></i><h3>အသုံးပြုသူများ မတွေ့ရှိပါ</h3></div></td></tr>';
      return;
    }

    body.innerHTML = pageItems.map(function (u) {
      return (
        '<tr onclick="window.navigateToUser(&quot;' + u.profileToken + '&quot;)" style="cursor:pointer;">' +
        '<td data-label="အသုံးပြုသူ"><div class="d-flex align-items-center gap-2">' +
        getAvatarHtml(u) +
        '<span style="font-weight:600;">' + escapeHtml(u.fullName || u.username) + '</span></div></td>' +
        '<td data-label="အီးမေးလ်" style="color:var(--muted);">' + escapeHtml(u.email) + '</td>' +
        '<td data-label="အခန်းကဏ္ဍ">' + roleBadge(u) + '</td>' +
        '<td data-label="အခြေအနေ">' + statusBadges(u) + '</td>' +
        '<td data-label="ပါဝင်သည့်ရက်" style="color:var(--muted);">' + formatDate(u.createdDate) + '</td>' +
        '<td class="text-end" data-label="" onclick="event.stopPropagation();">' + actionButtons(u) + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  // Global Functions အဖြစ် သတ်မှတ်ပေးခြင်းဖြင့် onclick ကနေ တိုက်ရိုက် လှမ်းခေါ်နိုင်စေရန်
  // profileToken is an OpaqueIdCodec token, not the raw numeric id -- so
  // /admin/users/{token} never shows a plain database id in the address bar.
  window.navigateToUser = function (profileToken) {
    window.location.href = '/admin/users/' + profileToken;
  };

  window.openReviewModal = function (userId, event) {
    if (event) event.stopPropagation();
    reviewUserId = userId;
    var u = users.find(function (x) { return x.id === userId; });
    if (!u) return;

    document.getElementById('reviewUserName').textContent = u.fullName || u.username;
    document.getElementById('reviewContent').innerHTML = '<span style="color:var(--muted);">အသေးစိတ်အချက်အလက် တင်နေသည်...</span>';
    // Same warning-first gate as the row's own Ban button (actionButtons()).
    var banBtn = document.getElementById('banFromReviewBtn');
    if (banBtn) banBtn.disabled = !(u.warningCount > 0);
    var modal = getReviewModal();
    if (modal) modal.show();

    window.AdminUI.authFetch('/api/v1/admin/users/' + userId)
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (detail) {
        if (!detail || reviewUserId !== userId) return;
        var warningsHtml = detail.warnings && detail.warnings.length
          ? '<ul class="mb-0 ps-3">' + detail.warnings.map(function (w) {
              return '<li>' + escapeHtml(w.reason) + ' <span style="color:var(--muted);">(' + formatDate(w.createdAt) + ')</span>'
                + appealHtml(w.appeal) + '</li>';
            }).join('') + '</ul>'
          : '<span style="color:var(--muted);">ယခင် သတိပေးချက် မရှိသေးပါ။</span>';

        document.getElementById('reviewContent').innerHTML =
          '<div class="mb-2"><strong>ကြက်အုပ်စု: </strong>' + bnum(detail.batchCount) +
          ' &middot; <strong>ရောင်းရန်ပို့စ်: </strong>' + bnum(detail.salesPostCount) +
          ' &middot; <strong>ဝယ်လိုချက်: </strong>' + bnum(detail.buyRequestCount) + '</div>' +
          '<div class="mb-2"><strong>ငွေပေးချေမှု: </strong>' +
          bnum(detail.paymentHistory.totalCount) + ' (' + bnum(detail.paymentHistory.pendingCount) + ' စောင့်ဆိုင်း)</div>' +
          '<div><strong>သတိပေးချက်များ:</strong> ' + warningsHtml + '</div>';

        document.querySelectorAll('#reviewContent button[data-resolve-appeal]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var decision = btn.getAttribute('data-resolve-appeal');
            var appealId = btn.getAttribute('data-appeal-id');
            window.AdminUI.confirmAction({
              title: decision === 'ACCEPTED' ? 'အယူခံ လက်ခံမည်' : 'အယူခံ ငြင်းပယ်မည်',
              message: decision === 'ACCEPTED'
                ? 'ဤအယူခံကို လက်ခံမှာ သေချာပါသလား။ သက်ဆိုင်ရာ သတိပေးချက်ကို ပယ်ဖျက်ပေးပါမည်။'
                : 'ဤအယူခံကို ငြင်းပယ်မှာ သေချာပါသလား။',
              confirmLabel: decision === 'ACCEPTED' ? 'လက်ခံမည်' : 'ငြင်းပယ်မည်',
              danger: decision !== 'ACCEPTED'
            }).then(function (confirmed) {
              if (confirmed) resolveAppeal(appealId, decision);
            });
          });
        });
      })
      .catch(function () {
        document.getElementById('reviewContent').innerHTML = '<span style="color:var(--muted);">အသေးစိတ်အချက်အလက် ရယူ၍မရပါ။</span>';
      });
  };

  // Renders a warning's appeal (if any) underneath its <li>: the appellant's
  // message, its resolution status, and -- while still PENDING -- inline
  // Accept/Reject buttons for the admin.
  function appealHtml(appeal) {
    if (!appeal) return '';
    var statusLabel = { PENDING: 'စောင့်ဆိုင်းဆဲ', ACCEPTED: 'လက်ခံပြီး', REJECTED: 'ငြင်းပယ်ပြီး' }[appeal.status] || appeal.status;
    var html = '<div style="margin:4px 0 4px 4px;padding:6px 10px;background:#fff;border-left:3px solid var(--gold-400,#d4a94a);border-radius:4px;font-size:12.5px;">' +
      '<strong>အယူခံ:</strong> ' + escapeHtml(appeal.message) +
      ' <span style="color:var(--muted);">(' + statusLabel + ')</span>';
    if (appeal.status === 'PENDING') {
      html += '<div class="mt-1">' +
        '<button type="button" class="btn btn-outline btn-sm" data-resolve-appeal="ACCEPTED" data-appeal-id="' + appeal.id + '">လက်ခံမည်</button> ' +
        '<button type="button" class="btn btn-danger btn-sm" data-resolve-appeal="REJECTED" data-appeal-id="' + appeal.id + '">ငြင်းပယ်မည်</button>' +
        '</div>';
    } else if (appeal.adminResponse) {
      html += '<div style="color:var(--muted);margin-top:2px;">' + escapeHtml(appeal.adminResponse) + '</div>';
    }
    html += '</div>';
    return html;
  }

  function resolveAppeal(appealId, decision) {
    window.AdminUI.authFetch('/api/v1/admin/appeals/' + appealId + '/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: decision })
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().catch(function () { return null; }).then(function (body) {
            window.AdminUI.toast('လုပ်ဆောင်ချက် မအောင်မြင်ပါ။', (body && body.message) || 'Action failed.', 'bi-exclamation-triangle-fill');
          });
        }
        window.AdminUI.toast(
          decision === 'ACCEPTED' ? 'အယူခံကို လက်ခံလိုက်ပါပြီ' : 'အယူခံကို ငြင်းပယ်လိုက်ပါပြီ',
          decision === 'ACCEPTED' ? 'Appeal accepted' : 'Appeal rejected',
          'bi-check-circle-fill'
        );
        if (reviewUserId !== null) window.openReviewModal(reviewUserId);
      })
      .catch(function () {
        window.AdminUI.toast('လုပ်ဆောင်ချက် မအောင်မြင်ပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
      });
  }

  window.openWarnModal = function (userId, event) {
    if (event) event.stopPropagation();
    warnUserId = userId;
    var u = users.find(function (x) { return x.id === userId; });
    if (!u) return;
    document.getElementById('warnUserName').textContent = u.fullName || u.username;
    document.getElementById('warnReasonInput').value = '';
    var modal = getWarnModal();
    if (modal) modal.show();
  };

  function submitWarning() {
    var reasonInput = document.getElementById('warnReasonInput');
    var reason = reasonInput ? reasonInput.value.trim() : '';
    if (!reason || warnUserId === null) {
      window.AdminUI.toast('အကြောင်းအရင်း ဖြည့်ပါ။', 'A reason is required.', 'bi-exclamation-triangle-fill');
      return;
    }
    window.AdminUI.authFetch('/api/v1/admin/users/' + warnUserId + '/warnings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason })
    })
      .then(function (response) {
        if (!response.ok) {
          window.AdminUI.toast('သတိပေးချက် ပေးပို့၍မရပါ။', 'Failed to issue warning.', 'bi-exclamation-triangle-fill');
          return;
        }
        window.AdminUI.toast('အသုံးပြုသူကို သတိပေးလိုက်ပါပြီ', 'Warning issued', 'bi-exclamation-triangle-fill');
        var modal = getWarnModal();
        if (modal) modal.hide();
        loadUsers();
      })
      .catch(function () {
        window.AdminUI.toast('သတိပေးချက် ပေးပို့၍မရပါ။', 'Failed to issue warning.', 'bi-exclamation-triangle-fill');
      });
  }

  // Banning fires the API call the instant this was invoked -- the single
  // most consequential action on this page, with zero confirmation, while a
  // minor action like deleting an FAQ elsewhere in the admin panel required
  // one. Now gated behind the same shared confirmation modal every other
  // destructive action in the panel uses.
  //
  // One-way by design: there used to be a toggleBan(userId, isCurrentlyBanned)
  // that also unbanned. That path (and the /unban endpoint it called) is
  // gone -- a ban is now permanent, so this only ever bans.
  window.banUser = function (userId, event) {
    if (event) event.stopPropagation();
    var u = users.find(function (x) { return x.id === userId; });
    var name = u ? (u.fullName || u.username) : ('#' + userId);

    window.AdminUI.confirmAction({
      title: 'အသုံးပြုသူ ပိတ်ပင်မည်',
      message: '"' + name + '" ကို ပိတ်ပင်မှာ သေချာပါသလား။ ဤပိတ်ပင်မှုသည် အမြဲတမ်းဖြစ်ပြီး ပြန်လည်ဖွင့်ပေး၍ မရတော့ပါ။',
      confirmLabel: 'ပိတ်ပင်မည်',
      danger: true
    }).then(function (confirmed) {
      if (!confirmed) return;

      window.AdminUI.authFetch('/api/v1/admin/users/' + userId + '/ban', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      })
        .then(function (response) {
          if (!response.ok) {
            // A 409 here means the ban-requires-warning gate rejected it (e.g. a
            // race with another admin's tab) -- surface the server's actual
            // message instead of a generic failure, since the UI's own disabled
            // Ban button should normally have prevented this.
            return response.json().catch(function () { return null; }).then(function (body) {
              window.AdminUI.toast('လုပ်ဆောင်ချက် မအောင်မြင်ပါ။', (body && body.message) || 'Action failed.', 'bi-exclamation-triangle-fill');
            });
          }
          window.AdminUI.toast('အသုံးပြုသူကို ပိတ်ပင်လိုက်ပါပြီ', 'User has been banned', 'bi-slash-circle-fill');
          loadUsers();
        })
        .catch(function () {
          window.AdminUI.toast('လုပ်ဆောင်ချက် မအောင်မြင်ပါ။', 'Action failed.', 'bi-exclamation-triangle-fill');
        });
    });
  };

  function dismissFlag(userId) {
    window.AdminUI.authFetch('/api/v1/admin/users/' + userId + '/dismiss-flag', { method: 'POST' })
      .then(function (response) {
        if (!response.ok) {
          window.AdminUI.toast('အမှတ်အသား ဖယ်ရှား၍မရပါ။', 'Failed to clear flag.', 'bi-exclamation-triangle-fill');
          return;
        }
        window.AdminUI.toast('အမှတ်အသားကို ဖယ်ရှားပြီးပါပြီ', 'Flag cleared', 'bi-check-circle-fill');
        var modal = getReviewModal();
        if (modal) modal.hide();
        loadUsers();
      })
      .catch(function () {
        window.AdminUI.toast('အမှတ်အသား ဖယ်ရှား၍မရပါ။', 'Failed to clear flag.', 'bi-exclamation-triangle-fill');
      });
  }

  // A browser back navigation from the user profile page (/admin/users/{id})
  // to here can restore this page from the back-forward cache instead of
  // reloading it -- DOMContentLoaded does not fire again for that, so
  // without this the list would just sit at whatever it last rendered
  // instead of refreshing (stale ban/warning state, etc.). Re-running
  // loadUsers() on a persisted pageshow re-renders through formatDate()/
  // bnum() above either way, so this also guarantees the fix above applies
  // rather than leaving a bfcache-restored page showing however it looked
  // right before navigating away.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) loadUsers();
  });

  document.addEventListener('DOMContentLoaded', function () {
    loadUsers();

    document.getElementById('userFilterTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      currentFilter = btn.getAttribute('data-filter');
      document.querySelectorAll('#userFilterTabs button').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      pager.reset();
      render();
    });

    document.getElementById('userSearchInput').addEventListener('input', function (e) {
      currentSearch = e.target.value;
      pager.reset();
      render();
    });

    document.getElementById('clearFlagBtn').addEventListener('click', function () {
      if (reviewUserId === null) return;
      var u = users.find(function (x) { return x.id === reviewUserId; });
      var name = u ? (u.fullName || u.username) : ('#' + reviewUserId);
      window.AdminUI.confirmAction({
        title: 'အမှတ်အသား ဖယ်ရှားမည်',
        message: '"' + name + '" ၏ ပြန်လည်စစ်ဆေးရန် အမှတ်အသားကို ဖယ်ရှားမှာ သေချာပါသလား။',
        confirmLabel: 'ဖယ်ရှားမည်',
        danger: false
      }).then(function (confirmed) {
        if (confirmed) dismissFlag(reviewUserId);
      });
    });

    document.getElementById('banFromReviewBtn').addEventListener('click', function () {
      if (reviewUserId === null) return;
      var modal = getReviewModal();
      if (modal) modal.hide();
      window.banUser(reviewUserId);
    });

    document.getElementById('submitWarnBtn').addEventListener('click', submitWarning);

    document.addEventListener('adminlangchange', function (e) {
      render();
    });
  });
})();
