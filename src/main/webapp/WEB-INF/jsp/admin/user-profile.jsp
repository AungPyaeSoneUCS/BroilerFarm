<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အသုံးပြုသူ ပရိုဖိုင် | Broiler Admin" />
<c:set var="currentPage" value="users" />
<c:set var="topbarTitleMy" value="အသုံးပြုသူ ပရိုဖိုင်" />
<c:set var="topbarSubMy" value="***************************" />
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
      <a href="<c:url value='/admin/users'/>" class="btn btn-outline mb-3">
        <i class="bi bi-arrow-left"></i>
        <span>အသုံးပြုသူများသို့ ပြန်သွားရန်</span>
      </a>

      <div id="profileLoading" class="card text-center" style="padding:40px;color:var(--muted);">
        <span>တင်နေသည်...</span>
      </div>

      <%-- Two fixed sections. Top: identity only -- ပရိုဖိုင်ဓာတ်ပုံ, နာမည်,
           အီးမေးလ်, ဖုန်းနံပါတ် -- always visible, never scrolled away inside a
           tab. Bottom: "Content & Activity", one tab per category tied to
           this user (posts, feedback, farms, licenses, payments, warnings),
           rendered by user-profile-page.js -- Posts as full post-cards
           matching the main feed, Farms as cards whose "အသေးစိတ်ကြည့်ရန်"
           button opens #farmBatchesModal below, everything else as
           click-to-expand accordion rows. No separate Batches tab: a farm's
           batches live behind that farm's own button instead. See
           AdminUserProfileResponse for why all six categories are sent to
           the browser here, not just posts and feedback.

           The avatar is filled by user-profile-page.js through window.Avatar,
           which falls back to the user's initials when they have no photo or
           the file behind it is gone. --%>
      <div id="profileContent" style="display:none;">
        <!-- Identity: avatar, name, email, phone -->
        <div class="card p-4 mb-4">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;">
            <%-- .post-avatar is the same sized, rounded container the Users
                 list and the pending-posts feed use, so the photo here matches
                 the one the admin just clicked through from. --%>
            <div class="post-avatar" id="profileAvatar"
                 style="width:56px;height:56px;font-size:20px;flex-shrink:0;overflow:hidden;"></div>
            <h2 class="h4 mb-0" id="profileName"></h2>
          </div>
          <div class="row g-3">
            <div class="col-md-6">
              <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;">
                <span>အီးမေးလ်</span>
              </div>
              <div id="profileEmail" style="font-size:13.5px;"></div>
            </div>
            <div class="col-md-6">
              <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;">
                <span>ဖုန်းနံပါတ်</span>
              </div>
              <div id="profilePhone" style="font-size:13.5px;"></div>
            </div>
          </div>
        </div>

        <!-- Content & Activity -->
        <div class="card p-4">
          <h3 class="h6 mb-3">ပို့စ်များနှင့် လှုပ်ရှားမှုများ</h3>
          <div class="filter-tabs mb-3" id="profileActivityTabs">
            <button class="active" data-tab="posts">
              <span>ပို့စ်များ</span><span class="tab-count" id="profilePostsCount"></span>
            </button>
            <button data-tab="feedback">
              <span>Feedback</span><span class="tab-count" id="profileFeedbackCount"></span>
            </button>
            <button data-tab="farms">
              <span>ကြက်ခြံများ</span><span class="tab-count" id="profileFarmsCount"></span>
            </button>
            <button data-tab="licenses">
              <span>လိုင်စင်များ</span><span class="tab-count" id="profileLicensesCount"></span>
            </button>
            <button data-tab="payments">
              <span>ငွေပေးချေမှုများ</span><span class="tab-count" id="profilePaymentsCount"></span>
            </button>
            <button data-tab="warnings">
              <span>အကောင့်သတိပေးချက်</span><span class="tab-count" id="profileWarningsCount"></span>
            </button>
          </div>
          <div id="profileActivityList"></div>
        </div>
      </div>
    </main>
  </div>
</div>

<!-- Farm batch-detail modal: opened by a farm card's "အသေးစိတ်ကြည့်ရန်"
     button (user-profile-page.js openFarmModal). Lists that farm's batches
     -- name, start/end date, running status -- rather than a full BatchResponse
     dump, since "which batch is this and is it currently running" is the
     whole question an admin opens this for. -->
<div class="modal fade" id="farmBatchesModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="farmModalTitle">-</h3>
        <div id="farmModalBody"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/user-profile-page.js'/>"></script>
</body>
</html>
