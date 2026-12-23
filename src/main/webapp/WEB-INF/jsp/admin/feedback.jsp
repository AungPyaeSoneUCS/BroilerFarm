<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အကြံပြုချက်များ | Broiler Admin" />
<c:set var="currentPage" value="feedback" />
<c:set var="topbarTitleMy" value="အကြံပြုချက်များ" />
<c:set var="topbarSubMy" value="**************************" />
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
      <div class="toolbar">
        <div class="filter-tabs" id="feedbackFilterTabs">
          <button class="active" data-filter="all"><span>အားလုံး</span></button>
          <button data-filter="PENDING"><span>ဆိုင်းငံ့ထား</span></button>
          <button data-filter="RESOLVED"><span>အကြောင်းပြန်ပြီး</span></button>
        </div>
        <span class="results-count" id="feedbackResultsCount"></span>
      </div>

      <div class="card table-card" id="feedbackTableCard">
        <table class="table table-hover align-middle mb-0 table-responsive-stack">
          <thead>
            <tr>
              <th>တင်ပြသူ</th>
              <th>အကြောင်းအရာ</th>
              <th>အခြေအနေ</th>
              <th>တင်ပြသည့်ရက်</th>
              <th>အကြောင်းပြန်သည့်ရက်</th>
              <th class="text-end">လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody id="feedbackTableBody"></tbody>
        </table>
      </div>

      <!-- Rendered by admin-pagination.js. -->
      <div id="feedbackPagination"></div>
    </main>
  </div>
</div>

<!-- Reply Message Modal -->
<div class="modal fade" id="updateStatusModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title">အကြောင်းပြန်ချက် ပေးပို့ရန်</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <div class="mb-3">
          <label class="form-label">တုံ့ပြန်ချက် / အကြောင်းပြန်စာ (Reply)</label>
          <textarea class="form-control" id="replyMessageInput" rows="4" placeholder="အကြောင်းပြန်စာ ရေးသားပါ..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" class="btn btn-gold" id="saveStatusBtn">ပေးပို့မည်</button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/feedback-page.js'/>"></script>
</body>
</html>