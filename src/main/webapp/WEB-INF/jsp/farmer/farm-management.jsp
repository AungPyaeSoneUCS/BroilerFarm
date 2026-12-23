<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<%--
  DESTINATION: src/main/webapp/WEB-INF/jsp/farmer/farm-management.jsp

  Merges what used to be four separate sidebar pages into one, behind a
  #farmManagementTabs strip (the same .filter-tabs component
  farmer/marketplace.jsp's Sale/Buy toggle and farmer/profile.jsp's four
  tabs already use):

    tab="batches"  (မိမိ၏ကြက်ခြံများ)         <- fragments/batches-section.jspf
    tab="payment"  (ငွေပေးချေမှု)               <- fragments/payment-section.jspf
    tab="estimate" (ကြက်ခြံကုန်ကျစရိတ်ခန့်မှန်းရန်) <- fragments/estimate-section.jspf
    tab="profit"   (အမြတ်ငွေတွက်ချက်ရန်)        <- fragments/profit-section.jspf

  Each fragment carries EXACTLY the markup its old standalone page had
  inside <main> -- no ids renamed, no scripts touched -- so
  my-batches-page.js, premium-page.js, estimate-page.js and inventory-page.js
  all run here completely unmodified. None of the four has any dependency on
  being the only script on the page: none of them assume a particular <main>
  id (inventory-page.js's one such reference, #inventoryContent, and
  premium-page.js's, #premiumContent, are each preserved on their own pane --
  see profit-section.jspf's and payment-section.jspf's header comments for
  why those ids could not simply move up to the shared <main>), none of them
  poll or hold a lock that a second script would contend with, and every
  Bootstrap modal on this page (batches-section.jspf's three, plus
  fragments/premium-payment-modal.jspf below) sits outside its pane for the
  reason every such pane in this app now documents.

  premium-payment-modal.jspf is the Premium (Batch Registration) payment
  FORM -- payment-section.jspf's "ငွေပေးချေမှု" tab is history-only now (see
  that fragment's own header comment); the form itself opens as a popup from
  a farm card's "ငွေပေးချေရန်" button on the "batches" tab, or from a
  "ပြန်တင်မည်" button on a REJECTED row in the history table.

  The four OLD routes (/farmer/my-batches, /farmer/premium,
  /farmer/estimate, /farmer/inventory) now redirect here -- see
  FarmerViewController and EstimationViewController -- so an old bookmark, a
  notification-bell.js link, or this app's own cross-page links still land
  on the right tab via ?tab=; see farm-management-page.js for how the query
  string is read. /farmer/premium's redirect also forwards ?batchId= when
  present -- premium-page.js still reads that param on load and, if it names
  an eligible batch, opens the payment modal for it automatically, so an old
  "ငွေပေးချေရန်" link keeps working exactly as before even though the button
  itself no longer navigates anywhere.

  Both page-scoped <style> blocks below are carried over verbatim from
  my-batches.jsp (.farm-card / .badge-ready-to-sell) and inventory.jsp
  (.stat-tile) -- neither name collides with the other, and inventory's own
  batch-profit cards deliberately reuse the .farm-card class for the same
  card treatment my-batches.jsp defined it for.
--%>
<c:set var="pageTitle" value="Farm Management | Broiler Farming System" />
<c:set var="currentPage" value="farm-management" />
<c:set var="topbarTitleMy" value="ကြက်ခြံစီမံခန့်ခွဲမှု" />
<c:set var="topbarSubMy" value="***********************************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  /* From my-batches.jsp -- farm card needs a positioning context for the
     top-right sell badge. */
  .farm-card { position: relative; overflow: visible; }
  .badge-ready-to-sell {
    position: absolute;
    top: 10px;
    right: 10px;
    background: #dc2626;
    color: #fff;
    font-size: 11.5px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
    z-index: 2;
  }
  /* From inventory.jsp -- ကျန်ရှိ ကြက်ကောင်ရေ tiles. */
  .stat-tile { border:1px solid var(--border,#e5e7eb); border-radius:12px; padding:14px 16px; background:var(--surface,#fff); }
  .stat-tile .n { font-size:22px; font-weight:800; line-height:1.2; }
  .stat-tile .k { font-size:12px; color:var(--muted,#6b7280); }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <div class="toolbar">
        <div class="filter-tabs" id="farmManagementTabs">
          <button type="button" data-tab="batches" class="active">
            <i class="bi bi-clipboard2-pulse"></i>
            <span>မိမိ၏ကြက်ခြံများ</span>
          </button>
          <button type="button" data-tab="payment">
            <i class="bi bi-cash-coin"></i>
            <span>ငွေပေးချေမှု</span>
          </button>
          <button type="button" data-tab="estimate">
            <i class="bi bi-cash-stack"></i>
            <span>ကုန်ကျစရိတ် ခန့်မှန်းရန်</span>
          </button>
          <button type="button" data-tab="profit">
            <i class="bi bi-graph-up-arrow"></i>
            <span>အမြတ်ငွေတွက်ချက်ရန်</span>
          </button>
        </div>
      </div>

      <%@ include file="fragments/batches-section.jspf" %>
      <%@ include file="fragments/payment-section.jspf" %>
      <%@ include file="fragments/estimate-section.jspf" %>
      <%@ include file="fragments/profit-section.jspf" %>
    </main>
  </div>
</div>

<%-- Lives at the page level, outside every tab pane, on purpose -- see this
     fragment's own header comment for why. Opened from a farm card on the
     "batches" tab; refreshes the history table on the "payment" tab on
     submit. --%>
<%@ include file="fragments/premium-payment-modal.jspf" %>

<%@ include file="fragments/scripts.jspf" %>
<%-- burmese-numerals.js is already loaded globally by fragments/scripts.jspf
     for every farmer page -- estimate.jsp and inventory.jsp each used to add
     a second, redundant <script> tag for it (harmless -- served from cache,
     just re-assigns window.BurmeseNumerals -- see scripts.jspf's own
     comment); not repeated here. --%>
<script src="<c:url value='/farmer/assets/js/my-batches-page.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/premium-page.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/estimate-page.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/inventory-page.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/farm-management-page.js'/>"></script>
</body>
</html>
