<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="တည်နေရာများ | Broiler Admin" />
<c:set var="currentPage" value="locations" />
<c:set var="topbarTitleMy" value="တည်နေရာများ" />
<c:set var="topbarSubMy" value="********************" />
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

        <span class="results-count" id="locationResultsCount"></span>
      </div>

      <div class="card mb-3" style="padding:16px 20px;">
        <label class="form-label" for="locationSelect">ဒေသ ရွေးချယ်ရန်</label>
        <select class="form-select" id="locationSelect" style="max-width:360px;">
          <option value="">-- ဒေသအားလုံး --</option>
        </select>
      </div>

      <div id="locationsListView" class="row g-3">
        <div class="col-lg-6">
          <!-- Farm-count share by region -- every region with at least one
               farm gets its own named pie slice, ranked by farm count. No
               top-N cut and no "အခြား" (Other) bucket, by explicit product
               decision -- see locations-page.js's file header (and the
               CATEGORICAL palette's own comment) for the accessibility
               tradeoff that came with that choice, and why the legend/
               tooltip/table below never let identity depend on color alone.
               The wrapper's height is set from JS once the data is in,
               since the legend has to grow with however many regions
               actually have farms. -->
          <div class="card" style="padding:20px;">
            <h3 class="h6 mb-3">ဒေသအလိုက် ကြက်ခြံအရေအတွက် ရာခိုင်နှုန်းခွဲဝေမှု</h3>
            <div id="locationsChartWrap" style="position:relative;height:340px;">
              <canvas id="locationsRegionChart" role="img"
                      aria-label="ဒေသအလိုက် ကြက်ခြံအရေအတွက် ရာခိုင်နှုန်းခွဲဝေမှု"></canvas>
            </div>
          </div>

          <!-- Table-view twin. The pie chart above is the primary view now, but
               every value it shows must stay reachable without hovering it --
               so the same per-region numbers it plots are always one click
               away here, just collapsed by default. -->
          <div class="mt-3">
            <button type="button" class="btn btn-outline btn-sm" id="toggleTableViewBtn"
                    aria-expanded="false" aria-controls="locationsTableCard">
              <i class="bi bi-table"></i>
              <span>ဇယားအဖြစ် ကြည့်ရန်</span>
            </button>
          </div>

          <div class="card table-card mt-2" id="locationsTableCard" style="display:none;">
            <table class="table table-hover align-middle mb-0 table-responsive-stack" id="locationsTable">
              <thead>
                <tr>
                  <th>ဒေသ</th>
                  <th class="text-end">ကြက်မွေးသူအရေအတွက်</th>
                  <th class="text-end">စုစုပေါင်းခြံများ</th>
                </tr>
              </thead>
              <tbody id="locationsTableBody">
                <tr><td colspan="3" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="card" style="padding:22px;height:100%;" id="locationDetailCard">
            <div id="locationDetailEmpty" class="empty-state" style="padding:40px 16px;">
              <i class="bi bi-geo-alt"></i>
              <h3>ဒေသတစ်ခု ရွေးချယ်ပါ</h3>
              <p>အပေါ်ရှိ ဇယားများမှ (သို့) ဒေသရွေးချယ်ရန်မှ ဒေသတစ်ခုကို နှိပ်၍ ကြက်မွေးသူစာရင်းကို ကြည့်ပါ</p>
            </div>

            <div id="locationDetailContent" style="display:none;">
              <div class="section-heading">
                <h2 id="locationDetailTitle">-</h2>
              </div>
              <div class="table-responsive">
                <table class="table align-middle mb-0 table-responsive-stack">
                  <thead>
                    <tr>
                      <th>ကြက်မွေးသူ</th>
                      <th>ဖုန်းနံပါတ်</th>
                      <th class="text-end">ခြံအရေအတွက်</th>
                    </tr>
                  </thead>
                  <tbody id="locationOwnersTableBody"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<%-- Page-local dependency (only this page charts anything), so it isn't in
     scripts.jspf's shared bundle every admin page would otherwise pay for. --%>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
<script src="<c:url value='/admin/assets/js/locations-page.js'/>"></script>
</body>
</html>
