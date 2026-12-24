/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Dashboard
   Sidebar notification sync

   Loaded on every farmer page (via fragments/scripts.jspf). Polls the
   pending-orders/medicine/payment/group-chat/feedback/profile badge sources
   every POLL_MS and updates the matching sidebar item:

     - "မိမိ၏အရောင်းမှတ်တမ်းနှင့် အော်ဒါများ" -- lit while the seller has at
       least one order still awaiting their accept/reject. Deliberately
       driven by the *pending* count rather than the unseen one: merely
       opening the page shouldn't dismiss work the seller hasn't actually
       done, so the badge only goes out once every order has been answered.
       (The unseen flag still exists -- it drives the per-row "new"
       highlight on the page itself, not this badge.) Shown as a plain bell
       glyph, not a digit -- see setOrdersBadge.
     - "ကြက်ခြံစီမံခန့်ခွဲမှု" -- a plain bell glyph, same shape as the orders
       one, lit while there is an unread PAYMENT_APPROVED/PAYMENT_REJECTED
       notification (an admin responded to a payment submission the farmer
       hasn't seen). No dedicated status endpoint for this one -- there is no
       server-side "pending payment response" queue the way there is for
       orders/medicine, so this reads the farmer's own recent notifications
       and filters client-side, same approach warning-section.js already
       uses for the profile page's warnings badge. Cleared by
       premium-page.js's markRelatedNotificationsRead() once the farmer
       opens the farm-management page (any tab).
     - "အကြံပြုချက်" -- same plain bell shape, lit while there is an unread
       FEEDBACK_TICKET_RESOLVED notification. Cleared by feedback-page.js's
       markRelatedNotificationsRead() once the farmer opens that page.
     - "ပရိုဖိုင်" -- same plain bell shape, lit while there is an unread
       ADMIN_WARNING_ISSUED / USER_APPEAL_RESOLVED (warnings tab),
       LICENSE_EXPIRING_SOON (licences tab) or SALES_POST_APPROVED /
       SALES_POST_REJECTED (posts tab) notification -- i.e. one of
       profile.jsp's three notification-driven tabs has something new.
       Cleared per-tab by warning-section.js / license-section.js /
       posts-section.js's own markRelatedNotificationsRead(), same pattern.
     - "စကားဝိုင်း" (group chat) -- a bell icon (not a plain digit circle)
       with the real unread MESSAGE count badged on the bell's own corner,
       Viber/Telegram-style.

   The payment/feedback/profile bells all read the SAME recent-notifications
   response (one fetch per tick, not three) since they only ever differ in
   which n.type values they look for -- see applyNotificationDrivenBadges().

   Each also refreshes immediately on a live push, on top of the POLL_MS
   fallback: farmer/assets/js/notification-bell.js dispatches a
   'bfs:notification' CustomEvent on every personal notification (covers a
   newly-received order, payment response, feedback reply, licence/post
   update) and a 'bfs:groupChatMessage' one on every group chat message
   (covers the chat badge), so a farmer sees the sidebar update the moment it
   happens rather than up to POLL_MS later.
   ========================================================================== */

(function () {
  var POLL_MS = 3000;
  var ordersBell = null;
  var medicineBell = null;
  var paymentBell = null;
  var feedbackBell = null;
  var profileBell = null;
  var groupChatBell = null;
  var groupChatBadge = null;

  // Types that light "ပရိုဖိုင်" -- one entry per profile.jsp tab that isn't
  // already covered by its own sidebar bell (payments has paymentNavBell).
  var PROFILE_NOTIFICATION_TYPES = {
    ADMIN_WARNING_ISSUED: true,
    USER_APPEAL_RESOLVED: true,
    LICENSE_EXPIRING_SOON: true,
    SALES_POST_APPROVED: true,
    SALES_POST_REJECTED: true
  };

  // Plain bell glyph, never a digit -- these only ever mean "something
  // needs your attention", not "here is a quantity to read off". Overwriting
  // the badge's textContent here used to also blow away the <i
  // class="bi bi-bell-fill"> markup declared in fragments/sidebar.jspf.
  function setBellBadge(el, show) {
    if (!el) return;
    el.style.display = show ? 'inline-flex' : 'none';
  }

  function pollOrders() {
    if (!ordersBell || !window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/marketplace-orders/seller/badge', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { pendingCount: 0 }; })
      .then(function (data) { setBellBadge(ordersBell, !!(data && data.pendingCount)); })
      .catch(function () { setBellBadge(ordersBell, false); });
  }

  // Lit while any active farm has a pending medicine/mortality task today --
  // medicine due but not acked, or today's mortality log not yet submitted.
  // Same "hasNotification" flag medicine-schedule.jsp's farm cards use.
  function pollMedicine() {
    if (!medicineBell || !window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/medicine-schedule/notification-status', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { hasNotification: false }; })
      .then(function (data) { setBellBadge(medicineBell, !!(data && data.hasNotification)); })
      .catch(function () { setBellBadge(medicineBell, false); });
  }

  // No status endpoint exists for "unseen payment response"/"unseen
  // feedback reply"/"unseen profile update" the way pollOrders/pollMedicine
  // have -- this reads the farmer's most recent notifications once and
  // checks each bell's own type set against it, same client-side-filter
  // approach warning-section.js uses. size=20 is generous for how rarely a
  // farmer racks up more than a couple unseen items back-to-back without
  // checking on them.
  function applyNotificationDrivenBadges(list) {
    var hasPayment = list.some(function (n) {
      return !n.isRead && (n.type === 'PAYMENT_APPROVED' || n.type === 'PAYMENT_REJECTED');
    });
    setBellBadge(paymentBell, hasPayment);

    var hasFeedback = list.some(function (n) {
      return !n.isRead && n.type === 'FEEDBACK_TICKET_RESOLVED';
    });
    setBellBadge(feedbackBell, hasFeedback);

    var hasProfile = list.some(function (n) {
      return !n.isRead && PROFILE_NOTIFICATION_TYPES[n.type];
    });
    setBellBadge(profileBell, hasProfile);
  }

  function pollNotificationDrivenBadges() {
    if ((!paymentBell && !feedbackBell && !profileBell) || !window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/notifications?size=20', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { content: [] }; })
      .then(function (page) { applyNotificationDrivenBadges(page.content || []); })
      .catch(function () {
        setBellBadge(paymentBell, false);
        setBellBadge(feedbackBell, false);
        setBellBadge(profileBell, false);
      });
  }

  // Bell + count badge together -- groupChatBell is the bell icon's wrapper
  // (toggled on/off, same as the plain bells above), groupChatBadge is the
  // small count bubble pinned to the bell's own corner (see
  // fragments/sidebar.jspf). A 403 here just means this farmer isn't
  // PAID/ADMIN (group chat is gated to those roles), which is the normal,
  // quiet case for a free-tier account, not an error.
  function pollGroupChat() {
    if (!groupChatBell || !groupChatBadge || !window.DashboardUI || !window.DashboardUI.authFetch) return;
    window.DashboardUI.authFetch('/api/v1/group-chats', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : { unreadCount: 0 }; })
      .then(function (data) {
        var count = data ? data.unreadCount : 0;
        if (!count) {
          groupChatBell.style.display = 'none';
          return;
        }
        var shown = count > 99 ? '99+' : String(count);
        groupChatBadge.textContent = window.BurmeseNumerals
          ? window.BurmeseNumerals.toBurmeseDigits(shown)
          : shown;
        groupChatBell.style.display = 'inline-block';
      })
      .catch(function () { groupChatBell.style.display = 'none'; });
  }

  function pollAll() {
    pollOrders();
    pollMedicine();
    pollNotificationDrivenBadges();
    pollGroupChat();
  }

  // Let a page trigger an immediate refresh after opening their Orders tab
  // (or after a medicine-schedule action, or marking payment/feedback/
  // profile notifications read -- see premium-page.js, feedback-page.js,
  // warning-section.js, license-section.js, posts-section.js), instead of
  // waiting for the next tick. refreshPayment/refreshFeedback/refreshProfile
  // all just re-run the one shared fetch -- kept as three names so each
  // caller can say what it actually just cleared.
  window.SidebarNotifications = {
    refresh: pollAll,
    refreshOrders: pollOrders,
    refreshMedicine: pollMedicine,
    refreshPayment: pollNotificationDrivenBadges,
    refreshFeedback: pollNotificationDrivenBadges,
    refreshProfile: pollNotificationDrivenBadges,
    refreshGroupChat: pollGroupChat
  };

  document.addEventListener('DOMContentLoaded', function () {
    ordersBell = document.getElementById('salesOrdersNavBell');
    medicineBell = document.getElementById('medicineScheduleNavBell');
    paymentBell = document.getElementById('paymentNavBell');
    feedbackBell = document.getElementById('feedbackNavBell');
    profileBell = document.getElementById('profileNavBell');
    groupChatBell = document.getElementById('groupChatNavBell');
    groupChatBadge = document.getElementById('groupChatNavBadge');
    if (!ordersBell && !medicineBell && !paymentBell && !feedbackBell && !profileBell && !groupChatBell) return; // sidebar not on this page
    pollAll();
    setInterval(pollAll, POLL_MS);

    // Real-time: notification-bell.js's single WebSocket connection pushes
    // these the instant something happens, so the badge doesn't have to wait
    // for the next POLL_MS tick.
    window.addEventListener('bfs:notification', pollAll);
    window.addEventListener('bfs:groupChatMessage', pollGroupChat);
  });
})();
