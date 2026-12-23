<!-- farmer Page -->
<%-- DESTINATION: src/main/webapp/WEB-INF/jsp/farmer/medicine-schedule.jsp --%>
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ဆေးတိုက်ချိန် အသိပေးချက် | Broiler Farming System" />
<c:set var="currentPage" value="medicine-schedule" />
<c:set var="topbarTitleMy" value="ဆေးတိုက်ချိန် အသိပေးချက်" />
<c:set var="topbarSubMy" value="*****************************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  .sub-action-bar {
    position: sticky;
    top: 8px;
    z-index: 5;
    display: flex;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
    margin: 8px 0 20px;
  }
  .sub-action-btn { position: relative; min-width: 240px; }
  .section-bell {
    position: absolute;
    top: -8px;
    right: -8px;
    background: #f59e0b;
    color: #fff;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: none;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.25);
    animation: bell-pulse 1.6s ease-in-out infinite;
  }
  .section-bell.show { display: inline-flex; }
  @keyframes bell-pulse { 0%,100%{transform:scale(1);} 50%{transform:scale(1.15);} }
  .farm-select-card { position: relative; cursor: pointer; transition: box-shadow .15s, border-color .15s; }
  .farm-select-card.selected { border-color: var(--gold-500); box-shadow: 0 0 0 2px var(--gold-500) inset; }
  .sub-action-btn.active { box-shadow: 0 0 0 3px var(--gold-500) inset; }

  /* Farm cards: max 3 per view, horizontal carousel with arrows past that */
  .farm-carousel { position: relative; display: flex; align-items: stretch; gap: 8px; }
  .farm-track {
    display: flex;
    gap: 16px;
    flex: 1;
    overflow-x: auto;
    scroll-behavior: smooth;
    scroll-snap-type: x mandatory;
    padding: 4px 2px 8px;
  }
  .farm-track::-webkit-scrollbar { height: 6px; }
  .farm-track::-webkit-scrollbar-thumb { background: var(--line, #e6d9c5); border-radius: 6px; }
  .farm-card-item {
    flex: 0 0 auto;
    width: calc((100% - 32px) / 3);   /* exactly 3 across */
    min-width: 240px;
    scroll-snap-align: start;
  }
  .carousel-arrow {
    flex: 0 0 auto;
    align-self: center;
    width: 40px; height: 40px;
    border-radius: 50%;
    border: 1px solid var(--gold-500);
    background: var(--card, #fff);
    color: var(--gold-600, #b7791f);
    display: none;
    align-items: center; justify-content: center;
    cursor: pointer;
  }
  .carousel-arrow.show { display: inline-flex; }
  .carousel-arrow:disabled { opacity: .35; cursor: default; }
  .card-bell {
    position: absolute;
    top: -8px; right: -8px;
    background: #f59e0b; color: #fff;
    width: 24px; height: 24px;
    border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 12px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.25);
    animation: bell-pulse 1.6s ease-in-out infinite;
  }

  /* "Reminder"-style centered section card */
  .reminder-card {
    position: relative;
    max-width: 620px;
    margin: 0 auto 24px;
    padding: 34px 28px 30px;
    border-radius: 22px;
    background: var(--card, #fff);
    box-shadow: 0 14px 34px rgba(60, 40, 10, 0.10);
    text-align: center;
  }
  .reminder-history {
    position: absolute;
    top: 14px;
    right: 16px;
  }
  .reminder-title {
    font-weight: 800;
    font-size: 21px;
    color: var(--emerald-900);
    margin-bottom: 10px;
  }
  .reminder-body { font-size: 15px; color: var(--emerald-900); }
  .reminder-sub { font-size: 13.5px; color: var(--muted); margin-top: 8px; }
  .btn-pill { border-radius: 999px; padding: 11px 40px; margin-top: 20px; }
  .reminder-fields { max-width: 420px; margin: 6px auto 0; text-align: left; }

  /* One box PER MEDICINE. Two medicines due today means two boxes, each
     self-contained: its own instruction sentence and its own admin note, so a
     note can never be misread as belonging to the wrong medicine. */
  .medicine-box {
    max-width: 460px;
    margin: 0 auto 12px;
    padding: 14px 16px;
    border: 1px solid var(--line, #e6d9c5);
    border-radius: 14px;
    background: rgba(255, 251, 240, .7);
    text-align: left;
  }
  .medicine-box:first-child { margin-top: 16px; }
  .medicine-line {
    font-size: 15px;
    font-weight: 600;
    color: var(--emerald-900);
    line-height: 1.7;
  }
  /* The two numbers the farmer actually measures out. Emphasised inline rather
     than pulled into a separate column so the sentence still reads as one
     continuous instruction. */
  .medicine-amount {
    font-weight: 800;
    color: var(--gold-600, #b7791f);
    white-space: nowrap;
  }
  .medicine-box-note {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px dashed var(--line, #e6d9c5);
    font-size: 13px;
    color: var(--muted);
    line-height: 1.6;
  }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content" id="medicineScheduleContent">

      <!-- Active farm cards (max 3 per view, carousel beyond that) -->
      <h3 class="h5 mb-3">လက်ရှိ လည်ပတ်နေသော ကြက်ခြံများ</h3>
      <div class="farm-carousel mb-4">
        <button type="button" class="carousel-arrow" id="farmPrevBtn" aria-label="ရှေ့သို့">
          <i class="bi bi-chevron-left"></i>
        </button>
        <div class="farm-track" id="farmCardsGrid">
          <div class="card text-center" style="padding:30px;color:var(--muted);flex:1;">
            <span>တင်နေသည်...</span>
          </div>
        </div>
        <button type="button" class="carousel-arrow" id="farmNextBtn" aria-label="နောက်သို့">
          <i class="bi bi-chevron-right"></i>
        </button>
      </div>

      <!-- Workspace: shown once a farm card is selected -->
      <div id="farmWorkspace" style="display:none;">

        <!-- Two fixed sub-buttons -->
        <div class="sub-action-bar">
          <button type="button" class="btn btn-gold sub-action-btn" id="btnGotoMedicine">
            <i class="bi bi-capsule"></i>
            <span>ဆေးတိုက်ချိန်အသိပေးချက်</span>
            <span class="section-bell" id="medicineBell"><i class="bi bi-bell-fill"></i></span>
          </button>
          <button type="button" class="btn btn-outline sub-action-btn" id="btnGotoMortality">
            <i class="bi bi-clipboard2-x"></i>
            <span>ကြက်သေဆုံးမှု မှတ်တမ်း</span>
            <span class="section-bell" id="mortalityBell"><i class="bi bi-bell-fill"></i></span>
          </button>
        </div>

        <!-- Section A: Medicine schedule (hidden until its button is clicked) -->
        <div class="reminder-card mb-4" id="medicineSection" style="display:none;">
          <button type="button" class="btn btn-ghost btn-sm reminder-history" id="medicineHistoryBtn">
            <i class="bi bi-clock-history"></i>
            <span>မှတ်တမ်း</span>
          </button>
          <div class="reminder-title">ဆေးတိုက်ချိန်အသိပေးချက်</div>
          <div id="medicineInstruction" class="reminder-body" style="font-weight:600;">
            <span style="color:var(--muted);">တင်နေသည်...</span>
          </div>

          <%-- One box per medicine, built by renderMedicineBoxes() in
               medicine-schedule-page.js. Each box holds the instruction
               sentence ("<name> (<dose>) အား ရေ (<litres>) လီတာဖြင့်
               ဖျော်တိုက်ပါ။") and, directly beneath it, that medicine's own
               admin note. The old page-level note div is gone: with two
               medicines it pooled both notes into one block with no way to
               tell which note belonged to which medicine. --%>
          <div id="medicineList"></div>

          <%-- "Calculated for N birds, per <date>'s log". Deliberately BELOW
               the boxes: the doses are the action, this is the justification.
               The long stale-data warning paragraph that used to sit here has
               been removed at request -- dailyLogMissingToday still reaches
               the frontend and still drives the source-date wording, it just
               no longer renders a banner. --%>
          <div id="medicineBasis" class="reminder-sub"></div>
          <button type="button" class="btn btn-gold btn-pill" id="medicineDoneBtn">
            <i class="bi bi-check-lg"></i>
            <span>လုပ်ဆောင်ပြီး</span>
          </button>
        </div>

        <!-- Section B: Mortality log (hidden until its button is clicked) -->
        <div class="reminder-card mb-4" id="mortalitySection" style="display:none;">
          <button type="button" class="btn btn-ghost btn-sm reminder-history" id="mortalityHistoryBtn">
            <i class="bi bi-clock-history"></i>
            <span>မှတ်တမ်း</span>
          </button>
          <div class="reminder-title">ကြက်သေဆုံးမှု မှတ်တမ်း</div>
          <div class="reminder-fields">
            <div class="mb-3">
              <label class="form-label">သေဆုံးသည့် ကြက်အရေအတွက်</label>
              <%-- type="text" inputmode="numeric", NOT type="number". A native
                   number input discards non-ASCII digits, so ၂ could not be
                   typed here at all -- and loadMortality() writing an already
                   recorded count back in Myanmar digits blanked the field
                   outright, so a farmer who had logged 2 deaths saw an empty
                   box. inputmode="numeric" keeps the numeric keypad on mobile.

                   min/step are dropped because they do nothing on a text
                   input; saveMortality() enforces the whole-number rule
                   instead, and says so in Burmese.

                   data-my-digits-input shadows .value per instance
                   (myanmar-numeral-display.js): the farmer sees Myanmar
                   digits, JS still reads ASCII. --%>
              <input type="text" inputmode="numeric" data-my-digits-input class="form-control" id="mortalityInput" placeholder="0">
            </div>
            <div class="mb-2">
              <label class="form-label">လက်ကျန် ကြက်အရေအတွက်</label>
              <input type="text" class="form-control" id="remainingInput" readonly disabled>
            </div>
            <%-- Sets expectations at the point of entry: what the farmer types
                 here changes TOMORROW's dose, not today's. Today's was frozen
                 by the 07:00 sweep and is what Section A is showing. --%>
            <div style="font-size:12px;color:var(--muted);margin-top:6px;">
              <i class="bi bi-info-circle"></i>
              ယနေ့ မှတ်တမ်းတင်သော သေဆုံးမှုသည် မနက်ဖြန် ဆေးပမာဏကို ပြောင်းလဲစေပါမည်။
            </div>
          </div>
          <button type="button" class="btn btn-gold btn-pill" id="mortalitySaveBtn">
            <i class="bi bi-save"></i>
            <span>မှတ်တမ်းတင်မည်</span>
          </button>
        </div>

      </div>
    </main>
  </div>
</div>

<!-- Section A history modal -->
<div class="modal fade" id="medicineHistoryModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3">ဆေးတိုက်ချိန် မှတ်တမ်း</h3>
        <div style="overflow-x:auto;">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>ရက်စွဲ</th><th>အခြေအနေ</th></tr></thead>
            <tbody id="medicineHistoryBody"></tbody>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
    </div>
  </div>
</div>

<!-- Section B history modal -->
<div class="modal fade" id="mortalityHistoryModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3">ကြက်သေဆုံးမှု မှတ်တမ်း</h3>
        <div style="overflow-x:auto;">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>ရက်စွဲ</th><th>သေဆုံး</th><th>လက်ကျန်</th></tr></thead>
            <tbody id="mortalityHistoryBody"></tbody>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/farmer/assets/js/medicine-schedule-page.js'/>"></script>
</body>
</html>
