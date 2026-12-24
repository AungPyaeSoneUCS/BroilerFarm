/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Dashboard
   Group Chat (group-chat.jsp)
   ========================================================================== */

(function () {
  var sharedGroupId = null;
  var hasLoadedOnce = false;
  var pollTimer = null;
  var POLL_INTERVAL_MS = 4000;

  // Mirrors GroupChatServiceImpl.MAX_MESSAGE_LENGTH, which is the
  // authoritative check; this is the earlier, friendlier stop so a farmer
  // sees why the send button is disabled instead of a round trip failing.
  var MAX_MESSAGE_LENGTH = 500;

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  // True if the message list is scrolled at/near its bottom already --
  // used so a background poll refresh doesn't yank the view down while
  // someone is reading back through older messages.
  function isScrolledNearBottom(el) {
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function initials(text) {
    return text ? text.trim().slice(0, 2).toUpperCase() : '?';
  }

  function bnum(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // The group picture an admin uploaded, or the group's initials when none
  // has been set. Read-only here -- changing it is an admin action.
  // Delegates to window.Avatar (shared/assets/js/avatar.js) so a group whose
  // picture file is missing shows its initials rather than a broken-image icon.
  function renderAvatar(el, imageUrl, name) {
    window.Avatar.render(el, imageUrl, name);
  }

  function formatBubbleTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function showUpgradeNotice() {
    var content = document.getElementById('groupChatContent');
    content.innerHTML = '<div class="card empty-state">' +
      '<i class="bi bi-lock-fill"></i>' +
      '<p>Batch တစ်ခုအတည်ပြုပြီးမှသာ စကားဝိုင်းကို အသုံးပြုနိုင်ပါသည်။</p>' +
      '</div>';
  }

  function renderBubble(message, currentUserId) {
    var isOwn = currentUserId != null && message.senderId === currentUserId;
    var rowClass = isOwn ? 'own' : 'other';
    var senderLabel = isOwn ? '' : '<div class="chat-bubble-sender">' + escapeHtml(message.senderUsername) + '</div>';
    return '<div class="chat-bubble-row ' + rowClass + '">' +
      senderLabel +
      '<div class="chat-bubble-wrap"><div class="chat-bubble">' + escapeHtml(message.content) + '</div></div>' +
      '<div class="chat-bubble-time">' + formatBubbleTime(message.sentAt) + '</div>' +
    '</div>';
  }

  function renderMessages(messages) {
    var session = window.DashboardUI.getSession();
    var currentUserId = session && session.user ? session.user.userId : null;

    var messagesEl = document.getElementById('chatThreadMessages');
    var shouldStickToBottom = !hasLoadedOnce || isScrolledNearBottom(messagesEl);

    messagesEl.innerHTML = messages.length
      ? messages.map(function (message) { return renderBubble(message, currentUserId); }).join('')
      : '<div class="chat-list-empty i18n" data-my="မက်ဆေ့ချ်မရှိသေးပါ">မက်ဆေ့ချ်မရှိသေးပါ</div>';

    if (shouldStickToBottom) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    hasLoadedOnce = true;
  }

  function loadMessages() {
    return window.DashboardUI.authFetch('/api/v1/group-chats/' + sharedGroupId + '/messages')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load messages');
        return response.json();
      })
      .then(renderMessages)
      .then(function () {
        // The GET above is also what marks the chat read server-side (see
        // GroupChatServiceImpl.listMessages) -- clear the sidebar's unread
        // badge immediately rather than waiting for its own poll tick.
        if (window.SidebarNotifications && window.SidebarNotifications.refreshGroupChat) {
          window.SidebarNotifications.refreshGroupChat();
        }
      })
      .catch(function () {
        window.DashboardUI.toast('မက်ဆေ့ချ်များ ရယူ၍မရပါ။', 'မက်ဆေ့ချ်များ ရယူ၍မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  // Resolves to true when the chat loaded, false when access was denied (so
  // the caller knows not to start polling). The server -- not the login-time
  // role cached in localStorage -- is the authority on eligibility: a farmer
  // who isn't PAID/ADMIN (or whose PAID status has lapsed) gets 403 here.
  // Deferring to that 403 instead of pre-checking the cached role means a
  // farmer who upgraded to PAID mid-session sees the chat immediately, without
  // having to log out and back in to refresh their stale cached role.
  function loadSharedGroup() {
    // quiet: true -- a FREE farmer legitimately gets 403 here (PAID/ADMIN
    // only, see GroupChatController); showUpgradeNotice() below already
    // explains that in-page, so the shared 403 toast would just be
    // redundant noise on top of it.
    return window.DashboardUI.authFetch('/api/v1/group-chats', { quiet: true })
      .then(function (response) {
        if (response.status === 403) {
          showUpgradeNotice();
          return false;
        }
        if (!response.ok) throw new Error('Failed to load group chat');
        return response.json().then(function (group) {
          sharedGroupId = group.id;
          var name = group.groupName || 'စကားဝိုင်း';

          renderAvatar(document.getElementById('chatThreadAvatar'), group.imageUrl, name);
          document.getElementById('chatThreadName').textContent = name;
          // Count only. Who is in the room is admin-only information and is
          // not part of this response -- see GroupChatSummaryResponse.
          document.getElementById('chatThreadSub').textContent =
            'အဖွဲ့ဝင် ' + bnum(group.memberCount) + ' ယောက်';

          var adminLink = document.getElementById('chatProfileAdminLink');
          if (adminLink) adminLink.style.display = group.canEditProfile ? '' : 'none';

          return loadMessages().then(function () { return true; });
        });
      })
      .catch(function () {
        window.DashboardUI.toast('အဖွဲ့စကားပြော ရယူ၍မရပါ။', 'အဖွဲ့စကားပြော ရယူ၍မရပါ။', 'bi-exclamation-triangle-fill');
        return false;
      });
  }

  // Quietly re-fetches messages on an interval so messages from other
  // people show up without a manual page refresh. Skips fetching while
  // the tab is in the background, resumes when it becomes visible again.
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () {
      if (document.hidden || sharedGroupId === null) return;
      loadMessages();
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // Live length check as the farmer types/pastes: shows the Myanmar+English
  // error and disables the send button the moment the composer holds more
  // than MAX_MESSAGE_LENGTH characters, rather than waiting for a submit
  // attempt (or a round trip to GroupChatServiceImpl's own check) to find
  // out. Returns whether the current content is within the limit, so
  // submitMessageIfValid() can reuse it as the final guard.
  function updateComposerValidation() {
    var input = document.getElementById('chatComposerInput');
    var errorBox = document.getElementById('chatComposerError');
    var sendBtn = document.querySelector('#chatComposerForm .chat-composer-send');
    // Trimmed, matching GroupChatServiceImpl.sendMessage's own check -- pure
    // trailing whitespace shouldn't trip a limit the eventual submit wouldn't.
    var length = input ? input.value.trim().length : 0;
    var withinLimit = length <= MAX_MESSAGE_LENGTH;

    if (errorBox) {
      errorBox.style.display = withinLimit ? 'none' : '';
      if (!withinLimit) {
        errorBox.textContent = 'မက်ဆေ့ချ်သည် အက္ခရာ ' + bnum(MAX_MESSAGE_LENGTH) + ' ထက် မပိုစေရပါ။ (လက်ရှိ ' + bnum(length) + ' လုံး)';
      }
    }
    if (sendBtn) sendBtn.disabled = !withinLimit;
    return withinLimit;
  }

  function sendMessage(content) {
    var form = document.getElementById('chatComposerForm');
    var input = document.getElementById('chatComposerInput');
    var sendBtn = form.querySelector('.chat-composer-send');
    sendBtn.disabled = true;

    return window.DashboardUI.authFetch('/api/v1/group-chats/' + sharedGroupId + '/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (respBody) {
          return { ok: response.ok, body: respBody };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var message = (result.body && result.body.message) || 'မက်ဆေ့ချ် ပို့၍မရပါ။';
          window.DashboardUI.toast(message, message, 'bi-exclamation-triangle-fill');
          return;
        }
        input.value = '';
        loadMessages();
      })
      .catch(function () {
        window.DashboardUI.toast('မက်ဆေ့ချ် ပို့၍မရပါ။', 'မက်ဆေ့ချ် ပို့၍မရပါ။', 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        sendBtn.disabled = false;
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Only require that someone is logged in here; whether they're allowed
    // into the chat (PAID/ADMIN) is decided by the server in loadSharedGroup
    // below, not by the possibly-stale role cached in localStorage. If no one
    // is logged in at all, DashboardUI.authFetch bounces to /login on its own.
    var session = window.DashboardUI && window.DashboardUI.getSession();
    if (!session || !session.user) {
      showUpgradeNotice();
      return;
    }

    var composerForm = document.getElementById('chatComposerForm');
    var composerInput = document.getElementById('chatComposerInput');
    composerInput.addEventListener('input', updateComposerValidation);
    composerForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var content = composerInput.value.trim();
      if (!content || sharedGroupId === null) return;
      // Belt-and-braces against updateComposerValidation somehow having been
      // bypassed (e.g. a stale disabled state) -- GroupChatServiceImpl's own
      // check is what actually enforces this.
      if (!updateComposerValidation()) return;
      sendMessage(content);
    });

    document.addEventListener('dashboardlangchange', function (e) {
      if (composerInput) {
        composerInput.placeholder = composerInput.getAttribute('data-my-ph');
      }
    });

    loadSharedGroup().then(function (opened) {
      if (opened) startPolling();
    });
    window.addEventListener('beforeunload', stopPolling);
  });
})();