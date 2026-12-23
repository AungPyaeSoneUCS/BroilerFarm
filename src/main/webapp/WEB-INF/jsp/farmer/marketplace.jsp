<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="စျေးကွက် | Broiler Farming System" />
<c:set var="currentPage" value="marketplace" />
<c:set var="topbarTitleMy" value="စျေးကွက်" />
<c:set var="topbarSubMy" value="****************" />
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
        <div class="filter-tabs" id="marketplaceTabs">
          <button type="button" data-tab="sale" class="active">
            <i class="bi bi-tag-fill"></i>
            <span>အရောင်းပိုစ့်များ</span>
          </button>
          <button type="button" data-tab="buy">
            <i class="bi bi-boxes"></i>
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      <div class="marketplace-pane" data-pane="sale">
        <%-- Creating a new sales post now happens only from Profile > ပို့စ်များ
             (see farmer/fragments/posts-section.jspf) -- this page is a
             browse-only feed. --%>
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select class="form-control" id="salesLocationFilter" style="max-width:260px;">
            <option value="">တိုင်းဒေသကြီး/ပြည်နယ် အားလုံး</option>
          </select>
        </div>
        <div class="row g-3" id="salesPostsGrid">
          <div class="col-12 card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </div>

      <div class="marketplace-pane" data-pane="buy" style="display:none;">
        
        <div class="row g-3" id="buyRequestsGrid">
          <div class="col-12 card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>

<!-- Post detail modal -->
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
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
    </div>
  </div>
</div>

<!-- Make Offer modal (farmer -> a buyer's demand post) -->
<div class="modal fade" id="offerModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-1 modal-title">ကမ်းလှမ်းချက် ပေးပို့ရန်</h3>
        <p class="text-muted mb-3" id="offerTargetTitle" style="font-size:13px;"></p>
        <form id="offerForm">
          <input type="hidden" id="offerBuyRequestId">

          <!-- ပရိုဖိုင်မှ အလိုအလျောက် ထုတ်ယူဖော်ပြထားပါသည် (ပြင်ဆင်၍မရပါ)။ -->
          <div class="mb-3">
            <label class="form-label" for="offerLocationInput">တည်နေရာ</label>
            <input type="text" class="form-control" id="offerLocationInput" readonly>
          </div>
          <div class="mb-3">
            <label class="form-label" for="offerPhoneInput">ဆက်သွယ်ရန် ဖုန်းနံပါတ်</label>
            <input type="tel" data-my-digits-input class="form-control" id="offerPhoneInput" readonly>
          </div>
          <div class="mb-3">
            <label class="form-label">ငွေလွှဲနည်းလမ်းများ</label>
            <div id="offerPaymentMethods" class="form-control"
                 style="min-height:44px;height:auto;background:var(--surface-2,#f8f9fa);"></div>
          </div>

          <hr>

          <%-- ကြက်ခြံ is mandatory: the offer's quantity is validated against
               this farm's remaining stock, its name is carried onto the buyer's
               order, and accepting that order is what commits the birds.
               #offerBatchStockHint is filled in by marketplace-page.js with the
               selected farm's remaining count. --%>
          <div class="mb-3">
            <label class="form-label" for="offerBatchInput">
              ကြက်ခြံ <span class="text-danger">*</span>
            </label>
            <select class="form-control" id="offerBatchInput">
              <option value="">ကြက်ခြံ ရွေးပါ</option>
            </select>
            <small id="offerBatchStockHint" class="text-muted"></small>
          </div>
          <div class="mb-3">
            <label class="form-label" for="offerFarmAddressInput">
              ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ <span class="text-danger">*</span>
            </label>
            <input type="text" class="form-control" id="offerFarmAddressInput">
          </div>
          <%-- ယူနစ်ရွေးချယ်မှုကို ဖယ်ရှားထားပါသည် -- ပျမ်းမျှအလေးချိန်ကို
               ပိဿာဖြင့်သာ လက်ခံပါသည် (server သည်လည်း VISS အဖြစ်သာ
               သိမ်းဆည်းသည်)။ --%>
          <div class="mb-3">
            <label class="form-label" for="offerWeightInput">
              ပျမ်းမျှပိဿာ <span class="text-danger">*</span>
            </label>
            <div class="input-group">
              <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="offerWeightInput" placeholder="ဥပမာ - ၂">
              <span class="input-group-text">ပိဿာ</span>
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="offerPriceInput">
              တစ်ပိဿာဈေး <span class="text-danger">*</span>
            </label>
            <div class="input-group">
              <input type="text" inputmode="decimal" data-my-digits-input class="form-control" id="offerPriceInput">
              <span class="input-group-text">ကျပ်</span>
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="offerQuantityInput">
              ကမ်းလှမ်းအရေအတွက် (ကောင်) <span class="text-danger">*</span>
            </label>
            <%-- Wholesale/bulk platform: BuyRequestOfferServiceImpl.MIN_ORDER_QUANTITY
                 is the authoritative floor -- offeredQuantity is fixed at offer
                 time and the buyer can never edit it at checkout, so this has to
                 be caught here rather than left to the checkout form. --%>
            <input type="text" inputmode="numeric" data-my-digits-input class="form-control" id="offerQuantityInput">
            <small class="text-muted">အနည်းဆုံး ၁၀၀ ကောင်မှ စတင် ကမ်းလှမ်းနိုင်ပါသည်။</small>
            <%-- Filled in by marketplace-page.js's refreshOfferRemainingCapacityHint()
                 with this buy post's remaining (unfulfilled) capacity -- distinct
                 from #offerBatchStockHint above, which is about the SELLING farm's
                 stock. Partial fulfillment means a post can already have some of
                 its target covered by other farmers' confirmed orders, so the
                 remaining amount can be less than the post's original quantity. --%>
            <small id="offerRemainingCapacityHint" class="text-muted d-block mt-1"></small>
          </div>

          <!-- ဝယ်သူမြင်ရမည့် စုစုပေါင်းကို ကမ်းလှမ်းမပို့မီ ကြိုတင်ပြသခြင်း -->
          <div class="mb-3 p-3" style="background:var(--surface-2,#f8f9fa);border-radius:8px;">
            <div style="font-size:12px;color:var(--muted);">ဝယ်သူ ပေးချေရမည့် စုစုပေါင်း</div>
            <div style="font-size:18px;font-weight:700;" id="offerTotalLine">-</div>
          </div>

          <div class="mb-3">
            <label class="form-label" for="offerMessageInput">အကြောင်းအရာ</label>
            <textarea class="form-control" id="offerMessageInput" rows="3" ></textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" class="btn btn-gold" id="saveOfferBtn"><i class="bi bi-send"></i> <span>ပေးပို့မည်</span></button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/shared/assets/js/myanmar-locations.js'/>"></script>
<script src="<c:url value='/shared/assets/js/burmese-numerals.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/marketplace-page.js'/>"></script>
</body>
</html>