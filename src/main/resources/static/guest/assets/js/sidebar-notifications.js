/**guest page */
/* ==========================================================================
   Broiler Farming System — Buyer Dashboard
   Sidebar notification sync

   Loaded on every guest page (via fragments/scripts.jspf). Polls TWO
   independent "do I have something new to read?" signals and shows a bell
   icon on the "ပိုစ့်နှင့်အော်ဒါများ" sidebar item if either is true:

     1. GET /api/v1/marketplace-orders/buyer/badge -- an order a seller has
        accepted or rejected that the buyer hasn't opened Order History
        since (cleared by order-history-page.js's markSeen()).
     2. GET /api/v1/notifications/unread-count-by-type, scoped to
        BUY_REQUEST_OFFER_RECEIVED / BUY_REQUEST_APPROVED /
        BUY_REQUEST_REJECTED -- a new offer on one of this buyer's own buy
        posts, or an admin approving/rejecting one of those posts (cleared by
        order-history-page.js's markPostsSeen() when the "ပိုစ့်များ" tab is
        opened).

   Mirrors the farmer-side script of the same name (bell glyph, not a digit --
   this only ever means "you have something to read", so a count would just
   be noise).

   Also opens a lightweight live connection to /user/queue/notifications
   (the same channel every notify* method pushes to -- see
   NotificationServiceImpl) so the badge updates the instant either signal
   changes, instead of waiting up to POLL_MS for the next poll. This page has
   no topbar notification center of its own (unlike
   farmer/assets/js/notification-bell.js) -- the socket here exists solely to
   keep this one sidebar badge live.
   ========================================================================== */

(function () {
  var POLL_MS = 60000;
  // Kept in one place so sidebar-notifications.js and order-history-page.js's
  // markPostsSeen() can never drift apart on which types this bell watches.
  var POSTS_NOTIFICATION_TYPES = ['BUY_REQUEST_OFFER_RECEIVED', 'BUY_REQUEST_APPROVED', 'BUY_REQUEST_REJECTED'];
  var badge = null;
  var stompClient = null;

  function postsTypesQueryString() {
    return POSTS_NOTIFICATION_TYPES.map(function (t) { return 'types=' + t; }).join('&');
  }

  function setBadge(show) {
    if (!badge) return;
    badge.style.display = show ? 'inline-flex' : 'none';
  }

  function poll() {
    if (!badge || !window.GuestUI || !window.GuestUI.authFetch) return;
    // quiet: a background poll on a timer. Not premium-gated today, but a 403
    // here would be just as unactionable as the farmer one was.
    Promise.all([
      window.GuestUI.authFetch('/api/v1/marketplace-orders/buyer/badge', { quiet: true })
        .then(function (r) { return r.ok ? r.json() : { unreadCount: 0 }; })
        .catch(function () { return { unreadCount: 0 }; }),
      window.GuestUI.authFetch('/api/v1/notifications/unread-count-by-type?' + postsTypesQueryString(), { quiet: true })
        .then(function (r) { return r.ok ? r.json() : { count: 0 }; })
        .catch(function () { return { count: 0 }; })
    ]).then(function (results) {
      var orderUnread = !!(results[0] && results[0].unreadCount);
      var postsUnread = !!(results[1] && results[1].count);
      setBadge(orderUnread || postsUnread);
    });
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
      stompClient.subscribe('/user/queue/notifications', function () {
        // Re-synced from the server rather than just flipped on client-side --
        // this fires for every notification type this buyer gets, including
        // ones neither of poll()'s two checks cares about (a payment
        // approval, say), so poll() is what confirms there's actually an
        // unread order answer or posts-tab notification before lighting the
        // badge.
        poll();
      });
    };
    // Reconnect handles transient drops; the POLL_MS poll below is the
    // fallback for the case the socket never recovers (e.g. a proxy that
    // kills idle WS connections) so the badge never goes permanently stale.
    stompClient.onWebSocketError = function () {};
    stompClient.onStompError = function () {};

    stompClient.activate();
  }

  // Let the order-history page clear the badge the moment it marks the
  // answers read, instead of waiting for the next poll tick.
  window.SidebarNotifications = { refresh: poll };

  document.addEventListener('DOMContentLoaded', function () {
    badge = document.getElementById('orderHistoryNavBadge');
    if (!badge) return; // sidebar item not on this page
    poll();
    setInterval(poll, POLL_MS);

    var session = window.GuestUI && window.GuestUI.getSession && window.GuestUI.getSession();
    if (session) connect(session);
  });
})();
