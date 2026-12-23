/**admin page */
/**
 * medicine-config-page.js
 * Admin > Medicine Dosage Config page.
 *
 * MULTI-AGE-RANGE SUPPORT: a single medicine name (e.g. "Amoxicillin") can
 * now have SEVERAL independent age-range configs -- e.g. "Days 1-5" (a
 * starter course) and "Days 20-25" (a booster), each with its own dosage,
 * schedule, and note. The table lists one ROW PER RANGE, not per medicine.
 *
 * Config key scheme: medicine.<NORM>.<RANGE_TAG>.<field>
 *   e.g. medicine.AMOXICILLIN.R1.start_day = 1
 *        medicine.AMOXICILLIN.R1.end_day = 5
 *        medicine.AMOXICILLIN.R1.daily_total_dosage = 500
 *        medicine.AMOXICILLIN.R2.start_day = 20
 *        medicine.AMOXICILLIN.R2.note = "Booster course -- mix with 30L water"
 * RANGE_TAG ("R1", "R2", ...) is a stable per-medicine index assigned by
 * getNextRangeTag() when a new range is added; it does NOT change when
 * start_day/end_day are edited in place -- only renaming the medicine (or
 * migrating a legacy flat config) assigns a fresh tag.
 *
 * Backward compatibility: configs saved BEFORE this multi-range feature
 * existed have no range tag at all (medicine.<NORM>.start_day, no "R1" in
 * between). Those are grouped separately as "legacy flat" entries, shown
 * in the table with a migration prompt -- editing one assigns it a fresh
 * R1 and cleans up the old flat keys, same self-heal pattern already used
 * for the dosage_per_bird -> daily_total_dosage migration before this.
 */

const SYSTEM_CONFIG_API = "/api/v1/admin/system-configurations";
const MEDICINES_CONFIG_API = "/api/v1/admin/estimation-config/medicines";
const BASE_CONFIG_API = "/api/v1/estimation-config"; // public read endpoint, for benchmarkBatchSize display only
const KEY_PREFIX = "medicine.";

const SUFFIX = {
  startDay: "start_day",
  endDay: "end_day",
  dosage: "daily_total_dosage",
  // Litres of water the dose is diluted into, for one benchmark-size flock.
  // OPTIONAL, unlike dosage: absent for every range saved before this field
  // existed, and for medicines never given in water. Absence is stored as
  // "no row at all", never as 0 -- see upsertOrClearOptionalConfig().
  water: "water_volume",
  note: "note",
};
// Every field ever written by an OLDER version of this page, all now
// superseded. Detected purely for the migration-prompt UI and swept
// whenever a medicine's range configs are next saved -- see
// deleteGroupConfigs()/deleteLegacyConfigs().
const LEGACY_SUFFIXES = {
  dosagePerBird: "dosage_per_bird",
  unit: "unit",
  price: "default_price_per_unit",
  intervalDays: "interval_days",
  // The removed "ဆေးပေးမည့် ရက်များ (Custom Days)" field. Rows written before
  // it was removed are swept the next time their range is saved or deleted,
  // exactly like the other retired fields above -- the backend no longer
  // reads the key, so a leftover row is inert either way.
  customDays: "custom_days",
};

// NEW-style: medicine.<NORM>.R<n>.<field> -- one or more per medicine.
const RANGE_KEY_RE = /^medicine\.([A-Z0-9_]+)\.(R\d+)\.(start_day|end_day|daily_total_dosage|water_volume|custom_days|note)$/;
// OLD-style: medicine.<NORM>.<field> -- no range segment, at most one per
// medicine from before this feature existed (plus the even-older
// dosage_per_bird/unit/price/interval_days fields from earlier still).
const FLAT_LEGACY_KEY_RE = /^medicine\.([A-Z0-9_]+)\.(start_day|end_day|daily_total_dosage|water_volume|custom_days|note|dosage_per_bird|unit|default_price_per_unit|interval_days)$/;

let doseConfigs = []; // flat list of range-groups AND legacy-flat groups, see groupMedicineConfigs()
let availableMedicines = []; // list of medicines from estimation_medicine_config
let benchmarkBatchSize = null; // EstimationBaseConfig.benchmarkBatchSize -- the ratio denominator (Option B: baseline scales against actual live bird count)

let editingKey = null;          // compositeKey of the group currently being edited, or null in Add mode
let pendingDeleteKey = null;    // compositeKey queued for the delete-confirmation modal

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("addDoseConfigBtn").addEventListener("click", openAddModal);
  document.getElementById("saveDoseConfigBtn").addEventListener("click", onSave);
  document.getElementById("confirmDeleteDoseConfig").addEventListener("click", onConfirmDelete);
  document.getElementById("doseConfigTableBody").addEventListener("click", onTableClick);
  document.getElementById("doseConfigNameSelect").addEventListener("change", (e) => refreshUnitDisplay(e.target.value));

  loadInitialData();
});

// Read-only unit field in the modal -- auto-fetched from
// estimation_medicine_config via the currently-selected medicine name.
function refreshUnitDisplay(medicineName) {
  const unitDisplay = document.getElementById("doseConfigUnitDisplay");
  const unitBadge = document.getElementById("doseConfigAmountUnitBadge");
  const unit = medicineName ? lookupUnitForMedicine(medicineName) : null;

  if (unitDisplay) {
    unitDisplay.value = unit || (medicineName ? "(ယူနစ် သတ်မှတ်ထားခြင်း မရှိသေးပါ)" : "");
  }
  if (unitBadge) {
    unitBadge.textContent = unit || "—";
  }
}

/* ---------- Load Initial Data ---------- */

// ORDER MATTERS. renderTable() resolves each row's ယူနစ် through
// lookupUnitForMedicine(), which reads the in-memory availableMedicines list.
// Running all three of these in one Promise.all raced: loadDoseConfigs()
// usually rendered before loadAvailableMedicines() had filled that list, so
// every unit cell fell back to "—" on first paint and only appeared after
// some later re-render (e.g. the reload at the end of onSave). The two
// independent fetches still run in parallel -- only the dependency is
// serialised.
async function loadInitialData() {
  await Promise.all([loadAvailableMedicines(), loadBenchmarkBatchSize()]);
  await loadDoseConfigs();
}

async function loadBenchmarkBatchSize() {
  try {
    const cfg = await apiFetch(BASE_CONFIG_API);
    benchmarkBatchSize = cfg && cfg.benchmarkBatchSize != null ? cfg.benchmarkBatchSize : null;
    const hint = document.getElementById("doseConfigBenchmarkHint");
    if (hint) {
      hint.textContent = benchmarkBatchSize
        ? `ဤပမာဏသည် Admin Estimate ၏ Benchmark Batch Size (${toMya(benchmarkBatchSize)} ကောင်) အတွက် ဖြစ်ပြီး၊ တကယ့် Batch ၏ ကျန်ကြက်ရေအပေါ် အချိုးကျ တွက်ချက်ပါမည်။`
        : "Admin Estimate ထဲတွင် Benchmark Batch Size သတ်မှတ်ရန် လိုအပ်ပါသည် (ခန့်မှန်းချက်ဆက်တင်များ > အခြေခံသတ်မှတ်ချက်).";
    }
  } catch (err) {
    console.error("Benchmark batch size ယူ၍မရပါ:", err);
  }
}

async function loadAvailableMedicines() {
  try {
    const res = await apiFetch(MEDICINES_CONFIG_API);
    availableMedicines = res || [];
    populateMedicineSelectOptions();
  } catch (err) {
    console.error("ဆေးဝါးစာရင်း ယူ၍မရပါ:", err);
  }
}

function populateMedicineSelectOptions() {
  const select = document.getElementById("doseConfigNameSelect");
  if (!select) return;

  let optionsHtml = '<option value="">-- ဆေးဝါး ရွေးချယ်ပါ --</option>';
  availableMedicines.forEach((med) => {
    const medName = typeof med === "string" ? med : (med.name || med.medicineName);
    if (medName) {
      optionsHtml += `<option value="${escapeHtml(medName)}">${escapeHtml(medName)}</option>`;
    }
  });

  select.innerHTML = optionsHtml;
}

/* ---------- Load + group ---------- */

async function loadDoseConfigs() {
  const tbody = document.getElementById("doseConfigTableBody");
  try {
    const all = await apiFetch(SYSTEM_CONFIG_API);
    doseConfigs = groupMedicineConfigs(all || []);
    renderTable();
  } catch (err) {
    tbody.innerHTML = errorRow(6, err.message || "ဒေတာရယူ၍မရပါ။");
  }
}

function groupMedicineConfigs(allConfigs) {
  const byCompositeKey = {};    // "<normKey>::<rangeTag>" -> one age-range config
  const legacyFlatByNormKey = {}; // "<normKey>" -> pre-range-feature config needing migration

  allConfigs.forEach((cfg) => {
    const rangeMatch = cfg.configKey.match(RANGE_KEY_RE);
    if (rangeMatch) {
      const [, normKey, rangeTag, field] = rangeMatch;
      const compositeKey = normKey + "::" + rangeTag;
      if (!byCompositeKey[compositeKey]) {
        byCompositeKey[compositeKey] = {
          compositeKey, normKey, rangeTag, isLegacyFlat: false,
          displayName: humanizeNormKey(normKey),
        };
      }
      assignConfigField(byCompositeKey[compositeKey], field, cfg);
      return;
    }

    const flatMatch = cfg.configKey.match(FLAT_LEGACY_KEY_RE);
    if (flatMatch) {
      const [, normKey, field] = flatMatch;
      if (!legacyFlatByNormKey[normKey]) {
        legacyFlatByNormKey[normKey] = {
          compositeKey: normKey + "::LEGACY", normKey, rangeTag: null, isLegacyFlat: true,
          displayName: humanizeNormKey(normKey),
        };
      }
      assignConfigField(legacyFlatByNormKey[normKey], field, cfg);
    }
  });

  const combined = [...Object.values(byCompositeKey), ...Object.values(legacyFlatByNormKey)];

  // စရက် (startDay) ပေါ်မူတည်၍ ငယ်စဉ်ကြီးလိုက် Ordering စီပေးခြင်း
  combined.sort((a, b) => {
    const aStart = a.startDay ? Number(a.startDay.configValue) : 0;
    const bStart = b.startDay ? Number(b.startDay.configValue) : 0;
    if (aStart !== bStart) return aStart - bStart;

    const byName = a.displayName.localeCompare(b.displayName);
    if (byName !== 0) return byName;
    return a.isLegacyFlat ? 1 : -1;
  });
  return combined;
}

function assignConfigField(group, field, cfg) {
  if (field === SUFFIX.startDay) {
    group.startDay = cfg;
  } else if (field === SUFFIX.endDay) {
    group.endDay = cfg;
  } else if (field === SUFFIX.dosage) {
    group.dosage = cfg;
    if (cfg.description) group.displayName = cfg.description;
  } else if (field === SUFFIX.water) {
    group.water = cfg;
  } else if (field === SUFFIX.note) {
    group.note = cfg;
  } else if (field === LEGACY_SUFFIXES.dosagePerBird) {
    group.legacyDosagePerBird = cfg;
    if (!group.dosage && cfg.description) group.displayName = cfg.description;
  } else if (field === LEGACY_SUFFIXES.unit) {
    group.legacyUnit = cfg;
  } else if (field === LEGACY_SUFFIXES.price) {
    group.legacyPrice = cfg;
  } else if (field === LEGACY_SUFFIXES.intervalDays) {
    group.legacyIntervalDays = cfg;
  } else if (field === LEGACY_SUFFIXES.customDays) {
    group.legacyCustomDays = cfg;
  }
}

function humanizeNormKey(normKey) {
  return normKey
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}

function normalizeKey(medicineName) {
  return medicineName.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

// Next free range index for a medicine, e.g. existing R1/R2 -> "R3".
// Used whenever a NEW range is created: plain Add, a medicine rename
// (treated as a fresh identity), or migrating a legacy-flat entry.
function getNextRangeTag(normKey) {
  const existingNumbers = doseConfigs
    .filter((g) => g.normKey === normKey && g.rangeTag)
    .map((g) => Number(g.rangeTag.replace("R", "")))
    .filter((n) => !isNaN(n));
  const next = existingNumbers.length ? Math.max(...existingNumbers) + 1 : 1;
  return "R" + next;
}

// Unit is no longer stored by this page -- it's read live from
// estimation_medicine_config (the same table the name dropdown is
// populated from), matched by exact medicine name.
function lookupUnitForMedicine(medicineName) {
  const med = availableMedicines.find((m) => {
    const name = typeof m === "string" ? m : (m.name || m.medicineName);
    return name === medicineName;
  });
  if (!med) return null;
  return typeof med === "string" ? null : (med.unit || null);
}

/* ---------- Render ---------- */

function renderTable() {
  const tbody = document.getElementById("doseConfigTableBody");
  if (!doseConfigs.length) {
    tbody.innerHTML = emptyRow(6, "ဆေးဝါးပမာဏ သတ်မှတ်ချက် မရှိသေးပါ။ \"ဆေးဝါးအသစ်ထည့်ရန်\" ကိုနှိပ်ပါ။");
    return;
  }

  tbody.innerHTML = doseConfigs.map((g) => (g.isLegacyFlat ? renderLegacyFlatRow(g) : renderRow(g))).join("");
}

function renderRow(group) {
  const startDayVal = group.startDay ? toMya(group.startDay.configValue) : null;
  const endDayVal = group.endDay ? toMya(group.endDay.configValue) : null;

  let daysDisplay;
  if (startDayVal && endDayVal && startDayVal === endDayVal) {
    // End Day was left blank when saved -- a single-day range (Requirement 1).
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-check"></i> ${startDayVal} ရက်တစ်ရက်တည်း</span>`;
  } else if (startDayVal && endDayVal) {
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-range"></i> ${startDayVal}–${endDayVal} ရက် (နေ့စဉ်)</span>`;
  } else if (startDayVal) {
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-range"></i> ${startDayVal} ရက်မှ (နေ့စဉ်)</span>`;
  } else {
    daysDisplay = '<span style="color:var(--muted);">—</span>';
  }

  const dosageVal = group.dosage ? toMya(group.dosage.configValue) : "—";
  const unit = lookupUnitForMedicine(group.displayName);
  const unitVal = unit ? escapeHtml(unit) : "—";
  // Blank water volume renders as an em-dash, the same "not set" marker used
  // elsewhere in this table -- deliberately NOT "၀", which would read as a
  // real instruction to dilute in no water.
  const waterVal = group.water && String(group.water.configValue).trim()
    ? toMya(group.water.configValue) : "—";

  const hasNote = group.note && group.note.configValue && group.note.configValue.trim();
  const noteIndicator = hasNote
    ? `<div class="dose-config-note" title="${escapeHtml(group.note.configValue)}"><i class="bi bi-sticky-fill"></i> ${escapeHtml(truncate(group.note.configValue, 40))}</div>`
    : "";

  const incomplete = !group.dosage || !group.startDay || !group.endDay;
  const noticeHtml = incomplete
    ? '<div style="font-size:11px;color:var(--danger);">မပြည့်စုံသေးပါ (ရက်၊ ပမာဏ အားလုံးထည့်ရန်လိုသည်)</div>'
    : "";

  return `<tr data-composite-key="${escapeHtml(group.compositeKey)}">
    <td data-label="ဆေးဝါးအမည်">
      <div class="fw-medium">${escapeHtml(group.displayName)}</div>
      ${noteIndicator}
      ${noticeHtml}
    </td>
    <td class="text-center" data-label="ကြက်အသက်">${daysDisplay}</td>
    <td class="text-end num-cell" data-label="Daily Total">${dosageVal}</td>
    <td data-label="ယူနစ်">${unitVal}</td>
    <td class="text-end num-cell" data-label="ဖျော်ရန် ရေ">${waterVal}</td>
    <td class="text-end" data-label="">
      <button type="button" class="btn btn-sm btn-outline me-1" data-action="edit"><i class="bi bi-pencil-fill"></i></button>
      <button type="button" class="btn btn-sm btn-danger" data-action="delete"><i class="bi bi-trash-fill"></i></button>
    </td>
  </tr>`;
}

// A pre-multi-range-feature config: no R<n> tag, so it can't coexist with
// other ranges for the same medicine under the new scheme yet. Shown with
// a migration prompt -- editing it assigns a fresh R1 and cleans up these
// flat keys (see onSave()).
function renderLegacyFlatRow(group) {
  return `<tr data-composite-key="${escapeHtml(group.compositeKey)}" class="legacy-flat-row">
    <td data-label="ဆေးဝါးအမည်">
      <div class="fw-medium">${escapeHtml(group.displayName)}</div>
      <div style="font-size:11px;color:var(--danger);display:flex;align-items:center;gap:4px;">
        <i class="bi bi-exclamation-triangle-fill"></i> ဟောင်းစနစ် (ရက်အကွာအဝေး Range မသတ်မှတ်ရသေးပါ) — "ပြင်ဆင်ရန်" နှိပ်ပြီး ပြောင်းရွှေ့ပါ
      </div>
    </td>
    <td class="text-center" data-label="ကြက်အသက်"><span style="color:var(--muted);">—</span></td>
    <td class="text-end num-cell" data-label="Daily Total"><span style="color:var(--muted);">—</span></td>
    <td data-label="ယူနစ်"><span style="color:var(--muted);">—</span></td>
    <td class="text-end num-cell" data-label="ဖျော်ရန် ရေ"><span style="color:var(--muted);">—</span></td>
    <td class="text-end" data-label="">
      <button type="button" class="btn btn-sm btn-outline me-1" data-action="edit"><i class="bi bi-arrow-repeat"></i> ပြောင်းရွှေ့ရန်</button>
      <button type="button" class="btn btn-sm btn-danger" data-action="delete"><i class="bi bi-trash-fill"></i></button>
    </td>
  </tr>`;
}

function truncate(str, maxLen) {
  if (!str) return "";
  return str.length > maxLen ? str.slice(0, maxLen).trimEnd() + "…" : str;
}

function onTableClick(e) {
  const btn = e.target.closest("button");
  if (!btn) return;
  const tr = btn.closest("tr");
  const compositeKey = tr.dataset.compositeKey;
  const group = doseConfigs.find((g) => g.compositeKey === compositeKey);
  if (!group) return;

  if (btn.dataset.action === "edit") {
    openEditModal(group);
  } else if (btn.dataset.action === "delete") {
    pendingDeleteKey = compositeKey;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("deleteDoseConfigModal")).show();
  }
}

/* ---------- Add / Edit Modal ---------- */

function hideFormAlert() {
  document.getElementById("doseConfigFormAlert").style.display = "none";
}

function showFormAlert(message) {
  const box = document.getElementById("doseConfigFormAlert");
  box.querySelector("span").textContent = message;
  box.style.display = "";
}

function openAddModal() {
  editingKey = null;
  hideFormAlert();
  document.getElementById("doseConfigModalTitle").textContent = "ဆေးဝါး ရက်အကွာအဝေး အသစ်ထည့်ရန်";
  document.getElementById("doseConfigForm").reset();
  document.getElementById("doseConfigNormKeyInput").value = "";
  document.getElementById("doseConfigNameSelect").value = "";
  document.getElementById("doseConfigWaterInput").value = "";
  document.getElementById("doseConfigNoteInput").value = "";
  refreshUnitDisplay(null);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("doseConfigModal")).show();
}

// Add mode, but with the medicine name already selected -- used by each
// row's "+" quick-action to add another age range for that same medicine
// without re-selecting it in the dropdown. Day/dosage/note fields stay
// blank -- this is a NEW range, not a copy of the existing one.
function openAddModalForMedicine(medicineName) {
  openAddModal();
  const nameSelect = document.getElementById("doseConfigNameSelect");
  const isKnownMedicine = Array.from(nameSelect.options).some((opt) => opt.value === medicineName);
  if (isKnownMedicine) {
    nameSelect.value = medicineName;
    refreshUnitDisplay(medicineName);
  }
}

function openEditModal(group) {
  editingKey = group.compositeKey;
  hideFormAlert();
  document.getElementById("doseConfigModalTitle").textContent = group.isLegacyFlat
    ? "ဟောင်းစနစ်မှ ရက်အကွာအဝေး Range သို့ ပြောင်းရွှေ့ရန်"
    : "ဆေးဝါးပမာဏ ပြင်ဆင်ရန်";
  document.getElementById("doseConfigNormKeyInput").value = group.normKey;

  const warnings = [];

  const nameSelect = document.getElementById("doseConfigNameSelect");
  if (nameSelect) {
    const savedName = group.displayName || "";
    const isKnownMedicine = Array.from(nameSelect.options).some((opt) => opt.value === savedName);
    nameSelect.value = isKnownMedicine ? savedName : "";
    if (savedName && !isKnownMedicine) {
      warnings.push(`ယခင်သိမ်းထားသော အမည် "${savedName}" သည် ဆေးဝါးစာရင်း (estimation_medicine_config) ထဲတွင် မရှိတော့ပါ။ ဆေးဝါးအမည်ကို စာရင်းထဲမှ ပြန်ရွေးပေးပါ။`);
    }
  }

  document.getElementById("doseConfigStartDayInput").value = group.startDay ? group.startDay.configValue : "";
  document.getElementById("doseConfigEndDayInput").value = group.endDay ? group.endDay.configValue : "";
  document.getElementById("doseConfigDosageInput").value = group.dosage ? group.dosage.configValue : "";
  // Assigning through .value goes via the data-my-digits-input setter, so the
  // admin sees Myanmar digits while .value still reads back ASCII on save.
  document.getElementById("doseConfigWaterInput").value = group.water ? group.water.configValue : "";

  document.getElementById("doseConfigNoteInput").value = group.note ? group.note.configValue : "";

  if (group.isLegacyFlat) {
    warnings.push('ဤသတ်မှတ်ချက်သည် ရက်အကွာအဝေး (Age Range) စနစ် မကျင့်သုံးမီက ဟောင်းသတ်မှတ်ချက်ဖြစ်သည်။ "သိမ်းမည်" နှိပ်ပါက ဤအချက်အလက်များအတိုင်း Range အသစ်တစ်ခုအဖြစ် ပြောင်းရွှေ့ပေးပါမည်။');
  } else if (group.legacyDosagePerBird && !group.dosage) {
    warnings.push('ဤသတ်မှတ်ချက်သည် ဟောင်း (per-bird) စနစ်ဖြင့် သိမ်းထားခြင်းဖြစ်သည်။ "တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏ" ကို အသစ်ပြန်ဖြည့်ပေးပါ -- ယခင်တန်ဖိုးကို အလိုအလျောက် မသုံးတော့ပါ (ပမာဏ အဓိပ္ပာယ် လုံးဝကွဲပြားသွားသည်).');
  }
  if (group.legacyIntervalDays || group.legacyCustomDays) {
    warnings.push('ဤသတ်မှတ်ချက်တွင် ဟောင်း "ကြိမ်နှုန်း (Every N Days)" သို့မဟုတ် "ဆေးပေးမည့် ရက်များ (Custom Days)" အချက်အလက် ကျန်ရှိနေပါသည် -- ယင်းတို့ကို ဖယ်ရှားလိုက်ပါပြီ။ ယခု ဆေးပေးရန် သတိပေးချက်များသည် စတင်မည့်ရက်မှ ပြီးဆုံးမည့်ရက်အထိ နေ့စဉ် ဖြစ်ပါမည်။ "သိမ်းမည်" နှိပ်ပါက ဟောင်းအချက်အလက်များကို ရှင်းလင်းပေးပါမည်။');
  }

  refreshUnitDisplay(nameSelect ? nameSelect.value : null);

  if (warnings.length) showFormAlert(warnings.join(" "));

  bootstrap.Modal.getOrCreateInstance(document.getElementById("doseConfigModal")).show();
}

async function onSave() {
  hideFormAlert();

  const name = document.getElementById("doseConfigNameSelect").value.trim();
  // .value is ASCII even though these fields display Myanmar digits --
  // see the note next to toMya() at the bottom of this file.
  const startDayRaw = document.getElementById("doseConfigStartDayInput").value.trim();
  const rawEndDayInput = document.getElementById("doseConfigEndDayInput").value.trim();
  const dosageRaw = document.getElementById("doseConfigDosageInput").value.trim();
  const waterRaw = document.getElementById("doseConfigWaterInput").value.trim();
  const note = document.getElementById("doseConfigNoteInput").value.trim();

  if (!name) return showFormAlert("ဆေးဝါး ရွေးချယ်ပါ။");
  const newNormKey = normalizeKey(name);
  if (!newNormKey) return showFormAlert("ဆေးဝါးအမည်တွင် A-Z / 0-9 အနည်းဆုံးတစ်လုံး ပါဝင်ရပါမည်။");

  if (startDayRaw === "" || isNaN(Number(startDayRaw)) || Number(startDayRaw) < 0) {
    return showFormAlert("စတင်မည့်အသက် (ရက်) ကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။");
  }
  // End Day is optional -- leaving it blank means "Start Day only" (a
  // single-day range), NOT open-ended. Defaulted here so what's actually
  // SAVED is always an explicit, self-describing pair (start==end for a
  // single day), matching what MedicineEstimationServiceImpl.selectRange()
  // expects on the backend.
  let endDayRaw = rawEndDayInput;
  if (endDayRaw === "") {
    endDayRaw = startDayRaw;
  } else if (isNaN(Number(endDayRaw)) || Number(endDayRaw) <= 0) {
    return showFormAlert("ပြီးဆုံးမည့်အသက် (ရက်) ကို မှန်ကန်စွာ ဖြည့်စွက်ပါ (သို့) ဗလာထားပါ။");
  } else if (Number(startDayRaw) > Number(endDayRaw)) {
    return showFormAlert("စတင်မည့်အသက်သည် ပြီးဆုံးမည့်အသက်ထက် မကြီးရပါ။");
  }
  if (dosageRaw === "" || isNaN(Number(dosageRaw)) || Number(dosageRaw) <= 0) {
    return showFormAlert("တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။");
  }
  // Water volume is optional -- blank is valid and means "no dilution step".
  // Only a non-blank, non-positive or unparseable value is an error. Note the
  // ordering: blank short-circuits BEFORE Number("") coerces to 0, which would
  // otherwise fail this check and block saving a perfectly valid dry medicine.
  if (waterRaw !== "" && (isNaN(Number(waterRaw)) || Number(waterRaw) <= 0)) {
    return showFormAlert("ဖျော်ရန် ရေပမာဏကို မှန်ကန်စွာ ဖြည့်စွက်ပါ (သို့) ဗလာထားပါ။");
  }

  const saveBtn = document.getElementById("saveDoseConfigBtn");
  saveBtn.disabled = true;

  try {
    const previousGroup = editingKey ? doseConfigs.find((g) => g.compositeKey === editingKey) : null;
    const renamed = previousGroup && !previousGroup.isLegacyFlat && previousGroup.normKey !== newNormKey;
    const isMigration = previousGroup && previousGroup.isLegacyFlat;

    // In-place edit of an EXISTING range: same medicine, same range tag,
    // not a legacy-flat migration -- reuse its config ids (PUT).
    // Everything else (plain Add, a medicine rename, or migrating a
    // legacy-flat entry) creates a FRESH range under a newly-assigned
    // R<n> tag (POST), then cleans up whatever it superseded.
    const isInPlaceEdit = previousGroup && !renamed && !isMigration;
    const targetRangeTag = isInPlaceEdit ? previousGroup.rangeTag : getNextRangeTag(newNormKey);
    const rangeKeyPrefix = `${KEY_PREFIX}${newNormKey}.${targetRangeTag}.`;

    if (isInPlaceEdit) {
      await Promise.all([
        upsertConfig(previousGroup.startDay, rangeKeyPrefix + SUFFIX.startDay, startDayRaw, name),
        upsertConfig(previousGroup.endDay, rangeKeyPrefix + SUFFIX.endDay, endDayRaw, name),
        upsertConfig(previousGroup.dosage, rangeKeyPrefix + SUFFIX.dosage, dosageRaw, name),
        // Clearing the field DELETES the key rather than writing "0", so the
        // backend keeps reading it as "not configured".
        upsertOrClearOptionalConfig(previousGroup.water, rangeKeyPrefix + SUFFIX.water, waterRaw, name),
        upsertOrClearOptionalConfig(previousGroup.note, rangeKeyPrefix + SUFFIX.note, note, name),
      ]);
      // Defensive self-heal -- a properly range-tagged group should never
      // actually carry legacy debris (see groupMedicineConfigs()), but
      // this is a harmless no-op if it doesn't.
      await deleteLegacyConfigs(previousGroup);
    } else {
      await Promise.all([
        upsertConfig(null, rangeKeyPrefix + SUFFIX.startDay, startDayRaw, name),
        upsertConfig(null, rangeKeyPrefix + SUFFIX.endDay, endDayRaw, name),
        upsertConfig(null, rangeKeyPrefix + SUFFIX.dosage, dosageRaw, name),
        upsertOrClearOptionalConfig(null, rangeKeyPrefix + SUFFIX.water, waterRaw, name),
        upsertOrClearOptionalConfig(null, rangeKeyPrefix + SUFFIX.note, note, name),
      ]);
      // Renaming an existing range, or migrating a legacy-flat entry, both
      // leave behind an old set of keys under the previous identity --
      // sweep them now that the new range is safely created. (A rename
      // only removes THIS specific range's old keys -- any OTHER ranges
      // still configured under the old medicine name are untouched.)
      if (previousGroup && (renamed || isMigration)) {
        await deleteGroupConfigs(previousGroup);
      }
    }

    bootstrap.Modal.getInstance(document.getElementById("doseConfigModal"))?.hide();
    await loadDoseConfigs();
  } catch (err) {
    showFormAlert(err.message || "သိမ်း၍ မရပါ။");
  } finally {
    saveBtn.disabled = false;
  }
}

function upsertConfig(existing, configKey, configValue, description) {
  const payload = { configKey, configValue: String(configValue), description };
  return existing
    ? apiFetch(`${SYSTEM_CONFIG_API}/${existing.id}`, "PUT", payload)
    : apiFetch(SYSTEM_CONFIG_API, "POST", payload);
}

// For note: unlike the required fields, an empty value means "don't store
// this row at all" (backend treats absence as "no note"), not "store an
// empty string".
function upsertOrClearOptionalConfig(existing, configKey, rawValue, description) {
  const isBlank = rawValue === "" || rawValue === null || rawValue === undefined;
  if (isBlank) {
    return existing ? apiFetch(`${SYSTEM_CONFIG_API}/${existing.id}`, "DELETE") : Promise.resolve(null);
  }
  return upsertConfig(existing, configKey, rawValue, description);
}

/* ---------- Delete ---------- */

async function onConfirmDelete() {
  if (!pendingDeleteKey) return;
  const group = doseConfigs.find((g) => g.compositeKey === pendingDeleteKey);
  if (!group) return;

  try {
    await deleteGroupConfigs(group);
    bootstrap.Modal.getInstance(document.getElementById("deleteDoseConfigModal"))?.hide();
    await loadDoseConfigs();
  } catch (err) {
    alert(err.message || "ဖျက်၍ မရပါ။");
  } finally {
    pendingDeleteKey = null;
  }
}

function deleteGroupConfigs(group) {
  const targets = [
    group.startDay, group.endDay, group.dosage, group.water, group.note,
    group.legacyDosagePerBird, group.legacyUnit, group.legacyPrice, group.legacyIntervalDays,
    group.legacyCustomDays,
  ].filter(Boolean);
  return Promise.all(targets.map((cfg) => apiFetch(`${SYSTEM_CONFIG_API}/${cfg.id}`, "DELETE")));
}

function deleteLegacyConfigs(group) {
  const targets = [group.legacyDosagePerBird, group.legacyUnit, group.legacyPrice,
    group.legacyIntervalDays, group.legacyCustomDays].filter(Boolean);
  if (!targets.length) return Promise.resolve();
  return Promise.all(targets.map((cfg) => apiFetch(`${SYSTEM_CONFIG_API}/${cfg.id}`, "DELETE")));
}

/* ---------- Shared Helpers ---------- */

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

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function emptyRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">${text}</td></tr>`;
}
function errorRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--danger);">${text}</td></tr>`;
}

// The local MM_DIGITS / toEngNum() / toMyaNum() / convertToMyanmar() copies
// have been removed. shared/assets/js/burmese-numerals.js is the single
// source of truth and is loaded for every admin page by
// fragments/scripts.jspf.
//
// convertToMyanmar() in particular was buggy: it restored the caret to a
// stale offset on every keystroke, so the cursor jumped whenever the admin
// edited the middle of a value. The three dose-config inputs now carry
// data-my-digits-input instead, which handles the caret explicitly and keeps
// el.value readable as ASCII -- hence no conversion wrappers around the
// assignments in openEditModal() or the reads in onSave().
function toMya(value) {
  if (value == null) return "\u2014";
  return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
}
