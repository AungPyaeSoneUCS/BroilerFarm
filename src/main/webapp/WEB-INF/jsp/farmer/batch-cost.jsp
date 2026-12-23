<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ကုန်ကျစရိတ် စီမံခန့်ခွဲမှု | Broiler Farming System" />
<c:set var="currentPage" value="inventory" />
<c:set var="topbarTitleMy" value="ကုန်ကျစရိတ် စီမံခန့်ခွဲမှု" />
<c:set var="topbarSubMy" value="*********************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  .cost-section { margin-bottom:20px; }
  .cost-section .card { padding:20px; }
  .section-title { font-size:14px; font-weight:700; margin:0 0 4px; }
  .section-hint { font-size:12px; color:var(--muted,#6b7280); margin:0 0 14px; }

  .expense-table { width:100%; border-collapse:collapse; }
  .expense-table th, .expense-table td { padding:8px 6px; vertical-align:top; }
  .expense-table th { font-size:12px; color:var(--muted,#6b7280); font-weight:600; text-align:left; }
  .expense-table tfoot td { border-top:2px solid var(--border,#e5e7eb); padding-top:12px; font-weight:700; }
  .expense-row-dirty { background:#fffbeb; }

  /* The running total is the one number farmers read off this page, so it
     stays visible while they scroll a long list of rows. */
  .expense-total-bar { position:sticky; bottom:0; background:var(--surface,#fff);
                       border-top:2px solid var(--border,#e5e7eb); padding:12px 6px;
                       display:flex; justify-content:space-between; align-items:center; gap:12px; }
  .expense-total-bar .amount { font-size:20px; font-weight:800; }

  .stat-tile { border:1px solid var(--border,#e5e7eb); border-radius:10px; padding:12px 14px; background:var(--surface-2,#f8f9fa); }
  .stat-tile .k { font-size:11.5px; color:var(--muted,#6b7280); }
  .stat-tile .n { font-size:19px; font-weight:800; line-height:1.25; }

  .summary-card { border:1px solid var(--border,#e5e7eb); border-radius:12px; padding:16px; height:100%; }
  .summary-title { font-size:13px; font-weight:700; color:var(--muted,#6b7280); margin:0 0 10px; }
  .summary-row { display:flex; justify-content:space-between; gap:10px; font-size:13.5px; padding:5px 0; }
  .summary-row.summary-total { border-top:2px solid var(--border,#e5e7eb); margin-top:8px; padding-top:10px; font-weight:800; font-size:15px; }

  .profit-card { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;
                 border-radius:12px; padding:18px 20px; background:#ecfdf5; border:1px solid #a7f3d0; }
  /* အရှုံး -- red, and the sign in the number itself carries the meaning too,
     so the colour is never the only cue. */
  .profit-card.is-loss { background:#fef2f2; border-color:#fecaca; }
  .profit-card .k { font-size:12px; color:var(--muted,#6b7280); }
  .profit-card .profit-amount { font-size:26px; font-weight:800; color:#065f46; }
  .profit-card.is-loss .profit-amount { color:#991b1b; }
  .profit-card .profit-margin { font-size:18px; font-weight:700; }

  /* ---- ၅။ ခန့်မှန်းချက်နှင့် အမှန်တကယ် နှိုင်းယှဉ်ချက် ---- */
  .variance-table th, .variance-table td { white-space:nowrap; }
  .variance-table tfoot td { border-top:2px solid var(--border,#e5e7eb); font-weight:800; }
  /* A row the estimate never budgeted for: greyed label, no percentage to
     show. It still lands in the actual column, which is what keeps the
     headline total honest. */
  .variance-table tr.is-unbudgeted td:first-child { color:var(--muted,#6b7280); }
  .variance-over { color:#991b1b; font-weight:700; }
  .variance-under { color:#065f46; font-weight:700; }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content" id="batchCostContent">

      <div class="mb-3">
        <a class="btn btn-outline" href="<c:url value='/farmer/farm-management?tab=profit'/>">
          <i class="bi bi-arrow-left"></i> ကြက်ခြံစာရင်းသို့
        </a>
      </div>

      <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
        <div>
          <h2 class="h6 mb-0" id="batchCostTitle">-</h2>
          <div style="font-size:12px;color:var(--muted);" id="batchCostSubtitle"></div>
        </div>
      </div>

      <div id="batchCostAlert" class="login-alert" style="display:none;margin-bottom:14px;">
        <i class="bi bi-exclamation-triangle-fill"></i><span></span>
      </div>

      <!-- ၁။ အစာနှင့် ဆေးဝါး ဈေးနှုန်း ပြင်ဆင်ခြင်း -->
      <div class="cost-section" id="priceSection" style="display:none;">
        <div class="card">
          <p class="section-title">၁။ အစာနှင့် ဆေးဝါး ဈေးနှုန်းများ ပြင်ဆင်ရန်</p>
          <p class="section-hint">
            ခန့်မှန်းချက်တွင် သိမ်းဆည်းထားသော ဈေးနှုန်းများဖြစ်ပါသည်။
            အမှန်တကယ် ဝယ်ယူခဲ့သည့် ဈေးနှုန်းအတိုင်း ပြင်ဆင်နိုင်ပါသည်။
          </p>

          <h3 class="h6 mt-3">ကြက်ပေါက်စ</h3>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label" for="chickPriceInput">ကြက်ပေါက်စ ဈေးနှုန်း (တစ်ကောင်)</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="chickPriceInput">
                <span class="input-group-text">ကျပ်</span>
              </div>
              <div class="section-hint mb-0" id="chickPriceEstimateHint"></div>
            </div>
          </div>

          <h3 class="h6 mt-4">အစာ (တစ်အိတ်ဈေး)</h3>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label" for="chickFeedPriceInput">ကြက်ပေါက်စ အစာ</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="chickFeedPriceInput">
                <span class="input-group-text">ကျပ်</span>
              </div>
              <div class="section-hint mb-0" id="chickFeedPriceEstimateHint"></div>
            </div>
            <div class="col-md-4">
              <label class="form-label" for="growerFeedPriceInput">ကြက်လတ် အစာ</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="growerFeedPriceInput">
                <span class="input-group-text">ကျပ်</span>
              </div>
              <div class="section-hint mb-0" id="growerFeedPriceEstimateHint"></div>
            </div>
            <div class="col-md-4">
              <label class="form-label" for="finisherFeedPriceInput">ကြက်ကြီး အစာ</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="finisherFeedPriceInput">
                <span class="input-group-text">ကျပ်</span>
              </div>
              <div class="section-hint mb-0" id="finisherFeedPriceEstimateHint"></div>
            </div>
          </div>

          <h3 class="h6 mt-4">ဆေးဝါး (တစ်ပုလင်းဈေး)</h3>
          <div class="row g-3" id="medicinePriceGrid"></div>

          <!-- ခန့်မှန်းချက် အကျဉ်းချုပ် -- the estimate this batch locked in,
               computed from the same figures the price inputs above start
               from, so a farmer can see what was budgeted while correcting it
               against a real invoice, without leaving this page. -->
          <div class="card mt-4" id="estimatePreviewCard" style="background:var(--surface-2,#f8f9fa);padding:16px;display:none;">
            <p class="section-title mb-2">ခန့်မှန်းချက် (နှိုင်းယှဉ်ရန်)</p>
            <div class="row g-2" style="font-size:13px;">
              <div class="col-6 col-md-3"><span class="text-muted">ကြက်ပေါက်စ ဖိုး</span><br><strong id="estimatePreviewChickCost">-</strong></div>
              <div class="col-6 col-md-3"><span class="text-muted">အစာ</span><br><strong id="estimatePreviewFeedCost">-</strong></div>
              <div class="col-6 col-md-3"><span class="text-muted">ဆေးဝါး</span><br><strong id="estimatePreviewMedicineCost">-</strong></div>
              <div class="col-6 col-md-3"><span class="text-muted">စုစုပေါင်း ခန့်မှန်းစရိတ်</span><br><strong id="estimatePreviewGrandTotal">-</strong></div>
            </div>
          </div>

          <div class="d-flex justify-content-end mt-4">
            <button type="button" class="btn btn-gold" id="savePricesBtn">
              <i class="bi bi-check-lg"></i> <span>ဈေးနှုန်းများ သိမ်းမည်</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ၂။ အထွေထွေ ကုန်ကျစရိတ် -->
      <div class="cost-section">
        <div class="card">
          <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap">
            <div>
              <p class="section-title">၂။ အထွေထွေ ကုန်ကျစရိတ်များ</p>
              <p class="section-hint">
                လျှပ်စစ်မီတာ၊ လုပ်အားခ၊ သယ်ယူပို့ဆောင်ခ စသည့် အခြားကုန်ကျစရိတ်များကို
                အတန်းအလိုက် ထည့်သွင်းနိုင်ပါသည်။
              </p>
            </div>
            <button type="button" class="btn btn-gold btn-sm" id="addExpenseRowBtn">
              <i class="bi bi-plus-lg"></i> <span>အတန်းအသစ် ထည့်မည်</span>
            </button>
          </div>

          <div style="overflow-x:auto;">
            <table class="expense-table">
              <thead>
                <tr>
                  <th style="min-width:180px;">ကုန်ကျစရိတ် အမည်</th>
                  <th style="min-width:140px;">ပမာဏ (ကျပ်)</th>
                  <th style="min-width:220px;">အကြောင်းအရာများ</th>
                  <th style="width:96px;"></th>
                </tr>
              </thead>
              <tbody id="expenseTableBody">
                <tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>

          <div class="expense-total-bar">
            <span style="font-size:13px;color:var(--muted);">စုစုပေါင်း အထွေထွေ ကုန်ကျစရိတ်</span>
            <span class="amount" id="expenseTotal">-</span>
          </div>
        </div>
      </div>

      <!-- ၃။ ဝင်ငွေ (အွန်လိုင်း + ခြံမှတိုက်ရိုက် + ကြက်ချေး) -->
      <div class="cost-section">
        <div class="card">
          <p class="section-title">၃။ ရောင်းရငွေ မှတ်တမ်း</p>
          

          <!-- ကြက်အရေအတွက် တိုးတက်မှု

               Five tiles: ဝယ်ယူ, အွန်လိုင်း ရောင်းပြီး, ခြံမှ တိုက်ရိုက်, ကျန်ရှိ, သေဆုံး.

               The first tile used to read "စုစုပေါင်း ကြက်ကောင်ရေ", which is
               exactly what made it look like the current flock: it is the
               PURCHASED count and always has been, and it has to stay on
               screen because ကြက်ပေါက်စ cost is priced against it.

               The "သေဆုံး" tile was previously removed by request (see git
               history), then added back by request so this row adds up on
               screen again: ဝယ်ယူ = အွန်လိုင်း + ခြံမှ + ကျန်ရှိ + သေဆုံး.
               ကျန်ရှိ stays mortality-adjusted server-side (liveCount - sold,
               NOT ဝယ်ယူ - sold) -- do not "fix" that by reverting ကျန်ရှိ to
               count down from ဝယ်ယူ, that is the original bug and it also
               stops soldOut/complete from ever flipping on a batch that lost
               a bird. mortalityCount is read straight from the API response
               (BatchProfitAnalysisResponse.mortalityCount). -->
          <div class="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3 mb-3" id="saleProgressRow">
            <div class="col">
              <div class="stat-tile"><div class="k">ဝယ်ယူခဲ့သည့် ကြက်ကောင်ရေ</div><div class="n" id="statInitialCount">-</div></div>
            </div>
            <div class="col">
              <div class="stat-tile"><div class="k">အွန်လိုင်း ရောင်းပြီး</div><div class="n" id="statOnlineCount">-</div></div>
            </div>
            <div class="col">
              <div class="stat-tile"><div class="k">ခြံမှ တိုက်ရိုက်</div><div class="n" id="statOfflineCount">-</div></div>
            </div>
            <div class="col">
              <div class="stat-tile"><div class="k">ကျန်ရှိ (ရောင်းရန်)</div><div class="n" id="statRemainingCount">-</div></div>
            </div>
            <div class="col">
              <div class="stat-tile"><div class="k">ကြက်သေဆုံးကောင်ရေ</div><div class="n" id="statMortalityCount" style="color:#991b1b;">-</div></div>
            </div>
          </div>

          <h3 class="h6 mt-4">အွန်လိုင်း ရောင်းချမှုများ</h3>
          <div style="overflow-x:auto;">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>ရက်စွဲ</th>
                  <th>ဝယ်ယူသူ</th>
                  <th class="text-end">အကောင်ရေ</th>
                  <th class="text-end">ပျမ်းမျှပိဿာ</th>
                  <th class="text-end">ဈေးနှုန်း</th>
                  <th class="text-end">စုစုပေါင်း</th>
                </tr>
              </thead>
              <tbody id="onlineSaleBody">
                <tr><td colspan="6" class="text-center" style="padding:20px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>

          <hr class="my-4">

          <h3 class="h6 mt-4">ခြံမှ တိုက်ရိုက် ရောင်းချမှုများ</h3>
          <div style="overflow-x:auto;">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>ရက်စွဲ</th>
                  <th>ဝယ်ယူသူ</th>
                  <th class="text-end">အကောင်ရေ</th>
                  <th class="text-end">ပျမ်းမျှပိဿာ</th>
                  <th class="text-end">ဈေးနှုန်း</th>
                  <th class="text-end">စုစုပေါင်း</th>
                  <th>မှတ်ချက်</th>
                  <th style="width:52px;"></th>
                </tr>
              </thead>
              <tbody id="offlineSaleBody">
                <tr><td colspan="8" class="text-center" style="padding:20px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
          <div class="d-flex justify-content-end mt-3">
            <button type="button" class="btn btn-gold btn-sm" id="addOfflineSaleBtn">
              <i class="bi bi-plus-lg"></i> <span>ရောင်းချမှု ထည့်မည်</span>
            </button>
          </div>

          <hr class="my-4">

          <h3 class="h6">ကြက်ချေး ရောင်းရငွေ <span class="text-muted" style="font-size:12px;">(ရွေးချယ်ခွင့်)</span></h3>
          <p class="section-hint">
            မရောင်းရသေးပါက ဗလာထားနိုင်ပါသည်။ ထည့်မထားပါက အမြတ်တွက်ချက်ရာတွင် ၀ အဖြစ် သတ်မှတ်ပါမည်။
          </p>
          <div class="row g-3 align-items-end">
            <div class="col-md-3">
              <label class="form-label" for="manureBagCountInput">ကြက်ချေးအိတ် အရေအတွက်</label>
              <input type="text" inputmode="numeric" data-my-digits-input class="form-control" id="manureBagCountInput" placeholder="ဗလာထားနိုင်သည်">
            </div>
            <div class="col-md-3">
              <label class="form-label" for="manurePricePerBagInput">တစ်အိတ်ဈေး</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="manurePricePerBagInput" placeholder="ဗလာထားနိုင်သည်">
                <span class="input-group-text">ကျပ်</span>
              </div>
            </div>
            <div class="col-md-3">
              <label class="form-label" for="manureTotalPreview">စုစုပေါင်းငွေပမာဏ</label>
              <div class="input-group">
                <input type="text" class="form-control" id="manureTotalPreview" value="-" readonly disabled>
                <span class="input-group-text">ကျပ်</span>
              </div>
            </div>
            <div class="col-md-3">
              <button type="button" class="btn btn-gold w-100" id="saveManureBtn">
                <i class="bi bi-check-lg"></i> <span>သိမ်းမည်</span>
              </button>
            </div>
          </div>
          <div class="mt-2" style="font-size:13px;">
            ကြက်ချေး ရောင်းရငွေ: <strong id="manureRevenueLine">-</strong>
          </div>
        </div>
      </div>

      <!-- စာရင်းချုပ်ရန် -- reveals section ၄/၅ permanently and locks every
           input above into read-only once clicked (see batch-cost-page.js:
           finalizeCost/applyFinalizedState). Hidden once already finalized. -->
      <div class="cost-section">
        <div class="card d-flex flex-row justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <p class="section-title mb-1">စာရင်းချုပ်ရန်</p>
            <p class="section-hint mb-0">
              ဈေးနှုန်း၊ ကုန်ကျစရိတ်နှင့် ရောင်းရငွေများ ပြင်ဆင်ပြီးပါက စာရင်းချုပ်နိုင်ပါသည်။
              စာရင်းချုပ်ပြီးလျှင် အမြတ်နှင့် နှိုင်းယှဉ်ချက်ကို မြင်ရမည်ဖြစ်ပြီး၊ အထက်ပါ
              အချက်အလက်များကို နောက်ထပ် ပြင်ဆင်၍ မရတော့ပါ။
            </p>
          </div>
          <button type="button" class="btn btn-gold" id="finalizeCostBtn">
            <i class="bi bi-lock-fill"></i> <span>စာရင်းချုပ်ရန်</span>
          </button>
          <div id="finalizedNotice" class="login-alert" style="display:none;margin:0;">
            <i class="bi bi-check-circle-fill"></i><span>ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးဖြစ်ပါသည်။</span>
          </div>
        </div>
      </div>

      <!-- ၄။ အမြတ် အနှစ်ချုပ် -->
      <div class="cost-section" id="profitSection" style="display:none;">
        <div class="card">
          <p class="section-title">၄။ ကုန်ကျစရိတ်၊ ဝင်ငွေနှင့် အမြတ်</p>

          <div id="profitPendingNotes" class="login-alert" style="display:none;margin-bottom:14px;">
            <i class="bi bi-info-circle-fill"></i><span></span>
          </div>

          <%-- Shown instead of the figures when the batch has not started yet
               (409 from /profit-analysis). The whole grid below is hidden in
               that case rather than left as a column of dashes, which would
               read as "nothing spent yet" instead of "not applicable yet". --%>
          <div id="profitLockedNotice" class="empty-state" style="display:none;">
            <i class="bi bi-lock-fill"></i>
            <p class="mb-0"><span></span></p>
          </div>

          <div class="row g-3" id="profitBody">
            <div class="col-12 col-lg-6">
              <div class="summary-card">
                <h4 class="summary-title">ကုန်ကျစရိတ်</h4>
                <div class="summary-row"><span>ကြက်ပေါက်စ ဖိုး</span><span id="sumChickCost">-</span></div>
                <div class="summary-row"><span>အစာ</span><span id="sumFeedCost">-</span></div>
                <div class="summary-row"><span>ဆေးဝါး (ခန့်မှန်း)</span><span id="sumMedicineCost">-</span></div>
                <div class="summary-row"><span>အထွေထွေ ကုန်ကျစရိတ်</span><span id="sumGeneralExpense">-</span></div>
                <div class="summary-row summary-total"><span>စုစုပေါင်း ကုန်ကျစရိတ်</span><span id="sumTotalCost">-</span></div>
              </div>
            </div>

            <div class="col-12 col-lg-6">
              <div class="summary-card">
                <h4 class="summary-title">ဝင်ငွေ</h4>
                <div class="summary-row"><span>အွန်လိုင်း ရောင်းရငွေ</span><span id="sumOnlineRevenue">-</span></div>
                <div class="summary-row"><span>ခြံမှ တိုက်ရိုက် ရောင်းရငွေ</span><span id="sumOfflineRevenue">-</span></div>
                <div class="summary-row"><span>ကြက်ချေး ရောင်းရငွေ</span><span id="sumManureRevenue">-</span></div>
                <div class="summary-row summary-total"><span>စုစုပေါင်း ဝင်ငွေ</span><span id="sumTotalRevenue">-</span></div>
              </div>
            </div>

            <div class="col-12">
              <div class="profit-card" id="profitCard">
                <div>
                  <div class="k">အမြတ် (ဝင်ငွေ − ကုန်ကျစရိတ်)</div>
                  <div class="profit-amount" id="netProfitAmount">-</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ၅။ ခန့်မှန်းချက်နှင့် အမှန်တကယ် နှိုင်းယှဉ်ချက် -->
      <div class="cost-section" id="varianceSection" style="display:none;">
        <div class="card">
          <p class="section-title">၅။ ခန့်မှန်းချက်နှင့် အမှန်တကယ် ကုန်ကျစရိတ် နှိုင်းယှဉ်ချက်</p>

          <div id="varianceEmpty" style="display:none;font-size:13px;color:var(--muted);padding:16px 0;">
            ဤကြက်ခြံအတွက် သိမ်းဆည်းထားသော ခန့်မှန်းချက် မရှိသေးပါ။
            နှိုင်းယှဉ်ရန် ကုန်ကျစရိတ် ခန့်မှန်းစာမျက်နှာတွင် အရင် တွက်ချက်ပါ။
          </div>

          <div id="varianceTableWrap" style="display:none;overflow-x:auto;">
            <table class="table table-sm align-middle mb-0 variance-table">
              <thead>
                <tr>
                  <th style="min-width:180px;">အမျိုးအစား</th>
                  <th class="text-end">ခန့်မှန်းချက် (ကျပ်)</th>
                  <th class="text-end">အမှန်တကယ် (ကျပ်)</th>
                  <th class="text-end">ကွာခြားချက် (ကျပ်)</th>
                </tr>
              </thead>
              <tbody id="varianceBody"></tbody>
              <tfoot>
                <tr>
                  <td>စုစုပေါင်း</td>
                  <td class="text-end" id="varianceTotalEstimated">-</td>
                  <td class="text-end" id="varianceTotalActual">-</td>
                  <td class="text-end" id="varianceTotalDiff">-</td>
                </tr>
              </tfoot>
            </table>
          </div>

          
        </div>
      </div>

    </main>
  </div>
</div>

<!-- ခြံမှ တိုက်ရိုက် ရောင်းချမှု ထည့်ရန် -->
<div class="modal fade" id="offlineSaleModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3">ခြံမှ တိုက်ရိုက် ရောင်းချမှု</h3>
        <form id="offlineSaleForm">
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label" for="saleBuyerNameInput">ဝယ်ယူသူ အမည်</label>
              <input type="text" class="form-control" id="saleBuyerNameInput">
            </div>
            <div class="col-md-5">
              <label class="form-label" for="saleBuyerPhoneInput">ဖုန်းနံပါတ်</label>
              <%-- data-my-digits-input so the buyer's number matches every other digit on
                   the page; .value stays ASCII for PhoneValidation.check() in
                   batch-cost-page.js, which also rewrites the box to canonical form. --%>
              <input type="tel" inputmode="numeric" data-my-digits-input
                     class="form-control" id="saleBuyerPhoneInput">
            </div>
            <div class="col-md-6">
              <label class="form-label" for="saleQuantityInput">အကောင်ရေ <span class="text-danger">*</span></label>
              <input type="text" inputmode="numeric" data-my-digits-input class="form-control" id="saleQuantityInput">
              <small class="text-muted" id="saleRemainingHint"></small>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="saleDateInput">ရောင်းချသည့်ရက်</label>
              <input type="date" class="form-control" id="saleDateInput">
            </div>
            <div class="col-7">
              <label class="form-label" for="saleWeightInput">ပျမ်းမျှပိဿာ</label>
              <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="saleWeightInput">
            </div>
            <div class="col-5">
              <label class="form-label" for="saleWeightUnitInput">ယူနစ်</label>
              <select class="form-control" id="saleWeightUnitInput">
                <option value="VISS">ပိဿာ</option>
                <option value="KG">ကီလို</option>
              </select>
            </div>
            <div class="col-7">
              <label class="form-label" for="salePriceInput">ဈေးနှုန်း <span class="text-danger">*</span></label>
              <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="salePriceInput">
            </div>
            <div class="col-5">
              <label class="form-label" for="salePriceUnitInput">ယူနစ်</label>
              <select class="form-control" id="salePriceUnitInput">
                <option value="PER_VISS">တစ်ပိဿာ</option>
                <option value="PER_BIRD">တစ်ကောင်</option>
              </select>
            </div>
            <div class="col-12">
              <label class="form-label" for="saleTotalInput">စုစုပေါင်း (ဗလာထားလျှင် အလိုအလျောက် တွက်ပါမည်)</label>
              <div class="input-group">
                <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="saleTotalInput">
                <span class="input-group-text">ကျပ်</span>
              </div>
              <small class="text-muted">တွက်ချက်မှု: <span id="saleComputedTotal">-</span></small>
            </div>
            <div class="col-12">
              <label class="form-label" for="saleNoteInput">မှတ်ချက်</label>
              <input type="text" class="form-control" id="saleNoteInput">
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" class="btn btn-gold" id="saveOfflineSaleBtn">
          <i class="bi bi-check-lg"></i> <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/shared/assets/js/burmese-numerals.js'/>"></script>
<%-- ?v= is a cache buster, and it is here because its absence already cost us a
     debugging session: the mortality tiles rendered "-" on a correctly-patched
     backend purely because the browser (and the stale copy under
     target/classes/static) kept serving the previous batch-cost-page.js, which
     had no setter for them. BUMP THIS whenever batch-cost-page.js changes. --%>
<script src="<c:url value='/farmer/assets/js/batch-cost-page.js'><c:param name='v' value='20260913b'/></c:url>"></script>
</body>
</html>
