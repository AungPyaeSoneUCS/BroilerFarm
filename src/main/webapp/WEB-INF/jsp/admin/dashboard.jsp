<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Dashboard | Broiler Admin" />
<c:set var="currentPage" value="dashboard" />
<c:set var="topbarTitleMy" value="ပင်မစာမျက်နှာ" />
<c:set var="topbarSubMy" value="**********************" />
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

    <main class="content">
      <!-- The "ပို့စ်များ" tile that linked straight to the User Posts page has
           been removed: the recent-posts panel below already surfaces the
           pending queue and carries its own "အားလုံးကြည့်ရန်" link, so the tile
           was a second, redundant route to the same page. -->
      <div class="row g-3 mb-1">
        <div class="col-6 col-lg-4">
          <a class="stat-card stat-card-link" href="<c:url value='/admin/users'/>">
            <div class="stat-icon"><i class="bi bi-people-fill"></i></div>
            <div class="stat-value" id="statTotalUsers">&hellip;</div>
            <div class="stat-label">စုစုပေါင်း အသုံးပြုသူများ</div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="stat-card stat-card-link" href="<c:url value='/admin/payments'/>">
            <div class="stat-icon"><i class="bi bi-cash-coin"></i></div>
            <div class="stat-value" id="statPendingPayments">&hellip;</div>
            <div class="stat-label">စောင့်ဆိုင်းနေသော ငွေပေးချေမှုများ</div>
          </a>
        </div>
        <div class="col-6 col-lg-4">
          <a class="stat-card stat-card-link" href="<c:url value='/admin/locations'/>">
            <div class="stat-icon"><i class="bi bi-geo-alt-fill"></i></div>
            <div class="stat-value" id="statLocationsCount">&hellip;</div>
            <div class="stat-label">ကြက်ကြီးမွေးမြူရေး တည်နေရာများ</div>
          </a>
        </div>
      </div>

      <!-- All 12 calendar months (Jan-Dec) of the admin-selected year's
           APPROVED payment-transaction amounts (premium/posting-extension
           fees), rendered by dashboard-page.js's loadRevenueChart(). Reuses
           the same /api/v1/admin/payment-transactions list
           loadPendingPaymentCount() already fetches -- no new endpoint, the
           per-year aggregation happens client-side, and switching years just
           re-slices the same already-fetched list rather than re-fetching. -->
      <div class="row g-3 mt-1">
        <div class="col-12">
          <div class="card" style="padding:22px;">
            <div class="section-heading">
              <h2>လစဉ် ဝင်ငွေ</h2>
              <select class="form-select" id="dashboardRevenueYearSelect" style="width:auto;"></select>
            </div>
            <div style="position:relative;height:320px;">
              <canvas id="dashboardRevenueChart" role="img"
                      aria-label="လစဉ် စုစုပေါင်း ဝင်ငွေ"></canvas>
            </div>
            <p id="dashboardRevenueEmpty" class="text-center" style="padding:30px;color:var(--muted);display:none;">
              ရွေးထားသည့် နှစ်အတွက် ဝင်ငွေ မှတ်တမ်း မရှိသေးပါ။
            </p>
          </div>
        </div>
      </div>

      <div class="row g-3 mt-1">
        <div class="col-lg-7">
          <!-- Capped at 2 pending posts by dashboard-page.js; the count of
               everything still queued rides on the "View all" link. -->
          <div class="card" style="padding:22px;height:100%;">
            <div class="section-heading">
              <h2>အသုံးပြုသူများ၏ ပို့စ်များ</h2>
               <a class="btn btn-outline" href="<c:url value='/admin/posts'/>">
            အားလုံးကြည့်ရန်<i class="bi bi-arrow-right"></i> 
          </a>
            </div>
            <div class="posts-feed" id="dashboardPostsFeed">
              <p class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</p>
            </div>
          </div>
        </div>

        <div class="col-lg-5">
          <!-- Capped at 3 feedback tickets by dashboard-page.js. -->
          <div class="card" style="padding:22px;height:100%;">
            <div class="section-heading">
              <h2>အကြံပြုချက်များ</h2>
              
              <a class="btn btn-outline" href="<c:url value='/admin/feedback'/>">
            အားလုံးကြည့်ရန်<i class="bi bi-arrow-right"></i> 
          </a>
            </div>
            <div class="d-flex flex-column gap-3" id="dashboardFeedbackPanel">
              <p class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<%-- Same CDN version as admin/locations.jsp's own pie chart. --%>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
<script src="<c:url value='/admin/assets/js/dashboard-page.js'/>"></script>
</body>
</html>
