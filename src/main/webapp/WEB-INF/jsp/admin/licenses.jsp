<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="မွေးမြူရေး လိုင်စင်များ | Broiler Admin" />
<c:set var="currentPage" value="licenses" />
<c:set var="topbarTitleMy" value="မွေးမြူရေး လိုင်စင် စစ်ဆေးခြင်း" />
<c:set var="topbarTitleEn" value="မွေးမြူရေး လိုင်စင်များ" />
<c:set var="topbarSubMy" value="*************************************" />
<c:set var="topbarSubEn" value="" />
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

      <%-- Three distinct queues, not one list with a status column: a licence
           awaiting first verification, a renewal request and a capacity-change
           request are reviewed against different evidence and hit different
           endpoints. Tabs keep each queue's row shape honest instead of padding
           one table with columns that are blank two-thirds of the time. --%>
      <div class="filter-tabs mb-3" id="licenseTabs">
        <button class="active" data-tab="licenses" type="button">
          <i class="bi bi-patch-check"></i>
          <span>လိုင်စင်များ</span>
        </button>
        <button data-tab="renewals" type="button">
          <i class="bi bi-calendar-plus"></i>
          <span>သက်တမ်းတိုး လျှောက်လွှာ</span>
          <span class="tab-count" id="renewalsTabCount" hidden></span>
        </button>
        <button data-tab="capacity" type="button">
          <i class="bi bi-sliders"></i>
          <span>ကန့်သတ်ချက် ပြင်ဆင်ရန်</span>
          <span class="tab-count" id="capacityTabCount" hidden></span>
        </button>
      </div>


      <%-- ================= TAB 1: licences ================= --%>
      <div id="licensesPane">
        <div class="toolbar">
          <div class="filter-tabs" id="licensesFilterTabs">
            <button class="active" data-filter="all"><span>အားလုံး</span></button>
            <button data-filter="PENDING_VERIFICATION"><span>စစ်ဆေးရန်</span></button>
            <button data-filter="ACTIVE"><span>အသုံးပြုနိုင်</span></button>
            <button data-filter="EXPIRED"><span>သက်တမ်းကုန်</span></button>
            <button data-filter="REJECTED"><span>ငြင်းပယ်ပြီး</span></button>
            <button data-filter="REVOKED"><span>ရုပ်သိမ်းပြီး</span></button>
          </div>
          <span class="results-count" id="licensesResultsCount"></span>
        </div>

        <div class="card table-card" id="licensesTableCard">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style="min-width:170px;">ကြက်မွေးသူ</th>
                <th style="min-width:130px;">လိုင်စင်နံပါတ်</th>
                <th style="min-width:120px;">ဒေသ</th>
                <th style="min-width:110px;">ကန့်သတ်ချက်</th>
                <th style="min-width:120px;">သက်တမ်းကုန်ဆုံးရက်</th>
                <th style="min-width:120px;">အခြေအနေ</th>
                <th class="text-end" style="min-width:150px;">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="licensesTableBody"></tbody>
          </table>
        </div>

        <!-- Rendered by admin-pagination.js. -->
        <div id="licensesPagination"></div>
      </div>


      <%-- ================= TAB 2: renewal requests ================= --%>
      <div id="renewalsPane" hidden>
        <div class="toolbar">
          <span class="results-count" id="renewalsResultsCount"></span>
        </div>

        <div class="card table-card" id="renewalsTableCard">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style="min-width:170px;">ကြက်မွေးသူ</th>
                <th style="min-width:130px;">လိုင်စင်နံပါတ်</th>
                <th style="min-width:190px;">သက်တမ်း ပြောင်းလဲမှု</th>
                <th style="min-width:100px;">ဓာတ်ပုံ</th>
                <th class="text-end" style="min-width:190px;">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="renewalsTableBody"></tbody>
          </table>
        </div>
      </div>


      <%-- ================= TAB 3: capacity change requests ================= --%>
      <div id="capacityPane" hidden>
        <div class="toolbar">
          <span class="results-count" id="capacityResultsCount"></span>
        </div>

        <div class="card table-card" id="capacityTableCard">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style="min-width:170px;">ကြက်မွေးသူ</th>
                <th style="min-width:130px;">လိုင်စင်နံပါတ်</th>
                <th style="min-width:190px;">ကန့်သတ်ချက် ပြောင်းလဲမှု</th>
                <th style="min-width:110px;">သုံးပြီး</th>
                <th style="min-width:180px;">အကြောင်းပြချက်</th>
                <th class="text-end" style="min-width:170px;">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="capacityTableBody"></tbody>
          </table>
        </div>
      </div>

    </main>
  </div>
</div>


<%-- ==========================================================================
     Licence details -- the review surface.

     Same shape as the payment details modal: identity block, the evidence, then
     a footer whose buttons are built per status. The evidence is a photo/scan
     (JPG/PNG, enforced by FileStorageService.store()), so it gets the same
     inline preview the payment-slip modal uses, rather than a link out to a
     viewer.
     ========================================================================== --%>
<div class="modal fade" id="licenseDetailsModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
    <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">

      <div class="modal-header bg-light py-2 px-3">
        <h6 class="modal-title fw-bold mb-0">
          <i class="bi bi-patch-check me-1"></i> လိုင်စင် အသေးစိတ်
        </h6>
        <button type="button" class="btn-close btn-sm" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <div class="modal-body p-3">

        <div class="text-center py-1 px-2 mb-2 rounded-2" id="licModalStatusBanner">
          <span class="fw-bold small" id="licModalStatusText"></span>
        </div>

        <%-- Only rendered for REJECTED / REVOKED. An admin picking up a
             resubmission needs to see what the previous admin objected to
             before deciding again. --%>
        <div class="alert alert-danger py-2 px-3 mb-2" id="licModalReasonBox" style="display:none;font-size:12.5px;">
          <strong id="licModalReasonLabel">ငြင်းပယ်ရသည့် အကြောင်းရင်း</strong>
          <div id="licModalReasonText" style="margin-top:2px;">-</div>
        </div>

        <div class="row g-2 mb-2">
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ကြက်မွေးသူ</span>
            <strong id="licModalFarmerName" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">လိုင်စင်နံပါတ်</span>
            <strong id="licModalLicenseNo" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">တိုင်းဒေသကြီး / ပြည်နယ်</span>
            <strong id="licModalRegion" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">အသေးစိတ် လိပ်စာ</span>
            <strong id="licModalAddress" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ထုတ်ပေးသည့်ရက်</span>
            <strong id="licModalIssueDate" class="small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">သက်တမ်းကုန်ဆုံးရက်</span>
            <strong id="licModalExpiryDate" class="small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ခွင့်ပြု ကန့်သတ်ချက်</span>
            <strong id="licModalCapacity" class="small">-</strong>
          </div>
          <%-- The number that decides whether a revoke is disruptive: how many
               birds are already committed under this licence right now. --%>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ကြက်ခြံများတွင် သုံးပြီး</span>
            <strong id="licModalAllocated" class="small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ကြက်ခြံ အရေအတွက်</span>
            <strong id="licModalFarmCount" class="small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size:11px;">ဗားရှင်း</span>
            <strong id="licModalVersion" class="small">-</strong>
          </div>
        </div>

        <div class="border rounded-3 p-2 text-center bg-light mb-2" id="licModalDocumentBox">
          <a id="licModalDocumentLink" href="#" target="_blank" rel="noopener">
            <img id="licModalDocumentImage" src="" class="img-fluid rounded mb-1"
                 style="max-height:220px;width:auto;object-fit:contain;" alt="လိုင်စင် ဓာတ်ပုံ">
          </a>
          <div id="licModalNoDocument" style="display:none;font-size:12px;color:var(--danger,#b42318);">
            <i class="bi bi-exclamation-triangle-fill"></i>
            ဓာတ်ပုံ တင်ထားခြင်း မရှိပါ။ အတည်မပြုမီ ကြက်မွေးသူထံ တောင်းခံပါ။
          </div>
        </div>

        <div class="section-heading"><h2 class="h6 mb-1">မှတ်တမ်း</h2></div>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>ဗားရှင်း</th>
                <th>လုပ်ဆောင်ချက်</th>
                <th class="text-end">ကန့်သတ်ချက်</th>
                <th>သက်တမ်းကုန်ဆုံးရက်</th>
                <th>မှတ်ချက်</th>
                <th>ဆောင်ရွက်သူ</th>
              </tr>
            </thead>
            <tbody id="licModalHistoryBody"></tbody>
          </table>
        </div>

      </div>

      <div class="modal-footer py-2 px-3 flex-nowrap" id="licModalActionFooter"></div>

    </div>
  </div>
</div>


<%-- ==========================================================================
     One reason modal for both reject and revoke.

     They are different decisions -- reject refuses an unverified document,
     revoke withdraws a live one -- but the input is identical and the server
     demands a non-empty reason for both. The title, button colour and
     placeholder are swapped per mode so the admin is never in doubt which one
     they are confirming.
     ========================================================================== --%>
<div class="modal fade" id="licenseReasonModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content border-0 shadow">
      <div class="modal-body p-4">
        <div class="modal-icon text-center mb-2">
          <i class="bi bi-x-circle-fill text-danger fs-1" id="licReasonIcon"></i>
        </div>
        <h3 class="h5 mb-2 modal-title text-center" id="licReasonTitle">-</h3>
        <p class="text-center text-muted small mb-2" id="licReasonSubtitle" style="display:none;"></p>
        <label class="form-label mt-2" id="licReasonLabel">အကြောင်းရင်း</label>
        <textarea class="form-control" id="licReasonInput" rows="3" maxlength="500"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmLicReasonBtn">
          <i class="bi bi-check-lg"></i>
          <span id="licReasonConfirmLabel">အတည်ပြုမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<%-- ===================== Request review (renewal / capacity) ===================== --%>
<div class="modal fade" id="requestReviewModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content border-0 shadow">
      <div class="modal-header bg-light py-2 px-3">
        <h6 class="modal-title fw-bold mb-0" id="reqReviewTitle">-</h6>
        <button type="button" class="btn-close btn-sm" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>
      <div class="modal-body p-3">
        <div id="reqReviewSummary" style="background:var(--surface-2,#f6f7f9);border-radius:8px;padding:12px 14px;font-size:13px;" class="mb-3"></div>

        <div id="reqReviewError" class="alert alert-danger py-2 px-3 mt-2 mb-0" style="display:none;font-size:13px;"></div>
      </div>
      <div class="modal-footer flex-nowrap">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">ပိတ်မည်</button>
        <button type="button" class="btn btn-danger" id="reqRejectBtn">
          <i class="bi bi-x-lg"></i> ငြင်းပယ်မည်
        </button>
        <button type="button" class="btn btn-gold" id="reqApproveBtn">
          <i class="bi bi-check-lg"></i> အတည်ပြုမည်
        </button>
      </div>
    </div>
  </div>
</div>

<%-- ===================== Reject request - reason (matches admin/payments.jsp's rejectPaymentModal) ===================== --%>
<div class="modal fade" id="reqRejectReasonModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content border-0 shadow">
      <div class="modal-body p-4">
        <div class="modal-icon text-center mb-2"><i class="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 class="h5 mb-2 modal-title text-center">ဤတောင်းဆိုချက်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label class="form-label mt-2" for="reqRejectReasonInput">ငြင်းပယ်ရသည့် အကြောင်းရင်း</label>
        <textarea class="form-control" id="reqRejectReasonInput" rows="3" maxlength="500"
                  placeholder="ဥပမာ - စာရွက်စာတမ်း မပြည့်စုံခြင်း / လိုင်စင်နံပါတ် မကိုက်ညီခြင်း / အချက်အလက် မမှန်ကန်ခြင်း"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmReqRejectBtn">
          <i class="bi bi-x-lg"></i>
          <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/licenses-page.js'/>"></script>
</body>
</html>
