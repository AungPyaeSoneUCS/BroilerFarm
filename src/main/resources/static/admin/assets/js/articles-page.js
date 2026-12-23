/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Knowledge Articles (articles.jsp).

   Deliberately built as a near-mirror of breeds-page.js: same card grid, same
   dynamic filter-tab strip, same manage-categories dialog. The two pages are
   the same problem (admin-managed reference content, grouped by an
   admin-managed taxonomy) and should not look or behave like two different
   products.

   Article categories (အမျိုးအစား) are DATA, not a list in this file: they come
   from /api/v1/article-categories and drive the filter tabs, the card badges
   and the <select> in the write form. Adding one through the manage dialog
   makes a new tab appear -- here and on the farmer/buyer guides -- with no
   code change and no redeploy.
   ========================================================================== */
/* Wrapped in an IIFE -- this script now shares a page with breeds-page.js
   inside Content Library, and the two used to declare several identically-
   named top-level functions (apiFetch, escapeHtml, loadAll, onGridClick,
   ...). Without the wrapper, whichever script loaded second would silently
   overwrite the first's functions instead of throwing, since these were
   plain top-level `function` declarations. */
(function () {
const ARTICLES_API_BASE = "/api/v1/knowledge-posts";
const CATEGORIES_API_BASE = "/api/v1/article-categories";

let allCategories = [];

/* Articles with no category yet (written before categories existed, or left
   blank on purpose). They get their own tab instead of being hidden, so an
   admin can find and classify them. The tab only appears while such articles
   exist. */
const NO_CATEGORY = "__none__";
const NO_CATEGORY_LABEL = "အမျိုးအစား မသတ်မှတ်ရသေး";

let allArticles = [];
let articleToDeleteId = null;
// Tabs are keyed by category id (as a string, since it comes off a dataset),
// plus the two pseudo-keys "all" and NO_CATEGORY.
let currentCategory = "all";
let editingCategoryId = null;
let editingArticleId = null;

const articlesPager = window.AdminPagination.create({
  container: "#articlesPagination",
  pageSize: 12,
  pageSizeOptions: [12, 24, 48],
  scrollTarget: "#articleGrid",
  onChange: () => renderArticles(),
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("addArticleBtn").addEventListener("click", openAddArticleModal);
  document.getElementById("saveArticleBtn").addEventListener("click", onSaveArticle);
  document.getElementById("confirmDeleteArticle").addEventListener("click", onConfirmDelete);
  document.getElementById("articleGrid").addEventListener("click", onGridClick);
  document.getElementById("articleImageInput").addEventListener("change", onImagePreview);
  document.getElementById("articleDocumentInput").addEventListener("change", onDocumentSelect);
  document.getElementById("articleCategoryTabs").addEventListener("click", onCategoryTabClick);

  document.getElementById("manageCategoriesBtn").addEventListener("click", openCategoryManager);
  document.getElementById("categoryAddForm").addEventListener("submit", onAddCategory);
  document.getElementById("categoryManagerList").addEventListener("click", onCategoryListClick);

  loadAll();
});

// Categories first: the tabs and the form <select> are both built from them,
// and an article's card needs its category to exist before it can be labelled.
async function loadAll() {
  await loadCategories();
  await loadArticles();
}

/* ---------- Article category (အမျိုးအစား) tabs ---------- */

function findCategory(categoryId) {
  return allCategories.find((c) => String(c.id) === String(categoryId)) || null;
}

function categoryLabel(categoryId) {
  const category = findCategory(categoryId);
  return category ? category.name : NO_CATEGORY_LABEL;
}

function countIn(key) {
  if (key === "all") return allArticles.length;
  if (key === NO_CATEGORY) return allArticles.filter((a) => !a.categoryId).length;
  return allArticles.filter((a) => String(a.categoryId) === String(key)).length;
}

async function loadCategories() {
  try {
    const data = await apiFetch(CATEGORIES_API_BASE);
    allCategories = Array.isArray(data) ? data : [];
  } catch (err) {
    // A failed category fetch must not blank the page: the articles themselves
    // still render, just with every card reading as having no category.
    allCategories = [];
    console.error(err);
  }
}

// Rebuilt whenever the categories or the articles change so the counts stay
// true. The active tab is driven by currentCategory rather than by the DOM, so
// it survives a rebuild; the innerHTML comparison just avoids replacing the
// strip when nothing about it changed.
function renderCategoryTabs() {
  const host = document.getElementById("articleCategoryTabs");
  if (!host) return;

  const tabs = [{ key: "all", label: "အားလုံး", icon: "bi-grid" }].concat(
    allCategories.map((category) => ({
      key: String(category.id),
      label: category.name,
      icon: "bi-tag",
    }))
  );

  // Only offered while there is something in it -- a permanently empty
  // "no category" tab is just noise once everything is classified.
  if (countIn(NO_CATEGORY) > 0) {
    tabs.push({ key: NO_CATEGORY, label: NO_CATEGORY_LABEL, icon: "bi-question-circle" });
  }

  // The selected tab can disappear -- a category can be deleted, and the
  // "no category" tab goes away once the last such article is classified. Fall
  // back to "all" rather than filtering on a tab that is no longer on screen.
  if (!tabs.some((t) => t.key === currentCategory)) currentCategory = "all";

  const html = tabs
    .map((tab) => {
      const count = countIn(tab.key);
      return `<button type="button" data-category="${escapeHtml(tab.key)}"${tab.key === currentCategory ? ' class="active"' : ""}>
        <i class="bi ${tab.icon}"></i>
        <span>${escapeHtml(tab.label)}</span>
        <span class="tab-count">${myaNum(count)}</span>
      </button>`;
    })
    .join("");

  if (host.innerHTML !== html) host.innerHTML = html;
}

function onCategoryTabClick(e) {
  const btn = e.target.closest("button[data-category]");
  if (!btn) return;
  currentCategory = btn.dataset.category;
  document
    .querySelectorAll("#articleCategoryTabs button")
    .forEach((b) => b.classList.toggle("active", b === btn));
  articlesPager.reset();
  renderArticles();
}

// The form's dropdown, from the same fetched list as the tabs -- so a category
// added in the manage dialog is immediately selectable here too.
function populateCategorySelect() {
  const select = document.getElementById("articleCategoryInput");
  if (!select) return;
  const previous = select.value;
  select.innerHTML =
    `<option value="">${escapeHtml(NO_CATEGORY_LABEL)}</option>` +
    allCategories
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join("");
  // Keep the admin's choice across a refresh, unless that category is gone.
  if (previous && select.querySelector(`option[value="${previous}"]`)) {
    select.value = previous;
  }
}

/* ---------- Article category manager ---------- */

async function openCategoryManager() {
  await loadCategories();
  renderCategoryManager();
  populateCategorySelect();
  renderCategoryTabs();
  bootstrap.Modal.getOrCreateInstance(document.getElementById("categoryManagerModal")).show();
}

function renderCategoryManager() {
  const list = document.getElementById("categoryManagerList");
  if (!list) return;

  if (!allCategories.length) {
    list.innerHTML = `<li class="family-manager-empty">အမျိုးအစား မရှိသေးပါ။ အပေါ်တွင် ထည့်သွင်းပါ။</li>`;
    return;
  }

  list.innerHTML = allCategories
    .map((category) => {
      const inUse = category.articleCount > 0;
      // Delete is disabled rather than hidden when the category is in use, and
      // says why -- a button that always fails would be worse than none.
      const deleteBtn = inUse
        ? `<button class="btn btn-sm btn-danger" disabled
             title="ဆောင်းပါး ${myaNum(category.articleCount)} ခု ရှိနေသဖြင့် ဖျက်၍မရပါ"
             style="opacity:.5;cursor:not-allowed;"><i class="bi bi-trash"></i></button>`
        : `<button class="btn btn-sm btn-danger" data-action="delete-category" data-id="${category.id}"
             title="ဖျက်မည်"><i class="bi bi-trash"></i></button>`;

      if (String(editingCategoryId) === String(category.id)) {
        return `<li data-id="${category.id}">
          <input type="text" class="form-control" data-role="rename-input" maxlength="100"
                 value="${escapeHtml(category.name)}">
          <div class="family-manager-actions">
            <button class="btn btn-sm btn-gold" data-action="save-rename" data-id="${category.id}" title="သိမ်းမည်"><i class="bi bi-check-lg"></i></button>
            <button class="btn btn-sm btn-outline" data-action="cancel-rename" title="မလုပ်တော့ပါ"><i class="bi bi-x-lg"></i></button>
          </div>
        </li>`;
      }

      return `<li data-id="${category.id}">
        <span class="family-manager-name">${escapeHtml(category.name)}</span>
        <span class="family-manager-count">ဆောင်းပါး ${myaNum(category.articleCount)}</span>
        <div class="family-manager-actions">
          <button class="btn btn-sm btn-outline" data-action="rename" data-id="${category.id}" title="အမည်ပြောင်းရန်"><i class="bi bi-pencil"></i></button>
          ${deleteBtn}
        </div>
      </li>`;
    })
    .join("");
}

async function onAddCategory(e) {
  e.preventDefault();
  const input = document.getElementById("categoryNameInput");
  const name = input.value.trim();
  if (!name) {
    input.focus();
    return;
  }

  try {
    await apiFetch(CATEGORIES_API_BASE, "POST", { name: name });
    input.value = "";
    await refreshCategoriesEverywhere();
    input.focus();
  } catch (err) {
    // Duplicate names and blank names both come back with a Burmese message
    // from the server -- show that rather than a generic failure.
    window.AdminUI.toast(err.message || "အမျိုးအစား ထည့်၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

function onCategoryListClick(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;

  if (action === "rename") {
    editingCategoryId = btn.dataset.id;
    renderCategoryManager();
    const input = document.querySelector('#categoryManagerList input[data-role="rename-input"]');
    if (input) {
      input.focus();
      input.select();
    }
    return;
  }

  if (action === "cancel-rename") {
    editingCategoryId = null;
    renderCategoryManager();
    return;
  }

  if (action === "save-rename") {
    const input = document.querySelector('#categoryManagerList input[data-role="rename-input"]');
    saveCategoryRename(btn.dataset.id, input ? input.value.trim() : "");
    return;
  }

  if (action === "delete-category") {
    deleteCategory(btn.dataset.id);
  }
}

async function saveCategoryRename(categoryId, name) {
  if (!name) return;
  try {
    await apiFetch(`${CATEGORIES_API_BASE}/${categoryId}`, "PUT", { name: name });
    editingCategoryId = null;
    await refreshCategoriesEverywhere();
  } catch (err) {
    window.AdminUI.toast(err.message || "အမည်ပြောင်း၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

async function deleteCategory(categoryId) {
  const category = findCategory(categoryId);
  if (!category) return;
  const confirmed = await window.AdminUI.confirmAction({
    title: `'${category.name}' အမျိုးအစားကို ဖျက်မှာ သေချာပါသလား?`,
    confirmLabel: "ဖျက်မည်"
  });
  if (!confirmed) return;

  try {
    await apiFetch(`${CATEGORIES_API_BASE}/${categoryId}`, "DELETE");
    await refreshCategoriesEverywhere();
  } catch (err) {
    // The server refuses to delete a category that still has articles in it
    // and says how many -- surface that message verbatim.
    window.AdminUI.toast(err.message || "ဖျက်၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

// A category change moves through all four places it is visible: the manager
// list, the form dropdown, the tab strip and the cards (whose badges show the
// category name).
async function refreshCategoriesEverywhere() {
  await loadCategories();
  renderCategoryManager();
  populateCategorySelect();
  await loadArticles();
}

/* ---------- Articles ---------- */

async function loadArticles() {
  const grid = document.getElementById("articleGrid");
  grid.innerHTML = gridMessage("တင်နေသည်...");
  try {
    const data = await apiFetch(ARTICLES_API_BASE);
    allArticles = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : []);
    renderCategoryTabs();
    renderArticles();
  } catch (err) {
    grid.innerHTML = gridMessage("ဆောင်းပါးများကို မရယူနိုင်ပါ။", "var(--danger)");
    console.error(err);
  }
}

// Client-side over the full list -- the same shape as every other admin list
// page, and what lets a tab switch be instant rather than a round trip.
function filteredArticles() {
  if (currentCategory === "all") return allArticles;
  if (currentCategory === NO_CATEGORY) return allArticles.filter((a) => !a.categoryId);
  return allArticles.filter((a) => String(a.categoryId) === String(currentCategory));
}

function renderArticles() {
  const grid = document.getElementById("articleGrid");
  const rows = filteredArticles();
  const pageRows = articlesPager.paginate(rows);

  const countEl = document.getElementById("articleResultsCount");
  if (countEl) countEl.textContent = "ဆောင်းပါး " + myaNum(rows.length) + " ခု";

  if (!rows.length) {
    grid.innerHTML = allArticles.length
      ? emptyState("bi-inbox", "ဤအမျိုးအစားတွင် ဆောင်းပါး မရှိသေးပါ", "အခြားအမျိုးအစားကို ရွေးကြည့်ပါ။")
      : emptyState("bi-journal-richtext", "ဆောင်းပါး မရှိသေးပါ", "ညာဘက်အပေါ်ရှိ ခလုတ်ဖြင့် ဆောင်းပါးအသစ် စတင်ရေးသားပါ။");
    return;
  }

  grid.innerHTML = pageRows.map(renderArticleCard).join("");
}

// Same shape as renderBreedCard: media with a badge on it, a title, a clamped
// summary, then a footer. Author / date / status are deliberately absent.
function renderArticleCard(article) {
  const content = article.contentMy || "";

  const media = article.imageUrl
    ? `<img src="${escapeHtml(article.imageUrl)}" alt="${escapeHtml(article.titleMy)}" loading="lazy">`
    : `<div class="article-card-media-empty"><i class="bi bi-journal-richtext"></i></div>`;

  // "No category" reads as muted rather than as a colour of its own -- it is
  // an absence, not another category. categoryName rides along on the article
  // so a card labels itself even if the category list failed to load.
  const categoryName = article.categoryName || categoryLabel(article.categoryId);
  const categoryBadge = article.categoryId
    ? `<span class="badge badge-emerald article-category-badge"><i class="bi bi-tag"></i> ${escapeHtml(categoryName)}</span>`
    : `<span class="badge badge-muted article-category-badge">${escapeHtml(NO_CATEGORY_LABEL)}</span>`;

  const pdfChip = article.documentUrl
    ? `<span class="breed-stat"><i class="bi bi-file-earmark-pdf"></i>PDF</span>`
    : "";

  return `<article class="article-card" data-article-id="${article.id}">
    <div class="article-card-media">
      ${media}
      ${categoryBadge}
    </div>
    <div class="article-card-body">
      <h3 class="article-card-name">${escapeHtml(article.titleMy)}</h3>
      ${pdfChip ? `<div class="breed-card-stats">${pdfChip}</div>` : ""}
      <p class="article-card-desc${content ? "" : " article-card-desc-empty"}">${
        content ? escapeHtml(content) : "အကြောင်းအရာ ဖြည့်စွက်ထားခြင်း မရှိသေးပါ။"
      }</p>
    </div>
    <div class="article-card-footer">
      ${
        content
          ? `<button class="btn-link-see-more" data-action="see-more" data-id="${article.id}">အသေးစိတ်ဖတ်ရန်</button>`
          : "<span></span>"
      }
      <div class="article-card-actions">
        <button class="btn btn-sm btn-outline" data-action="edit" data-id="${article.id}" title="ပြင်ဆင်ရန်" aria-label="ပြင်ဆင်ရန်"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${article.id}" title="ဖျက်သိမ်းရန်" aria-label="ဖျက်သိမ်းရန်"><i class="bi bi-trash"></i></button>
      </div>
    </div>
  </article>`;
}

function onGridClick(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const article = allArticles.find((a) => String(a.id) === btn.dataset.id);
  if (!article) return;

  if (btn.dataset.action === "see-more") {
    openArticleDetailsModal(article);
  } else if (btn.dataset.action === "edit") {
    openEditArticleModal(article);
  } else if (btn.dataset.action === "delete") {
    articleToDeleteId = article.id;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("deleteArticleModal")).show();
  }
}

function openArticleDetailsModal(article) {
  const image = document.getElementById("articleDetailsImage");
  if (article.imageUrl) {
    image.src = article.imageUrl;
    image.style.display = "";
  } else {
    image.removeAttribute("src");
    image.style.display = "none";
  }

  document.getElementById("articleDetailsTitle").textContent = article.titleMy || "";
  document.getElementById("articleDetailsMeta").textContent =
    article.categoryName || categoryLabel(article.categoryId);
  document.getElementById("articleDetailsContent").textContent = article.contentMy || "";

  const doc = document.getElementById("articleDetailsDocumentLink");
  if (article.documentUrl) {
    doc.href = article.documentUrl;
    doc.style.display = "";
  } else {
    doc.removeAttribute("href");
    doc.style.display = "none";
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById("articleDetailsModal")).show();
}

/* ---------- Write form ---------- */

function resetArticleForm() {
  editingArticleId = null;
  document.getElementById("articleIdInput").value = "";
  document.getElementById("articleTitleMyInput").value = "";
  document.getElementById("articleContentMyInput").value = "";
  document.getElementById("articleImageInput").value = "";
  document.getElementById("articleImagePreviewWrap").style.display = "none";
  document.getElementById("articleDocumentInput").value = "";
  document.getElementById("articleDocumentCurrentWrap").style.display = "none";
  populateCategorySelect();
  document.getElementById("articleCategoryInput").value = "";
}

function openAddArticleModal() {
  resetArticleForm();
  // A new article defaults to the tab the admin is standing on, which is
  // almost always the one they mean.
  if (currentCategory !== "all" && currentCategory !== NO_CATEGORY) {
    document.getElementById("articleCategoryInput").value = currentCategory;
  }
  document.getElementById("articleModalTitle").textContent = "ဆောင်းပါးအသစ်ရေးရန်";
  bootstrap.Modal.getOrCreateInstance(document.getElementById("articleModal")).show();
}

function openEditArticleModal(article) {
  resetArticleForm();
  editingArticleId = article.id;
  document.getElementById("articleIdInput").value = article.id;
  document.getElementById("articleTitleMyInput").value = article.titleMy || "";
  document.getElementById("articleContentMyInput").value = article.contentMy || "";
  document.getElementById("articleCategoryInput").value = article.categoryId ? String(article.categoryId) : "";

  if (article.imageUrl) {
    document.getElementById("articleImagePreview").src = article.imageUrl;
    document.getElementById("articleImagePreviewWrap").style.display = "block";
  }
  if (article.documentUrl) {
    document.getElementById("articleDocumentCurrentLink").href = article.documentUrl;
    document.getElementById("articleDocumentCurrentWrap").style.display = "block";
  }

  document.getElementById("articleModalTitle").textContent = "ဆောင်းပါး ပြင်ဆင်ရန်";
  bootstrap.Modal.getOrCreateInstance(document.getElementById("articleModal")).show();
}

function onImagePreview(e) {
  const wrap = document.getElementById("articleImagePreviewWrap");
  if (!window.AdminUI.validateFileInput(e.target, [".jpg", ".jpeg", ".png"],
      "ဓာတ်ပုံဖိုင် အမျိုးအစား မှားနေပါသည်။ .jpg, .jpeg, .png ဖိုင်များသာ တင်နိုင်ပါသည်။")) {
    wrap.style.display = "none";
    return;
  }
  const file = e.target.files && e.target.files[0];
  const img = document.getElementById("articleImagePreview");
  if (!file) {
    wrap.style.display = "none";
    return;
  }
  if (img.dataset.objectUrl) URL.revokeObjectURL(img.dataset.objectUrl);
  const url = URL.createObjectURL(file);
  img.dataset.objectUrl = url;
  img.src = url;
  wrap.style.display = "block";
}

function onDocumentSelect(e) {
  window.AdminUI.validateFileInput(e.target, [".pdf"],
      "ဖိုင် အမျိုးအစား မှားနေပါသည်။ PDF ဖိုင်သာ တင်နိုင်ပါသည်။");
}

async function onSaveArticle() {
  const titleMy = document.getElementById("articleTitleMyInput").value.trim();
  const contentMy = document.getElementById("articleContentMyInput").value.trim();
  if (!titleMy || !contentMy) {
    window.AdminUI.toast("ခေါင်းစဉ်နှင့် အကြောင်းအရာ ဖြည့်စွက်ပါ။", null, "bi-exclamation-triangle-fill");
    return;
  }

  const formData = new FormData();
  formData.append("titleMy", titleMy);
  formData.append("contentMy", contentMy);
  // Omitted entirely when blank: an empty string would not bind to a Long and
  // the server reads a missing categoryId as "no category".
  const categoryId = document.getElementById("articleCategoryInput").value;
  if (categoryId) formData.append("categoryId", categoryId);

  const imageFile = document.getElementById("articleImageInput").files[0];
  if (imageFile) formData.append("image", imageFile);
  const documentFile = document.getElementById("articleDocumentInput").files[0];
  if (documentFile) formData.append("document", documentFile);

  const saveBtn = document.getElementById("saveArticleBtn");
  saveBtn.disabled = true;
  try {
    if (editingArticleId) {
      await apiFetchForm(`${ARTICLES_API_BASE}/${editingArticleId}`, "PUT", formData);
    } else {
      await apiFetchForm(ARTICLES_API_BASE, "POST", formData);
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById("articleModal")).hide();
    // Categories too, so the tab counts move with the article.
    await refreshCategoriesEverywhere();
  } catch (err) {
    window.AdminUI.toast(err.message || "ဆောင်းပါး သိမ်းဆည်း၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  } finally {
    saveBtn.disabled = false;
  }
}

async function onConfirmDelete() {
  if (articleToDeleteId == null) return;
  try {
    await apiFetch(`${ARTICLES_API_BASE}/${articleToDeleteId}`, "DELETE");
    articleToDeleteId = null;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("deleteArticleModal")).hide();
    await refreshCategoriesEverywhere();
  } catch (err) {
    window.AdminUI.toast(err.message || "ဆောင်းပါး ဖျက်သိမ်း၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

/* ---------- shared small helpers (same contracts as breeds-page.js) ---------- */

async function apiFetch(url, method = "GET", body = undefined) {
  const fetchFn = (window.AdminUI && window.AdminUI.authFetch) ? window.AdminUI.authFetch : fetch;

  const options = {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };

  const res = await fetchFn(url, options);
  if (!res.ok) {
    let message = `တောင်းဆိုမှု မအောင်မြင်ပါ (${res.status})`;
    try { message = (await res.json()).message || message; } catch (_) {}
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function apiFetchForm(url, method, formData) {
  const fetchFn = (window.AdminUI && window.AdminUI.authFetch) ? window.AdminUI.authFetch : fetch;

  const res = await fetchFn(url, { method, credentials: "include", body: formData });
  if (!res.ok) {
    let message = `တောင်းဆိုမှု မအောင်မြင်ပါ (${res.status})`;
    try { message = (await res.json()).message || message; } catch (_) {}
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

// grid-column:1/-1 so a status line spans the whole grid instead of sitting
// in the first cell of it.
function gridMessage(text, color) {
  return `<p class="text-center" style="grid-column:1/-1;padding:30px;color:${color || "var(--muted)"};">${escapeHtml(text)}</p>`;
}

function emptyState(icon, title, body) {
  return `<div class="empty-state">
    <i class="bi ${icon}"></i>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(body)}</p>
  </div>`;
}

function myaNum(value) {
  return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
}
})();
