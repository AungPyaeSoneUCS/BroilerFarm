<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ငွေပေးချေမှုများ | Broiler Admin" />
<c:set var="currentPage" value="payments" />
<c:set var="topbarTitleMy" value="ငွေပေးချေမှုမှတ်တမ်းများ" />
<c:set var="topbarTitleEn" value="ငွေပေးချေမှုများ" />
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
      <div class="toolbar">
        <div class="filter-tabs" id="paymentsFilterTabs">
          <button class="active" data-filter="all"><span class="i18n" data-my="အားလုံး" data-en="အားလုံး">အားလုံး</span></button>
          <button data-filter="PENDING"><span class="i18n" data-my="ဆိုင်းငံ့ထား" data-en="ဆိုင်းငံ့ထား">ဆိုင်းငံ့ထား</span></button>
          <button data-filter="APPROVED"><span class="i18n" data-my="အတည်ပြုပြီး" data-en="အတည်ပြုပြီး">အတည်ပြုပြီး</span></button>
          <button data-filter="REJECTED"><span class="i18n" data-my="ငြင်းပယ်ပြီး" data-en="ငြင်းပယ်ပြီး">ငြင်းပယ်ပြီး</span></button>
        </div>

        <a href="<c:url value='/admin/payment-settings'/>" class="btn btn-outline">
          <i class="bi bi-gear-fill"></i>
          <span class="i18n" data-my="စည်းမျဉ်းသတ်မှတ်ရန်" data-en="စည်းမျဉ်းသတ်မှတ်ရန်">စည်းမျဉ်းသတ်မှတ်ရန်</span>
        </a>
        <span class="results-count" id="paymentsResultsCount"></span>
      </div>

      <!-- Clean Column Table (5 Columns) -->
      <div class="card table-card" id="paymentsTableCard">
        <table class="table table-hover align-middle mb-0 table-responsive-stack">
          <thead>
            <tr>
              <th style="min-width:160px;">ကြက်မွေးသူ</th>
              <th style="min-width:120px;">ငွေပမာဏ</th>
              <th style="min-width:120px;">ရက်စွဲ</th>
              <th style="min-width:110px;">အခြေအနေ</th>
              <th class="text-end" style="min-width:150px;">လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody id="paymentsTableBody"></tbody>
        </table>
      </div>

      <!-- Rendered by admin-pagination.js. -->
      <div id="paymentsPagination"></div>
    </main>
  </div>
</div>

<!-- 🧾 Compact & Fit-to-Screen Payment Details Modal (No Scrollbar) -->
<div class="modal fade" id="paymentDetailsModal" tabindex="-1" aria-hidden="true" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;">
  <div class="modal-dialog modal-dialog-centered modal-md">
    <div class="modal-content border-0 shadow-lg rounded-4 overflow-hidden">

      <!-- Modal Header (Compact) -->
      <div class="modal-header bg-light py-2 px-3">
        <h6 class="modal-title fw-bold mb-0">
          <i class="bi bi-receipt-cutoff me-1"></i> ငွေပေးချေမှု လွှဲစာအသေးစိတ်
        </h6>
        <button type="button" class="btn-close btn-sm" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>

      <!-- Modal Body (Tight Spacing to avoid scrolling) -->
      <div class="modal-body p-3">

        <!-- Status Banner -->
        <div class="text-center py-1 px-2 mb-2 rounded-2" id="modalStatusBanner">
          <span class="fw-bold small" id="modalStatusText"></span>
        </div>

        <!-- Receipt Information (Compact Grid) -->
        <div class="row g-2 fs-6 mb-2">
          <div class="col-6">
            <span class="text-muted d-block" style="font-size: 11px;">ကြက်မွေးသူ</span>
            <strong id="modalFarmerName" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size: 11px;">အသုတ် / ကြက်ခြံ</span>
            <strong id="modalBatchName" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size: 11px;">ငွေပေးချေမှုနည်းလမ်း</span>
            <strong id="modalPaymentMethod" class="text-break small">-</strong>
          </div>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size: 11px;">ရက်စွဲ</span>
            <strong id="modalTransactionDate" class="small">-</strong>
          </div>
          <%-- ငွေလွှဲနံပါတ်: the last 6 digits the farmer typed in. This is the
               field the admin checks against the bank / mobile-money record --
               the screenshot alone can be reused or edited, a matching
               reference cannot. --%>
          <div class="col-6">
            <span class="text-muted d-block" style="font-size: 11px;">ငွေလွှဲနံပါတ်</span>
            <strong id="modalTransactionLast6" class="small">-</strong>
          </div>
          <div class="col-12 py-1">
            <div class="d-flex justify-content-between align-items-center border-top border-bottom py-1">
              <span class="text-muted small">ပေးချေသည့် ပမာဏ</span>
              <h5 class="fw-bold mb-0" id="modalAmountText" style="color:var(--gold-700);">0 MMK</h5>
            </div>
          </div>
        </div>

        <!-- Screenshot Preview Box (Auto-scaled Height) -->
        <div>
          <div class="border rounded-3 p-1 text-center bg-light">
            <a id="modalSlipImageLink" href="#" target="_blank" rel="noopener">
              <img id="modalSlipImage" src="" class="img-fluid rounded mb-1" style="max-height: 120px; width: auto; object-fit: contain;" alt="Slip Screenshot">
            </a>
            <div>
              <a id="modalDownloadBtn" href="#" download class="btn btn-link text-decoration-none py-0" style="font-size:11px;color:var(--emerald-700);">
                <i class="bi bi-download me-1"></i> ပြေစာဒေါင်းလုဒ်ဆွဲရန်
              </a>
            </div>
          </div>
        </div>

      </div>

      <!-- Action Buttons in Modal (Compact Footer) -->
      <div class="modal-footer py-2 px-3 flex-nowrap" id="modalActionFooter"></div>

    </div>
  </div>
</div>

<!-- Modal Reject Reason Input -->
<div class="modal fade" id="rejectPaymentModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content border-0 shadow">
      <div class="modal-body p-4">
        <div class="modal-icon text-center mb-2"><i class="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 class="h5 mb-2 modal-title text-center">ဤတောင်းဆိုချက်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label class="form-label mt-2">ငြင်းပယ်ရသည့် အကြောင်းရင်း</label>
        <textarea class="form-control" id="rejectPaymentReasonInput" rows="3"
                  placeholder="ဥပမာ - ငွေလွှဲပြေစာ ပမာဏ မှားယွင်းနေခြင်း / အသုတ်အမည် မှားယွင်းနေခြင်း / ပုံဖတ်မရခြင်း"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmRejectPaymentBtn">
          <i class="bi bi-x-lg"></i>
          <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/payments-page.js'/>"></script>
</body>
</html>