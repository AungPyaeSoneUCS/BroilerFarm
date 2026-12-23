<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Marketplace | Broiler Farming System" />
<c:set var="currentPage" value="marketplace" />
<c:set var="topbarTitleMy" value="စျေးကွက်" />
<c:set var="topbarSubMy" value="****************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
</head>
<body class="guest-ui">
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      
      <!-- Tab nav -- the app's own pill-style .filter-tabs (matches farmer/
           admin marketplace pages), not Bootstrap's default .nav-tabs. -->
      <div class="toolbar">
        <div class="filter-tabs" id="marketplaceTabs">
          <button type="button" data-tab="sale" class="active">
            <i class="bi bi-tag-fill"></i>
            <span>ရောင်းရန်ပို့စ်များ</span>
          </button>
          <button type="button" data-tab="buy">
            <i class="bi bi-boxes"></i>
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      <!-- Sales posts pane -->
      <div class="marketplace-pane" data-pane="sale">
        <div class="mb-3">
          <select class="form-control" id="salesLocationFilter" style="max-width:260px;">
            <option value="">တိုင်းဒေသကြီး/ပြည်နယ် အားလုံး</option>
          </select>
        </div>
        <div class="row g-3" id="salesPostsGrid"
               data-page-size="4"
               data-pager="#salesPostsPagination">
          <div class="col-12 card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>

      <%-- salesPostsGrid: 4 cards per page. OUTSIDE the grid on purpose --
           the grid's innerHTML is replaced on every render, so a pager
           placed inside it would be destroyed on first paint. --%>
      <div id="salesPostsPagination"></div>
      </div>

      <%-- Buy requests pane -- browse-only: every public buy-post from every
           buyer. Posting a new one, and managing the ones this buyer already
           posted (including the offers/bids received on them), now happens
           only from Order History > "ပိုစ့်များ" (see
           guest/fragments/buy-posts-section.jspf) -- same split as the Sales
           pane above (browse here, manage on Order History). --%>
      <div class="marketplace-pane" data-pane="buy" style="display:none;">
        <div class="row g-3" id="buyRequestsGrid"
               data-page-size="4"
               data-pager="#buyRequestsPagination">
          <div class="col-12 card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>

      <%-- buyRequestsGrid: 4 cards per page. OUTSIDE the grid on purpose --
           the grid's innerHTML is replaced on every render, so a pager
           placed inside it would be destroyed on first paint. --%>
      <div id="buyRequestsPagination"></div>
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
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
        <!-- Only shown for sell posts; marketplace-page.js toggles it. -->
        <button type="button" class="btn btn-primary" id="postDetailOrderBtn" style="display:none;">
          <i class="bi bi-bag-check"></i>
          <span>အော်ဒါတင်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Place-order modal (buyer -> a seller's sell post) -->
<div class="modal fade" id="orderModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-1 modal-title">အော်ဒါတင်ရန်</h3>
        <p class="text-muted mb-3" id="orderTargetTitle" style="font-size:13px;"></p>
        <form id="orderForm">
          <input type="hidden" id="orderSalesPostId">

          <div class="mb-3">
            <label class="form-label" for="orderQuantityInput">အရေအတွက် (ကောင်)</label>
            <%-- Wholesale/bulk platform: MarketplaceOrderServiceImpl.MIN_ORDER_QUANTITY
                 is the authoritative floor; this is just the visible hint. --%>
            <input type="text" inputmode="numeric" data-my-digits-input class="form-control" id="orderQuantityInput" placeholder="ဥပမာ - ၁၀၀">
            <small class="text-muted">အနည်းဆုံး ၁၀၀ ကောင်မှ စတင် မှာယူနိုင်ပါသည်။</small>
            <small class="text-muted d-block" id="orderStockHint"></small>
          </div>

          <!-- Live total, recomputed exactly the way the server does
               (MarketplaceOrderServiceImpl.computeTotal) so the buyer knows
               what to transfer before they transfer it. Also what
               marketplace-page.js's applyOrderTotalGate() watches to flip
               the notice below on/off and resize the slip table. -->
          <div class="mb-3 p-3" style="background:var(--surface-2,#f8f9fa);border-radius:8px;">
            <div style="font-size:13px;color:var(--muted);" id="orderPriceLine">-</div>
            <div style="font-size:18px;font-weight:700;" id="orderTotalLine">-</div>
          </div>

          <%-- Shown INSTEAD of #orderCheckoutFields once the live total
               exceeds MarketplaceOrderServiceImpl.MAX_ORDER_TOTAL
               (marketplace-page.js's MAX_ORDER_TOTAL mirrors it) --
               ၅၀ သိန်း = 5,000,000 ကျပ်. --%>
          <div id="orderMaxAmountNotice" class="mb-3 p-3" style="display:none;background:#fee2e2;border:1px solid #f5a3a3;border-radius:8px;">
            <div style="font-weight:600;">
              <i class="bi bi-exclamation-triangle-fill"></i>
              အော်ဒါ တစ်ခုလျှင် အများဆုံး ၅၀ သိန်း (၅,၀၀၀,၀၀၀ ကျပ်) သာ ခွင့်ပြုပါသည်။ ကျေးဇူးပြု၍ အရေအတွက် လျှော့ချပါ။
            </div>
          </div>

          <div id="orderCheckoutFields">
            <div class="mb-3">
              <label class="form-label" for="orderPaymentMethodSelect">ငွေလွှဲရမည့် နည်းလမ်း</label>
              <select class="form-select" id="orderPaymentMethodSelect">
                <option value="">ရွေးချယ်ပါ</option>
              </select>
              <!-- Filled in by marketplace-page.js with the selected method's
                   transfer number, so the buyer never has to reopen the post to
                   find where to send the money. -->
              <div id="orderPaymentDetail" class="mt-2 p-2" style="display:none;background:#fff8e1;border:1px dashed var(--gold-500,#f59e0b);border-radius:8px;">
                <div style="font-size:12px;color:var(--muted);">လွှဲရမည့် ဖုန်းနံပါတ်/အကောင့်နံပါတ်</div>
                <div class="d-flex align-items-center gap-2">
                  <strong id="orderPaymentNumber" style="font-size:16px;letter-spacing:.5px;"></strong>
                  <button type="button" class="btn btn-sm btn-ghost py-0 px-2" id="orderPaymentCopyBtn" title="ကူးယူရန်">
                    <i class="bi bi-clipboard"></i>
                  </button>
                </div>
                <div id="orderPaymentAccountName" style="font-size:12px;color:var(--muted);"></div>
              </div>
            </div>

            <%-- KPay caps a single transfer at 10 lakh MMK, so an order above
                 that has to be paid (and submitted) in several transfers.
                 marketplace-page.js's renderSlipRows() builds exactly the
                 number of rows MarketplaceOrderServiceImpl.PER_TRANSFER_LIMIT
                 requires for the live total -- entirely client-built, no
                 static rows here. --%>
            <div class="mb-3">
              <label class="form-label mb-0">ငွေလွှဲ ပြေစာများ (Payment Slips)</label>
              <small class="text-muted d-block mb-2" id="orderSlipCountHint"></small>
              <div style="overflow-x:auto;">
                <table class="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th style="width:32px;">#</th>
                      <th style="min-width:140px;">ပမာဏ (ကျပ်)</th>
                      <th style="min-width:190px;">ငွေလွှဲနံပါတ် (နောက်ဆုံး ဂဏန်း ၆ လုံး)</th>
                      <th style="min-width:160px;">ပြေစာပုံ</th>
                    </tr>
                  </thead>
                  <tbody id="orderSlipRows"></tbody>
                </table>
              </div>
            </div>

            <hr>
            <p class="text-muted mb-2" style="font-size:12px;">
              ဆက်သွယ်ရန် အချက်အလက် (ပရိုဖိုင်မှ အလိုအလျောက် ဖြည့်ထားပါသည်)
            </p>
            <div class="mb-3">
              <label class="form-label" for="orderBuyerNameInput">အမည်</label>
              <input type="text" class="form-control" id="orderBuyerNameInput">
            </div>
            <div class="mb-3">
              <label class="form-label" for="orderBuyerPhoneInput">ဖုန်းနံပါတ်</label>
              <%-- data-my-digits-input: shown as ၀၉..., read back as ASCII by
                   PhoneValidation.check() and the order payload. --%>
              <input type="tel" inputmode="numeric" data-my-digits-input
                     class="form-control" id="orderBuyerPhoneInput">
            </div>
            <div class="mb-3">
              <label class="form-label" for="orderBuyerLocationInput">တည်နေရာ</label>
              <input type="text" class="form-control" id="orderBuyerLocationInput">
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" class="btn btn-primary" id="saveOrderBtn">
          <i class="bi bi-send"></i> <span>အော်ဒါတင်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/shared/assets/js/myanmar-locations.js'/>"></script>
<script src="<c:url value='/shared/assets/js/burmese-numerals.js'/>"></script>
<script src="<c:url value='/guest/assets/js/marketplace-page.js'/>"></script>
</body>
</html>