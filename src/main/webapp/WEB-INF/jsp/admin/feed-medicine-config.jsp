<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အစာနှင့်ဆေးဝါး စီမံမှု | Broiler Admin" />
<c:set var="currentPage" value="feed-medicine-config" />
<c:set var="topbarTitleMy" value="အစာနှင့်ဆေးဝါး စီမံမှု" />
<c:set var="topbarSubMy" value="ဈေးနှုန်းသတ်မှတ်ချက်များနှင့် ဆေးဝါးပမာဏ ဇယားများကို တစ်နေရာတည်းမှ စီမံရန်" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<link rel="stylesheet" href="<c:url value='/admin/assets/css/medicine-config.css'/>">
<style>
  .feed-price-group {
    background: var(--cream, #faf6ec);
    border: 1px solid var(--border, #e7e0cf);
    border-radius: 10px;
    padding: 14px 16px 16px;
    height: 100%;
  }
  .feed-price-group-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--emerald-900, #1f3d2b);
    margin: 0 0 10px;
  }
  .btn-outline-gold {
    border: 1px solid var(--gold, #c5a059);
    color: var(--emerald-900, #1f3d2b);
    background: transparent;
  }
  .btn-outline-gold:hover {
    background: var(--gold, #c5a059);
    color: #fff;
  }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <!-- Two tabs on one page: Base Pricing (feed/chick/medicine price list,
           used by the cost-estimate calculator) and Medicine Dosage (per-
           medicine age-range dosage config, used by the daily medication
           task engine). Each panel keeps its own script and DOM ids
           completely independent -- this outer strip only shows/hides
           sections, same pattern as admin/content-library.jsp. -->
      <div class="filter-tabs" id="feedMedicineConfigTabs">
        <button type="button" data-panel="base-pricing" class="active">
          <i class="bi bi-cash-coin"></i> အစာနှင့် ဈေးနှုန်း
        </button>
        <button type="button" data-panel="medicine-dosage">
          <i class="bi bi-capsule-pill"></i> ဆေးဝါး ပမာဏ
        </button>
      </div>

      <!-- ================= BASE PRICING (was estimate-settings.jsp) ================= -->
      <section id="base-pricingPanel">
        <div class="page-header">
          <div>
            <h2>အစာနှင့် ကြက်ငယ်ဈေးနှုန်း</h2>
          </div>
          <span class="badge badge-gold rounded-pill" id="lastUpdatedBadge">တင်နေသည်...</span>
        </div>

        <div class="alert alert-danger" id="baseFormAlert" style="display:none;">
          <i class="bi bi-exclamation-triangle-fill"></i>
          <span></span>
        </div>

        <div class="card estimate-base-card">
          <form id="baseConfigForm">
            <div class="row g-3">
              <div class="col-md-4">
                <div class="feed-price-group">
                  <h4 class="feed-price-group-title">ကြက်ငယ်အစာ</h4>
                  <label class="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputmode="decimal" data-my-digits-input
                         class="form-control myanmar-num-input" id="chickFeedPricePerBag" required>
                  <label class="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control myanmar-num-input" id="chickFeedBagsPer1000" required>
                </div>
              </div>
              <div class="col-md-4">
                <div class="feed-price-group">
                  <h4 class="feed-price-group-title">ကြီးထွားအစာ</h4>
                  <label class="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputmode="decimal" data-my-digits-input
                         class="form-control myanmar-num-input" id="growerFeedPricePerBag" required>
                  <label class="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control myanmar-num-input" id="growerFeedBagsPer1000" required>
                </div>
              </div>
              <div class="col-md-4">
                <div class="feed-price-group">
                  <h4 class="feed-price-group-title">ကြက်ကြီးအစာ</h4>
                  <label class="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputmode="decimal" data-my-digits-input
                         class="form-control myanmar-num-input" id="broilerLayerFeedPricePerBag" required>
                  <label class="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control myanmar-num-input" id="broilerLayerFeedBagsPer1000" required>
                </div>
              </div>
            </div>

            <div class="row g-3 mt-1">
              <div class="col-md-4">
                <label class="form-label">ကြက်ငယ်တစ်ကောင် ဈေးနှုန်း</label>
                <input type="text" inputmode="decimal" data-my-digits-input
                         class="form-control myanmar-num-input" id="pricePerChick">
              </div>
              <div class="col-md-4">
                <label class="form-label">တွက်ချက်မှုအခြေခံမည့် ကြက်ကောင်ရေ </label>
                <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control myanmar-num-input" id="benchmarkBatchSize" placeholder="၁၀၀၀" required>
              </div>
            </div>
            <div class="d-flex justify-content-end mt-4">
              <button type="submit" class="btn btn-gold" id="baseConfigSaveBtn">
                <i class="bi bi-check-lg"></i>
                <span>သိမ်းမည်</span>
              </button>
            </div>
          </form>
        </div>

        <div class="section-heading d-flex justify-content-between align-items-center">
          <h2>ဆေးဝါးဈေးနှုန်းများ</h2>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-gold" id="addMedicineBtn">
              <i class="bi bi-plus-lg"></i>
              <span>ဆေးဝါးအသစ်ထည့်ရန်</span>
            </button>
          </div>
        </div>

        <div class="card" style="padding:6px 4px;overflow-x:auto;">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th>ဆေးဝါးအမည်</th>
                <th class="text-end">လိုအပ်သည့် ပမာဏ</th>
                <th class="text-end">တစ်ဘူးတွင်ပါရှိသော ပမာဏ</th>
                <th>ယူနစ်</th>
                <th class="text-end">တစ်ဘူးဈေးနှုန်း</th>
                <th class="text-end">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="medicineTableBody">
              <tr>
                <td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">
                  <span>တင်နေသည်...</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- ================= MEDICINE DOSAGE (was medicine-config.jsp) ================= -->
      <section id="medicine-dosagePanel" hidden>
        <div class="page-header">
          <div>
            <h2>ဆေးဝါး ရက်အကွာအဝေးအလိုက် ပမာဏ သတ်မှတ်ချက်များ</h2>
          </div>
          <button type="button" class="btn btn-gold" id="addDoseConfigBtn">
            <i class="bi bi-plus-lg"></i> ရက်အကွာအဝေး အသစ်ထည့်ရန်
          </button>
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
      </section>
    </main>
  </div>
</div>

<!-- ============================================================
     BASE PRICING MODALS (unchanged from estimate-settings.jsp)
     ============================================================ -->

<!-- Add / edit medicine modal -->
<div class="modal fade" id="medicineModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="medicineModalTitle">ဆေးဝါးအသစ်ထည့်ရန်</h3>
        <div class="alert alert-danger" id="medicineFormAlert" style="display:none;">
          <span></span>
        </div>
        <form id="medicineForm">
          <input type="hidden" id="medicineIdInput">
          <div class="row g-3">
            <div class="col-md-12">
              <label class="form-label">ဆေးဝါးအမည်</label>
              <input type="text" class="form-control" id="medicineNameInput" required>
            </div>
            <div class="col-md-6">
              <label class="form-label">လိုအပ်သည့် ပမာဏ (Baseline Volume)</label>
              <input type="text" inputmode="decimal" data-my-digits-input
                       class="form-control myanmar-num-input" id="medicineBaselineVolumeInput">
            </div>
            <div class="col-md-6">
              <label class="form-label">တစ်ဘူးတွင်ပါရှိသော ပမာဏ (Volume per Bottle)</label>
              <input type="text" inputmode="decimal" data-my-digits-input
                       class="form-control myanmar-num-input" id="medicineVolumePerBottleInput">
            </div>
            <div class="col-md-6">
              <label class="form-label">ယူနစ် (Unit)</label>
              <select class="form-select" id="medicineUnitInput" required>
                <option value="cc">cc</option>
                <option value="gram">gram</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label">တစ်ဘူး ဈေးနှုန်း (Price per Unit)</label>
              <input type="text" inputmode="decimal" data-my-digits-input
                       class="form-control myanmar-num-input" id="medicinePriceInput" required>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveMedicineBtn">
          <i class="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Delete confirmation modal -->
<div class="modal fade" id="deleteMedicineModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title">ဤဆေးဝါးကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p class="mb-0" style="font-size:13.5px;color:var(--muted);">ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteMedicine">
          <i class="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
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
                <label class="form-label" for="doseConfigEndDayInput">ပြီးဆုံးမည့်ရက်</label>
                <input type="text" inputmode="numeric" data-my-digits-input
                       class="form-control myanmar-num-input" id="doseConfigEndDayInput">
              </div>
            </div>
          </div>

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

            <label class="form-label mt-3" for="doseConfigWaterInput">
              ဖျော်ရန် ရေပမာဏ <span style="color:var(--muted);font-weight:400;">(မဖြည့်လည်းရပါသည်)</span>
            </label>
            <div class="dose-amount-field">
              <input type="text" inputmode="decimal" data-my-digits-input
                     class="form-control myanmar-num-input" id="doseConfigWaterInput">
              <span class="dose-amount-unit-badge">လီတာ</span>
            </div>
          </div>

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
<script src="<c:url value='/admin/assets/js/estimate-settings-page.js'/>"></script>
<script src="<c:url value='/admin/assets/js/medicine-dosage-config-page.js'/>"></script>
<script>
  (function () {
    var PANELS = ['base-pricing', 'medicine-dosage'];
    function activate(panel) {
      PANELS.forEach(function (name) {
        document.getElementById(name + 'Panel').hidden = name !== panel;
      });
      document.querySelectorAll('#feedMedicineConfigTabs button').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.panel === panel);
      });
    }
    document.addEventListener('DOMContentLoaded', function () {
      document.getElementById('feedMedicineConfigTabs').addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-panel]');
        if (btn) activate(btn.dataset.panel);
      });
    });
  })();
</script>
<%-- The inline convertToMyanmar/toEnglishNumber/toMyanmarNumber block that
     used to sit here has been removed. fragments/scripts.jspf already loads
     shared/assets/js/burmese-numerals.js and shared/assets/js/myanmar-numeral-display.js,
     which cover all three jobs: display conversion for table text, Myanmar
     digits inside inputs via data-my-digits-input, and Burmese -> Latin
     normalization via BurmeseNumerals.toLatinDigits(). --%>
</body>
</html>
