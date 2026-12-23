<!-- public Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Register | Broiler Farming System" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
    /* Styling for the select dropdown to match the input theme */
    .form-group select {
        width: 100%;
        border: none;
        background: transparent;
        outline: none;
        padding: 5px;
        color: #333;
        appearance: none;
    }
</style>
</head>
<body class="public-ui">
<div class="login-shell">

  <div class="login-card register-card">
    <div class="login-card-body">
      <div class="login-brand">
        <div class="brand-icon"><img src="<c:url value='/uploads/logo/logo4.png'/>" alt="BoilerFarm logo"></div>
        <h1>အကောင့်ဖွင့်မည်</h1>
      </div>

      <div class="login-alert" id="registerAlert">
        <i class="bi bi-exclamation-triangle-fill"></i>
        <span></span>
      </div>

      <form id="registerForm" novalidate>
        <!-- အခြားပုံစံများအတိုင်းဖြစ်သည် -->
        <div class="form-group">
          <label>အကောင့်အမျိုးအစား</label>
          <div class="account-type-group" id="accountTypeGroup">
            <button type="button" class="account-type-option active" data-account-type="FARMER">
              <i class="bi bi-person-workspace"></i>
              <span>ကြက်မွေးသူ</span>
            </button>
            <button type="button" class="account-type-option" data-account-type="GUEST">
              <i class="bi bi-person"></i>
              <span>ကြက်ဝယ်သူ</span>
            </button>
          </div>
        </div>

        <div class="form-group">
          <label>အမည်အပြည့်အစုံ</label>
          <div class="input-wrap">
            <i class="bi bi-person-fill"></i>
            <input type="text" id="fullName" autocomplete="name">
          </div>
        </div>

        <div class="form-group">
          <label>အသုံးပြုသူအမည်</label>
          <div class="input-wrap">
            <i class="bi bi-at"></i>
            <input type="text" id="username" autocomplete="username">
          </div>
        </div>

        <div class="form-group">
          <label>ဖုန်းနံပါတ်</label>
          <div class="input-wrap">
            <i class="bi bi-telephone-fill"></i>
            <%-- data-my-digits-input: shows ၀၉... while el.value still reads back
                 as ASCII, which is what PhoneValidation.check() normalizes and what
                 register-page.js puts in the JSON body. --%>
            <input type="text" inputmode="numeric" data-my-digits-input
                   id="phoneNumber" autocomplete="tel">
          </div>
        </div>

        <div class="form-group">
          <label>အီးမေးလ်</label>
          <div class="input-wrap">
            <i class="bi bi-envelope-fill"></i>
            <input type="email" id="email" autocomplete="email">
          </div>
        </div>

        <div class="form-group">
          <label>တည်နေရာ (ရွေးချယ်ရန်)</label>
          <div class="input-wrap">
            <i class="bi bi-geo-alt-fill"></i>
            <select id="location">
              <option value="">တည်နေရာကို ရွေးချယ်ပါ</option>
              <option value="ကချင်ပြည်နယ်">ကချင်ပြည်နယ်</option>
              <option value="ကယားပြည်နယ်">ကယားပြည်နယ်</option>
              <option value="ကရင်ပြည်နယ်">ကရင်ပြည်နယ်</option>
              <option value="ချင်းပြည်နယ်">ချင်းပြည်နယ်</option>
              <option value="စစ်ကိုင်းတိုင်းဒေသကြီး">စစ်ကိုင်းတိုင်းဒေသကြီး</option>
              <option value="တနင်္သာရီတိုင်းဒေသကြီး">တနင်္သာရီတိုင်းဒေသကြီး</option>
              <option value="ပဲခူးတိုင်းဒေသကြီး">ပဲခူးတိုင်းဒေသကြီး</option>
              <option value="မကွေးတိုင်းဒေသကြီး">မကွေးတိုင်းဒေသကြီး</option>
              <option value="မန္တလေးတိုင်း">မန္တလေးတိုင်း</option>
              <option value="မွန်ပြည်နယ်">မွန်ပြည်နယ်</option>
              <option value="ရခိုင်ပြည်နယ်">ရခိုင်ပြည်နယ်</option>
              <option value="ရန်ကုန်တိုင်းဒေသကြီး">ရန်ကုန်တိုင်းဒေသကြီး</option>
              <option value="ရှမ်းပြည်နယ်">ရှမ်းပြည်နယ်</option>
              <option value="ဧရာ၀တီတိုင်းဒေသကြီး">ဧရာ၀တီတိုင်းဒေသကြီး</option>
              <option value="နေပြည်တော်ပြည်ထောင်စုနယ်​မြေ">နေပြည်တော်ပြည်ထောင်စုနယ်​မြေ</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>စကားဝှက်</label>
          <div class="input-wrap">
            <i class="bi bi-lock-fill"></i>
            <input type="password" id="password" autocomplete="new-password" maxlength="15">
          </div>
        </div>

        <div class="form-group">
          <label>စကားဝှက် အတည်ပြုရန်</label>
          <div class="input-wrap">
            <i class="bi bi-lock-fill"></i>
            <input type="password" id="confirmPassword" autocomplete="new-password" maxlength="15">
          </div>
        </div>

        <button type="submit" class="pbtn pbtn-primary pbtn-block btn btn-gold login-btn" id="registerBtn">
          <span id="registerBtnLabel">
            <i class="bi bi-person-plus-fill"></i>
            <span>အကောင့်ဖွင့်မည်</span>
          </span>
        </button>
      </form>

      <p class="login-footnote">
        <span>အကောင့်ရှိပြီးသားလား?</span>
        <a class="pbtn pbtn-quiet" href="<c:url value='/login'/>">ဝင်ရောက်ရန်</a>
      </p>
    </div>
  </div>
</div>

<%-- register.jsp is a public page and does NOT include a scripts.jspf, so it
     was the one screen in the app with no Myanmar numeral support at all --
     Latin digits in the phone field and in every location option. Both files
     are added here explicitly, burmese-numerals.js first (myanmar-numeral-display.js
     reads its digit maps) and both before register-page.js so the opt-in input
     is wired before the page script's own DOMContentLoaded handler runs. --%>
<script src="${pageContext.request.contextPath}/shared/assets/js/burmese-numerals.js"></script>
<script src="${pageContext.request.contextPath}/shared/assets/js/myanmar-numeral-display.js"></script>
<script src="${pageContext.request.contextPath}/shared/assets/js/phone-validation.js"></script>
<script src="${pageContext.request.contextPath}/shared/assets/js/email-validation.js"></script>
<script src="${pageContext.request.contextPath}/shared/assets/js/password-validation.js"></script>
<script src="${pageContext.request.contextPath}/public_assets/js/register-page.js"></script></body>
</html>
***********************************************************************************************
