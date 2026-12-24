/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Dashboard
   Global live-notification connection

   Loaded on every farmer page (via fragments/scripts.jspf), after
   farmer-common.js (needs window.DashboardUI) and the SockJS/StompJS CDN
   scripts. Gives every farmer page a live connection to
   /user/queue/notifications (see NotificationServiceImpl.save on the
   backend, which pushes there after the triggering transaction commits),
   shows a toast on every push, and dispatches a 'bfs:notification'
   CustomEvent for other scripts to react to.

   There used to also be a topbar bell (icon + unread count + dropdown
   list) here -- removed in favour of per-item bell badges on the sidebar
   (see farmer/assets/js/sidebar-notifications.js), so a farmer sees which
   SPECIFIC thing needs attention (a payment response, a medicine task, a
   new order) rather than one undifferentiated count. This file now owns
   only the connection + toast + event dispatch; nothing here renders to
   the topbar any more.

   Other page scripts don't open their own STOMP connection -- they listen
   for the 'bfs:notification' CustomEvent this module dispatches on every
   push instead (see farmer/assets/js/premium-page.js for the consumer that
   refreshes the payment-status table when a PAYMENT_TRANSACTION event
   arrives, and sidebar-notifications.js for the consumer that refreshes
   every sidebar bell). One WebSocket session per page load, one place that
   shows the toast.
   ========================================================================== */

(function () {
  var stompClient = null;

  function notificationIcon(notification) {
    if (notification.type === 'PAYMENT_APPROVED' || notification.type === 'SALES_POST_APPROVED'
        || notification.type === 'BUY_REQUEST_APPROVED' || notification.type === 'ORDER_ACCEPTED'
        || notification.type === 'BUY_REQUEST_OFFER_ACCEPTED') return 'bi-check-circle-fill';
    if (notification.type === 'PAYMENT_REJECTED' || notification.type === 'SALES_POST_REJECTED'
        || notification.type === 'BUY_REQUEST_REJECTED' || notification.type === 'ORDER_REJECTED'
        || notification.type === 'BUY_REQUEST_OFFER_DECLINED') return 'bi-x-circle-fill';
    return 'bi-bell-fill';
  }

  // Subscribes to the shared group chat's live topic so the sidebar's
  // "စကားဝိုင်း" unread badge (farmer/assets/js/sidebar-notifications.js)
  // updates the instant a message arrives, even on a page far from the chat
  // itself -- rather than opening a second WebSocket connection just for
  // that badge, per this file's "one connection, others listen for the
  // CustomEvent" design (see header comment). A 403/404 here just means
  // this farmer isn't PAID/ADMIN (group chat is gated to those roles), so
  // it's fetched quietly and simply skipped.
  function subscribeToGroupChat() {
    if (!stompClient || !window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/group-chats', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (group) {
        if (!group || !group.id || !stompClient.connected) return;
        stompClient.subscribe('/topic/group-chat/' + group.id, function () {
          // Re-synced from the server rather than incremented client-side --
          // this topic is a broadcast, so the farmer's OWN sent messages echo
          // back here too, and only the server knows to exclude those from
          // the unread count (see GroupChatServiceImpl.toSummaryResponse).
          window.dispatchEvent(new CustomEvent('bfs:groupChatMessage'));
        });
      })
      .catch(function () {});
  }

  function connect(session) {
    if (typeof SockJS === 'undefined' || typeof StompJs === 'undefined') return;

    var socket = new SockJS('/ws');
    stompClient = new StompJs.Client({
      webSocketFactory: function () { return socket; },
      connectHeaders: { Authorization: session.tokenType + ' ' + session.token },
      reconnectDelay: 5000
    });

    stompClient.onConnect = function () {
      stompClient.subscribe('/user/queue/notifications', function (frame) {
        var notification = JSON.parse(frame.body);

        window.DashboardUI.toast(
          (notification.titleMy || notification.titleEn) + ' — ' + (notification.messageMy || notification.messageEn),
          (notification.titleEn || notification.titleMy) + ' — ' + (notification.messageEn || notification.messageMy),
          notificationIcon(notification)
        );

        window.dispatchEvent(new CustomEvent('bfs:notification', { detail: notification }));
      });

      subscribeToGroupChat();
    };

    // Reconnect handles transient drops. The sidebar bells' own 60s poll
    // (sidebar-notifications.js) is the fallback for the case the socket
    // never recovers (e.g. a proxy that kills idle WS connections), so no
    // badge goes permanently stale.
    stompClient.onWebSocketError = function () {};
    stompClient.onStompError = function () {};

    stompClient.activate();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.DashboardUI) return;

    var session = window.DashboardUI.getSession();
    if (!session) return;

    connect(session);
  });
})();
