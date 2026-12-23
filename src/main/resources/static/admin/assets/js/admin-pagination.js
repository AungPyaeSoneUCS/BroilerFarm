/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Shared pagination control for every admin list page.

   Two modes, one look:

   1. CLIENT MODE -- the page already holds the whole collection in memory
      (it needs to, because the filter tabs and the search box are applied
      client-side). Call paginate(filteredArray); it returns just the slice
      for the current page and renders the control underneath.

        var pager = AdminPagination.create({ container: '#postsPagination',
                                             pageSize: 6,
                                             onChange: render });
        function render() {
          var rows = pager.paginate(applyFilters(allRows));
          ...
        }

   2. SERVER MODE -- the endpoint returns a Spring Data Page (e.g. the
      feedback page). Call renderPage(springPage) after each fetch and read
      getPage() when building the next request URL.

   Why the page index lives in the module rather than in each page's own
   state: most admin pages re-poll every 3 seconds and re-render from
   scratch. Keeping the index here means a poll tick redraws the page the
   admin is actually looking at instead of snapping back to page 1. For the
   same reason paginate() clamps -- when a filter or a deletion shrinks the
   collection past the current page, it falls back to the new last page
   instead of rendering an empty list.
   ========================================================================== */

(function () {

  var DEFAULT_PAGE_SIZE = 10;
  // Neighbours shown either side of the current page before collapsing the
  // rest into an ellipsis.
  var PAGE_WINDOW = 1;

  var LABELS = {
    prev: 'ရှေ့သို့',
    next: 'နောက်သို့',
    perPage: 'တစ်မျက်နှာလျှင်',
    // "{from}-{to} / {total} ခု"
    summary: function (from, to, total) {
      return num(from) + '–' + num(to) + ' / ' + num(total) + ' ခု';
    }
  };

  function num(value) {
    return window.BurmeseNumerals
      ? window.BurmeseNumerals.toBurmeseDigits(value)
      : String(value);
  }

  function resolveElement(target) {
    if (!target) return null;
    return typeof target === 'string' ? document.querySelector(target) : target;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  // First page, last page, and PAGE_WINDOW neighbours around the current one;
  // everything collapsed in between becomes a single '...' entry.
  function pageNumbers(current, totalPages) {
    var wanted = [0, totalPages - 1];
    for (var offset = -PAGE_WINDOW; offset <= PAGE_WINDOW; offset++) {
      wanted.push(current + offset);
    }
    var visible = wanted
      .filter(function (page) { return page >= 0 && page < totalPages; })
      .sort(function (a, b) { return a - b; })
      .filter(function (page, index, all) { return index === 0 || page !== all[index - 1]; });

    var items = [];
    visible.forEach(function (page, index) {
      if (index > 0 && page - visible[index - 1] > 1) items.push('ellipsis');
      items.push(page);
    });
    return items;
  }

  function create(options) {
    var settings = options || {};
    var container = resolveElement(settings.container);
    var pageSizeOptions = settings.pageSizeOptions || null;
    var scrollTarget = settings.scrollTarget || null;

    var pageSize = settings.pageSize || DEFAULT_PAGE_SIZE;
    var currentPage = 0;
    var totalPages = 1;
    var totalItems = 0;

    function emitChange() {
      if (typeof settings.onChange === 'function') settings.onChange(currentPage, pageSize);
    }

    // Bring the top of the list back into view -- without this, paging from
    // the control at the bottom of a long table leaves the admin looking at
    // the footer of the page they just left.
    function scrollToTop() {
      var target = resolveElement(scrollTarget);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function goTo(page) {
      var next = clamp(page, 0, Math.max(totalPages - 1, 0));
      if (next === currentPage) return;
      currentPage = next;
      emitChange();
      scrollToTop();
    }

    function buttonHtml(label, page, opts) {
      var config = opts || {};
      var classes = ['pager-btn'];
      if (config.active) classes.push('active');
      if (config.icon) classes.push('pager-btn-icon');
      return '<button type="button" class="' + classes.join(' ') + '"' +
        ' data-page="' + page + '"' +
        (config.disabled ? ' disabled' : '') +
        (config.title ? ' title="' + config.title + '" aria-label="' + config.title + '"' : '') +
        (config.active ? ' aria-current="page"' : '') +
        '>' + label + '</button>';
    }

    function smallestPageSize() {
      if (!pageSizeOptions || !pageSizeOptions.length) return pageSize;
      return Math.min.apply(null, pageSizeOptions);
    }

    function pageSizeHtml() {
      if (!pageSizeOptions || !pageSizeOptions.length) return '';
      var opts = pageSizeOptions.map(function (size) {
        return '<option value="' + size + '"' + (size === pageSize ? ' selected' : '') + '>' + num(size) + '</option>';
      }).join('');
      return '<label class="pager-size">' +
        '<span>' + LABELS.perPage + '</span>' +
        '<select class="form-select form-select-sm" data-role="page-size">' + opts + '</select>' +
        '</label>';
    }

    function draw() {
      if (!container) return;

      // Nothing to page through: no control at all, so a short list doesn't
      // grow a permanent "page 1 of 1" footer. The test is against the
      // *smallest* offered page size rather than the current one, so that
      // picking a large size and collapsing the list to one page still
      // leaves the selector on screen to pick a smaller size again.
      if (totalItems === 0 || (totalPages <= 1 && totalItems <= smallestPageSize())) {
        container.innerHTML = '';
        container.hidden = true;
        return;
      }
      container.hidden = false;

      var from = totalItems === 0 ? 0 : currentPage * pageSize + 1;
      var to = Math.min((currentPage + 1) * pageSize, totalItems);

      var pagesHtml = pageNumbers(currentPage, totalPages).map(function (entry) {
        if (entry === 'ellipsis') return '<span class="pager-ellipsis">&hellip;</span>';
        return buttonHtml(num(entry + 1), entry, { active: entry === currentPage });
      }).join('');

      container.innerHTML =
        '<nav class="pagination-bar" role="navigation">' +
        '<span class="pager-summary">' + LABELS.summary(from, to, totalItems) + '</span>' +
        '<div class="pager">' +
        buttonHtml('<i class="bi bi-chevron-left"></i>', currentPage - 1,
          { icon: true, disabled: currentPage === 0, title: LABELS.prev }) +
        pagesHtml +
        buttonHtml('<i class="bi bi-chevron-right"></i>', currentPage + 1,
          { icon: true, disabled: currentPage >= totalPages - 1, title: LABELS.next }) +
        '</div>' +
        pageSizeHtml() +
        '</nav>';
    }

    // Client mode: hand it the already-filtered collection, get back the
    // slice to render.
    function paginate(items) {
      var all = items || [];
      totalItems = all.length;
      totalPages = Math.max(Math.ceil(totalItems / pageSize), 1);
      // A filter change or a deletion can leave the current page past the
      // end -- fall back to the new last page rather than rendering blank.
      currentPage = clamp(currentPage, 0, totalPages - 1);
      draw();
      return all.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
    }

    // Server mode: feed it the Spring Data Page envelope after each fetch.
    function renderPage(springPage) {
      var page = springPage || {};
      totalItems = typeof page.totalElements === 'number' ? page.totalElements : 0;
      totalPages = Math.max(page.totalPages || 1, 1);
      currentPage = clamp(typeof page.number === 'number' ? page.number : currentPage, 0, totalPages - 1);
      if (page.size) pageSize = page.size;
      draw();
    }

    if (container) {
      container.addEventListener('click', function (event) {
        var btn = event.target.closest('button[data-page]');
        if (!btn || btn.disabled) return;
        goTo(Number(btn.getAttribute('data-page')));
      });
      container.addEventListener('change', function (event) {
        var select = event.target.closest('select[data-role="page-size"]');
        if (!select) return;
        pageSize = Number(select.value) || DEFAULT_PAGE_SIZE;
        currentPage = 0;
        emitChange();
      });
    }

    return {
      paginate: paginate,
      renderPage: renderPage,
      getPage: function () { return currentPage; },
      getPageSize: function () { return pageSize; },
      setPage: function (page) { goTo(page); },
      // Back to page 1 without firing onChange -- for when the caller is
      // about to re-render anyway (e.g. a filter or search change).
      reset: function () { currentPage = 0; }
    };
  }

  window.AdminPagination = { create: create };
})();
