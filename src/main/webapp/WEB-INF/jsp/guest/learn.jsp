<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="လေ့လာရန် | Broiler Farming System" />
<c:set var="currentPage" value="learn" />
<c:set var="topbarTitleMy" value="လေ့လာရန်" />
<c:set var="topbarSubMy" value="" />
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
      <!-- Merges the former standalone Breeds / FAQs / Articles pages onto one
           sidebar entry. Each panel below keeps its original page's markup,
           script and DOM ids completely untouched -- only this outer tab strip
           and learn-page.js (shows/hides the three <section>s, and honours
           ?tab= so the old routes' redirects land on the right one) are new.
           Same pattern as farmer/learn.jsp (the farmer counterpart of this
           merge) and admin/content-library.jsp. -->
      <div class="toolbar">
        <div class="filter-tabs" id="learnTabs">
          <button type="button" data-panel="breeds" class="active">
            <i class="bi bi-egg-fried"></i>
            <span>ကြက်မျိုးစိတ်များ</span>
          </button>
          <button type="button" data-panel="faqs">
            <i class="bi bi-question-circle-fill"></i>
            <span>မေးလေ့ရှိသောမေးခွန်းများ</span>
          </button>
          <button type="button" data-panel="articles">
            <i class="bi bi-journal-richtext"></i>
            <span>ဗဟုသုတဆောင်းပါးများ</span>
          </button>
        </div>
      </div>

      <!-- ================= BREEDS (was breeds.jsp) ================= -->
      <section id="breedsPanel">
        <div class="toolbar">
          <!-- Tabs are rendered by shared/assets/js/breed-guide.js from
               GET /api/v1/breed-families -- the same endpoint the admin manages,
               so a မျိုးရင်း added there appears here automatically. -->
          <div class="filter-tabs" id="breedFamilyTabs"></div>
          <span class="results-count" id="breedResultsCount"></span>
        </div>

        <!-- Same .breed-card design as the admin panel, minus every write
             action: this audience may only read. -->
        <section class="breed-grid" id="breedGrid"
                 data-page-size="4"
                 data-pager="#breedPagination">
          <p class="text-center" style="grid-column:1/-1;padding:30px;color:var(--muted);">တင်နေသည်...</p>
        </section>

        <%-- breedGrid: 4 cards per page (see data-page-size above) --%>
        <div id="breedPagination"></div>
      </section>

      <!-- ================= FAQS (was faqs.jsp) ================= -->
      <section id="faqsPanel" hidden>
        <div class="accordion" id="faqAccordion">
          <div class="card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </section>

      <!-- ================= ARTICLES (was articles.jsp) ================= -->
      <section id="articlesPanel" hidden>
        <div class="toolbar">
          <!-- Tabs are rendered by shared/assets/js/article-guide.js from
               GET /api/v1/article-categories -- the same endpoint the admin
               manages, so a category added there appears here automatically. -->
          <div class="filter-tabs" id="articleCategoryTabs"></div>
          <span class="results-count" id="articleResultsCount"></span>
        </div>

        <!-- Same .article-card design as the admin panel, minus every write
             action: this audience may only read. -->
        <section class="article-grid" id="articleGrid"
                 data-page-size="4"
                 data-pager="#articlePagination">
          <p class="text-center" style="grid-column:1/-1;padding:30px;color:var(--muted);">တင်နေသည်...</p>
        </section>

        <%-- articleGrid: 4 cards per page (see data-page-size above) --%>
        <div id="articlePagination"></div>
      </section>
    </main>
  </div>
</div>

<!-- မျိုးစိတ်အသေးစိတ်ကြည့်ရန် မော်ဒယ် -->
<div class="modal fade" id="breedDetailsModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-3 mb-3">
          <img id="breedDetailsImage" src="" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;display:none;">
          <div>
            <h3 class="h5 mb-1" id="breedDetailsName"></h3>
            <p class="mb-0" style="font-size:12.5px;color:var(--muted);" id="breedDetailsMeta"></p>
          </div>
        </div>
        <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.6;" id="breedDetailsDescription"></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Article read modal -->
<div class="modal fade" id="articleViewModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <img id="articleViewImage" src="" alt="" style="display:none;width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin-bottom:14px;">
        <h3 class="h5 mb-1" id="articleViewTitle"></h3>
        <p class="mb-3" style="font-size:12.5px;color:var(--muted);" id="articleViewMeta"></p>
        <p style="white-space:pre-line;color:#3d473f;" id="articleViewContent"></p>
      </div>
      <div class="modal-footer">
        <a id="articleViewDocumentLink" href="#" target="_blank" rel="noopener" class="btn btn-outline me-auto" style="display:none;">
          <i class="bi bi-file-earmark-pdf-fill"></i>
          <span>PDF ဒေါင်းလုဒ်</span>
        </a>
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/shared/assets/js/guide-common.js'/>"></script>
<script src="<c:url value='/shared/assets/js/breed-guide.js'/>"></script>
<script src="<c:url value='/guest/assets/js/faqs-page.js'/>"></script>
<script src="<c:url value='/shared/assets/js/article-guide.js'/>"></script>
<script src="<c:url value='/guest/assets/js/learn-page.js'/>"></script>
</body>
</html>
