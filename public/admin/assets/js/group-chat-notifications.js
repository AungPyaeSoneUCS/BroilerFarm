/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Dashboard
   Group chat notifications (sidebar badge)

   Loaded on every admin page (via fragments/scripts.jspf), mirroring what
   farmer/assets/js/notification-bell.js does for the farmer sidebar's
   "စကားဝိုင်း" bell: opens a live connection to the group chat's broadcast
   topic so #groupChatNavBadge (admin-common.js's refreshGroupChatBadge)
   updates the instant a message arrives, on top of its own 3s poll
   (initPendingBadges) that would otherwise be the only thing keeping it
   fresh.

   Deliberately its own small connection rather than folded into
   admin-common.js's badge polling: this is the one thing on the admin side
   that needs a live push, so there is no shared "notification bell" module
   to hang it off yet the way the farmer side has one.
   ========================================================================== */
(function () {
  var stompClient = null;

  function subscribeToGroupChat(groupId) {
    if (!stompClient || !stompClient.connected || !groupId) return;
    stompClient.subscribe('/topic/group-chat/' + groupId, function () {
      // Re-synced from the server rather than incremented client-side --
      // this topic is a broadcast, so this admin's OWN sent messages echo
      // back here too, and only the server knows to exclude those from the
      // unread count (see GroupChatServiceImpl.toSummaryResponse).
      if (window.AdminUI && window.AdminUI.refreshGroupChatBadge) window.AdminUI.refreshGroupChatBadge();
    });
  }

  function connect(session) {
    if (typeof SockJS === 'undefined' || typeof StompJs === 'undefined') return;
    if (!window.AdminUI || !window.AdminUI.authFetch) return;

    var socket = new SockJS('/ws');
    stompClient = new StompJs.Client({
      webSocketFactory: function () { return socket; },
      connectHeaders: { Authorization: session.tokenType + ' ' + session.token },
      reconnectDelay: 5000
    });

    stompClient.onConnect = function () {
      // The group id isn't known until this resolves -- a 403/404 here just
      // means this admin account somehow isn't ROLE_ADMIN/ROLE_PAID (should
      // not happen on this page, but fails quietly either way).
      window.AdminUI.authFetch('/api/v1/group-chats', { quiet: true })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (group) {
          if (group && group.id) subscribeToGroupChat(group.id);
        })
        .catch(function () {});
    };

    stompClient.onWebSocketError = function () {};
    stompClient.onStompError = function () {};

    stompClient.activate();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('groupChatNavBadge')) return; // sidebar not on this page
    if (!window.AdminUI || !window.AdminUI.getSession) return;

    var session = window.AdminUI.getSession();
    if (!session) return;

    connect(session);
  });
})();
