<!-- public Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Login | Broiler Farming System" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
</head>
<body class="public-ui">
<div class="login-shell">

  <div class="login-card">
    <div class="login-card-body">
      <div class="login-brand">
        <div class="brand-icon"><img src="<c:url value='/uploads/logo/logo4.png'/>" alt="BoilerFarm logo"></div>
        <h1>ဝင်ရောက်မည်</h1>
      </div>

      <div class="login-alert" id="loginAlert">
        <i class="bi bi-exclamation-triangle-fill"></i>
        <span></span>
      </div>

      <form id="loginForm" novalidate>
        <div class="form-group">
          <label>အသုံးပြုသူအမည် / အီးမေးလ်</label>
          <div class="input-wrap">
            <i class="bi bi-person-fill"></i>
            <input type="text" id="username" autocomplete="username">
          </div>
        </div>

        <div class="form-group">
          <label>စကားဝှက်</label>
          <div class="input-wrap">
            <i class="bi bi-lock-fill"></i>
            <input type="password" id="password" autocomplete="current-password">
          </div>
        </div>

        <button type="submit" class="pbtn pbtn-primary pbtn-block btn btn-gold login-btn" id="loginBtn">
          <span id="loginBtnLabel">
            <i class="bi bi-box-arrow-in-right"></i>
            <span>ဝင်ရောက်မည်</span>
          </span>
        </button>
      </form>

      <p class="login-footnote">
        <span>အကောင့်မရှိသေးဘူးလား?</span>
        <a class="pbtn pbtn-quiet" href="<c:url value='/register'/>">အကောင့်ဖွင့်ရန်</a>
      </p>
    </div>
  </div>
</div>

<script src="${pageContext.request.contextPath}/public_assets/js/login-page.js"></script></body>
</body>
</html>
