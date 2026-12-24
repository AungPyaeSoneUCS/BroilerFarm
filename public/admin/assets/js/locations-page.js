/**admin page */
/* ==========================================================================
   Broiler Farming System — Admin Frontend
   Locations (locations.jsp) — grouped view of farmers by registration
   location, backed by GET /api/v1/admin/locations (AdminLocationController).
   The endpoint returns every location's owner list up front, so selecting
   a row/bar/slice is instant (just re-rendering cached data) rather than
   firing a new request per click.

   A Chart.js pie chart (Farm Count share, one slice per region that has at
   least one farm, by its exact name) is the primary view. This used to cap
   at the top 6 regions plus an "Other" bucket for the rest -- past ~6-7
   slices a pie stops being readable, and folding the tail into "Other" was
   ALSO how invalid location data (test accounts, corrupted strings) quietly
   hid itself before LocationSummaryServiceImpl started filtering it out at
   the source. By explicit product decision the bucket is gone entirely now:
   every region with farmers gets its own named slice, however many there
   are (up to all 15 possible Regions/States/the Union Territory). See
   CATEGORICAL's own comment below for the real tradeoff that came with
   that choice -- past 8 slices, color alone stops being a reliable
   colorblind-safe identity channel, which is why this chart never leans on
   color alone: the legend, tooltip, and table below all repeat every
   region's exact name in text.

   A collapsed table underneath is the chart's accessible twin: every number
   the chart shows must stay reachable without hovering it, so nothing here is
   chart-only data. The grouped bar chart (Farmer Count vs Farm Count per
   region) that used to sit above the pie has been removed -- the pie plus
   the table below it now carry that comparison alone.
   ========================================================================== */

(function () {
  var locations = [];
  var selectedLocation = null;
  var regionChart = null;

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  var MYANMAR_DIGITS = { '0':'၀','1':'၁','2':'၂','3':'၃','4':'၄',
    '5':'၅','6':'၆','7':'၇','8':'၈','9':'၉' };

  // Renders any number using Myanmar numerals (၀-၉) instead of 0-9.
  function myaNum(value) {
    return String(value).replace(/[0-9]/g, function (d) { return MYANMAR_DIGITS[d]; });
  }

  function populateLocationSelect() {
    var select = document.getElementById('locationSelect');
    var options = ['<option value="">-- ဒေသအားလုံး --</option>'].concat(
      locations.map(function (loc) {
        return '<option value="' + escapeHtml(loc.location) + '">' + escapeHtml(loc.location) + '</option>';
      })
    );
    select.innerHTML = options.join('');
  }

  /* ---------- Table view (the charts' accessible twin) ---------- */

  function renderTableView() {
    var tbody = document.getElementById('locationsTableBody');

    if (!locations.length) {
      tbody.innerHTML = '<tr><td colspan="3" class="text-center" style="padding:30px;color:var(--muted);">ကြက်မွေးသူ တည်နေရာ မရှိသေးပါ</td></tr>';
      return;
    }

    tbody.innerHTML = locations.map(function (loc) {
      var isActive = loc.location === selectedLocation;
      return '<tr data-location="' + escapeHtml(loc.location) + '" class="' + (isActive ? 'table-active' : '') + '" style="cursor:pointer;">' +
        '<td data-label="ဒေသ" style="font-weight:600;">' + escapeHtml(loc.location) + '</td>' +
        '<td class="text-end num-cell" data-label="ကြက်မွေးသူအရေအတွက်">' + myaNum(loc.farmerCount) + '</td>' +
        '<td class="text-end num-cell" data-label="စုစုပေါင်းခြံများ">' + myaNum(loc.totalFarmCount) + '</td>' +
        '</tr>';
    }).join('');

    var countEl = document.getElementById('locationResultsCount');
    if (countEl) countEl.textContent = myaNum(locations.length) + ' ဒေသ တွေ့ရှိသည်';
  }

  function showTableView() {
    document.getElementById('locationsTableCard').style.display = '';
    var btn = document.getElementById('toggleTableViewBtn');
    btn.setAttribute('aria-expanded', 'true');
    btn.querySelector('span').textContent = 'ဇယားကို ဖျောက်ရန်';
  }

  function hideTableView() {
    document.getElementById('locationsTableCard').style.display = 'none';
    var btn = document.getElementById('toggleTableViewBtn');
    btn.setAttribute('aria-expanded', 'false');
    btn.querySelector('span').textContent = 'ဇယားအဖြစ် ကြည့်ရန်';
  }

  function toggleTableView() {
    var hidden = document.getElementById('locationsTableCard').style.display === 'none';
    if (hidden) showTableView(); else hideTableView();
  }

  /* ---------- Charts ---------- */

  // Reads the admin theme's own CSS custom properties at render time rather
  // than hard-coding hex values here. admin-theme.css's --emerald-*/--gold-*
  // names are historical -- tokens.css (loaded after it, so it wins the
  // cascade) now aliases them onto a warm brown/amber brand ramp instead, so
  // a value copied from either file by eye would already be stale relative
  // to whichever one currently wins. Reading getComputedStyle stays correct
  // regardless of which file is winning.
  function cssVar(name, fallback) {
    var value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return value && value.trim() ? value.trim() : fallback;
  }

  // Slots 1-8 are the app's validated 8-hue categorical set (fixed order,
  // checked against this project's dataviz-skill validator for CVD
  // separation). This chart shows one slice per region with farmers, up to
  // all 15 possible Myanmar Regions/States/Union Territory -- by explicit
  // choice, it is NOT capped or folded into an "Other" bucket -- so slots
  // 9-15 exist to cover the rest. Those seven are a good-faith, visually
  // spread EXTENSION beyond the validated set, not independently
  // CVD-checked: past 8 series, no ordering of any hue set clears this
  // project's own colorblind-safety floor (see the dataviz skill's
  // series-count ladder), so slices 9+ are not guaranteed distinguishable by
  // color alone for a colorblind viewer. That's why identity here never
  // relies on color alone regardless: the legend spells out every region's
  // exact name next to its swatch, the tooltip repeats it on hover, and the
  // table view below has the same numbers in text. Color is a convenience
  // layer on top of that, not the only channel.
  var CATEGORICAL = [
    '#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948',
    '#9c7a00', '#5a8f3c', '#00a8a8', '#6b5b95', '#c2185b', '#795548', '#607d8b'
  ];

  function renderRegionChart() {
    var canvas = document.getElementById('locationsRegionChart');
    var wrap = document.getElementById('locationsChartWrap');
    if (!canvas || !window.Chart) return;

    var ink = cssVar('--ink', '#1c2b26');
    var white = cssVar('--white', '#ffffff');
    var line = cssVar('--line', '#e4dcc8');

    // Every region that actually has a farm, ranked by farm count -- no
    // top-N cut, no "Other" bucket: every active region gets its own slice,
    // by its exact name. Regions with 0 farms are left out of the chart
    // (nothing to show a slice for) but stay visible in the table view
    // below, which lists every location regardless of count.
    var active = locations
      .filter(function (loc) { return loc.totalFarmCount > 0; })
      .slice()
      .sort(function (a, b) { return b.totalFarmCount - a.totalFarmCount; });

    var pieLabels = active.map(function (loc) { return loc.location; });
    var pieData = active.map(function (loc) { return loc.totalFarmCount; });
    var pieColors = active.map(function (loc, i) { return CATEGORICAL[i % CATEGORICAL.length]; });

    var grandTotal = pieData.reduce(function (sum, v) { return sum + v; }, 0);

    if (regionChart) regionChart.destroy();
    regionChart = null;

    // Grows with the data instead of squeezing every region's legend entry
    // into one fixed height -- 15 regions need visibly more room than 2 or
    // 3 do.
    if (wrap) wrap.style.height = Math.max(340, active.length * 24) + 'px';

    if (!grandTotal) {
      var ctx2d = canvas.getContext('2d');
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    regionChart = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: pieLabels,
        datasets: [{ data: pieData, backgroundColor: pieColors, borderColor: white, borderWidth: 2 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: function (evt, elements) {
          if (!elements.length) return;
          selectLocation(pieLabels[elements[0].index]);
        },
        onHover: function (evt, elements) {
          canvas.style.cursor = elements.length ? 'pointer' : 'default';
        },
        plugins: {
          legend: {
            position: 'right',
            labels: { color: ink, usePointStyle: true, boxWidth: 10 }
          },
          tooltip: {
            backgroundColor: white, titleColor: ink, bodyColor: ink,
            borderColor: line, borderWidth: 1, padding: 10,
            titleFont: { weight: '700' },
            callbacks: {
              label: function (ctx) {
                var value = ctx.parsed;
                var pct = Math.round((value / grandTotal) * 1000) / 10;
                return ctx.label + ': ' + myaNum(value) + ' ခြံ (' + myaNum(pct) + '%)';
              }
            }
          }
        }
      }
    });
  }

  /* ---------- Detail panel (unchanged) ---------- */

  function renderDetailPanel() {
    var emptyEl = document.getElementById('locationDetailEmpty');
    var contentEl = document.getElementById('locationDetailContent');

    var loc = locations.find(function (l) { return l.location === selectedLocation; });
    if (!loc) {
      emptyEl.style.display = '';
      contentEl.style.display = 'none';
      return;
    }

    emptyEl.style.display = 'none';
    contentEl.style.display = '';
    // Strict wording: "ကြက်မွေးသူ {N} ဦး ၊ ကြက်ခြံ {N} ခြံ" -- counter words
    // (ဦး for people, ခြံ for farms) and no stray quote marks, unlike the old
    // '"' + myaNum(n) + '"' assembly this replaced.
    document.getElementById('locationDetailTitle').textContent =
      loc.location + ' — ကြက်မွေးသူ ' + myaNum(loc.farmerCount) + ' ဦး ၊ ကြက်ခြံ ' + myaNum(loc.totalFarmCount) + ' ခြံ';

    var ownersBody = document.getElementById('locationOwnersTableBody');
    if (!loc.owners.length) {
      ownersBody.innerHTML = '<tr><td colspan="3" class="text-center" style="padding:20px;color:var(--muted);">ကြက်မွေးသူ မရှိသေးပါ</td></tr>';
      return;
    }

    ownersBody.innerHTML = loc.owners.map(function (owner) {
      return '<tr>' +
        '<td data-label="ကြက်မွေးသူ"><a href="/admin/users/' + owner.profileToken + '" style="color:inherit;font-weight:600;">' +
        escapeHtml(owner.fullName || owner.username) + '</a></td>' +
        '<td data-label="ဖုန်းနံပါတ်">' + escapeHtml(owner.phoneNumber || '-') + '</td>' +
        '<td class="text-end num-cell" data-label="ခြံအရေအတွက်">' + myaNum(owner.farmCount) + '</td>' +
        '</tr>';
    }).join('');
  }

  function selectLocation(location) {
    selectedLocation = location;
    var select = document.getElementById('locationSelect');
    if (select.value !== (location || '')) {
      select.value = location || '';
    }
    renderTableView();
    renderDetailPanel();
  }

  function loadLocations() {
    window.AdminUI.authFetch('/api/v1/admin/locations')
      .then(function (response) {
        if (!response.ok) throw new Error('Failed to load locations');
        return response.json();
      })
      .then(function (data) {
        // No client-side "is this a real Myanmar location" filter needed
        // anymore -- GET /api/v1/admin/locations only ever returns the 15
        // canonical Region/State values now (LocationSummaryServiceImpl
        // filters at the source), so anything the API sends here is real.
        locations = data || [];
        locations.sort(function (a, b) { return b.totalFarmCount - a.totalFarmCount; });
        populateLocationSelect();
        renderTableView();
        renderRegionChart();
        renderDetailPanel();
      })
      .catch(function () {
        document.getElementById('locationsTableBody').innerHTML =
          '<tr><td colspan="3" class="text-center" style="padding:30px;color:var(--danger);">' +
          'တည်နေရာစာရင်း ရယူ၍မရပါ။<br>' +
          '<a href="/admin/dashboard" style="font-weight:700;">ဒက်ရှ်ဘုတ်သို့ ပြန်သွားရန်</a>' +
          '</td></tr>';
        window.AdminUI.toast('တည်နေရာစာရင်း ရယူ၍မရပါ။', null, 'bi-exclamation-triangle-fill');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (window.Chart) {
      Chart.defaults.font.family = "'Inter', 'Noto Sans Myanmar', system-ui, sans-serif";
      Chart.defaults.font.size = 13;
    }

    loadLocations();

    document.getElementById('locationsTableBody').addEventListener('click', function (e) {
      var row = e.target.closest('tr[data-location]');
      if (row) selectLocation(row.getAttribute('data-location'));
    });

    document.getElementById('locationSelect').addEventListener('change', function (e) {
      selectLocation(e.target.value || null);
    });

    document.getElementById('toggleTableViewBtn').addEventListener('click', toggleTableView);
  });
})();
