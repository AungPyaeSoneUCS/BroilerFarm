<!-- farmer Page -->
<%-- DESTINATION: src/main/webapp/WEB-INF/jsp/farmer/profile.jsp
     NOT the admin or guest profile.jsp -- those are separate files with the
     same name and no payment-methods card. --%>
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Farming System" />
<c:set var="currentPage" value="profile" />
<c:set var="topbarTitleMy" value="ပရိုဖိုင်" />
<c:set var="topbarSubMy" value="************************" />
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
      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card text-center" style="padding:30px 22px;">
            <div id="profileAvatar" class="mx-auto mb-3" style="width:96px;height:96px;border-radius:50%;background:linear-gradient(135deg,var(--emerald-600),var(--emerald-900));color:var(--gold-300,var(--gold-400));display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;border:3px solid var(--gold-500);overflow:hidden;">?</div>
            <h3 id="profileFullName" class="h5 mb-0">-</h3>
            <p id="profileEmail" style="font-size:12.5px;color:var(--muted);" class="mb-3">-</p>
            <span id="profileRole" class="badge badge-emerald mx-auto" style="width:fit-content;">-</span>
            <p id="profileUserId" style="font-size:11px;color:var(--muted);margin:8px 0 0;">
              <span>User ID</span>: <span id="profileUserIdValue">-</span>
            </p>
            <input type="file" id="photoInput" accept=".jpg,.jpeg,.png,image/jpeg,image/png" style="display:none">
            <button type="button" id="changePhotoBtn" class="btn btn-outline mt-4">
              <i class="bi bi-image"></i>
              <span>ပုံပြောင်းရန်</span>
            </button>
          </div>
        </div>

        <div class="col-lg-8">
          <div class="card" style="padding:26px;">
            <div class="section-heading">
              <h2>အကောင့်အချက်အလက်များ</h2>
            </div>
            <form id="profileForm">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">အမည်အပြည့်အစုံ</label>
                  <input type="text" class="form-control" id="fullNameInput">
                </div>
                <div class="col-md-6">
                  <label class="form-label">အသုံးပြုသူအမည်</label>
                  <input type="text" class="form-control" id="usernameInput" readonly>
                </div>
                <div class="col-md-6">
                  <label class="form-label">အီးမေးလ်</label>
                  <input type="email" class="form-control" id="emailInput" readonly>
                </div>
                <div class="col-md-6">
                  <label class="form-label">ဖုန်းနံပါတ်</label>
                  <%-- This was the field still rendering 09425678912. The global sweep in
                       shared/assets/js/myanmar-numeral-display.js deliberately never touches
                       form controls, so an input only gets Myanmar digits when it opts in
                       here -- which is why every table on this page converted and this one
                       box did not.
                       data-my-digits-input shadows .value per instance: the farmer SEES
                       ၀၉၄၂၅၆၇၈၉၁၂, while el.value still reads back as ASCII. So
                       profile-page.js needs no change -- its .value assignment on load, its
                       PhoneValidation.check() on submit and the JSON body all keep working
                       exactly as before. --%>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control" id="phoneInput">
                </div>
                <!-- profile.jsp ၏ အချက်အလက်ပြသည့်နေရာတွင် ထည့်ရန် -->
                <div class="col-md-6">
                  <label class="form-label">တည်နေရာ</label>
                  <input type="text" class="form-control" id="locationInput" readonly style="background-color: #e9ecef;">
                </div>
              </div>

              <hr style="border-color:var(--line);margin:26px 0;">

              <div class="section-heading">
                <h2>စကားဝှက် ပြောင်းလဲရန်</h2>
              </div>
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label">လက်ရှိစကားဝှက်</label>
                  <input type="password" class="form-control" id="currentPasswordInput" placeholder="••••••••">
                </div>
                <div class="col-md-4">
                  <label class="form-label">စကားဝှက်အသစ်</label>
                  <input type="password" class="form-control" id="newPasswordInput" placeholder="••••••••">
                </div>
                <div class="col-md-4">
                  <label class="form-label">အတည်ပြုပါ</label>
                  <input type="password" class="form-control" id="confirmPasswordInput" placeholder="••••••••">
                </div>
              </div>

              <div class="mt-4 d-flex justify-content-end gap-2">
                <button type="button" id="cancelBtn" class="btn btn-ghost">မလုပ်တော့ပါ</button>
                <button type="submit" id="saveChangesBtn" class="btn btn-gold">
                  <i class="bi bi-check-lg"></i>
                  <span>အပြောင်းအလဲများ သိမ်းမည်</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <%-- ============================================================
           Profile tabs: ငွေလွှဲနည်းလမ်း / သတိပေးချက်များ / လိုင်စင်များ / ပိုစ့်များ

           Each button's data-tab matches one pane's data-pane below --
           see profile-page.js's switchProfileTab(). Modeled on
           farmer/marketplace.jsp's #marketplaceTabs (same .filter-tabs
           component, same "one pane visible, rest display:none" wiring),
           just with four panes instead of two.

           All four panes are full width on purpose -- payment-method rows,
           the license table's six columns, and the post cards all lose room
           squeezed into col-lg-8 beside the avatar card above.
           ============================================================ --%>
      <div class="toolbar">
        <div class="filter-tabs" id="profileTabs">
          <button type="button" data-tab="payments" class="active">
            <i class="bi bi-wallet2"></i>
            <span>ငွေလွှဲနည်းလမ်း</span>
          </button>
          <button type="button" data-tab="warnings">
            <i class="bi bi-bell-fill"></i>
            <span>သတိပေးချက်များ</span>
          </button>
          <button type="button" data-tab="licenses">
            <i class="bi bi-file-earmark-text"></i>
            <span>လိုင်စင်များ</span>
          </button>
          <button type="button" data-tab="posts">
            <i class="bi bi-tag-fill"></i>
            <span>ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      <%-- Payment methods -- editable content only for premium (PAID),
           admin-approved Poultry Farmers; #paymentMethodsContent /
           #paymentMethodsLockedNote are the ones profile-page.js toggles on
           role, kept deliberately separate from this pane's OWN display
           (which the tab switch alone controls) so the two mechanisms never
           fight over the same style.display. Default-active pane -- first
           in the tab order above, so no inline display:none here. --%>
      <div class="card mt-3 profile-tab-pane" id="paymentMethodsCard" data-pane="payments" style="padding:26px;">
        <div id="paymentMethodsContent" style="display:none;">
          <div class="section-heading">
            <h2 class="mb-0">ငွေလွှဲနည်းလမ်း</h2>
          </div>

          <%-- Buyers need flexible options -- including bank transfers for
               large (hundreds-of-lakhs) orders -- so a farmer can save
               several rows here, one per wallet/bank account. The table body
               is built entirely by profile-page.js: one row per saved
               account (view mode: dropdown + inputs locked, Edit + Delete
               shown) plus one trailing row with an empty data-id (edit mode:
               unlocked, only Save shown) for adding another. See the
               "Payment methods" section of that file for the row states. --%>
          <div style="overflow-x:auto;">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th style="min-width:200px;">ငွေလွှဲနည်းလမ်း</th>
                  <th style="min-width:160px;">နံပါတ်</th>
                  <th style="min-width:160px;">အကောင့် နာမည်</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="paymentMethodsBody"></tbody>
            </table>
          </div>
        </div>

        <%-- Shown instead of the block above for a FREE-role farmer -- so the
             tab still explains itself rather than rendering an empty card.
             profile-page.js toggles these two in lock-step with the PAID
             check that used to just hide the whole card. --%>
        <p id="paymentMethodsLockedNote" style="display:none;color:var(--muted);font-size:13px;margin:0;">
          <i class="bi bi-lock-fill"></i>
          ဤအင်္ဂါရပ်သည် ပရီမီယံ (ငွေပေးဝယ်ယူသူ) အကောင့်များအတွက်သာ ဖြစ်ပါသည်။
        </p>
      </div>

      <%-- သတိပေးချက်များနှင့် အယူခံများ. Anchor target for notification-bell.js's
           warning/appeal click-through (/farmer/profile#warningsSection) --
           see profile-page.js for how that hash switches this pane in. --%>
      <%@ include file="fragments/warning-section.jspf" %>

      <%-- မွေးမြူရေး လိုင်စင်. Also a notification-bell.js deep-link target
           (/farmer/profile#licenseCard) -- see the fragment's own header
           comment for why its modals sit outside this pane. --%>
      <%@ include file="fragments/license-section.jspf" %>

      <%-- ပို့စ်များ (My Posts). The only place a farmer creates, reviews, or
           closes their own sales posts -- see the fragment's own header
           comment for why this moved out of farmer/marketplace.jsp and
           my-sales-orders.jsp, and for why its cards match the public feed. --%>
      <%@ include file="fragments/posts-section.jspf" %>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<%-- myanmar-locations.js is NOT in farmer/fragments/scripts.jspf -- it is
     included per page, the same way farmer/marketplace.jsp does it. It must
     load BEFORE license-section.js, which calls
     window.MyanmarLocations.populateSelect during its own DOMContentLoaded
     handler to fill the region dropdowns on the add / edit / resubmit forms. --%>
<script src="<c:url value='/shared/assets/js/myanmar-locations.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/profile-page.js'/>"></script>
<%-- Kept separate from profile-page.js rather than merged into it: that file
     already owns the profile form and the payment-methods CRUD, and the two
     features share no state. Both scripts guard on their own root element, so
     neither runs on a page that does not contain it. --%>
<script src="<c:url value='/farmer/assets/js/license-section.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/warning-section.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/posts-section.js'/>"></script>
</body>
</html>
