<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Feedback | Broiler Farming System" />
<c:set var="currentPage" value="feedback" />
<c:set var="topbarTitleMy" value="အကြံပြုချက်" />
<c:set var="topbarSubMy" value="*********************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
</head>
<body class="guest-ui">
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <div class="card" style="padding:20px;margin-bottom:18px;">
        <h3 class="h5 mb-3">အကြံပြုချက် အသစ်တင်ရန်</h3>
        <form id="feedbackForm">
          <div class="mb-3">
            <label class="form-label">အကြောင်းအရာ</label>
            <textarea class="form-control" id="feedbackContentInput" rows="4" required></textarea>
          </div>
          <button type="button" class="btn btn-gold" id="submitFeedbackBtn">
            <i class="bi bi-send-fill"></i>
            <span>တင်ပြမည်</span>
          </button>
        </form>
      </div>

      <h3 class="h6 mb-3">မိမိ၏ အကြံပြုချက်များ</h3>
      <div id="myFeedbackTickets">
        <div class="card text-center" style="padding:30px;color:var(--muted);">
          <span>တင်နေသည်...</span>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/guest/assets/js/feedback-page.js'/>"></script>
</body>
</html>
