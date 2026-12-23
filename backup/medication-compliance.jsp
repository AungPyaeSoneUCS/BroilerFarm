<!-- admin Page -->
<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ဆေးဝါးလိုက်နာမှု စောင့်ကြည့်ခြင်း | Broiler Admin" />
<c:set var="currentPage" value="medication-compliance" />
<c:set var="topbarTitleMy" value="ဆေးဝါးလိုက်နာမှု စောင့်ကြည့်ခြင်း" />
<c:set var="topbarSubMy" value="Batch အလိုက် ပျက်ကွက်သော/ပြီးစီးသော ဆေးဝါးအလုပ်များကို ကြည့်ရှုရန် (ဖတ်ရန်သာ)" />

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
      <div class="page-header">
        <div>
          <!-- Header Title & Subtitle handled by topbar -->
        </div>
        <div style="display:flex;gap:10px;align-items:center;">
          <input type="date" id="complianceFromInput" class="form-control" style="max-width:160px;">
          <input type="date" id="complianceToInput" class="form-control" style="max-width:160px;">
          <select id="complianceStatusFilter" class="form-select" style="max-width:160px;">
            <option value="">အားလုံး</option>
            <option value="DUE">ဆေးပေးရန်ရှိသည်</option>
            <option value="COMPLETED">ပြီးစီး</option>
            <option value="OVERDUE">လွန်ကျော်</option>
          </select>
          <button type="button" class="btn btn-gold" id="applyComplianceFilterBtn">
            <i class="bi bi-funnel-fill"></i> စစ်ထုတ်မည်
          </button>
        </div>
      </div>

      <!-- Per-batch compliance summary -->
      <div class="card" style="margin-bottom:16px;">
        <div class="table-responsive">
          <table class="table admin-table">
            <thead>
              <tr>
                <th>ကြက်ခြံ</th>
                <th>မွေးမြူသူ</th>
                <th class="text-end">ပြီးစီး</th>
                <th class="text-end">လွန်ကျော်</th>
                <th class="text-end">ဆေးပေးရန်ရှိသည်</th>
                <th class="text-end">လိုက်နာမှုနှုန်း</th>
              </tr>
            </thead>
            <tbody id="complianceSummaryTableBody">
              <tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Raw task list, filterable -->
      <div class="card">
        <div class="table-responsive">
          <table class="table admin-table">
            <thead>
              <tr>
                <th>ရက်စွဲ</th>
                <th>ကြက်ခြံ</th>
                <th>မွေးမြူသူ</th>
                <th>ဆေးဝါးအမည်</th>
                <th class="text-center">အခြေအနေ</th>
              </tr>
            </thead>
            <tbody id="complianceDetailTableBody">
              <tr><td colspan="5" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/admin/assets/js/medication-compliance-page.js'/>"></script>
</body>
</html>
