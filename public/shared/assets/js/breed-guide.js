/**shared page */
/* ==========================================================================
   Broiler Farming System — ကြက်မျိုးစိတ်များ guide (read-only).

   Drives farmer/breeds.jsp and guest/breeds.jsp from one file, so the two
   audiences cannot drift apart. Same card design and same filter-tab strip as
   the admin Breeds page (admin/assets/js/breeds-page.js) -- what is missing is
   every write path: no add button, no Edit, no Delete, no manage-families
   dialog. Farmer and buyer accounts cannot write to this reference data.

   Requires shared/assets/js/guide-common.js and burmese-numerals.js first.
   ========================================================================== */

(function () {
  var G = window.GuideCommon;

  var BREEDS_API = '/api/v1/breeds';
  var FAMILIES_API = '/api/v1/breed-families';

  var NO_FAMILY = '__none__';
  var NO_FAMILY_LABEL = 'မျိုးရင်း မသတ်မှတ်ရသေး';

  var allFamilies = [];
  var allBreeds = [];
  var currentFamily = 'all';

  function findFamily(familyId) {
    for (var i = 0; i < allFamilies.length; i++) {
      if (String(allFamilies[i].id) === String(familyId)) return allFamilies[i];
    }
    return null;
  }

  function familyLabel(familyId) {
    var family = findFamily(familyId);
    return family ? family.name : NO_FAMILY_LABEL;
  }

  function countIn(key) {
    if (key === 'all') return allBreeds.length;
    if (key === NO_FAMILY) {
      return allBreeds.filter(function (b) { return !b.familyId; }).length;
    }
    return allBreeds.filter(function (b) { return String(b.familyId) === String(key); }).length;
  }

  function renderTabs() {
    var groups = [{ key: 'all', label: 'အားလုံး', icon: 'bi-grid' }];
    allFamilies.forEach(function (family) {
      groups.push({ key: String(family.id), label: family.name, icon: 'bi-tag' });
    });
    // Only offered while there is something in it, exactly as on the admin page.
    if (countIn(NO_FAMILY) > 0) {
      groups.push({ key: NO_FAMILY, label: NO_FAMILY_LABEL, icon: 'bi-question-circle' });
    }

    var stillThere = groups.some(function (g) { return g.key === currentFamily; });
    if (!stillThere) currentFamily = 'all';

    G.renderTabs(document.getElementById('breedFamilyTabs'), groups, currentFamily, countIn);
  }

  function filtered() {
    if (currentFamily === 'all') return allBreeds;
    if (currentFamily === NO_FAMILY) {
      return allBreeds.filter(function (b) { return !b.familyId; });
    }
    return allBreeds.filter(function (b) { return String(b.familyId) === String(currentFamily); });
  }

  function statChip(icon, text) {
    return '<span class="breed-stat"><i class="bi ' + icon + '"></i>' + text + '</span>';
  }

  // Byte-for-byte the admin card minus the actions block in the footer, plus
  // a data-action="zoom-image" marker on the thumbnail: the grid's click
  // listener below opens it in G.showImageLightbox (guide-common.js) on
  // click. The admin grid itself dropped a lightbox here in favour of a
  // plain new-tab link after it kept failing there, but that failure was
  // specific to a thumbnail nested inside an already-open edit form; this
  // grid is a plain top-level page section, so the same lightbox used
  // reliably elsewhere (breedDetailsImage below, posts-page.js) applies
  // cleanly here too.
  function renderCard(breed) {
    var description = breed.description || '';

    var media = breed.imageUrl
      ? '<img src="' + G.escapeHtml(breed.imageUrl) + '" alt="' + G.escapeHtml(breed.name) +
        '" loading="lazy" class="breed-card-thumb" data-action="zoom-image" title="ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်">'
      : '<div class="breed-card-media-empty"><i class="bi bi-egg-fried"></i></div>';

    var familyName = breed.familyName || familyLabel(breed.familyId);
    var familyBadge = breed.familyId
      ? '<span class="badge badge-emerald breed-family-badge"><i class="bi bi-tag"></i> ' + G.escapeHtml(familyName) + '</span>'
      : '<span class="badge badge-muted breed-family-badge">' + G.escapeHtml(NO_FAMILY_LABEL) + '</span>';

    var stats = [];
    if (breed.avgMarketWeightKg != null) {
      stats.push(statChip('bi-speedometer2', G.myaNum(breed.avgMarketWeightKg) + ' ကီလို'));
    }
    if (breed.growthPeriodDays != null) {
      stats.push(statChip('bi-calendar3', G.myaNum(breed.growthPeriodDays) + ' ရက်'));
    }
    if (breed.fcr != null) {
      stats.push(statChip('bi-graph-down', 'FCR ' + G.myaNum(breed.fcr)));
    }

    return '<article class="breed-card" data-breed-id="' + breed.id + '">' +
      '<div class="breed-card-media">' + media + familyBadge + '</div>' +
      '<div class="breed-card-body">' +
      '<h3 class="breed-card-name">' + G.escapeHtml(breed.name) + '</h3>' +
      (stats.length ? '<div class="breed-card-stats">' + stats.join('') + '</div>' : '') +
      '<p class="breed-card-desc' + (description ? '' : ' breed-card-desc-empty') + '">' +
      (description ? G.escapeHtml(description) : 'အကြောင်းအရာ ဖြည့်စွက်ထားခြင်း မရှိသေးပါ။') +
      '</p>' +
      '</div>' +
      '<div class="breed-card-footer">' +
      (description
        ? '<button class="btn-link-see-more" data-action="see-more" data-id="' + breed.id + '">အသေးစိတ်ကြည့်ရန်</button>'
        : '<span></span>') +
      '</div>' +
      '</article>';
  }

  // Created on first render so the grid element definitely exists. A page that
  // sets no data-page-size gets a pass-through stub -- see G.optionalPager.
  var pager = null;

  function render() {
    var grid = document.getElementById('breedGrid');
    if (!grid) return;
    if (!pager) pager = G.optionalPager(grid, render);

    var rows = filtered();
    var countEl = document.getElementById('breedResultsCount');
    if (countEl) countEl.textContent = 'မျိုးစိတ် ' + G.myaNum(rows.length) + ' မျိုး';

    if (!rows.length) {
      grid.innerHTML = allBreeds.length
        ? G.emptyState('bi-inbox', 'ဤမျိုးရင်းတွင် မျိုးစိတ် မရှိသေးပါ', 'အခြားမျိုးရင်းကို ရွေးကြည့်ပါ။')
        : G.emptyState('bi-egg-fried', 'ကြက်မျိုးစိတ် မရှိသေးပါ', 'စီမံခန့်ခွဲသူက ထည့်သွင်းပြီးပါက ဤနေရာတွင် ပေါ်လာပါမည်။');
      pager.paginate([]);   // clears the control when a filter empties the list
      return;
    }

    // paginate() also redraws/hides the control and clamps the page index, so a
    // filter change that shrinks the list falls back to the new last page.
    grid.innerHTML = pager.paginate(rows).map(renderCard).join('');
  }

  function openDetails(breed) {
    var image = document.getElementById('breedDetailsImage');
    if (image) {
      if (breed.imageUrl) {
        image.src = breed.imageUrl;
        image.style.display = '';
        // Same nested-lightbox-over-an-open-modal pattern as
        // posts-page.js's postDetailPhoto -- clicking this thumbnail opens
        // the full-size image in G.showImageLightbox on top of this modal.
        image.style.cursor = 'zoom-in';
        image.title = 'ဓာတ်ပုံ အပြည့်အစုံကြည့်ရန်';
        image.onclick = function () { G.showImageLightbox(breed.imageUrl); };
      } else {
        image.removeAttribute('src');
        image.style.display = 'none';
        image.style.cursor = '';
        image.title = '';
        image.onclick = null;
      }
    }

    var nameEl = document.getElementById('breedDetailsName');
    if (nameEl) nameEl.textContent = breed.name || '';

    var metaParts = [breed.familyName || familyLabel(breed.familyId)];
    if (breed.avgMarketWeightKg != null) metaParts.push(G.myaNum(breed.avgMarketWeightKg) + ' ကီလို');
    if (breed.growthPeriodDays != null) metaParts.push(G.myaNum(breed.growthPeriodDays) + ' ရက်');
    var metaEl = document.getElementById('breedDetailsMeta');
    if (metaEl) metaEl.textContent = metaParts.join(' · ');

    var descEl = document.getElementById('breedDetailsDescription');
    if (descEl) descEl.textContent = breed.description || '';

    G.showModal('breedDetailsModal');
  }

  function load() {
    var grid = document.getElementById('breedGrid');
    if (grid) grid.innerHTML = G.gridMessage('တင်နေသည်...');

    // Families first: a card needs its family to exist before it can be
    // labelled. A failed family fetch is survivable -- the breeds still render.
    G.getJson(FAMILIES_API)
      .then(function (data) { allFamilies = Array.isArray(data) ? data : []; })
      .catch(function () { allFamilies = []; })
      .then(function () { return G.getJson(BREEDS_API); })
      .then(function (data) {
        allBreeds = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : []);
        allBreeds.sort(function (a, b) { return b.id - a.id; });
        renderTabs();
        render();
      })
      .catch(function (err) {
        if (grid) grid.innerHTML = G.gridMessage('ကြက်မျိုးစိတ် အချက်အလက်များကို မရယူနိုင်ပါ။', 'var(--danger)');
        console.error(err);
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    load();

    var tabs = document.getElementById('breedFamilyTabs');
    if (tabs) {
      tabs.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-key]');
        if (!btn) return;
        currentFamily = btn.getAttribute('data-key');
        tabs.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        render();
      });
    }

    var grid = document.getElementById('breedGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        var thumb = e.target.closest('img[data-action="zoom-image"]');
        if (thumb) {
          G.showImageLightbox(thumb.getAttribute('src'));
          return;
        }
        var btn = e.target.closest('button[data-action="see-more"]');
        if (!btn) return;
        var breed = allBreeds.find(function (b) { return String(b.id) === btn.getAttribute('data-id'); });
        if (breed) openDetails(breed);
      });
    }
  });
})();
