<!-- admin Page -->
<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ဆေးဝါးပမာဏ ဆက်တင်များ | Broiler Admin" />
<c:set var="currentPage" value="medicine-config" />
<c:set var="topbarTitleMy" value="ဆေးတိုက်ချိန်သတ်မှတ်ရန်" />
<c:set var="topbarSubMy" value="**************************************" />

<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<link rel="stylesheet" href="<c:url value='/admin/assets/css/medicine-config.css'/>">
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <div class="page-header">
        <div>
          <!-- Header Title & Subtitle handled by topbar or layout -->
        </div>
        <div style="display:flex;gap:10px;">
          <a class="btn btn-primary" href="<c:url value='/admin/estimate-settings'/>" class="btn btn-outline">
            <i class="bi bi-arrow-left"></i> အစာနှင့်ကုန်ကျစရိတ်တွက်ချက်မှုပြင်ဆင်ရန်
          </a>
          <button type="button" class="btn btn-gold" id="addDoseConfigBtn">
            <i class="bi bi-plus-lg"></i> ရက်အကွာအဝေး အသစ်ထည့်ရန်
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="table admin-table">
            <thead>
              <tr>
                <th>ဆေးဝါးအမည်</th>
                <th class="text-center">ကြက်အသက် (ရက်)</th>
                <th class="text-end">ကြက်ခြံအတွက် တစ်ရက်စာပမာဏ </th>
                <th>ယူနစ်</th>
                <th class="text-end">ဖျော်ရန် ရေ (လီတာ)</th>
                <th class="text-end">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="doseConfigTableBody">
              <tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</div>

<!-- Add / edit dose config modal -->
<div class="modal fade" id="doseConfigModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content dose-config-modal">
      <div class="modal-body">
        <h3 class="h5 mb-1 dose-modal-title" id="doseConfigModalTitle">ဆေးဝါးအသစ်ထည့်ရန်</h3>

        <div class="alert alert-danger" id="doseConfigFormAlert" style="display:none;">
          <i class="bi bi-exclamation-triangle-fill"></i> <span></span>
        </div>

        <form id="doseConfigForm">
          <input type="hidden" id="doseConfigNormKeyInput">

          <!-- ============ Section: Medicine ============ -->
          <div class="dose-section">
            <div class="dose-section-heading">
              <i class="bi bi-capsule-pill"></i> ဆေးဝါး
            </div>

            <div class="mb-2">
              <label class="form-label" for="doseConfigNameSelect">ဆေးဝါးအမည်</label>
              <select class="form-select" id="doseConfigNameSelect" required>
                <option value="">-- ဆေးဝါး ရွေးချယ်ပါ --</option>
              </select>
              
            </div>

            <div>
              <label class="form-label" for="doseConfigUnitDisplay">ယူနစ် </label>
              <input type="text" class="form-control dose-readonly-field" id="doseConfigUnitDisplay" readonly>
              
            </div>
          </div>

          <!-- ============ Section: Schedule ============ -->
          <div class="dose-section">
            <div class="dose-section-heading">
              <i class="bi bi-calendar-week"></i> အချိန်ဇယား
            </div>

            <div class="row g-2 mb-2">
              <div class="col-6">
                <label class="form-label" for="doseConfigStartDayInput">စတင်မည့်ရက်</label>
                <input type="text" inputmode="numeric" data-my-digits-input
                       class="form-control myanmar-num-input" id="doseConfigStartDayInput" required>
              </div>
              <div class="col-6">
                <label class="form-label" for="doseConfigEndDayInput">
                  ပြီးဆုံးမည့်ရက် 
                </label>
                <input type="text" inputmode="numeric" data-my-digits-input
                       class="form-control myanmar-num-input" id="doseConfigEndDayInput">
                
              </div>
            </div>
          </div>

          <!-- ============ Section: Dosage ============ -->
          <div class="dose-section">
            <div class="dose-section-heading">
              <i class="bi bi-droplet-half"></i> ပမာဏ
            </div>

            <label class="form-label" for="doseConfigDosageInput">တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏ </label>
            <div class="dose-amount-field">
              <input type="text" inputmode="decimal" data-my-digits-input
                     class="form-control myanmar-num-input" id="doseConfigDosageInput" required>
              <span class="dose-amount-unit-badge" id="doseConfigAmountUnitBadge">—</span>
            </div>

            <%-- Water for dilution. OPTIONAL on purpose: every range saved
                 before this field existed has no water_volume key, and a
                 medicine given dry or by injection never needs one. Leaving it
                 blank stores no key at all, and the farmer's instruction line
                 simply omits the "ရေ ... လီတာဖြင့် ဖျော်" clause -- which is
                 why blank must not be coerced to 0 anywhere in this flow.

                 Litres is fixed, not a chosen unit: the farmer-facing sentence
                 in medicine-schedule-page.js says လီတာ literally, so the badge
                 here is hard-coded to match rather than reading the medicine's
                 own unit (which measures the DOSE, e.g. ml or g -- a different
                 quantity entirely). --%>
            <label class="form-label mt-3" for="doseConfigWaterInput">
              ဖျော်ရန် ရေပမာဏ <span style="color:var(--muted);font-weight:400;">(မဖြည့်လည်းရပါသည်)</span>
            </label>
            <div class="dose-amount-field">
              <input type="text" inputmode="decimal" data-my-digits-input
                     class="form-control myanmar-num-input" id="doseConfigWaterInput">
              <span class="dose-amount-unit-badge">လီတာ</span>
            </div>

          </div>

          <!-- ============ Section: Instructions ============ -->
          <div class="dose-section dose-section-last">
            <div class="dose-section-heading">
              <i class="bi bi-journal-text"></i> ညွှန်ကြားချက်
            </div>

            <div class="dose-note-field">
              <i class="bi bi-sticky-fill dose-note-field-icon"></i>
              <textarea class="form-control" id="doseConfigNoteInput" rows="2" maxlength="500"></textarea>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" class="btn btn-gold" id="saveDoseConfigBtn">
          <i class="bi bi-check-lg"></i> သိမ်းမည်
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Delete confirmation modal -->
<div class="modal fade" id="deleteDoseConfigModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body">
        <h3 class="h5 mb-2">ဆေးဝါးဖျက်ရန်</h3>
        <p style="color:var(--muted);font-size:13.5px;">
          ဤဆေးဝါး၏ သတ်မှတ်ချက်များကို ဖျက်ပစ်မည်ဖြစ်သည်။
          ဤဆေးဝါးအမည်ကို အသုံးပြုနေသော Batch Alarm များရှိပါက ခန့်မှန်းချက်တွက်ချက်မှု
          မအောင်မြင်တော့ပါ။
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" class="btn btn-danger" id="confirmDeleteDoseConfig">
          <i class="bi bi-trash-fill"></i> ဖျက်မည်
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/medicine-config-page.js'/>"></script>
</body>
</html>