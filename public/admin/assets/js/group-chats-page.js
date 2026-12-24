/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Group Chat (group-chats.jsp) — moderation view of the single, system-wide
   group chat shared by Premium Farmers and Admins (see GroupChatService's
   Javadoc on the backend). GET /api/v1/admin/group-chats returns that one
   room's detail directly (auto-provisioning it if it doesn't exist yet) --
   no room list, search, or selection UI.

   Message timestamps show date + time (Viber-style) -- see formatBubbleTime().

   The header is plain display now (group picture, name, member count) -- no
   settings affordance. It used to open a #groupProfileModal (rename the
   group, change its picture, browse the full member roster) behind a gear
   icon; that panel and everything wiring it up have been removed entirely
   by explicit product decision, not replaced with anything else. The member
   COUNT alone still shows in the header's .sub line (see loadSharedGroup()),
   same as before.
   ========================================================================== */

(function () {
  var sharedGroupId = null;
  var pollTimer = null;
  var POLL_INTERVAL_MS = 4000;

  // Mirrors GroupChatServiceImpl.MAX_MESSAGE_LENGTH, which is the
  // authoritative check; this is the earlier, friendlier stop so an admin
  // sees why the send button is disabled instead of a round trip failing.
  var MAX_MESSAGE_LENGTH = 500;

  function escapeHtml(text) {
    var div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  }

  function initials(text) {
    return text ? text.trim().slice(0, 2).toUpperCase() : '?';
  }

  // True if the message list is scrolled at/near its bottom already --
  // used so a background poll refresh doesn't yank the view down while
  // someone is reading back through older messages.
  function isScrolledNearBottom(el) {
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  // Date + time together, Viber-style: "ယနေ့, 09:24" / "မနေ့က, 21:03"
  function formatBubbleTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';

    var now = new Date();
    var time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (d.toDateString() === now.toDateString()) {
      return 'ယနေ့, ' + time;
    }

    var yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) {
      return 'မနေ့က, ' + time;
    }

    var datePart = d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
    return datePart + ', ' + time;
  }

  function renderBubble(message, currentUserId) {
    var isOwn = currentUserId != null && message.senderId === currentUserId;
    var rowClass = isOwn ? 'own' : 'other';
    var senderLabel = isOwn ? '' : '<div class="chat-bubble-sender"><a href="/admin/users/' + message.senderProfileToken +
      '" style="color:inherit;text-decoration:none;" onmouseover="this.style.textDecoration=\'underline\'" onmouseout="this.style.textDecoration=\'none\'">' +
      escapeHtml(message.senderUsername) + '</a></div>';
    return '<div class="chat-bubble-row ' + rowClass + '">' +
      senderLabel +
      '<div class="chat-bubble-wrap">' +
        '<div class="chat-bubble">' + escapeHtml(message.content) + '</div>' +
        '<button class="chat-bubble-delete" title="မက်ဆေ့ချ် ဖျက်ရန်" data-delete-message="' + message.id + '">' +
          '<i class="bi bi-trash3"></i>' +
        '</button>' +
      '</div>' +
      '<div class="chat-bubble-time">' + formatBubbleTime(message.sentAt) + '</div>' +
    '</div>';
  }

  function bnum(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  // Delegates to window.Avatar (shared/assets/js/avatar.js) so a group whose
  // picture file is missing shows its initials rather than a broken-image icon.
  function renderAvatar(el, imageUrl) {
    window.Avatar.render(el, imageUrl, 'စကားဝိုင်း');
  }

  function loadSharedGroup() {
    window.AdminUI.authFetch('/api/v1/admin/group-chats')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load group chat');
        return response.json();
      })
      .then(function (detail) {
        var isFirstLoad = sharedGroupId === null;
        sharedGroupId = detail.id;

        renderAvatar(document.getElementById('chatThreadAvatar'), detail.imageUrl);
        document.getElementById('chatThreadName').textContent = detail.groupName || 'စကားဝိုင်း';
        // Count only -- there is no roster drill-down in this UI anymore.
        document.getElementById('chatThreadSub').textContent =
          'အဖွဲ့ဝင် ' + bnum(detail.members.length) + ' ယောက်';

        var session = window.AdminUI.getSession();
        var currentUserId = session && session.user ? session.user.userId : null;

        var messagesEl = document.getElementById('chatThreadMessages');
        var shouldStickToBottom = isFirstLoad || isScrolledNearBottom(messagesEl);

        messagesEl.innerHTML = detail.messages.length
          ? detail.messages.map(function (message) { return renderBubble(message, currentUserId); }).join('')
          : '<div class="chat-list-empty">မက်ဆေ့ချ်မရှိသေးပါ</div>';

        if (shouldStickToBottom) {
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        messagesEl.querySelectorAll('[data-delete-message]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var messageId = Number(btn.getAttribute('data-delete-message'));
            window.AdminUI.confirmAction({
              title: 'မက်ဆေ့ချ် ဖျက်မည်',
              message: 'ဤမက်ဆေ့ချ်ကို အဖွဲ့စကားပြောမှ အပြီးတိုင် ဖျက်မှာ သေချာပါသလား။',
              confirmLabel: 'ဖျက်မည်'
            }).then(function (confirmed) {
              if (confirmed) deleteMessage(messageId);
            });
          });
        });

        // GET /api/v1/admin/group-chats above is also what marks the chat
        // read for this admin server-side (see
        // GroupChatServiceImpl.getSharedGroupDetail) -- clear the sidebar's
        // unread badge immediately rather than waiting for its own poll tick.
        if (window.AdminUI.refreshGroupChatBadge) window.AdminUI.refreshGroupChatBadge();
      })
      .catch(function () {
        window.AdminUI.toast('အဖွဲ့စကားပြော ရယူ၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  // Quietly re-fetches the conversation on an interval so messages from
  // other people show up without a manual page refresh. Skips fetching
  // while the tab is in the background to avoid wasted requests, and
  // resumes immediately when the tab becomes visible again.
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () {
      if (document.hidden) return;
      loadSharedGroup();
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // Live length check as the admin types/pastes -- see
  // farmer/assets/js/group-chat-page.js's identical function for the
  // reasoning (kept in sync intentionally: same limit, same UX, same
  // authoritative backend check in GroupChatServiceImpl).
  function updateComposerValidation() {
    var input = document.getElementById('chatComposerInput');
    var errorBox = document.getElementById('chatComposerError');
    var sendBtn = document.querySelector('#chatComposerForm .chat-composer-send');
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

    return window.AdminUI.authFetch('/api/v1/group-chats/' + sharedGroupId + '/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          return { ok: response.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          // Surfaces GroupChatServiceImpl's own message (e.g. the
          // 500-character limit) instead of a generic failure -- the
          // updateComposerValidation() guard on submit should already have
          // caught that case client-side, but this covers it either way.
          var message = (result.body && result.body.message) || 'မက်ဆေ့ချ် ပို့၍မရပါ။';
          window.AdminUI.toast(message, null, 'bi-exclamation-triangle-fill');
          return;
        }
        input.value = '';
        loadSharedGroup();
      })
      .catch(function () {
        window.AdminUI.toast('မက်ဆေ့ချ် ပို့၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      })
      .finally(function () {
        sendBtn.disabled = false;
      });
  }

  function deleteMessage(messageId) {
    window.AdminUI.authFetch('/api/v1/admin/group-chats/messages/' + messageId, { method: 'DELETE' })
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to delete message');
        window.AdminUI.toast('မက်ဆေ့ချ် ဖျက်ပြီးပါပြီ။', null, 'bi-check-circle-fill');
        loadSharedGroup();
      })
      .catch(function () {
        window.AdminUI.toast('မက်ဆေ့ချ် ဖျက်၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var composerForm = document.getElementById('chatComposerForm');
    var composerInput = document.getElementById('chatComposerInput');
    if (composerForm && composerInput) {
      composerInput.addEventListener('input', updateComposerValidation);
      composerForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var content = composerInput.value.trim();
        if (!content || sharedGroupId === null) return;
        // Belt-and-braces against updateComposerValidation somehow having
        // been bypassed (e.g. a stale disabled state) -- GroupChatServiceImpl's
        // own check is what actually enforces this.
        if (!updateComposerValidation()) return;
        sendMessage(content);
      });
    }

    loadSharedGroup();
    startPolling();

    window.addEventListener('beforeunload', stopPolling);
  });
})();