<!-- admin Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အကြောင်းအရာ စီမံမှု | Broiler Admin" />
<c:set var="currentPage" value="content-library" />
<c:set var="topbarTitleMy" value="အကြောင်းအရာ စီမံမှု" />
<c:set var="topbarSubMy" value="ကြက်မျိုးစိတ်၊ မေးလေ့ရှိသောမေးခွန်းနှင့် ဗဟုသုတဆောင်းပါးများကို တစ်နေရာတည်းမှ စီမံရန်" />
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
      <!-- Merges the former standalone Breeds / FAQs / Articles pages onto one
           sidebar entry. Each panel below keeps its original page's markup,
           script and DOM ids completely untouched -- only this outer tab strip
           and content-library-page.js (shows/hides the three <section>s) are
           new. Reuses .filter-tabs for the same look as every in-page filter
           strip in this app, even though this one switches panels rather than
           filtering rows. -->
      <div class="toolbar">
        <div class="filter-tabs" id="contentLibraryTabs">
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
        <div class="page-header">
          <div class="page-header-actions">
            <button class="btn btn-outline" id="manageFamiliesBtn">
              <i class="bi bi-tags"></i>
              <span>မျိုးရင်းများ စီမံရန်</span>
            </button>
            <button class="btn btn-gold" id="addBreedBtn">
              <i class="bi bi-plus-lg"></i>
              <span>မျိုးစိတ်အသစ်ထည့်ရန်</span>
            </button>
          </div>
        </div>

        <div class="toolbar">
          <!-- Tabs are rendered by breeds-page.js from GET /api/v1/breed-families.
               Nothing about the families is hard-coded here: a မျိုးရင်း added
               through the manage dialog shows up as a tab on the next refresh. -->
          <div class="filter-tabs" id="breedFamilyTabs"></div>
          <span class="results-count" id="breedResultsCount"></span>
        </div>

        <section class="breed-grid" id="breedGrid">
          <p class="text-center" style="grid-column:1/-1;padding:30px;color:var(--muted);">တင်နေသည်...</p>
        </section>

        <!-- Rendered by admin-pagination.js. -->
        <div id="breedsPagination"></div>
      </section>

      <!-- ================= FAQS (was faqs.jsp) ================= -->
      <section id="faqsPanel" hidden>
        <div class="page-header">
          <button class="btn btn-gold" id="addFaqBtn">
            <i class="bi bi-plus-lg"></i>
            <span>မေးခွန်းအသစ်ထည့်ရန်</span>
          </button>
        </div>

        <div class="accordion" id="faqAccordion">
          <div class="card text-center" style="padding:30px;color:var(--muted);">
            <span>တင်နေသည်...</span>
          </div>
        </div>

        <!-- Rendered by admin-pagination.js. -->
        <div id="faqsPagination"></div>
      </section>

      <!-- ================= ARTICLES (was articles.jsp) ================= -->
      <section id="articlesPanel" hidden>
        <div class="page-header">
          <div class="page-header-actions">
            <button class="btn btn-outline" id="manageCategoriesBtn">
              <i class="bi bi-tags"></i>
              <span>အမျိုးအစားများ စီမံရန်</span>
            </button>
            <button class="btn btn-gold" id="addArticleBtn">
              <i class="bi bi-plus-lg"></i>
              <span>ဆောင်းပါးအသစ်ရေးရန်</span>
            </button>
          </div>
        </div>

        <div class="toolbar">
          <!-- Tabs are rendered by articles-page.js from GET /api/v1/article-categories.
               Nothing about the categories is hard-coded here: an အမျိုးအစား added
               through the manage dialog shows up as a tab on the next refresh,
               here and on the farmer/buyer article guides. -->
          <div class="filter-tabs" id="articleCategoryTabs"></div>
          <span class="results-count" id="articleResultsCount"></span>
        </div>

        <section class="article-grid" id="articleGrid">
          <p class="text-center" style="grid-column:1/-1;padding:30px;color:var(--muted);">တင်နေသည်...</p>
        </section>

        <!-- Rendered by admin-pagination.js. -->
        <div id="articlesPagination"></div>
      </section>
    </main>
  </div>
</div>

<!-- ============================================================
     BREEDS MODALS (unchanged from breeds.jsp)
     ============================================================ -->

<!-- မျိုးရင်းများ စီမံရန် မော်ဒယ် -- add / rename / delete breed families.
     Anything added here becomes a filter tab and a <select> option straight
     away, which is the whole point of families being data. -->
<div class="modal fade" id="familyManagerModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-1">ကြက်မျိုးရင်းများ</h3>

        <form id="familyAddForm" class="d-flex gap-2 mb-3">
          <input type="text" class="form-control" id="familyNameInput"
                 placeholder="မျိုးရင်းအမည် (ဥပမာ - ကြက်မဲ)" maxlength="100" required>
          <button type="submit" class="btn btn-gold flex-shrink-0" id="familyAddBtn">
            <i class="bi bi-plus-lg"></i>
            <span>ထည့်မည်</span>
          </button>
        </form>

        <ul class="family-manager-list" id="familyManagerList"></ul>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- မျိုးစိတ်အသစ်ထည့်ရန် / ပြင်ဆင်ရန် မော်ဒယ် -->
<div class="modal fade" id="breedModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="breedModalTitle">မျိုးစိတ်အသစ်ထည့်ရန်</h3>
        <form id="breedForm">
          <input type="hidden" id="breedIdInput">
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label">မျိုးစိတ်အမည်</label>
              <input type="text" class="form-control" id="breedNameInput" required>
            </div>
            <div class="col-md-5">
              <!-- Options are filled in by breeds-page.js from the same fetched
                   list the tabs use, so the two can never drift apart. -->
              <label class="form-label" for="breedFamilyInput">မျိုးရင်း</label>
              <select class="form-select" id="breedFamilyInput"></select>
            </div>
            <div class="col-md-6">
              <label class="form-label">ပျမ်းမျှစျေးကွက်အလေးချိန် (ကီလို)</label>
              <%-- type="text" inputmode="decimal" + data-my-digits-input, NOT
                   type="number" (see shared/assets/js/burmese-numerals.js).
                   breeds-page.js builds its FormData from .value, and the
                   per-instance getter installed by data-my-digits-input returns
                   ASCII, so avgMarketWeightKg still binds to BigDecimal. --%>
              <input type="text" inputmode="decimal" data-my-digits-input
                     class="form-control" id="breedWeightInput">
            </div>
            <div class="col-md-6">
              <label class="form-label">ကြီးထွားကာလ (ရက်)</label>
              <input type="text" inputmode="numeric" data-my-digits-input
                     class="form-control" id="breedGrowthInput">
            </div>
            <div class="col-md-12">
              <label class="form-label">အကြောင်းအရာ / အသေးစိတ်ဖော်ပြချက်</label>
              <textarea class="form-control" id="breedDescriptionInput" rows="3"></textarea>
            </div>
            <div class="col-md-12">
              <label class="form-label">ဓာတ်ပုံ</label>
              <input type="file" accept=".jpg,.jpeg,.png" class="form-control" id="breedImageInput">
              <div id="breedImagePreviewWrap" class="mt-2" style="display:none;">
                <img id="breedImagePreview" src="" alt="" style="max-width:120px;max-height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--line);">
              </div>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveBreedBtn">
          <i class="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- ဖျက်သိမ်းရန် အတည်ပြုချက် မော်ဒယ် -->
<div class="modal fade" id="deleteBreedModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title">ဤမျိုးစိတ်ကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p class="mb-0" style="font-size:13.5px;color:var(--muted);">ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteBreed">
          <i class="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- မျိုးစိတ်အသေးစိတ်ကြည့်ရန် မော်ဒယ် -->
<div class="modal fade" id="breedDetailsModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <div class="d-flex align-items-center gap-3 mb-3">
          <%-- Clickable thumbnail -> full-size lightbox (window.AdminUI.showImageLightbox,
               admin-common.js). Cursor/title only show up once a real image is
               loaded -- see openBreedDetailsModal in breeds-page.js. --%>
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

<!-- ============================================================
     FAQS MODALS (unchanged from faqs.jsp)
     ============================================================ -->

<!-- Add/Edit FAQ modal -->
<div class="modal fade" id="faqModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="faqModalTitle">မေးခွန်းအသစ်ထည့်ရန်</h3>
        <form id="faqForm">
          <input type="hidden" id="faqIdInput">
          <div class="row g-3">
            <div class="col-md-12">
              <label class="form-label">မေးခွန်း</label>
              <input type="text" class="form-control" id="faqQuestionInput" required>
            </div>
            <div class="col-md-12">
              <label class="form-label">အဖြေ</label>
              <textarea class="form-control" id="faqAnswerInput" rows="4"></textarea>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveFaqBtn">
          <i class="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Delete confirmation modal -->
<div class="modal fade" id="deleteFaqModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title">ဤမေးခွန်းကို ဖျက်သိမ်းမှာ သေချက်ပါသလား?</h3>
        <p class="mb-0" style="font-size:13.5px;color:var(--muted);">ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteFaq">
          <i class="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- ============================================================
     ARTICLES MODALS (unchanged from articles.jsp)
     ============================================================ -->

<!-- အမျိုးအစားများ စီမံရန် မော်ဒယ် -- add / rename / delete article categories.
     Anything added here becomes a filter tab and a <select> option straight
     away, which is the whole point of categories being data. -->
<div class="modal fade" id="categoryManagerModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-1">ဆောင်းပါး အမျိုးအစားများ</h3>

        <form id="categoryAddForm" class="d-flex gap-2 mb-3">
          <input type="text" class="form-control" id="categoryNameInput"
                 placeholder="အမျိုးအစားအမည် (ဥပမာ - အစာကျွေးမွေးနည်း)" maxlength="100" required>
          <button type="submit" class="btn btn-gold flex-shrink-0" id="categoryAddBtn">
            <i class="bi bi-plus-lg"></i>
            <span>ထည့်မည်</span>
          </button>
        </form>

        <ul class="family-manager-list" id="categoryManagerList"></ul>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- ဆောင်းပါးအသစ်ရေးရန် / ပြင်ဆင်ရန် မော်ဒယ်.
     ရေးသားသူ / ရက်စွဲ / အခြေအနေ fields are gone on purpose -- the cards show
     none of them, and every article is published the moment it is saved. -->
<div class="modal fade" id="articleModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3" id="articleModalTitle">ဆောင်းပါးအသစ်ရေးရန်</h3>
        <form id="articleForm">
          <input type="hidden" id="articleIdInput">
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label" for="articleTitleMyInput">ခေါင်းစဉ်</label>
              <input type="text" class="form-control" id="articleTitleMyInput" required>
            </div>
            <div class="col-md-5">
              <!-- Options are filled in by articles-page.js from the same fetched
                   list the tabs use, so the two can never drift apart. -->
              <label class="form-label" for="articleCategoryInput">အမျိုးအစား</label>
              <select class="form-select" id="articleCategoryInput"></select>
            </div>
            <div class="col-md-12">
              <label class="form-label" for="articleContentMyInput">အကြောင်းအရာ</label>
              <textarea class="form-control" id="articleContentMyInput" rows="6" required></textarea>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="articleImageInput">ဓာတ်ပုံ</label>
              <input type="file" accept=".jpg,.jpeg,.png" class="form-control" id="articleImageInput">
              <div id="articleImagePreviewWrap" class="mt-2" style="display:none;">
                <img id="articleImagePreview" src="" alt="" style="max-width:120px;max-height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--line);">
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="articleDocumentInput">PDF ဖိုင်</label>
              <input type="file" accept=".pdf" class="form-control" id="articleDocumentInput">
              <div id="articleDocumentCurrentWrap" class="mt-2" style="display:none;">
                <a id="articleDocumentCurrentLink" href="#" target="_blank" rel="noopener">
                  <i class="bi bi-file-earmark-pdf-fill"></i>
                  <span>လက်ရှိ ဖိုင်ကို ကြည့်ရန်</span>
                </a>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" class="btn btn-gold" id="saveArticleBtn">
          <i class="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- ဖျက်သိမ်းရန် အတည်ပြုချက် မော်ဒယ် -->
<div class="modal fade" id="deleteArticleModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="modal-icon"><i class="bi bi-exclamation-triangle-fill"></i></div>
        <h3 class="h5 mb-2 modal-title">ဤဆောင်းပါးကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p class="mb-0" style="font-size:13.5px;color:var(--muted);">ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" class="btn btn-danger" id="confirmDeleteArticle">
          <i class="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- ဆောင်းပါးအသေးစိတ်ဖတ်ရန် မော်ဒယ် -->
<div class="modal fade" id="articleDetailsModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content modal-accent-gold">
      <div class="modal-body p-4">
        <img id="articleDetailsImage" src="" alt="" style="display:none;width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin-bottom:14px;">
        <h3 class="h5 mb-1" id="articleDetailsTitle"></h3>
        <p class="mb-3" style="font-size:12.5px;color:var(--muted);" id="articleDetailsMeta"></p>
        <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.6;" id="articleDetailsContent"></div>
      </div>
      <div class="modal-footer">
        <a id="articleDetailsDocumentLink" href="#" target="_blank" rel="noopener" class="btn btn-outline me-auto" style="display:none;">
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
<script src="<c:url value='/admin/assets/js/breeds-page.js'/>"></script>
<script src="<c:url value='/admin/assets/js/faqs-page.js'/>"></script>
<script src="<c:url value='/admin/assets/js/articles-page.js'/>"></script>
<script src="<c:url value='/admin/assets/js/content-library-page.js'/>"></script>
</body>
</html>
