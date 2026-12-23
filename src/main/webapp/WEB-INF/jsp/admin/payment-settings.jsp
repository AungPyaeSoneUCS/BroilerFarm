<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ငွေပေးချေမှု စည်းမျဉ်းများ | Broiler Admin" />
<c:set var="currentPage" value="payments" />
<c:set var="topbarTitleMy" value="ငွေပေးချေမှု စည်းမျဉ်းများ" />
<c:set var="topbarSubMy" value="************************************" />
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
      <a href="<c:url value='/admin/payments'/>" class="btn btn-outline mb-3">
        <i class="bi bi-arrow-left"></i>
        <span class="i18n" data-my="ငွေပေးချေမှုများသို့ ပြန်သွားရန်">ငွေပေးချေမှုများသို့ ပြန်သွားရန်</span>
      </a>

      <!-- ============ Premium Fee Tiers ============ -->
      <div class="card p-4 mb-4">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h3 class="h5 mb-0 i18n" data-my="Premium အခကြေးငွေ (ကြက်အရေအတွက်အလိုက်)">Premium အခကြေးငွေ (ကြက်အရေအတွက်အလိုက်)</h3>
          <button class="btn btn-gold btn-sm" id="addTierBtn">
            <i class="bi bi-plus-lg"></i>
            <span class="i18n" data-my="အပိုင်းအခြားထည့်ရန်">အပိုင်းအခြားထည့်ရန်</span>
          </button>
        </div>

        <div class="card" style="padding:6px 4px;overflow-x:auto;margin-bottom:16px;">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th class="i18n" data-my="အနည်းဆုံးကြက်အရေအတွက်">အနည်းဆုံးကြက်အရေအတွက်</th>
                <th class="i18n" data-my="အများဆုံးကြက်အရေအတွက်">အများဆုံးကြက်အရေအတွက်</th>
                <th class="i18n" data-my="အခကြေးငွေ">အခကြေးငွေ</th>
                <th class="text-end i18n" data-my="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="feeTiersTableBody">
              <tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>

        <details>
          <summary style="cursor:pointer;font-size:12.5px;font-weight:600;color:var(--gold-700);">
            <span class="i18n" data-my="အစုလိုက် ကူးထည့်ရန် (လက်ရှိဇယားကို အစားထိုးမည်)">အစုလိုက် ကူးထည့်ရန် (လက်ရှိဇယားကို အစားထိုးမည်)</span>
          </summary>
          <div class="mt-2">
            <p class="mb-2" style="font-size:12.5px;color:var(--muted);">
              တစ်ကြောင်းလျှင် အပိုင်းအခြားတစ်ခု - ပုံစံမှာ အနည်းဆုံးအရေအတွက်-အများဆုံးအရေအတွက်=အခကြေးငွေ ဖြစ်ပါသည်
            </p>
            <textarea class="form-control" id="feeTiersBulkInput" rows="5"
                      placeholder="၀-၅၀၀=၁၅၀၀၀&#10;၅၀၁-၁၀၀၀=၂၅၀၀၀&#10;၁၀၀၁-၅၀၀၀=၄၀၀၀၀"></textarea>
            <button class="btn btn-outline mt-2" id="importTiersBtn">
              <i class="bi bi-upload"></i>
              <span class="i18n" data-my="အစားထိုးသွင်းမည်">အစားထိုးသွင်းမည်</span>
            </button>
          </div>
        </details>
      </div>

      <!-- ============ Payment Channels ============ -->
      <div class="card p-4">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <div>
            <h3 class="h5 mb-1 i18n" data-my="ငွေပေးချေမှုနည်းလမ်းများ">ငွေပေးချေမှုနည်းလမ်းများ</h3>

          </div>
          <button class="btn btn-gold btn-sm" id="addChannelBtn">
            <i class="bi bi-plus-lg"></i>
            <span class="i18n" data-my="နည်းလမ်းအသစ်ထည့်ရန်">နည်းလမ်းအသစ်ထည့်ရန်</span>
          </button>
        </div>

        <div class="card" style="padding:6px 4px;overflow-x:auto;">
          <table class="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th class="i18n" data-my="နည်းလမ်းအမည်">ငွေပေးချေမှုနည်းလမ်း</th>
                <th class="i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</th>
                <th class="i18n" data-my="အသုံးပြုနေသည်">အသုံးပြုနေသည်</th>
                <th class="text-end i18n" data-my="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="channelsTableBody">
              <tr><td colspan="4" class="text-center" style="padding:24px;color:var(--muted);">တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</div>

<!-- Add/Edit fee tier modal -->
<div class="modal fade" id="tierModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="tierModalTitle">အပိုင်းအခြားထည့်ရန်</h3>
        <form id="tierForm">
          <input type="hidden" id="tierIdInput">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label i18n" data-my="အနည်းဆုံး">အနည်းဆုံး</label>
              <input type="text" inputmode="numeric" data-my-digits-input
                     class="form-control myanmar-num-input" id="tierMinInput" required>
            </div>
            <div class="col-md-6">
              <label class="form-label i18n" data-my="အများဆုံး">အများဆုံး</label>
              <input type="text" inputmode="numeric" data-my-digits-input
                     class="form-control myanmar-num-input" id="tierMaxInput" required>
            </div>
            <div class="col-md-12">
              <label class="form-label i18n" data-my="အခကြေးငွေ">အခကြေးငွေ</label>
              <input type="text" inputmode="decimal" data-my-digits-input
                     class="form-control myanmar-num-input" id="tierFeeInput" required>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveTierBtn">
          <i class="bi bi-check-lg"></i>
          <span class="i18n" data-my="သိမ်းမည်">သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Delete tier confirmation -->
<div class="modal fade" id="deleteTierModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title i18n" data-my="ဤအပိုင်းအခြားကို ဖျက်မှာ သေချာပါသလား?">ဤအပိုင်းအခြားကို ဖျက်မှာ သေချာပါသလား?</h3>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="မဖျက်ပါ">မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteTier">
          <i class="bi bi-trash-fill"></i>
          <span class="i18n" data-my="ဖျက်မည်">ဖျက်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Add/Edit payment channel modal -->
<div class="modal fade" id="channelModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="channelModalTitle">နည်းလမ်းအသစ်ထည့်ရန်</h3>
        <form id="channelForm">
          <input type="hidden" id="channelIdInput">
          <div class="row g-3">
            <div class="col-md-12">
              <label class="form-label i18n" data-my="နည်းလမ်းအမည်">နည်းလမ်းအမည်</label>
              <input type="text" class="form-control" id="channelMethodNameInput" placeholder="WaveMoney" required>
            </div>
            <div class="col-md-12">
              <label class="form-label i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</label>
              <%-- data-my-digits-input, NOT data-no-my-digits: the admin should still
                   SEE ၀၉... here. The per-instance getter keeps el.value as ASCII,
                   which is what payment-settings-page.js sends to the backend and
                   what a wallet app needs when a farmer copies it later. --%>
              <input type="text" inputmode="numeric" data-my-digits-input
                     class="form-control myanmar-num-input" id="channelPhoneNumberInput"
                     placeholder="09xxxxxxxxx" required>
            </div>
            <%-- No displayOrder field here -- the admin no longer sets it
                 through this modal (see payment-settings-page.js: an
                 existing channel keeps whatever order it already had, a new
                 one is created at 0). It still exists on the backend and
                 still drives the real sort order farmers/guests see at
                 checkout (PaymentChannelRepository.findByIsActiveTrueOrderByDisplayOrderAsc);
                 only the UI control for it was removed, same as its column
                 in the table above. --%>
            <div class="col-md-12">
              <div class="form-check">
                <input type="checkbox" class="form-check-input" id="channelActiveInput" checked>
                <label class="form-check-label i18n" for="channelActiveInput" data-my="အသုံးပြုနေသည်">အသုံးပြုနေသည်</label>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveChannelBtn">
          <i class="bi bi-check-lg"></i>
          <span class="i18n" data-my="သိမ်းမည်">သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Delete channel confirmation -->
<div class="modal fade" id="deleteChannelModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title i18n" data-my="ဤနည်းလမ်းကို ဖျက်မှာ သေချာပါသလား?">ဤနည်းလမ်းကို ဖျက်မှာ သေချာပါသလား?</h3>
        <p class="mb-0 i18n" style="font-size:13.5px;color:var(--muted);"
           data-my="ယခင် ငွေပေးချေမှုများ၏ မှတ်တမ်းများကို မထိခိုက်ပါ။">
          ယခင် ငွေပေးချေမှုများ၏ မှတ်တမ်းများကို မထိခိုက်ပါ။
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span class="i18n" data-my="မဖျက်ပါ">မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteChannel">
          <i class="bi bi-trash-fill"></i>
          <span class="i18n" data-my="ဖျက်မည်">ဖျက်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%-- fragments/scripts.jspf loads shared/assets/js/burmese-numerals.js and
     then shared/assets/js/myanmar-numeral-display.js. Between them they
     provide everything the inline <script> block that used to sit here did:
       * display conversion for table text  -> the global MutationObserver sweep
       * Myanmar digits inside inputs       -> data-my-digits-input (below)
       * Burmese -> Latin before POST       -> BurmeseNumerals.toLatinDigits()
     The local convertToMyanmar/toEnglishNumber/toMyanmarNumber copies have
     been removed; do not reintroduce them. --%>
<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/payment-settings-page.js'/>"></script>
</body>
</html>