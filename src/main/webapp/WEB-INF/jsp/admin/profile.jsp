<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Admin" />
<c:set var="currentPage" value="profile" />
<c:set var="topbarTitleMy" value="ပရိုဖိုင်" />
<c:set var="topbarSubMy" value="***********************************" />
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
            <div id="profileAvatar" class="mx-auto mb-3" style="width:96px;height:96px;border-radius:50%;background:linear-gradient(135deg,var(--emerald-600),var(--emerald-900));color:var(--gold-300,var(--gold-400));display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;border:3px solid var(--gold-500);overflow:hidden;">SA</div>
            <h3 id="profileFullName" class="h5 mb-0">Super Admin</h3>
            <p id="profileEmail" style="font-size:12.5px;color:var(--muted);" class="mb-3">admin@gmail.com</p>
            <span id="profileRole" class="badge badge-gold mx-auto" style="width:fit-content;">ADMIN</span>
            <input type="file" id="photoInput" accept=".jpg,.jpeg,.png" style="display:none">
            <button type="button" id="changePhotoBtn" class="btn btn-outline mt-4">
              <i class="bi bi-image"></i>
              <span class="i18n" data-my="ပုံပြောင်းရန်">ပုံပြောင်းရန်</span>
            </button>
          </div>
        </div>

        <div class="col-lg-8">
          <div class="card" style="padding:26px;">
            <div class="section-heading">
              <h2 class="i18n" data-my="အကောင့်အချက်အလက်များ">အကောင့်အချက်အလက်များ</h2>
            </div>
            <form id="profileForm">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label i18n" data-my="အမည်အပြည့်အစုံ">အမည်အပြည့်အစုံ</label>
                  <input type="text" class="form-control" id="fullNameInput" value="Super Admin">
                </div>
                <div class="col-md-6">
                  <label class="form-label i18n" data-my="အသုံးပြုသူအမည်">အသုံးပြုသူအမည်</label>
                  <input type="text" class="form-control" id="usernameInput" value="admin" readonly>
                </div>
                <div class="col-md-6">
                  <label class="form-label i18n" data-my="အီးမေးလ်">အီးမေးလ်</label>
                  <input type="email" class="form-control" id="emailInput" value="admin@gmail.com" readonly>
                </div>
                <div class="col-md-6">
                  <label class="form-label i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</label>
                  <%-- data-my-digits-input: the admin sees ၀၉..., while el.value stays ASCII
                       for PhoneValidation.check(), which rewrites the box to the canonical
                       form on submit.
                       The old hardcoded value="+95 9 123 456 789" is gone: it is not a
                       real number, it fails the 09-prefix rule, and profile-page.js
                       overwrites it on load anyway -- it only ever showed up as a flash of
                       fake data, or as a validation error if the fetch failed. --%>
                  <input type="text" inputmode="numeric" data-my-digits-input
                         class="form-control" id="phoneInput">
                </div>
              </div>

              <hr style="border-color:var(--line);margin:26px 0;">

              <div class="section-heading">
                <h2 class="i18n" data-my="စကားဝှက် ပြောင်းလဲရန်">စကားဝှက် ပြောင်းလဲရန်</h2>
              </div>
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label i18n" data-my="လက်ရှိစကားဝှက်">လက်ရှိစကားဝှက်</label>
                  <input type="password" class="form-control" id="currentPasswordInput" placeholder="••••••••">
                </div>
                <div class="col-md-4">
                  <label class="form-label i18n" data-my="စကားဝှက်အသစ်">စကားဝှက်အသစ်</label>
                  <input type="password" class="form-control" id="newPasswordInput" placeholder="••••••••">
                </div>
                <div class="col-md-4">
                  <label class="form-label i18n" data-my="အတည်ပြုပါ">အတည်ပြုပါ</label>
                  <input type="password" class="form-control" id="confirmPasswordInput" placeholder="••••••••">
                </div>
              </div>

              <div class="mt-4 d-flex justify-content-end gap-2">
                <button type="button" id="cancelBtn" class="btn btn-ghost i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</button>
                <button type="submit" id="saveChangesBtn" class="btn btn-gold">
                  <i class="bi bi-check-lg"></i>
                  <span class="i18n" data-my="အပြောင်းအလဲများ သိမ်းမည်">အပြောင်းအလဲများ သိမ်းမည်</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/profile-page.js'/>"></script>
</body>
</html>
