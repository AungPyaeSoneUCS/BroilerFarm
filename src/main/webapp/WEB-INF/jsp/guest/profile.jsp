<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Farming System" />
<c:set var="currentPage" value="profile" />
<c:set var="topbarTitleMy" value="ပရိုဖိုင်" />
<c:set var="topbarSubMy" value="*************************************" />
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
                  <%-- data-my-digits-input: the guest SEES ၀၉..., while el.value still
                        reads back as ASCII. That is what profile-page.js assigns on load
                        (renderProfile), what PhoneValidation.check() normalizes on submit,
                        and what goes into the JSON body -- so nothing in the page script
                        changes. Without this attribute the field is the one place on the
                        screen the global sweep in
                        shared/assets/js/myanmar-numeral-display.js deliberately will not
                        touch, which is why it kept showing 09425678912. --%>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control" id="phoneInput">
                </div>
                <div class="col-md-6">
                  <label class="form-label">တည်နေရာ</label>
                  <input type="text" class="form-control" id="locationInput" placeholder="ဥပမာ - ရန်ကုန်၊ လှိုင်သာယာ">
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

      <%@ include file="fragments/warning-section.jspf" %>

    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/guest/assets/js/profile-page.js'/>"></script>
<script src="<c:url value='/guest/assets/js/warning-section.js'/>"></script>
</body>
</html>
