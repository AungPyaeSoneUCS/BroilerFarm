<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Dashboard | Broiler Farming System" />
<c:set var="currentPage" value="dashboard" />
<c:set var="topbarTitleMy" value="ပင်မစာမျက်နှာ" />
<c:set var="topbarSubMy" value="************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  /* ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက် -- shown only when a running batch is
     over the admin-configured threshold, so a quiet dashboard means nothing
     is wrong rather than "not loaded yet". */
  .cost-alert-stack { display:grid; gap:10px; margin-bottom:16px; }
  .cost-alert { display:flex; align-items:flex-start; gap:12px;
                background:#fef2f2; border:1px solid #fecaca; border-left:4px solid #dc2626;
                border-radius:12px; padding:14px 16px; text-decoration:none; color:inherit; }
  .cost-alert:hover { background:#fee2e2; }
  .cost-alert > .bi { color:#dc2626; font-size:22px; line-height:1.1; }
  .cost-alert-body { flex:1 1 auto; min-width:0; }
  .cost-alert-title { font-weight:800; color:#991b1b; }
  .cost-alert-text { font-size:13px; color:#7f1d1d; }
  /* The overrun percentage, big enough to read at a glance -- it is the one
     number that decides whether the farmer opens the batch. */
  .cost-alert-pct { font-size:20px; font-weight:800; color:#991b1b; white-space:nowrap; }
  .cost-alert-cta { font-size:12px; color:#991b1b; font-weight:600; }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <!-- ကုန်ကျစရိတ် ကျော်လွန်မှု သတိပေးချက်များ (ဖြည့်စွက်ပြီးမှ ပေါ်ပါမည်) -->
      <div class="cost-alert-stack" id="costWarningStack" style="display:none;"></div>

      <div class="welcome-banner">
        <h1 id="dashboardWelcomeName">မင်္ဂလာပါ!</h1>
      </div>

      <div class="row g-3">
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/farmer/farm-management'/>">
            <div class="quick-link-icon"><i class="bi bi-clipboard2-pulse"></i></div>
            <div>
              <div class="quick-link-title">မိမိ၏ကြက်ခြံများ</div>
           
            </div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/farmer/learn'/>?tab=breeds">
            <div class="quick-link-icon"><i class="bi bi-egg-fried"></i></div>
            <div>
              <div class="quick-link-title">ကြက်မျိုးစိတ်များ </div>
              
            </div>
          </a>
        </div>
        
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/farmer/learn'/>?tab=faqs">
            <div class="quick-link-icon"><i class="bi bi-question-circle-fill"></i></div>
            <div>
              <div class="quick-link-title">မေးလေ့ရှိသောမေးခွန်းများ</div>
           
            </div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/farmer/learn'/>?tab=articles">
            <div class="quick-link-icon"><i class="bi bi-journal-richtext"></i></div>
            <div>
              <div class="quick-link-title">ဆောင်းပါးများ</div>
             
            </div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="card quick-link-card" href="<c:url value='/farmer/marketplace'/>">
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
<script src="<c:url value='/shared/assets/js/burmese-numerals.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/dashboard-home-page.js'/>"></script>
</body>
</html>
