<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Dashboard | Broiler Farming System" />
<c:set var="currentPage" value="dashboard" />
<c:set var="topbarTitleMy" value="ပင်မစာမျက်နှာ" />
<c:set var="topbarSubMy" value="**********************" />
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
      <div class="welcome-banner">
        <h1 id="dashboardWelcomeName">မင်္ဂလာပါ!</h1>
        
      </div>

      <div class="row g-3">
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/guest/learn'/>?tab=breeds">
            <div class="quick-link-icon"><i class="bi bi-egg-fried"></i></div>
            <div>
              <div class="quick-link-title">ကြက်မျိုးစိတ်များ</div>
            </div>
          </a>
        </div>

        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/guest/learn'/>?tab=faqs">
            <div class="quick-link-icon"><i class="bi bi-question-circle-fill"></i></div>
            <div>
              <div class="quick-link-title">မေးလေ့ရှိသောမေးခွန်းများ</div>
            </div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/guest/learn'/>?tab=articles">
            <div class="quick-link-icon"><i class="bi bi-journal-richtext"></i></div>
            <div>
              <div class="quick-link-title">ဆောင်းပါးများ</div>
            </div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/guest/marketplace'/>">
            <div class="quick-link-icon"><i class="bi bi-shop"></i></div>
            <div>
              <div class="quick-link-title">စျေးကွက်</div>
            </div>
          </a>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/guest/assets/js/dashboard-home-page.js'/>"></script>
</body>
</html>
