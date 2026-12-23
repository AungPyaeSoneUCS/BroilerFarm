<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အသုံးပြုသူများ | Broiler Admin" />
<c:set var="currentPage" value="users" />
<c:set var="topbarTitleMy" value="အသုံးပြုသူများ" />
<c:set var="topbarTitleEn" value="အသုံးပြုသူများ" />
<c:set var="topbarSubMy" value="********************" />
<c:set var="topbarSubEn" value="********************" />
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
      <div class="row g-3 mb-3">
        <div class="col-6 col-lg-3">
          <div class="stat-card">
            <div class="stat-icon"><i class="bi bi-people-fill"></i></div>
            <div class="stat-value" id="statTotalUsersCount">&hellip;</div>
            <div class="stat-label i18n" data-my="စုစုပေါင်း အသုံးပြုသူများ" data-en="စုစုပေါင်း အသုံးပြုသူများ">စုစုပေါင်း အသုံးပြုသူများ</div>
          </div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="stat-card">
            <div class="stat-icon" style="background:var(--gold-100);color:var(--gold-700);"><i class="bi bi-star-fill"></i></div>
            <div class="stat-value" id="statPaidUsersCount">&hellip;</div>
            <div class="stat-label i18n" data-my="ငွေပေးဆောင်ထားသူများ" data-en="ငွေပေးဆောင်ထားသူများ">ငွေပေးဆောင်ထားသူများ</div>
          </div>
        </div>
        <!-- NEW: warned-but-not-banned users -- see the "Warned" filter tab below. -->
        <div class="col-6 col-lg-3">
          <div class="stat-card">
            <div class="stat-icon" style="background:#fef3e2;color:#b45309;"><i class="bi bi-exclamation-triangle-fill"></i></div>
            <div class="stat-value" id="statWarnedUsersCount">&hellip;</div>
            <div class="stat-label i18n" data-my="သတိပေးထားသူများ" data-en="သတိပေးထားသူများ">သတိပေးထားသူများ</div>
          </div>
        </div>
        <!-- Flagged for Review Stat Card ကို ဖြုတ်လိုက်ပါပြီ -->
        <div class="col-6 col-lg-3">
          <div class="stat-card">
            <div class="stat-icon" style="background:#eef0ec;color:var(--muted);"><i class="bi bi-slash-circle-fill"></i></div>
            <div class="stat-value" id="statBannedUsersCount">&hellip;</div>
            <div class="stat-label i18n" data-my="ပိတ်ပင်ခံထားရသူများ" data-en="ပိတ်ပင်ခံထားရသူများ">ပိတ်ပင်ခံထားရသူများ</div>
          </div>
        </div>
      </div>

      <div class="toolbar">
        <div class="filter-tabs" id="userFilterTabs">
          <button class="active" data-filter="all"><span class="i18n" data-my="အားလုံး" data-en="အားလုံး">အားလုံး</span></button>
          <button data-filter="farmer"><span class="i18n" data-my="ကြက်မွေးသူ" data-en="တောင်သူ">ကြက်မွေးသူ</span></button>
          <button data-filter="guest"><span class="i18n" data-my="ကြက်ဝယ်သူ" data-en="ကြက်ဝယ်သူ">ကြက်ဝယ်သူ</span></button>
          <button data-filter="paid"><span class="i18n" data-my="ငွေပေးဆောင်ထားသူ" data-en="ငွေပေးဆောင်ထားသူ">ငွေပေးဆောင်ထားသူ</span></button>
          <button data-filter="warned"><span class="i18n" data-my="သတိပေးထားသည်" data-en="သတိပေးထားသည်">သတိပေးထားသည်</span></button>
          <button data-filter="banned"><span class="i18n" data-my="ပိတ်ပင်ထားသည်" data-en="ပိတ်ပင်ထားသည်">ပိတ်ပင်ထားသည်</span></button>
        </div>
        <div class="search-box">
          <i class="bi bi-search"></i>
          <input type="text" id="userSearchInput" placeholder="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်..."
                 data-my-ph="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်..." data-en-ph="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်...">
        </div>
        <span class="results-count" id="userResultsCount"></span>
      </div>

      <div class="card table-card" id="usersTableCard">
        <table class="table table-hover align-middle mb-0 table-responsive-stack">
          <thead>
            <tr>
              <th class="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</th>
              <th class="i18n" data-my="အီးမေးလ်" data-en="အီးမေးလ်">အီးမေးလ်</th>
              <th class="i18n" data-my="အခန်းကဏ္ဍ" data-en="အခန်းကဏ္ဍ">အခန်းကဏ္ဍ</th>
              <th class="i18n" data-my="အခြေအနေ" data-en="အခြေအနေ">အခြေအနေ</th>
              <th class="i18n" data-my="ပါဝင်သည့်ရက်" data-en="ပါဝင်သည့်ရက်">ပါဝင်သည့်ရက်</th>
              <th class="text-end i18n" data-my="လုပ်ဆောင်ချက်" data-en="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody id="usersTableBody"></tbody>
        </table>
      </div>

      <!-- Rendered by admin-pagination.js. -->
      <div id="usersPagination"></div>
    </main>
  </div>
</div>

<!-- Toxicity review modal -->
<div class="modal fade" id="reviewModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <div class="modal-icon" style="background:var(--gold-100);color:var(--gold-700);"><i class="bi bi-flag-fill"></i></div>
        <h3 class="h5 mb-2 modal-title i18n" data-my="အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း" data-en="အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း">အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း</h3>
        <p class="mb-2" style="font-size:12.5px;color:var(--muted);">
          <span class="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</span>: <strong id="reviewUserName"></strong>
        </p>
        <div class="p-3" style="background:var(--cream);border-radius:var(--radius-sm);font-size:13px;color:var(--ink);" id="reviewContent"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="ပိတ်မည်" data-en="ပိတ်မည်">ပိတ်မည်</span>
        </button>
        <button type="button" class="btn btn-outline" id="clearFlagBtn">
          <i class="bi bi-check-circle"></i>
          <span class="i18n" data-my="အမှတ်အသားဖယ်ရှားမည်" data-en="အမှတ်အသားဖယ်ရှားမည်">အမှတ်အသားဖယ်ရှားမည်</span>
        </button>
        <button type="button" class="btn btn-danger" id="banFromReviewBtn">
          <i class="bi bi-slash-circle"></i>
          <span class="i18n" data-my="အကောင့်ပိတ်မည်" data-en="အကောင့်ပိတ်မည်">အကောင့်ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Issue-warning modal. Warning-first moderation: a Ban is only allowed
     once a user has at least one warning (enforced server-side too, see
     AdminUserServiceImpl.banUser()). -->
<div class="modal fade" id="warnModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <div class="modal-icon" style="background:var(--gold-100);color:var(--gold-700);"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title i18n" data-my="အသုံးပြုသူကို သတိပေးမည်" data-en="အသုံးပြုသူကို သတိပေးမည်">အသုံးပြုသူကို သတိပေးမည်</h3>
        <p class="mb-2" style="font-size:12.5px;color:var(--muted);">
          <span class="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</span>: <strong id="warnUserName"></strong>
        </p>
        <textarea class="form-control" id="warnReasonInput" rows="3"
                  placeholder="သတိပေးရသည့် အကြောင်းအရင်း..." data-my-ph="သတိပေးရသည့် အကြောင်းအရင်း..." data-en-ph="Reason for this warning..."></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="ပိတ်မည်" data-en="ပိတ်မည်">ပိတ်မည်</span>
        </button>
        <button type="button" class="btn btn-gold" id="submitWarnBtn">
          <i class="bi bi-exclamation-triangle"></i>
          <span class="i18n" data-my="သတိပေးမည်" data-en="သတိပေးမည်">သတိပေးမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/users-page.js'/>"></script>
</body>
</html>
