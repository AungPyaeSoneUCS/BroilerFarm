<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Group Chat | Broiler Farming System" />
<c:set var="currentPage" value="group-chat" />
<c:set var="topbarTitleMy" value="စကားဝိုင်း" />
<c:set var="topbarSubMy" value="**************" />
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

    <!-- One single, system-wide chat room shared by every Premium Farmer
         and Admin -- no room list/search/create-group UI, it just loads
         directly. See GroupChatService's Javadoc on the backend. -->
    <main class="content" id="groupChatContent">
      <div class="chat-shell chat-shell-single" id="chatShell">
        <section class="chat-thread-pane">
          <div class="chat-thread-active" id="chatThreadActive">
            <%-- Read-only header for a member: group picture, name and a
                 member COUNT. No roster and no edit controls -- both are
                 admin-only and live on the admin စကားဝိုင်း page, which
                 #chatProfileAdminLink points at for an admin who happens to
                 be viewing this page. Its visibility is driven by
                 canEditProfile off the API, not by the role cached at login. --%>
            <div class="chat-thread-header">
              <div class="avatar" id="chatThreadAvatar"></div>
              <div class="info">
                <div class="name" id="chatThreadName"></div>
                <div class="sub" id="chatThreadSub"></div>
              </div>
              <a class="btn btn-sm btn-ghost" id="chatProfileAdminLink"
                 href="<c:url value='/admin/group-chats'/>" style="display:none;">
                <i class="bi bi-gear-fill"></i> <span>စကားဝိုင်း အချက်အလက်</span>
              </a>
            </div>
            <div class="chat-thread-messages" id="chatThreadMessages"></div>

            <form class="chat-composer" id="chatComposerForm">
              <input type="text" id="chatComposerInput" autocomplete="off" placeholder="မက်ဆေ့ချ် ရေးပါ..." data-my-ph="မက်ဆေ့ချ် ရေးပါ...">
              <button type="submit" class="chat-composer-send" aria-label="Send">
                <i class="bi bi-send-fill"></i>
              </button>
            </form>
            <%-- Shown only once the composer's content passes the 500-character
                 cap (see group-chat-page.js) -- the send button disables itself
                 at the same time, so this is explanation, not the only guard. --%>
            <div class="chat-composer-error" id="chatComposerError" style="display:none;"></div>
          </div>
        </section>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/farmer/assets/js/group-chat-page.js'/>"></script>
</body>
</html>
