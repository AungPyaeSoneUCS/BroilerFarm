<!-- public Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Poultry Farm | Broiler Farming System" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<link rel="stylesheet" href="<c:url value='/public_assets/css/home.css'/>">
</head>
<body class="home-page">

<!-- ====================== HERO (nav + heading + cards) ====================== -->
<section class="home-hero">

  <!-- Background photo + darkening overlay. Purely decorative, so it is a
       separate layer instead of an <img> the screen reader has to announce.
       TODO: swap the Unsplash placeholder in home.css for the final local
       asset (e.g. /images/hero-broiler-house.jpg) once it is available. -->
  <div class="home-hero-media" aria-hidden="true"></div>

  <!-- ---------------------------- Navigation bar --------------------------- -->
  <header class="home-nav">
    <div class="home-nav-inner">
      <a class="home-brand" href="<c:url value='/'/>">Poultry Farm Enterprise Resource Planning System</a>

      <nav class="home-nav-actions" aria-label="အကောင့်">
        <a class="home-btn home-btn-ghost" href="<c:url value='/login'/>">အကောင့်ဝင်ရန်</a>
        <a class="home-btn home-btn-solid" href="<c:url value='/register'/>">အကောင့်ဖွင့်ရန်</a>
      </nav>
    </div>
  </header>

  <!-- ------------------------------- Headline ------------------------------ -->
  <div class="home-hero-body">
    <h1 class="home-hero-title">
      <span>လူမှုစီးပွား တိုးတက်ဖို့</span>
      <span>ကြက်မွေးကြပါစို့</span>
    </h1>
  </div>

  <!-- ----------------------------- Feature cards --------------------------- -->
  <!-- Each guide exists three times over (/admin/**, /farmer/**, /guest/**),
       and SecurityConfig locks each area to its own role -- so hardcoding
       /guest/breeds here would 403 for a signed-in Farmer. These three public
       URLs are role-aware dispatchers in PublicViewController that forward to
       the right area, or to /login when nobody is signed in yet. -->
  <div class="home-features">
    <a class="home-feature-card" href="<c:url value='/breeds'/>">ကြက်မျိုးစိတ်များ</a>
    <a class="home-feature-card" href="<c:url value='/articles'/>">ဗဟုသုတဆောင်းပါးများ</a>
    <a class="home-feature-card" href="<c:url value='/faqs'/>">မေးလေ့ရှိသောမေးခွန်းများ</a>
  </div>

</section>

<!-- ================================ FOOTER ================================ -->
<footer class="home-footer">
  <div class="home-footer-inner">

    <div class="home-footer-col home-footer-left">
      <p class="home-footer-strong">University of Computer Studies, Hpa-an</p>
      <p>Final-Year Group Project | Student ID: 1920-5CS-230</p>
      <p class="home-footer-links">
        <span class="home-footer-strong">Quick Links:</span>
        <a href="<c:url value='/'/>">Home</a> |
        <a href="<c:url value='/login'/>">Management Guide</a> |
        <a href="<c:url value='/login'/>">Marketplace</a> |
        <a href="#contact">Contact</a>
      </p>
    </div>

    <div class="home-footer-col home-footer-right" id="contact">
      <p class="home-footer-strong">
        Contact:
        <a href="mailto:info@poultryproject.edu.mm">info@poultryproject.edu.mm</a>
        | +95 9xxxxxxxxx
      </p>
      <p class="home-footer-muted">
        Copyright: &copy; 2026 Poultry Farm Management System. All Rights Reserved.
        (Academic Project)
      </p>
    </div>

  </div>
</footer>

</body>
</html>
