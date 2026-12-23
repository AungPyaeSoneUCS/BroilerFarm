/**admin page */
/* Wrapped in an IIFE -- this script now shares a page with articles-page.js
   inside Content Library, which used to declare several identically-named
   top-level functions (apiFetch, escapeHtml, loadAll, onGridClick, ...).
   Without the wrapper, whichever script loaded second would silently
   overwrite the first's functions instead of throwing, since these were
   plain top-level `function` declarations. faqs-page.js already used this
   pattern; this just brings breeds-page.js in line with it. */
(function () {
const BREEDS_API_BASE = "/api/v1/breeds";
const FAMILIES_API_BASE = "/api/v1/breed-families";

/* Breed families (မျိုးရင်း) are DATA, not a list in this file: they come from
   /api/v1/breed-families and drive the filter tabs, the card badges and the
   <select> in the add/edit form. Adding one through the manage dialog makes a
   new tab appear -- no code change, no redeploy. */
let allFamilies = [];

/* Breeds with no family yet (created before families existed, or left
   blank on purpose). They get their own tab instead of being hidden, so an
   admin can find and classify them. The tab only appears while such breeds
   exist. */
const NO_FAMILY = "__none__";
const NO_FAMILY_LABEL = "မျိုးရင်း မသတ်မှတ်ရသေး";

let allBreeds = [];
let breedToDeleteId = null;
// Tabs are keyed by family id (as a string, since it comes off a dataset),
// plus the two pseudo-keys "all" and NO_FAMILY.
let currentFamily = "all";
let editingFamilyId = null;

const breedsPager = window.AdminPagination.create({
  container: "#breedsPagination",
  pageSize: 12,
  pageSizeOptions: [12, 24, 48],
  scrollTarget: "#breedGrid",
  onChange: () => renderBreeds(),
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("addBreedBtn").addEventListener("click", openAddBreedModal);
  document.getElementById("saveBreedBtn").addEventListener("click", onSaveBreed);
  document.getElementById("confirmDeleteBreed").addEventListener("click", onConfirmDelete);
  document.getElementById("breedGrid").addEventListener("click", onGridClick);
  document.getElementById("breedImageInput").addEventListener("change", onImagePreview);
  document.getElementById("breedFamilyTabs").addEventListener("click", onFamilyTabClick);

  document.getElementById("manageFamiliesBtn").addEventListener("click", openFamilyManager);
  document.getElementById("familyAddForm").addEventListener("submit", onAddFamily);
  document.getElementById("familyManagerList").addEventListener("click", onFamilyListClick);

  loadAll();
});

// Families first: the tabs and the form <select> are both built from them,
// and a breed's card needs its family to exist before it can be labelled.
async function loadAll() {
  await loadFamilies();
  await loadBreeds();
}

/* ---------- Breed family (မျိုးရင်း) tabs ---------- */

function findFamily(familyId) {
  return allFamilies.find((c) => String(c.id) === String(familyId)) || null;
}

function familyLabel(familyId) {
  const family = findFamily(familyId);
  return family ? family.name : NO_FAMILY_LABEL;
}

function countIn(key) {
  if (key === "all") return allBreeds.length;
  if (key === NO_FAMILY) return allBreeds.filter((b) => !b.familyId).length;
  return allBreeds.filter((b) => String(b.familyId) === String(key)).length;
}

async function loadFamilies() {
  try {
    const data = await apiFetch(FAMILIES_API_BASE);
    allFamilies = Array.isArray(data) ? data : [];
  } catch (err) {
    // A failed family fetch must not blank the page: the breeds themselves
    // still render, just with every card reading as having no family.
    allFamilies = [];
    console.error(err);
  }
}

// Rebuilt whenever the families or the breeds change so the counts stay
// true. The active tab is driven by currentFamily rather than by the DOM, so
// it survives a rebuild; the innerHTML comparison just avoids replacing the
// strip when nothing about it changed.
function renderFamilyTabs() {
  const host = document.getElementById("breedFamilyTabs");
  if (!host) return;

  const tabs = [{ key: "all", label: "အားလုံး", icon: "bi-grid" }].concat(
    allFamilies.map((family) => ({
      key: String(family.id),
      label: family.name,
      icon: "bi-tag",
    }))
  );

  // Only offered while there is something in it -- a permanently empty
  // "no family" tab is just noise once everything is classified.
  if (countIn(NO_FAMILY) > 0) {
    tabs.push({ key: NO_FAMILY, label: NO_FAMILY_LABEL, icon: "bi-question-circle" });
  }

  // The selected tab can disappear -- a family can be deleted, and the
  // "no family" tab goes away once the last such breed is classified. Fall
  // back to "all" rather than filtering on a tab that is no longer on screen.
  if (!tabs.some((t) => t.key === currentFamily)) currentFamily = "all";

  const html = tabs
    .map((tab) => {
      const count = countIn(tab.key);
      return `<button type="button" data-family="${escapeHtml(tab.key)}"${tab.key === currentFamily ? ' class="active"' : ""}>
        <i class="bi ${tab.icon}"></i>
        <span>${escapeHtml(tab.label)}</span>
        <span class="tab-count">${myaNum(count)}</span>
      </button>`;
    })
    .join("");

  if (host.innerHTML !== html) host.innerHTML = html;
}

function onFamilyTabClick(e) {
  const btn = e.target.closest("button[data-family]");
  if (!btn) return;
  currentFamily = btn.dataset.family;
  document
    .querySelectorAll("#breedFamilyTabs button")
    .forEach((b) => b.classList.toggle("active", b === btn));
  breedsPager.reset();
  renderBreeds();
}

// The form's dropdown, from the same fetched list as the tabs -- so a family
// added in the manage dialog is immediately selectable here too.
function populateFamilySelect() {
  const select = document.getElementById("breedFamilyInput");
  if (!select) return;
  const previous = select.value;
  select.innerHTML =
    `<option value="">${escapeHtml(NO_FAMILY_LABEL)}</option>` +
    allFamilies
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join("");
  // Keep the admin's choice across a refresh, unless that family is gone.
  if (previous && select.querySelector(`option[value="${previous}"]`)) {
    select.value = previous;
  }
}

/* ---------- Breed family manager ---------- */

async function openFamilyManager() {
  await loadFamilies();
  renderFamilyManager();
  populateFamilySelect();
  renderFamilyTabs();
  bootstrap.Modal.getOrCreateInstance(document.getElementById("familyManagerModal")).show();
}

function renderFamilyManager() {
  const list = document.getElementById("familyManagerList");
  if (!list) return;

  if (!allFamilies.length) {
    list.innerHTML = `<li class="family-manager-empty">မျိုးရင်း မရှိသေးပါ။ အပေါ်တွင် ထည့်သွင်းပါ။</li>`;
    return;
  }

  list.innerHTML = allFamilies
    .map((family) => {
      const inUse = family.breedCount > 0;
      // Delete is disabled rather than hidden when the family is in use, and
      // says why -- a button that always fails would be worse than none.
      const deleteBtn = inUse
        ? `<button class="btn btn-sm btn-danger" disabled
             title="ကြက်မျိုးစိတ် ${myaNum(family.breedCount)} မျိုး ရှိနေသဖြင့် ဖျက်၍မရပါ"
             style="opacity:.5;cursor:not-allowed;"><i class="bi bi-trash"></i></button>`
        : `<button class="btn btn-sm btn-danger" data-action="delete-family" data-id="${family.id}"
             title="ဖျက်မည်"><i class="bi bi-trash"></i></button>`;

      if (String(editingFamilyId) === String(family.id)) {
        return `<li data-id="${family.id}">
          <input type="text" class="form-control" data-role="rename-input" maxlength="100"
                 value="${escapeHtml(family.name)}">
          <div class="family-manager-actions">
            <button class="btn btn-sm btn-gold" data-action="save-rename" data-id="${family.id}" title="သိမ်းမည်"><i class="bi bi-check-lg"></i></button>
            <button class="btn btn-sm btn-outline" data-action="cancel-rename" title="မလုပ်တော့ပါ"><i class="bi bi-x-lg"></i></button>
          </div>
        </li>`;
      }

      return `<li data-id="${family.id}">
        <span class="family-manager-name">${escapeHtml(family.name)}</span>
        <span class="family-manager-count">မျိုးစိတ် ${myaNum(family.breedCount)}</span>
        <div class="family-manager-actions">
          <button class="btn btn-sm btn-outline" data-action="rename" data-id="${family.id}" title="အမည်ပြောင်းရန်"><i class="bi bi-pencil"></i></button>
          ${deleteBtn}
        </div>
      </li>`;
    })
    .join("");
}

async function onAddFamily(e) {
  e.preventDefault();
  const input = document.getElementById("familyNameInput");
  const name = input.value.trim();
  if (!name) {
    input.focus();
    return;
  }

  try {
    await apiFetch(FAMILIES_API_BASE, "POST", { name: name });
    input.value = "";
    await refreshFamiliesEverywhere();
    input.focus();
  } catch (err) {
    // Duplicate names and blank names both come back with a Burmese message
    // from the server -- show that rather than a generic failure.
    window.AdminUI.toast(err.message || "မျိုးရင်း ထည့်၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

function onFamilyListClick(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;

  if (action === "rename") {
    editingFamilyId = btn.dataset.id;
    renderFamilyManager();
    const input = document.querySelector('#familyManagerList input[data-role="rename-input"]');
    if (input) {
      input.focus();
      input.select();
    }
    return;
  }

  if (action === "cancel-rename") {
    editingFamilyId = null;
    renderFamilyManager();
    return;
  }

  if (action === "save-rename") {
    const input = document.querySelector('#familyManagerList input[data-role="rename-input"]');
    saveFamilyRename(btn.dataset.id, input ? input.value.trim() : "");
    return;
  }

  if (action === "delete-family") {
    deleteFamily(btn.dataset.id);
  }
}

async function saveFamilyRename(familyId, name) {
  if (!name) return;
  try {
    await apiFetch(`${FAMILIES_API_BASE}/${familyId}`, "PUT", { name: name });
    editingFamilyId = null;
    await refreshFamiliesEverywhere();
  } catch (err) {
    window.AdminUI.toast(err.message || "အမည်ပြောင်း၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

async function deleteFamily(familyId) {
  const family = findFamily(familyId);
  if (!family) return;
  const confirmed = await window.AdminUI.confirmAction({
    title: `'${family.name}' မျိုးရင်းကို ဖျက်မှာ သေချာပါသလား?`,
    confirmLabel: "ဖျက်မည်"
  });
  if (!confirmed) return;

  try {
    await apiFetch(`${FAMILIES_API_BASE}/${familyId}`, "DELETE");
    await refreshFamiliesEverywhere();
  } catch (err) {
    // The server refuses to delete a family that still has breeds in it and
    // says how many -- surface that message verbatim.
    window.AdminUI.toast(err.message || "ဖျက်၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  }
}

// A family change moves through all four places it is visible: the manager
// list, the form dropdown, the tab strip and the cards (whose badges show the
// family name).
async function refreshFamiliesEverywhere() {
  await loadFamilies();
  renderFamilyManager();
  populateFamilySelect();
  await loadBreeds();
}

async function loadBreeds() {
  const grid = document.getElementById("breedGrid");
  grid.innerHTML = gridMessage("တင်နေသည်...");
  try {
    const data = await apiFetch(BREEDS_API_BASE);
    // Defensive: handle either a raw array or a paginated {content: [...]} shape.
    allBreeds = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : []);
    allBreeds.sort((a, b) => b.id - a.id);
    renderFamilyTabs();
    renderBreeds();
  } catch (err) {
    grid.innerHTML = gridMessage("ကြက်မျိုးစိတ် အချက်အလက်များကို မရယူနိုင်ပါ။", "var(--danger)");
    console.error(err);
  }
}

// Client-side over the full list -- the same shape as every other admin list
// page, and what lets a tab switch be instant rather than a round trip.
function filteredBreeds() {
  if (currentFamily === "all") return allBreeds;
  if (currentFamily === NO_FAMILY) return allBreeds.filter((b) => !b.familyId);
  return allBreeds.filter((b) => String(b.familyId) === String(currentFamily));
}

function renderBreeds() {
  const grid = document.getElementById("breedGrid");
  const rows = filteredBreeds();
  const pageRows = breedsPager.paginate(rows);

  const countEl = document.getElementById("breedResultsCount");
  if (countEl) countEl.textContent = "မျိုးစိတ် " + myaNum(rows.length) + " မျိုး";

  if (!rows.length) {
    grid.innerHTML = allBreeds.length
      ? emptyState("bi-inbox", "ဤမျိုးရင်းတွင် မျိုးစိတ် မရှိသေးပါ", "အခြားမျိုးရင်းကို ရွေးကြည့်ပါ။")
      : emptyState("bi-egg-fried", "ကြက်မျိုးစိတ် မရှိသေးပါ", "ညာဘက်အပေါ်ရှိ ခလုတ်ဖြင့် မျိုးစိတ်အသစ် စတင်ထည့်သွင်းပါ။");
    return;
  }

  grid.innerHTML = pageRows.map(renderBreedCard).join("");
}

function renderBreedCard(breed) {
  const description = breed.description || "";

  // Clicking the thumbnail opens the full-size image in window.AdminUI's
  // shared lightbox (admin-common.js showImageLightbox, .image-lightbox-modal
  // in admin-theme.css) -- see data-action="zoom-image" in onGridClick below.
  // A previous attempt at this kept failing across several tries and was
  // replaced with a plain <a target="_blank">; that turned out to be a real
  // bug in showImageLightbox itself (it looked up the lightbox's <img> by id
  // before the lazy-build step that creates it, so the very first call threw
  // and the modal element was never created on any later call either), now
  // fixed there. Matches the farmer/guest "လေ့လာရန်" guide's identical
  // lightbox (shared/assets/js/guide-common.js) so breed photos look and
  // behave the same in both portals.
  const media = breed.imageUrl
    ? `<img src="${escapeHtml(breed.imageUrl)}" alt="${escapeHtml(breed.name)}" loading="lazy"
         class="breed-card-thumb" data-action="zoom-image" title="ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်">`
    : `<div class="breed-card-media-empty"><i class="bi bi-egg-fried"></i></div>`;

  // "No family" reads as muted rather than as a colour of its own -- it is
  // an absence, not another family. familyName rides along on the breed so
  // a card labels itself even if the family list failed to load.
  const familyName = breed.familyName || familyLabel(breed.familyId);
  const familyBadge = breed.familyId
    ? `<span class="badge badge-emerald breed-family-badge"><i class="bi bi-tag"></i> ${escapeHtml(familyName)}</span>`
    : `<span class="badge badge-muted breed-family-badge">${escapeHtml(NO_FAMILY_LABEL)}</span>`;

  // Only shown when it is ARCHIVED -- a badge on every active breed would be
  // noise on the common case.
  const statusBadge =
    breed.status === "ARCHIVED"
      ? `<span class="badge badge-danger-soft breed-status-badge">သိမ်းဆည်းထား</span>`
      : "";

  const stats = [];
  if (breed.avgMarketWeightKg != null) {
    stats.push(statChip("bi-speedometer2", myaNum(breed.avgMarketWeightKg) + " ကီလို"));
  }
  if (breed.growthPeriodDays != null) {
    stats.push(statChip("bi-calendar3", myaNum(breed.growthPeriodDays) + " ရက်"));
  }
  if (breed.fcr != null) {
    stats.push(statChip("bi-graph-down", "FCR " + myaNum(breed.fcr)));
  }
  // breed.origin (the scientific/family name) is deliberately not shown. It
  // stays on the entity and in BreedResponse -- this is a display decision,
  // not a data one -- but the card identifies a breed by its own name, photo
  // and family, and a taxonomic name alongside those was noise.

  return `<article class="breed-card" data-breed-id="${breed.id}">
    <div class="breed-card-media">
      ${media}
      ${familyBadge}
      ${statusBadge}
    </div>
    <div class="breed-card-body">
      <h3 class="breed-card-name">${escapeHtml(breed.name)}</h3>
      ${stats.length ? `<div class="breed-card-stats">${stats.join("")}</div>` : ""}
      <p class="breed-card-desc${description ? "" : " breed-card-desc-empty"}">${
        description ? escapeHtml(description) : "အကြောင်းအရာ ဖြည့်စွက်ထားခြင်း မရှိသေးပါ။"
      }</p>
    </div>
    <div class="breed-card-footer">
      ${
        description
          ? `<button class="btn-link-see-more" data-action="see-more" data-id="${breed.id}">အသေးစိတ်ကြည့်ရန်</button>`
          : "<span></span>"
      }
      <div class="breed-card-actions">
        <button class="btn btn-sm btn-outline" data-action="edit" data-id="${breed.id}" title="ပြင်ဆင်ရန်" aria-label="ပြင်ဆင်ရန်"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${breed.id}" title="ဖျက်သိမ်းရန်" aria-label="ဖျက်သိမ်းရန်"><i class="bi bi-trash"></i></button>
      </div>
    </div>
  </article>`;
}

function statChip(icon, text) {
  return `<span class="breed-stat"><i class="bi ${icon}"></i>${text}</span>`;
}

function onGridClick(e) {
  const thumb = e.target.closest('img[data-action="zoom-image"]');
  if (thumb) {
    window.AdminUI.showImageLightbox(thumb.getAttribute("src"));
    return;
  }

  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const breed = allBreeds.find(b => String(b.id) === btn.dataset.id);
  if (!breed) return;

  if (btn.dataset.action === "see-more") {
    openBreedDetailsModal(breed);
  } else if (btn.dataset.action === "edit") {
    openEditBreedModal(breed);
  } else if (btn.dataset.action === "delete") {
    breedToDeleteId = breed.id;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("deleteBreedModal")).show();
  }
}

function openBreedDetailsModal(breed) {
  document.getElementById("breedDetailsName").textContent = breed.name;

  const metaParts = [breed.familyName || NO_FAMILY_LABEL];
  if (breed.avgMarketWeightKg != null) metaParts.push("ပျမ်းမျှစျေးကွက်အလေးချိန်: " + myaNum(breed.avgMarketWeightKg) + " ကီလို");
  if (breed.growthPeriodDays != null) metaParts.push("ကြီးထွားကာလ: " + myaNum(breed.growthPeriodDays) + " ရက်");
  document.getElementById("breedDetailsMeta").textContent = metaParts.join(" · ");

  document.getElementById("breedDetailsDescription").textContent = breed.description || "";

  // Nested lightbox-over-an-open-modal: clicking this thumbnail opens the
  // full-size image in window.AdminUI.showImageLightbox on top of this
  // modal, exactly like postDetailPhoto in posts-page.js. An earlier attempt
  // at this looked unreliable, but that traced back to a real ordering bug
  // in showImageLightbox itself (see the comment in renderBreedCard above),
  // not to the nested-modal approach -- Bootstrap stacks each modal and its
  // backdrop at the end of <body>, so a second modal opened from inside a
  // first paints above it cleanly, and closing it just reveals the first
  // again, unchanged, underneath.
  const img = document.getElementById("breedDetailsImage");
  if (breed.imageUrl) {
    img.src = breed.imageUrl;
    img.style.display = "";
    img.style.cursor = "zoom-in";
    img.title = "ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်";
    img.onclick = () => window.AdminUI.showImageLightbox(breed.imageUrl);
  } else {
    img.style.display = "none";
    img.style.cursor = "";
    img.title = "";
    img.onclick = null;
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById("breedDetailsModal")).show();
}

function openAddBreedModal() {
  populateFamilySelect();
  document.getElementById("breedModalTitle").textContent = "မျိုးစိတ်အသစ်ထည့်ရန်";
  document.getElementById("breedIdInput").value = "";
  document.getElementById("breedNameInput").value = "";
  // Pre-selected to the tab the admin is standing on -- adding a breed while
  // filtered to "ဉစားကြက်" almost always means adding one of those. "All" and
  // the "no family" tab both leave it blank rather than guessing.
  document.getElementById("breedFamilyInput").value = findFamily(currentFamily) ? currentFamily : "";
  document.getElementById("breedWeightInput").value = "";
  document.getElementById("breedGrowthInput").value = "";
  document.getElementById("breedDescriptionInput").value = "";
  document.getElementById("breedImageInput").value = "";
  document.getElementById("breedImagePreviewWrap").style.display = "none";
  bootstrap.Modal.getOrCreateInstance(document.getElementById("breedModal")).show();
}

function openEditBreedModal(breed) {
  populateFamilySelect();
  document.getElementById("breedModalTitle").textContent = "မျိုးစိတ်အချက်အလက် ပြင်ဆင်ရန်";
  document.getElementById("breedIdInput").value = breed.id;
  document.getElementById("breedNameInput").value = breed.name || "";
  document.getElementById("breedFamilyInput").value = breed.familyId || "";
  document.getElementById("breedWeightInput").value = breed.avgMarketWeightKg != null ? breed.avgMarketWeightKg : "";
  document.getElementById("breedGrowthInput").value = breed.growthPeriodDays != null ? breed.growthPeriodDays : "";
  document.getElementById("breedDescriptionInput").value = breed.description || "";
  document.getElementById("breedImageInput").value = "";

  const previewWrap = document.getElementById("breedImagePreviewWrap");
  if (breed.imageUrl) {
    document.getElementById("breedImagePreview").src = breed.imageUrl;
    previewWrap.style.display = "";
  } else {
    previewWrap.style.display = "none";
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById("breedModal")).show();
}

function onImagePreview(e) {
  if (!window.AdminUI.validateFileInput(e.target, [".jpg", ".jpeg", ".png"],
      "ဓာတ်ပုံဖိုင် အမျိုးအစား မှားနေပါသည်။ .jpg, .jpeg, .png ဖိုင်များသာ တင်နိုင်ပါသည်။")) {
    document.getElementById("breedImagePreviewWrap").style.display = "none";
    return;
  }
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById("breedImagePreview").src = reader.result;
    document.getElementById("breedImagePreviewWrap").style.display = "";
  };
  reader.readAsDataURL(file);
}

async function onSaveBreed() {
  const id = document.getElementById("breedIdInput").value;
  const name = document.getElementById("breedNameInput").value.trim();
  if (!name) {
    window.AdminUI.toast("မျိုးစိတ်အမည် ဖြည့်ပါ။", null, "bi-exclamation-triangle-fill");
    return;
  }

  const formData = new FormData();
  formData.append("name", name);
  // Sent even when blank: an empty multipart field binds to a null Long, which
  // is how the family gets cleared back to "no family".
  formData.append("familyId", document.getElementById("breedFamilyInput").value);
  formData.append("avgMarketWeightKg", document.getElementById("breedWeightInput").value || "");
  formData.append("growthPeriodDays", document.getElementById("breedGrowthInput").value || "");
  formData.append("description", document.getElementById("breedDescriptionInput").value.trim());
  const image = document.getElementById("breedImageInput").files[0];
  if (image) formData.append("image", image);

  try {
    if (id) {
      await apiFetchForm(`${BREEDS_API_BASE}/${id}`, "PUT", formData);
    } else {
      await apiFetchForm(BREEDS_API_BASE, "POST", formData);
    }
    bootstrap.Modal.getInstance(document.getElementById("breedModal"))?.hide();
    await loadBreeds();
  } catch (err) {
    window.AdminUI.toast(err.message || "မျိုးစိတ်အချက်အလက်ကို မသိမ်းဆည်းနိုင်ပါ။", null, "bi-exclamation-triangle-fill");
  }
}

async function onConfirmDelete() {
  if (!breedToDeleteId) return;
  try {
    await apiFetch(`${BREEDS_API_BASE}/${breedToDeleteId}`, "DELETE");
    bootstrap.Modal.getInstance(document.getElementById("deleteBreedModal"))?.hide();
    await loadBreeds();
  } catch (err) {
    window.AdminUI.toast(err.message || "ဖျက်သိမ်းခြင်း မအောင်မြင်ပါ။", null, "bi-exclamation-triangle-fill");
  } finally {
    breedToDeleteId = null;
  }
}

/* ---------- Shared Helpers (AdminUI-aware pattern) ---------- */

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
