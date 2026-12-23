<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အသုံးပြုသူများ၏ ပို့စ်များ | Broiler Admin" />
<c:set var="currentPage" value="posts" />
<c:set var="topbarTitleMy" value="အသုံးပြုသူများ၏ ပို့စ်များ" />
<c:set var="topbarSubMy" value="" />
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
        <%-- The post-type tabs and the status tabs used to be two separate
             strips, which put two "အားလုံး" buttons side by side. They are now
             one strip with a single "အားလုံး": pick a type OR a status, never
             both at once. posts-page.js reads data-filter and decides which
             field to match on. --%>
        <div class="filter-tabs" id="filterTabs">
          <button class="active" data-filter="all">
            <span>အားလုံး</span>
          </button>
          <button data-filter="sale">
            <span>အရောင်းပိုစ့်များ</span>
          </button>
          <button data-filter="request">
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
          <button data-filter="PENDING">
            <span>ဆိုင်းငံ့</span>
          </button>
          <button data-filter="APPROVED">
            <span>အတည်ပြု</span>
          </button>
          <button data-filter="REJECTED">
            <span>ငြင်းပယ်</span>
          </button>
        </div>
        <div class="search-box">
          <i class="bi bi-search"></i>
          <input type="text" id="searchInput" placeholder="အမည်ဖြင့် ရှာဖွေရန်...">
        </div>
        <span class="results-count" id="resultsCount"></span>
      </div>

      <section class="posts-feed" id="postsFeed"></section>

      <!-- Rendered by admin-pagination.js; stays empty (and hidden) while
           the filtered result set fits on a single page. -->
      <div id="postsPagination"></div>
    </main>
  </div>
</div>

<!-- Post detail modal (shared by sales posts + buy requests) -->
<div class="modal fade" id="postDetailModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-3 mb-3">
          <div class="post-avatar" id="postDetailAvatar" style="width:44px;height:44px;overflow:hidden;"></div>
          <div style="flex:1;">
            <div class="name" id="postDetailAuthor" style="font-weight:600;"></div>
            <div class="time" id="postDetailTime" style="font-size:12px;color:var(--muted);"></div>
          </div>
          <span id="postDetailBadge"></span>
        </div>
        <img id="postDetailPhoto" src="" alt="" style="display:none;width:100%;max-height:280px;object-fit:cover;border-radius:8px;margin-bottom:12px;">
        <p id="postDetailDescription" style="white-space:pre-wrap;"></p>
        <div class="d-flex flex-wrap gap-2 mt-3" id="postDetailChips"></div>
        <%-- Full field-by-field breakdown (price unit, average weight, exact
             farm address, buy-request size/target-price/required-date, ...)
             -- the chips above are a quick-glance summary, this is the
             "every field the seller/buyer entered" view for a thorough
             admin review. See showPostDetail() in posts-page.js. --%>
        <div id="postDetailFields" class="mt-3"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%-- Reject-reason entry, same shape as admin/payments.jsp's #rejectPaymentModal
     -- replaces the window.prompt() this used to be (see rejectPost() in
     posts-page.js), so the reason field reads as part of the app rather than
     a bare browser dialog. The reason is optional here (server accepts
     null), unlike the payment/license reject flows, so there is no inline
     validation on the textarea. --%>
<div class="modal fade" id="rejectPostModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content border-0 shadow">
      <div class="modal-body p-4">
        <div class="modal-icon text-center mb-2"><i class="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 class="h5 mb-2 modal-title text-center">ဤပို့စ်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label class="form-label mt-2">ငြင်းပယ်ရသည့် အကြောင်းရင်း (ချန်ထားနိုင်သည်)</label>
        <textarea class="form-control" id="rejectPostReasonInput" rows="3"
                  placeholder="ဥပမာ - ပုံမပါခြင်း / ဈေးနှုန်း မပြည့်စုံခြင်း"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmRejectPostBtn">
          <i class="bi bi-x-lg"></i>
          <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/posts-page.js'/>"></script>
</body>
</html>
