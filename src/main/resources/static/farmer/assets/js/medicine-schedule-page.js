/**farmer page */
/* ==========================================================================
   Broiler Farming System — Farmer Dashboard
   Medicine Schedule & Notification (medicine-schedule.jsp)

   DESTINATION: src/main/resources/static/farmer/assets/js/medicine-schedule-page.js

   Per active farm, two daily sections that reset at midnight:
     A) ဆေးတိုက်ချိန်အသိပေးချက် — today's medicine + a once-a-day "Done".
     B) ကြက်သေဆုံးမှု မှတ်တမ်း   — today's mortality (reuses the DailyLog API).
   Each section shows a yellow bell on its sub-button until it's done today.

   DOSE DISPLAY: Section A renders ONE BOX PER MEDICINE, each holding an
   instruction sentence -- "<name> (<dose>) အား ရေ (<litres>) လီတာဖြင့်
   ဖျော်တိုက်ပါ။" -- and that medicine's own admin note directly beneath it.
   Both the dose and the water volume are scaled by the backend to the batch's
   live bird count, using the same benchmark ratio, so the mix strength stays
   constant as the flock shrinks.

   The figures are a FROZEN 07:00 snapshot: they do not change if the farmer
   records mortality later today; that log moves TOMORROW's dose.
   renderDoseBasis() states the bird count and which day's log it came from.
   ========================================================================== */

(function () {
  var farms = [];
  var selected = null;          // the currently selected farm card
  // Remaining-count base for Section B: the count today's deaths are
  // subtracted from. null means "not known yet" -- see loadMortality().
  var baseCount = null;
  var midnightTimer = null;

  var medicineHistoryModal = null;
  var mortalityHistoryModal = null;

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function toMya(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function parseNum(raw) {
    if (raw == null || String(raw).trim() === '') return null;
    var n = window.BurmeseNumerals ? window.BurmeseNumerals.parseNumber(raw) : Number(raw);
    return isNaN(n) ? null : n;
  }

  function formatDate(isoDate) {
    if (!isoDate) return '-';
    var d = new Date(isoDate + 'T00:00:00');
    return isNaN(d.getTime()) ? isoDate : d.toLocaleDateString();
  }

  // calculated_dose is DECIMAL(12,2), so it arrives as 500, 12.5 or 12.34.
  // Trailing zeros are noise on a screen a farmer reads at a glance: show
  // 500 rather than 500.00, but keep 12.5 and 12.34 intact. Digits are
  // converted last so the decimal separator survives.
  function formatDose(value) {
    if (value == null) return null;
    var n = Number(value);
    if (isNaN(n)) return null;
    var text = n.toFixed(2).replace(/\.?0+$/, '');
    if (text === '' || text === '-') text = '0';
    return toMya(text);
  }

  function toast(msg, icon) {
    window.DashboardUI.toast(msg, msg, icon || undefined);
  }

  // ---- farm cards -------------------------------------------------------

  function loadFarms() {
    // quiet: true -- a FREE farmer legitimately gets 403 here (this whole
    // section is PAID/ADMIN only, see MedicineScheduleController); the empty
    // state below already explains that, so the shared 403 toast would just
    // be redundant noise on top of it.
    return window.DashboardUI.authFetch('/api/v1/medicine-schedule/farms', { quiet: true })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) { farms = data || []; renderCards(); })
      .catch(function () { farms = []; renderCards(); });
  }

  function renderCards() {
    var grid = document.getElementById('farmCardsGrid');
    if (farms.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="flex:1;">' +
        '<i class="bi bi-clipboard2-pulse"></i>' +
        '<p>လက်ရှိ လည်ပတ်နေသော ကြက်ခြံ မရှိသေးပါ။</p>' +
        '</div>';
      document.getElementById('farmWorkspace').style.display = 'none';
      updateCarousel();
      return;
    }

    grid.innerHTML = farms.map(function (f) {
      var sel = selected && selected.batchId === f.batchId ? ' selected' : '';
      // Per-card yellow bell when this farm has a pending medicine/mortality task.
      var bell = f.hasNotification
        ? '<span class="card-bell"><i class="bi bi-bell-fill"></i></span>' : '';
      return '<div class="farm-card-item">' +
        '<div class="card farm-select-card' + sel + '" style="padding:16px;height:100%;" data-batch="' + f.batchId + '">' +
        bell +
        '<div style="font-weight:700;color:var(--emerald-900);">' + escapeHtml(f.farmName || ('Farm #' + f.farmId)) + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">Batch နံပါတ်: ' + toMya(f.batchNumber != null ? f.batchNumber : 1) + '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);">ကျန်ရှိ ကြက်အကောင်: ' + (f.presentChickenCount != null ? toMya(f.presentChickenCount) : '-') + '</div>' +
        '</div>' +
        '</div>';
    }).join('');

    grid.querySelectorAll('[data-batch]').forEach(function (el) {
      el.addEventListener('click', function () {
        var batchId = Number(el.getAttribute('data-batch'));
        selectFarm(farms.find(function (f) { return f.batchId === batchId; }));
      });
    });

    updateCarousel();
  }

  // Show the < > arrows only when the track overflows (more than 3 cards),
  // and disable each at its scroll end.
  function updateCarousel() {
    var track = document.getElementById('farmCardsGrid');
    var prev = document.getElementById('farmPrevBtn');
    var next = document.getElementById('farmNextBtn');
    if (!track || !prev || !next) return;
    var overflow = track.scrollWidth - track.clientWidth > 2;
    prev.classList.toggle('show', overflow);
    next.classList.toggle('show', overflow);
    if (overflow) {
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= (track.scrollWidth - track.clientWidth - 1);
    }
  }

  function scrollFarms(dir) {
    var track = document.getElementById('farmCardsGrid');
    if (!track) return;
    track.scrollBy({ left: dir * (track.clientWidth / 3 + 16), behavior: 'smooth' });
  }

  function selectFarm(farm) {
    if (!farm) return;
    selected = farm;
    baseCount = farm.currentChickenCount != null ? farm.currentChickenCount : null;
    renderCards(); // re-highlight

    document.getElementById('farmWorkspace').style.display = '';
    document.getElementById('medicineSection').style.display = 'none';
    document.getElementById('mortalitySection').style.display = 'none';
    document.getElementById('btnGotoMedicine').classList.remove('active');
    document.getElementById('btnGotoMortality').classList.remove('active');

    loadMedicine();
    loadMortality();
  }

  // Reveal one section, hide the other, and mark the active button.
  function showSection(which) {
    var showMed = which === 'medicine';
    document.getElementById('medicineSection').style.display = showMed ? '' : 'none';
    document.getElementById('mortalitySection').style.display = showMed ? 'none' : '';
    document.getElementById('btnGotoMedicine').classList.toggle('active', showMed);
    document.getElementById('btnGotoMortality').classList.toggle('active', !showMed);
    smoothScrollTo(showMed ? 'medicineSection' : 'mortalitySection');
  }

  // ---- Section A: medicine ---------------------------------------------

  function clearMedicineDetail() {
    var list = document.getElementById('medicineList');
    var basis = document.getElementById('medicineBasis');
    if (list) list.innerHTML = '';
    if (basis) basis.innerHTML = '';
  }

  function loadMedicine() {
    if (!selected) return;
    var instr = document.getElementById('medicineInstruction');
    instr.innerHTML = '<span style="color:var(--muted);">တင်နေသည်...</span>';
    clearMedicineDetail();

    window.DashboardUI.authFetch('/api/v1/medicine-schedule/batch/' + selected.batchId + '/today')
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (body) {
          return { ok: r.ok, status: r.status, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.body) {
          var detail = (result.body && result.body.message) || ('HTTP ' + result.status);
          console.error('medicine-schedule: /today failed --', detail);
          showMedicineError(detail);
          return;
        }
        renderMedicine(result.body);
      })
      .catch(function (err) {
        console.error('medicine-schedule: could not render today\'s medicine --', err);
        showMedicineError(null);
      });
  }

  function showMedicineError(detail) {
    var instr = document.getElementById('medicineInstruction');
    var doneBtn = document.getElementById('medicineDoneBtn');
    instr.innerHTML = '<span style="color:var(--danger);">ဆေးတိုက်ချိန် အချက်အလက် တင်၍ မရပါ။</span>' +
      (detail ? '<div style="font-size:12px;color:var(--muted);margin-top:6px;">' +
        escapeHtml(detail) + '</div>' : '');
    clearMedicineDetail();
    if (doneBtn) doneBtn.style.display = 'none';
    setBell('medicineBell', false);
  }

  // One <name> (<dose> <unit>) အား ရေ (<litres>) လီတာဖြင့် ဖျော်တိုက်ပါ။
  // sentence per medicine.
  function buildMedicineLine(m) {
    var name = escapeHtml(m.name);
    var dose = formatDose(m.dose);
    var unit = m.unit ? ' ' + escapeHtml(m.unit) : '';
    var water = formatDose(m.waterVolume);

    if (dose == null) {
      return name;
    }
    var doseHtml = '<span class="medicine-amount">' + dose + unit + '</span>';

    if (water == null) {
      return name + ' (' + doseHtml + ') တိုက်ပါ။';
    }
    var waterHtml = '<span class="medicine-amount">' + water + '</span>';
    return name + ' (' + doseHtml + ') အား ရေ (' + waterHtml + ') လီတာဖြင့် ဖျော်တိုက်ပါ။';
  }

  // One box per medicine: instruction sentence, then that medicine's own admin
  // note directly beneath it.
  function renderMedicineBoxes(medicines) {
    var el = document.getElementById('medicineList');
    if (!el) return;

    el.innerHTML = (medicines || []).map(function (m) {
      var note = m.note && m.note.trim()
        ? '<div class="medicine-box-note"><i class="bi bi-info-circle"></i> ' +
          escapeHtml(m.note.trim()) + '</div>'
        : '';
      return '<div class="medicine-box">' +
        '<div class="medicine-line">' + buildMedicineLine(m) + '</div>' +
        note +
        '</div>';
    }).join('');
  }

  // Why the amounts above are what they are: how many birds, and which day's
  // log that count came from.
  function renderDoseBasis(data) {
    var el = document.getElementById('medicineBasis');
    if (!el) return;

    if (data.liveBirdCount == null) {
      el.innerHTML = '<span style="color:var(--muted);">ကြက်အရေအတွက် မှတ်တမ်း မရှိသေးပါ။</span>';
      return;
    }

    var count = toMya(data.liveBirdCount);
    var source;
    if (data.liveBirdCountSourceDate) {
      source = data.dailyLogMissingToday
        ? toMya(formatDate(data.liveBirdCountSourceDate)) + ' ရက်နေ့ မှတ်တမ်းအရ'
        : 'ယနေ့ မှတ်တမ်းအရ';
    } else {
      source = 'စတင်ချိန် ကြက်အရေအတွက်အရ';
    }

    el.innerHTML = '<i class="bi bi-calculator"></i> ' + source +
      ' ကြက် ' + count + ' ကောင်အတွက် တွက်ချက်ထားပါသည်။';
  }

  function renderMedicine(data) {
    var instr = document.getElementById('medicineInstruction');
    var doneBtn = document.getElementById('medicineDoneBtn');

    if (!data || typeof data.hasMedicineToday !== 'boolean') {
      console.error('medicine-schedule: unexpected /today payload --', data);
      showMedicineError(null);
      return;
    }

    if (!data.hasMedicineToday) {
      instr.innerHTML = 'ဒီနေ့ ဆေးတိုက်ရန် မရှိပါ။';
      clearMedicineDetail();
      doneBtn.style.display = 'none';
      setBell('medicineBell', false);
      return;
    }

    var age = data.batchAgeDays != null ? toMya(data.batchAgeDays) : '-';
    var names = (data.medicines || []).map(function (m) { return m.name; }).join('၊ ');
    instr.innerHTML = 'သင့်ရဲ့ ကြက်က (' + age + ') ရက်သားရှိပါပြီ။ ဒီနေ့ (' + escapeHtml(names) + ') ဆေးတိုက်ရပါမယ်။';

    renderMedicineBoxes(data.medicines);
    renderDoseBasis(data);

    doneBtn.style.display = '';
    doneBtn.disabled = data.done;
    doneBtn.querySelector('span').textContent = data.done ? 'လုပ်ဆောင်ပြီးပါပြီ' : 'လုပ်ဆောင်ပြီး';
    setBell('medicineBell', !data.done);
  }

  function markMedicineDone() {
    if (!selected) return;
    var doneBtn = document.getElementById('medicineDoneBtn');
    doneBtn.disabled = true;
    window.DashboardUI.authFetch('/api/v1/medicine-schedule/batch/' + selected.batchId + '/done', { method: 'POST' })
      .then(function (r) {
        if (!r.ok) throw new Error();
        toast('ဆေးတိုက်ချိန်ကို မှတ်တမ်းတင်ပြီးပါပြီ။', 'bi-check-circle-fill');
        loadMedicine();
        loadFarms(); // refresh the per-card bell
        refreshSidebarBell();
      })
      .catch(function () {
        doneBtn.disabled = false;
        toast('မှတ်တမ်းတင်၍ မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function openMedicineHistory() {
    if (!selected) return;
    var body = document.getElementById('medicineHistoryBody');
    body.innerHTML = '<tr><td colspan="2" class="text-center" style="padding:20px;color:var(--muted);">တင်နေသည်...</td></tr>';
    if (medicineHistoryModal) medicineHistoryModal.show();

    window.DashboardUI.authFetch('/api/v1/medicine-schedule/batch/' + selected.batchId + '/history')
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        if (!rows || rows.length === 0) {
          body.innerHTML = '<tr><td colspan="2" class="text-center" style="padding:20px;color:var(--muted);">မှတ်တမ်း မရှိသေးပါ။</td></tr>';
          return;
        }
        body.innerHTML = rows.map(function (row) {
          var badge = row.done
            ? '<span class="badge badge-emerald"><i class="bi bi-check-circle-fill"></i> လုပ်ဆောင်ပြီး</span>'
            : '<span class="badge badge-danger-soft"><i class="bi bi-x-circle-fill"></i> မလုပ်ဆောင်ခဲ့ပါ</span>';
          return '<tr><td>' + formatDate(row.date) + '</td><td>' + badge + '</td></tr>';
        }).join('');
      })
      .catch(function () {
        body.innerHTML = '<tr><td colspan="2" class="text-center" style="padding:20px;color:var(--danger);">မှတ်တမ်း တင်၍ မရပါ။</td></tr>';
      });
  }

  // ---- Section B: mortality (reuses DailyLog API) -----------------------

  function loadMortality() {
    if (!selected) return;
    var mortalityInput = document.getElementById('mortalityInput');
    var saveBtn = document.getElementById('mortalitySaveBtn');
    mortalityInput.value = '';

    window.DashboardUI.authFetch('/api/v1/daily-logs/batch/' + selected.batchId + '/today/status')
      .then(function (r) { return r.json(); })
      .then(function (status) {
        if (status && typeof status.baselineCount === 'number') {
          baseCount = status.baselineCount;
        } else if (status && status.baselineCount === null) {
          baseCount = null;
        }

        var submitted = status && status.submitted;
        if (submitted && status.log) {
          mortalityInput.value = status.log.dailyMortalityCount;
          document.getElementById('remainingInput').value = toMya(status.log.totalRemainingChickenCount);
        } else {
          recomputeRemaining();
        }
        mortalityInput.disabled = submitted;
        saveBtn.disabled = submitted;
        saveBtn.querySelector('span').textContent = submitted ? 'မှတ်တမ်းတင်ပြီးပါပြီ' : 'မှတ်တမ်းတင်မည်';
        setBell('mortalityBell', !submitted);
      })
      .catch(function () {
        recomputeRemaining();
        var mInput = document.getElementById('mortalityInput');
        var sBtn = document.getElementById('mortalitySaveBtn');
        if (mInput) mInput.disabled = true;
        if (sBtn) {
          sBtn.disabled = true;
          sBtn.querySelector('span').textContent = 'အခြေအနေ စစ်၍မရပါ';
        }
        setBell('mortalityBell', true);
        toast('ယနေ့ မှတ်တမ်းအခြေအနေ စစ်ဆေး၍ မရပါ။ စာမျက်နှာကို ပြန်လည် ဖွင့်ပါ။',
              'bi-exclamation-triangle-fill');
      });
  }

  function recomputeRemaining() {
    if (baseCount == null) {
      document.getElementById('remainingInput').value = '';
      return;
    }
    var mortality = parseNum(document.getElementById('mortalityInput').value) || 0;
    var remaining = baseCount - mortality;
    if (remaining < 0) remaining = 0;
    document.getElementById('remainingInput').value = toMya(remaining);
  }

  function saveMortality() {
    if (!selected) return;
    var mortalityRaw = document.getElementById('mortalityInput').value.trim();
    var mortality = 0;
    if (mortalityRaw !== '') {
      mortality = parseNum(mortalityRaw);
      if (mortality == null || mortality < 0 || Math.floor(mortality) !== mortality) {
        toast('သေဆုံးသည့် ကြက်အရေအတွက် မှန်ကန်စွာ ဖြည့်ပါ။', 'bi-exclamation-triangle-fill');
        return;
      }
    }
    if (baseCount == null) {
      toast('လက်ကျန် ကြက်အရေအတွက် အခြေခံကို မရရှိသေးပါ။ စာမျက်နှာကို ပြန်လည် ဖွင့်ပါ။',
            'bi-exclamation-triangle-fill');
      return;
    }
    var remaining = baseCount - mortality;
    if (remaining < 0) remaining = 0;

    var saveBtn = document.getElementById('mortalitySaveBtn');
    saveBtn.disabled = true;

    window.DashboardUI.authFetch('/api/v1/daily-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        batchId: selected.batchId,
        dailyMortalityCount: mortality,
        totalRemainingChickenCount: remaining
      })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, body: b }; });
      })
      .then(function (res) {
        if (!res.ok) {
          saveBtn.disabled = false;
          toast((res.body && res.body.message) || 'မှတ်တမ်းတင်၍ မရပါ။', 'bi-exclamation-triangle-fill');
          return;
        }
        toast('ကြက်သေဆုံးမှုကို မှတ်တမ်းတင်ပြီးပါပြီ။', 'bi-check-circle-fill');
        loadMortality();
        loadMedicine();
        loadFarms(); // refresh the per-card bell
        refreshSidebarBell();
      })
      .catch(function () {
        saveBtn.disabled = false;
        toast('မှတ်တမ်းတင်၍ မရပါ။', 'bi-exclamation-triangle-fill');
      });
  }

  function openMortalityHistory() {
    if (!selected) return;
    var body = document.getElementById('mortalityHistoryBody');
    body.innerHTML = '<tr><td colspan="3" class="text-center" style="padding:20px;color:var(--muted);">တင်နေသည်...</td></tr>';
    if (mortalityHistoryModal) mortalityHistoryModal.show();

    window.DashboardUI.authFetch('/api/v1/daily-logs/batch/' + selected.batchId)
      .then(function (r) { return r.json(); })
      .then(function (logs) { renderMortalityHistory(logs || []); })
      .catch(function () {
        body.innerHTML = '<tr><td colspan="3" class="text-center" style="padding:20px;color:var(--danger);">မှတ်တမ်း တင်၍ မရပါ။</td></tr>';
      });
  }

  // Build the full day range from batch start to today so any day WITHOUT a
  // daily-log row renders as "-" (missing/empty), per the spec.
  function renderMortalityHistory(logs) {
    var body = document.getElementById('mortalityHistoryBody');
    var byDate = {};
    logs.forEach(function (l) { byDate[l.logDate] = l; });

    var rows = [];
    var start = selected.startDate ? new Date(selected.startDate + 'T00:00:00') : null;
    var today = new Date(); today.setHours(0, 0, 0, 0);

    if (start && !isNaN(start.getTime())) {
      for (var d = new Date(today.getTime()); d >= start; d.setDate(d.getDate() - 1)) {
        var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        var log = byDate[iso];
        var mortalityCell = (log && log.dailyMortalityCount > 0) ? toMya(log.dailyMortalityCount) : '-';
        rows.push(
          '<tr><td>' + formatDate(iso) + '</td>' +
          '<td>' + mortalityCell + '</td>' +
          '<td>' + (log ? toMya(log.totalRemainingChickenCount) : '-') + '</td></tr>');
      }
    } else {
      rows = logs.map(function (l) {
        var m = l.dailyMortalityCount > 0 ? toMya(l.dailyMortalityCount) : '-';
        return '<tr><td>' + formatDate(l.logDate) + '</td><td>' + m +
          '</td><td>' + toMya(l.totalRemainingChickenCount) + '</td></tr>';
      });
    }

    body.innerHTML = rows.length
      ? rows.join('')
      : '<tr><td colspan="3" class="text-center" style="padding:20px;color:var(--muted);">မှတ်တမ်း မရှိသေးပါ။</td></tr>';
  }

  // ---- shared -----------------------------------------------------------

  function setBell(id, show) {
    var bell = document.getElementById(id);
    if (bell) bell.classList.toggle('show', !!show);
  }

  // Immediately re-sync the sidebar badge (defined in sidebar-notifications.js)
  // after an action here, rather than waiting for its 60s poll.
  function refreshSidebarBell() {
    if (window.SidebarNotifications && window.SidebarNotifications.refresh) {
      window.SidebarNotifications.refresh();
    }
  }

  function smoothScrollTo(id) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Reload today's data at the next local midnight so the card resets to the
  // next day's schedule without a manual refresh.
  function scheduleMidnightReset() {
    if (midnightTimer) clearTimeout(midnightTimer);
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5, 0);
    midnightTimer = setTimeout(function () {
      loadFarms().then(function () {
        if (selected) { loadMedicine(); loadMortality(); }
        scheduleMidnightReset();
      });
    }, next.getTime() - now.getTime());
  }

  document.addEventListener('DOMContentLoaded', function () {
    var medEl = document.getElementById('medicineHistoryModal');
    var morEl = document.getElementById('mortalityHistoryModal');
    if (medEl) medicineHistoryModal = new bootstrap.Modal(medEl);
    if (morEl) mortalityHistoryModal = new bootstrap.Modal(morEl);

    loadFarms();
    scheduleMidnightReset();

    document.getElementById('farmPrevBtn').addEventListener('click', function () { scrollFarms(-1); });
    document.getElementById('farmNextBtn').addEventListener('click', function () { scrollFarms(1); });
    document.getElementById('farmCardsGrid').addEventListener('scroll', updateCarousel);
    window.addEventListener('resize', updateCarousel);

    document.getElementById('btnGotoMedicine').addEventListener('click', function () { showSection('medicine'); });
    document.getElementById('btnGotoMortality').addEventListener('click', function () { showSection('mortality'); });
    document.getElementById('medicineDoneBtn').addEventListener('click', markMedicineDone);
    document.getElementById('medicineHistoryBtn').addEventListener('click', openMedicineHistory);
    document.getElementById('mortalitySaveBtn').addEventListener('click', saveMortality);
    document.getElementById('mortalityHistoryBtn').addEventListener('click', openMortalityHistory);
    document.getElementById('mortalityInput').addEventListener('input', recomputeRemaining);
  });
})();
