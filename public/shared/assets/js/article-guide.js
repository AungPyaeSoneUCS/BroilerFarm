/**shared page */
/* ==========================================================================
   Broiler Farming System — ဗဟုသုတဆောင်းပါးများ guide (read-only).

   Drives farmer/articles.jsp and guest/articles.jsp from one file, so the two
   audiences cannot drift apart. Same card design and same filter-tab strip as
   the admin Articles page (admin/assets/js/articles-page.js) -- what is missing
   is every write path: no write button, no Edit, no Delete, no
   manage-categories dialog. Farmer and buyer accounts may only read.

   Categories come from /api/v1/article-categories, the same endpoint the admin
   page manages, so a category an admin adds appears as a tab here too with no
   change to this file.

   Requires shared/assets/js/guide-common.js and burmese-numerals.js first.
   ========================================================================== */

(function () {
  var G = window.GuideCommon;

  var ARTICLES_API = '/api/v1/knowledge-posts';
  var CATEGORIES_API = '/api/v1/article-categories';

  var NO_CATEGORY = '__none__';
  var NO_CATEGORY_LABEL = 'အမျိုးအစား မသတ်မှတ်ရသေး';

  var allCategories = [];
  var allArticles = [];
  var currentCategory = 'all';

  function findCategory(categoryId) {
    for (var i = 0; i < allCategories.length; i++) {
      if (String(allCategories[i].id) === String(categoryId)) return allCategories[i];
    }
    return null;
  }

  function categoryLabel(categoryId) {
    var category = findCategory(categoryId);
    return category ? category.name : NO_CATEGORY_LABEL;
  }

  function countIn(key) {
    if (key === 'all') return allArticles.length;
    if (key === NO_CATEGORY) {
      return allArticles.filter(function (a) { return !a.categoryId; }).length;
    }
    return allArticles.filter(function (a) { return String(a.categoryId) === String(key); }).length;
  }

  function renderTabs() {
    var groups = [{ key: 'all', label: 'အားလုံး', icon: 'bi-grid' }];
    allCategories.forEach(function (category) {
      groups.push({ key: String(category.id), label: category.name, icon: 'bi-tag' });
    });
    if (countIn(NO_CATEGORY) > 0) {
      groups.push({ key: NO_CATEGORY, label: NO_CATEGORY_LABEL, icon: 'bi-question-circle' });
    }

    var stillThere = groups.some(function (g) { return g.key === currentCategory; });
    if (!stillThere) currentCategory = 'all';

    G.renderTabs(document.getElementById('articleCategoryTabs'), groups, currentCategory, countIn);
  }

  function filtered() {
    if (currentCategory === 'all') return allArticles;
    if (currentCategory === NO_CATEGORY) {
      return allArticles.filter(function (a) { return !a.categoryId; });
    }
    return allArticles.filter(function (a) { return String(a.categoryId) === String(currentCategory); });
  }

  // The admin card minus the actions block in the footer. No author, no date,
  // no status -- the response does not carry them any more.
  //
  // .breed-card-thumb on the <img> is the shared "click-to-zoom" affordance
  // (cursor + hover dim, admin-theme.css) -- reused as-is rather than adding
  // an .article-card-thumb twin of the same two rules. The grid's click
  // listener below opens it in G.showImageLightbox (guide-common.js).
  function renderCard(article) {
    var content = article.contentMy || '';

    var media = article.imageUrl
      ? '<img src="' + G.escapeHtml(article.imageUrl) + '" alt="' + G.escapeHtml(article.titleMy) +
        '" loading="lazy" class="breed-card-thumb" data-action="zoom-image" title="ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်">'
      : '<div class="article-card-media-empty"><i class="bi bi-journal-richtext"></i></div>';

    var categoryName = article.categoryName || categoryLabel(article.categoryId);
    var categoryBadge = article.categoryId
      ? '<span class="badge badge-emerald article-category-badge"><i class="bi bi-tag"></i> ' + G.escapeHtml(categoryName) + '</span>'
      : '<span class="badge badge-muted article-category-badge">' + G.escapeHtml(NO_CATEGORY_LABEL) + '</span>';

    var pdfChip = article.documentUrl
      ? '<div class="breed-card-stats"><span class="breed-stat"><i class="bi bi-file-earmark-pdf"></i>PDF</span></div>'
      : '';

    return '<article class="article-card" data-article-id="' + article.id + '">' +
      '<div class="article-card-media">' + media + categoryBadge + '</div>' +
      '<div class="article-card-body">' +
      '<h3 class="article-card-name">' + G.escapeHtml(article.titleMy) + '</h3>' +
      pdfChip +
      '<p class="article-card-desc' + (content ? '' : ' article-card-desc-empty') + '">' +
      (content ? G.escapeHtml(content) : 'အကြောင်းအရာ ဖြည့်စွက်ထားခြင်း မရှိသေးပါ။') +
      '</p>' +
      '</div>' +
      '<div class="article-card-footer">' +
      (content
        ? '<button class="btn-link-see-more" data-action="see-more" data-id="' + article.id + '">အသေးစိတ်ဖတ်ရန်</button>'
        : '<span></span>') +
      '</div>' +
      '</article>';
  }

  // Created on first render so the grid element definitely exists. A page that
  // sets no data-page-size gets a pass-through stub -- see G.optionalPager.
  var pager = null;

  function render() {
    var grid = document.getElementById('articleGrid');
    if (!grid) return;
    if (!pager) pager = G.optionalPager(grid, render);

    var rows = filtered();
    var countEl = document.getElementById('articleResultsCount');
    if (countEl) countEl.textContent = 'ဆောင်းပါး ' + G.myaNum(rows.length) + ' ခု';

    if (!rows.length) {
      grid.innerHTML = allArticles.length
        ? G.emptyState('bi-inbox', 'ဤအမျိုးအစားတွင် ဆောင်းပါး မရှိသေးပါ', 'အခြားအမျိုးအစားကို ရွေးကြည့်ပါ။')
        : G.emptyState('bi-journal-richtext', 'ဆောင်းပါး မရှိသေးပါ', 'စီမံခန့်ခွဲသူက ရေးသားပြီးပါက ဤနေရာတွင် ပေါ်လာပါမည်။');
      pager.paginate([]);   // clears the control when a filter empties the list
      return;
    }

    // paginate() also redraws/hides the control and clamps the page index, so a
    // filter change that shrinks the list falls back to the new last page.
    grid.innerHTML = pager.paginate(rows).map(renderCard).join('');
  }

  function openDetails(article) {
    var image = document.getElementById('articleViewImage');
    if (image) {
      if (article.imageUrl) {
        image.src = article.imageUrl;
        image.style.display = '';
        // Same nested-lightbox-over-an-open-modal pattern as
        // breed-guide.js's breedDetailsImage / posts-page.js's
        // postDetailPhoto -- clicking this image opens the full-size
        // version in G.showImageLightbox on top of this modal.
        image.style.cursor = 'zoom-in';
        image.title = 'ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်';
        image.onclick = function () { G.showImageLightbox(article.imageUrl); };
      } else {
        image.removeAttribute('src');
        image.style.display = 'none';
        image.style.cursor = '';
        image.title = '';
        image.onclick = null;
      }
    }

    var titleEl = document.getElementById('articleViewTitle');
    if (titleEl) titleEl.textContent = article.titleMy || '';

    var metaEl = document.getElementById('articleViewMeta');
    if (metaEl) metaEl.textContent = article.categoryName || categoryLabel(article.categoryId);

    var contentEl = document.getElementById('articleViewContent');
    if (contentEl) contentEl.textContent = article.contentMy || '';

    var doc = document.getElementById('articleViewDocumentLink');
    if (doc) {
      if (article.documentUrl) {
        doc.href = article.documentUrl;
        doc.style.display = '';
      } else {
        doc.removeAttribute('href');
        doc.style.display = 'none';
      }
    }

    G.showModal('articleViewModal');
  }

  function load() {
    var grid = document.getElementById('articleGrid');
    if (grid) grid.innerHTML = G.gridMessage('တင်နေသည်...');

    G.getJson(CATEGORIES_API)
      .then(function (data) { allCategories = Array.isArray(data) ? data : []; })
      .catch(function () { allCategories = []; })
      .then(function () { return G.getJson(ARTICLES_API); })
      .then(function (data) {
        allArticles = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : []);
        renderTabs();
        render();
      })
      .catch(function (err) {
        if (grid) grid.innerHTML = G.gridMessage('ဆောင်းပါးများကို မရယူနိုင်ပါ။', 'var(--danger)');
        console.error(err);
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    load();

    var tabs = document.getElementById('articleCategoryTabs');
    if (tabs) {
      tabs.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-key]');
        if (!btn) return;
        currentCategory = btn.getAttribute('data-key');
        tabs.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        render();
      });
    }

    var grid = document.getElementById('articleGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        var thumb = e.target.closest('img[data-action="zoom-image"]');
        if (thumb) {
          G.showImageLightbox(thumb.getAttribute('src'));
          return;
        }
        var btn = e.target.closest('button[data-action="see-more"]');
        if (!btn) return;
        var article = allArticles.find(function (a) { return String(a.id) === btn.getAttribute('data-id'); });
        if (article) openDetails(article);
      });
    }
  });
})();
