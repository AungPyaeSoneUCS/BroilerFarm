<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အဖွဲ့စကားပြော | Broiler Admin" />
<c:set var="currentPage" value="group-chats" />
<c:set var="topbarTitleMy" value="စကားဝိုင်း" />
<c:set var="topbarSubMy" value="***************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <!-- One single, system-wide chat room -- no room list/search, it just
         loads directly. See GroupChatService's Javadoc on the backend. -->
    <main class="content">
      <div class="chat-shell chat-shell-single" id="chatShell">
        <section class="chat-thread-pane">
          <div class="chat-thread-active" id="chatThreadActive">
            <%-- Plain display header -- group picture, name, and member
                 count only. No settings affordance: the group-profile panel
                 (rename, change picture, browse the member roster) this used
                 to open has been removed entirely, same as the farmer-side
                 header already renders (see farmer/group-chat.jsp). --%>
            <div class="chat-thread-header" id="chatThreadHeader">
              <div class="avatar" id="chatThreadAvatar"></div>
              <div class="info">
                <div class="name" id="chatThreadName"></div>
                <div class="sub" id="chatThreadSub"></div>
              </div>
            </div>
            <div class="chat-thread-messages" id="chatThreadMessages"></div>

            <form class="chat-composer" id="chatComposerForm">
              <input type="text" id="chatComposerInput" autocomplete="off" placeholder="မက်ဆေ့ချ် ရေးပါ...">
              <button type="submit" class="chat-composer-send" aria-label="Send">
                <i class="bi bi-send-fill"></i>
              </button>
            </form>
            <%-- Shown only once the composer's content passes the 500-character
                 cap (see group-chats-page.js) -- the send button disables itself
                 at the same time, so this is explanation, not the only guard. --%>
            <div class="chat-composer-error" id="chatComposerError" style="display:none;"></div>
          </div>
        </section>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<%-- SockJS + STOMP are now loaded site-wide by fragments/scripts.jspf (for
     the sidebar's group-chat notification badge) -- no need to load them
     again here. group-chats-page.js itself still sends/polls messages over
     plain REST, not STOMP. --%>
<script src="<c:url value='/admin/assets/js/group-chats-page.js'/>"></script>
</body>
</html>
