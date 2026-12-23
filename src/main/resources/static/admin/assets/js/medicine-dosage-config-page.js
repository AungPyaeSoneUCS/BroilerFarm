/**admin page */
/**
 * medicine-dosage-config-page.js
 * Admin > Medicine Dosage tab (feed-medicine-config.jsp).
 *
 * MULTI-AGE-RANGE SUPPORT: a single medicine name (e.g. "Amoxicillin") can
 * have SEVERAL independent age-range configs -- e.g. "Days 1-5" (a starter
 * course) and "Days 20-25" (a booster), each with its own dosage, schedule,
 * and note. The table lists one ROW PER RANGE, not per medicine.
 *
 * Config key scheme: medicine.<NORM>.<RANGE_TAG>.<field>
 *   e.g. medicine.AMOXICILLIN.R1.start_day = 1
 *        medicine.AMOXICILLIN.R1.end_day = 5
 *        medicine.AMOXICILLIN.R1.daily_total_dosage = 500
 * RANGE_TAG ("R1", "R2", ...) is a stable per-medicine index assigned by
 * getNextRangeTag() when a new range is added; it does NOT change when
 * start_day/end_day are edited in place -- only renaming the medicine (or
 * migrating a legacy flat config) assigns a fresh tag.
 *
 * No cost/price is read or written anywhere in this file -- unit and price
 * live entirely on the Base Pricing tab's medicine list
 * (estimation_medicine_config); this tab only ever writes dosage/schedule
 * keys under system_configurations.
 */

const DOSE_SYSTEM_CONFIG_API = "/api/v1/admin/system-configurations";
const DOSE_MEDICINES_CONFIG_API = "/api/v1/admin/estimation-config/medicines";
const KEY_PREFIX = "medicine.";

const SUFFIX = {
  startDay: "start_day",
  endDay: "end_day",
  dosage: "daily_total_dosage",
  // Litres of water the dose is diluted into, for one benchmark-size flock.
  // OPTIONAL, unlike dosage: absence is stored as "no row at all", never 0.
  water: "water_volume",
  note: "note",
};
// Fields ever written by an OLDER version of this page, all now superseded.
// Detected purely for the migration-prompt UI and swept whenever a
// medicine's range configs are next saved.
const LEGACY_SUFFIXES = {
  dosagePerBird: "dosage_per_bird",
  unit: "unit",
  price: "default_price_per_unit",
  intervalDays: "interval_days",
  customDays: "custom_days",
};

// NEW-style: medicine.<NORM>.R<n>.<field> -- one or more per medicine.
const RANGE_KEY_RE = /^medicine\.([A-Z0-9_]+)\.(R\d+)\.(start_day|end_day|daily_total_dosage|water_volume|custom_days|note)$/;
// OLD-style: medicine.<NORM>.<field> -- no range segment, at most one per medicine.
const FLAT_LEGACY_KEY_RE = /^medicine\.([A-Z0-9_]+)\.(start_day|end_day|daily_total_dosage|water_volume|custom_days|note|dosage_per_bird|unit|default_price_per_unit|interval_days)$/;

let doseConfigs = []; // flat list of range-groups AND legacy-flat groups, see groupMedicineConfigs()
let availableMedicines = []; // list of medicines from estimation_medicine_config

let editingKey = null;       // compositeKey of the group currently being edited, or null in Add mode
let pendingDeleteKey = null; // compositeKey queued for the delete-confirmation modal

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

async function loadInitialData() {
  await loadAvailableMedicines();
  await loadDoseConfigs();
}

async function loadAvailableMedicines() {
  try {
    const res = await doseApiFetch(DOSE_MEDICINES_CONFIG_API);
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
      optionsHtml += `<option value="${escapeDoseHtml(medName)}">${escapeDoseHtml(medName)}</option>`;
    }
  });

  select.innerHTML = optionsHtml;
}

/* ---------- Load + group ---------- */

async function loadDoseConfigs() {
  const tbody = document.getElementById("doseConfigTableBody");
  try {
    const all = await doseApiFetch(DOSE_SYSTEM_CONFIG_API);
    doseConfigs = groupMedicineConfigs(all || []);
    renderDoseTable();
  } catch (err) {
    tbody.innerHTML = doseErrorRow(6, err.message || "ဒေတာရယူ၍မရပါ။");
  }
}

function groupMedicineConfigs(allConfigs) {
  const byCompositeKey = {};      // "<normKey>::<rangeTag>" -> one age-range config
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
function getNextRangeTag(normKey) {
  const existingNumbers = doseConfigs
    .filter((g) => g.normKey === normKey && g.rangeTag)
    .map((g) => Number(g.rangeTag.replace("R", "")))
    .filter((n) => !isNaN(n));
  const next = existingNumbers.length ? Math.max(...existingNumbers) + 1 : 1;
  return "R" + next;
}

// Unit is read live from estimation_medicine_config (the Base Pricing tab's
// medicine list), matched by exact medicine name.
function lookupUnitForMedicine(medicineName) {
  const med = availableMedicines.find((m) => {
    const name = typeof m === "string" ? m : (m.name || m.medicineName);
    return name === medicineName;
  });
  if (!med) return null;
  return typeof med === "string" ? null : (med.unit || null);
}

/* ---------- Render ---------- */

function renderDoseTable() {
  const tbody = document.getElementById("doseConfigTableBody");
  if (!doseConfigs.length) {
    tbody.innerHTML = doseEmptyRow(6, "ဆေးဝါးပမာဏ သတ်မှတ်ချက် မရှိသေးပါ။ \"ရက်အကွာအဝေး အသစ်ထည့်ရန်\" ကိုနှိပ်ပါ။");
    return;
  }

  tbody.innerHTML = doseConfigs.map((g) => (g.isLegacyFlat ? renderLegacyFlatRow(g) : renderDoseRow(g))).join("");
}

function renderDoseRow(group) {
  const startDayVal = group.startDay ? toDoseMya(group.startDay.configValue) : null;
  const endDayVal = group.endDay ? toDoseMya(group.endDay.configValue) : null;

  let daysDisplay;
  if (startDayVal && endDayVal && startDayVal === endDayVal) {
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-check"></i> ${startDayVal} ရက်တစ်ရက်တည်း</span>`;
  } else if (startDayVal && endDayVal) {
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-range"></i> ${startDayVal}–${endDayVal} ရက် (နေ့စဉ်)</span>`;
  } else if (startDayVal) {
    daysDisplay = `<span class="day-range-badge"><i class="bi bi-calendar-range"></i> ${startDayVal} ရက်မှ (နေ့စဉ်)</span>`;
  } else {
    daysDisplay = '<span style="color:var(--muted);">—</span>';
  }

  const dosageVal = group.dosage ? toDoseMya(group.dosage.configValue) : "—";
  const unit = lookupUnitForMedicine(group.displayName);
  const unitVal = unit ? escapeDoseHtml(unit) : "—";
  const waterVal = group.water && String(group.water.configValue).trim()
    ? toDoseMya(group.water.configValue) : "—";

  const hasNote = group.note && group.note.configValue && group.note.configValue.trim();
  const noteIndicator = hasNote
    ? `<div class="dose-config-note" title="${escapeDoseHtml(group.note.configValue)}"><i class="bi bi-sticky-fill"></i> ${escapeDoseHtml(truncateDose(group.note.configValue, 40))}</div>`
    : "";

  const incomplete = !group.dosage || !group.startDay || !group.endDay;
  const noticeHtml = incomplete
    ? '<div style="font-size:11px;color:var(--danger);">မပြည့်စုံသေးပါ (ရက်၊ ပမာဏ အားလုံးထည့်ရန်လိုသည်)</div>'
    : "";

  return `<tr data-composite-key="${escapeDoseHtml(group.compositeKey)}">
    <td data-label="ဆေးဝါးအမည်">
      <div class="fw-medium">${escapeDoseHtml(group.displayName)}</div>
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

// A pre-multi-range-feature config: no R<n> tag. Shown with a migration
// prompt -- editing it assigns a fresh R1 and cleans up these flat keys.
function renderLegacyFlatRow(group) {
  return `<tr data-composite-key="${escapeDoseHtml(group.compositeKey)}" class="legacy-flat-row">
    <td data-label="ဆေးဝါးအမည်">
      <div class="fw-medium">${escapeDoseHtml(group.displayName)}</div>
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

function truncateDose(str, maxLen) {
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

function hideDoseFormAlert() {
  document.getElementById("doseConfigFormAlert").style.display = "none";
}

function showDoseFormAlert(message) {
  const box = document.getElementById("doseConfigFormAlert");
  box.querySelector("span").textContent = message;
  box.style.display = "";
}

function openAddModal() {
  editingKey = null;
  hideDoseFormAlert();
  document.getElementById("doseConfigModalTitle").textContent = "ဆေးဝါး ရက်အကွာအဝေး အသစ်ထည့်ရန်";
  document.getElementById("doseConfigForm").reset();
  document.getElementById("doseConfigNormKeyInput").value = "";
  document.getElementById("doseConfigNameSelect").value = "";
  document.getElementById("doseConfigWaterInput").value = "";
  document.getElementById("doseConfigNoteInput").value = "";
  refreshUnitDisplay(null);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("doseConfigModal")).show();
}

function openEditModal(group) {
  editingKey = group.compositeKey;
  hideDoseFormAlert();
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
  document.getElementById("doseConfigWaterInput").value = group.water ? group.water.configValue : "";
  document.getElementById("doseConfigNoteInput").value = group.note ? group.note.configValue : "";

  if (group.isLegacyFlat) {
    warnings.push('ဤသတ်မှတ်ချက်သည် ရက်အကွာအဝေး (Age Range) စနစ် မကျင့်သုံးမီက ဟောင်းသတ်မှတ်ချက်ဖြစ်သည်။ "သိမ်းမည်" နှိပ်ပါက ဤအချက်အလက်များအတိုင်း Range အသစ်တစ်ခုအဖြစ် ပြောင်းရွှေ့ပေးပါမည်။');
  } else if (group.legacyDosagePerBird && !group.dosage) {
    warnings.push('ဤသတ်မှတ်ချက်သည် ဟောင်း (per-bird) စနစ်ဖြင့် သိမ်းထားခြင်းဖြစ်သည်။ "တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏ" ကို အသစ်ပြန်ဖြည့်ပေးပါ။');
  }
  if (group.legacyIntervalDays || group.legacyCustomDays) {
    warnings.push('ဤသတ်မှတ်ချက်တွင် ဟောင်း "ကြိမ်နှုန်း" သို့မဟုတ် "ဆေးပေးမည့် ရက်များ (Custom Days)" အချက်အလက် ကျန်ရှိနေပါသည် -- ယင်းတို့ကို ဖယ်ရှားလိုက်ပါပြီ။ "သိမ်းမည်" နှိပ်ပါက ဟောင်းအချက်အလက်များကို ရှင်းလင်းပေးပါမည်။');
  }

  refreshUnitDisplay(nameSelect ? nameSelect.value : null);

  if (warnings.length) showDoseFormAlert(warnings.join(" "));

  bootstrap.Modal.getOrCreateInstance(document.getElementById("doseConfigModal")).show();
}

async function onSave() {
  hideDoseFormAlert();

  const name = document.getElementById("doseConfigNameSelect").value.trim();
  const startDayRaw = document.getElementById("doseConfigStartDayInput").value.trim();
  const rawEndDayInput = document.getElementById("doseConfigEndDayInput").value.trim();
  const dosageRaw = document.getElementById("doseConfigDosageInput").value.trim();
  const waterRaw = document.getElementById("doseConfigWaterInput").value.trim();
  const note = document.getElementById("doseConfigNoteInput").value.trim();

  if (!name) return showDoseFormAlert("ဆေးဝါး ရွေးချယ်ပါ။");
  const newNormKey = normalizeKey(name);
  if (!newNormKey) return showDoseFormAlert("ဆေးဝါးအမည်တွင် A-Z / 0-9 အနည်းဆုံးတစ်လုံး ပါဝင်ရပါမည်။");

  if (startDayRaw === "" || isNaN(Number(startDayRaw)) || Number(startDayRaw) < 0) {
    return showDoseFormAlert("စတင်မည့်အသက် (ရက်) ကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။");
  }
  let endDayRaw = rawEndDayInput;
  if (endDayRaw === "") {
    endDayRaw = startDayRaw;
  } else if (isNaN(Number(endDayRaw)) || Number(endDayRaw) <= 0) {
    return showDoseFormAlert("ပြီးဆုံးမည့်အသက် (ရက်) ကို မှန်ကန်စွာ ဖြည့်စွက်ပါ (သို့) ဗလာထားပါ။");
  } else if (Number(startDayRaw) > Number(endDayRaw)) {
    return showDoseFormAlert("စတင်မည့်အသက်သည် ပြီးဆုံးမည့်အသက်ထက် မကြီးရပါ။");
  }
  if (dosageRaw === "" || isNaN(Number(dosageRaw)) || Number(dosageRaw) <= 0) {
    return showDoseFormAlert("တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏကို မှန်ကန်စွာ ဖြည့်စွက်ပါ။");
  }
  if (waterRaw !== "" && (isNaN(Number(waterRaw)) || Number(waterRaw) <= 0)) {
    return showDoseFormAlert("ဖျော်ရန် ရေပမာဏကို မှန်ကန်စွာ ဖြည့်စွက်ပါ (သို့) ဗလာထားပါ။");
  }

  const saveBtn = document.getElementById("saveDoseConfigBtn");
  saveBtn.disabled = true;

  try {
    const previousGroup = editingKey ? doseConfigs.find((g) => g.compositeKey === editingKey) : null;
    const renamed = previousGroup && !previousGroup.isLegacyFlat && previousGroup.normKey !== newNormKey;
    const isMigration = previousGroup && previousGroup.isLegacyFlat;

    const isInPlaceEdit = previousGroup && !renamed && !isMigration;
    const targetRangeTag = isInPlaceEdit ? previousGroup.rangeTag : getNextRangeTag(newNormKey);
    const rangeKeyPrefix = `${KEY_PREFIX}${newNormKey}.${targetRangeTag}.`;

    if (isInPlaceEdit) {
      await Promise.all([
        upsertDoseConfig(previousGroup.startDay, rangeKeyPrefix + SUFFIX.startDay, startDayRaw, name),
        upsertDoseConfig(previousGroup.endDay, rangeKeyPrefix + SUFFIX.endDay, endDayRaw, name),
        upsertDoseConfig(previousGroup.dosage, rangeKeyPrefix + SUFFIX.dosage, dosageRaw, name),
        upsertOrClearOptionalDoseConfig(previousGroup.water, rangeKeyPrefix + SUFFIX.water, waterRaw, name),
        upsertOrClearOptionalDoseConfig(previousGroup.note, rangeKeyPrefix + SUFFIX.note, note, name),
      ]);
      await deleteLegacyDoseConfigs(previousGroup);
    } else {
      await Promise.all([
        upsertDoseConfig(null, rangeKeyPrefix + SUFFIX.startDay, startDayRaw, name),
        upsertDoseConfig(null, rangeKeyPrefix + SUFFIX.endDay, endDayRaw, name),
        upsertDoseConfig(null, rangeKeyPrefix + SUFFIX.dosage, dosageRaw, name),
        upsertOrClearOptionalDoseConfig(null, rangeKeyPrefix + SUFFIX.water, waterRaw, name),
        upsertOrClearOptionalDoseConfig(null, rangeKeyPrefix + SUFFIX.note, note, name),
      ]);
      if (previousGroup && (renamed || isMigration)) {
        await deleteGroupDoseConfigs(previousGroup);
      }
    }

    bootstrap.Modal.getInstance(document.getElementById("doseConfigModal"))?.hide();
    await loadDoseConfigs();
  } catch (err) {
    showDoseFormAlert(err.message || "သိမ်း၍ မရပါ။");
  } finally {
    saveBtn.disabled = false;
  }
}

function upsertDoseConfig(existing, configKey, configValue, description) {
  const payload = { configKey, configValue: String(configValue), description };
  return existing
    ? doseApiFetch(`${DOSE_SYSTEM_CONFIG_API}/${existing.id}`, "PUT", payload)
    : doseApiFetch(DOSE_SYSTEM_CONFIG_API, "POST", payload);
}

// For note/water: an empty value means "don't store this row at all", not
// "store an empty string".
function upsertOrClearOptionalDoseConfig(existing, configKey, rawValue, description) {
  const isBlank = rawValue === "" || rawValue === null || rawValue === undefined;
  if (isBlank) {
    return existing ? doseApiFetch(`${DOSE_SYSTEM_CONFIG_API}/${existing.id}`, "DELETE") : Promise.resolve(null);
  }
  return upsertDoseConfig(existing, configKey, rawValue, description);
}

/* ---------- Delete ---------- */

async function onConfirmDelete() {
  if (!pendingDeleteKey) return;
  const group = doseConfigs.find((g) => g.compositeKey === pendingDeleteKey);
  if (!group) return;

  try {
    await deleteGroupDoseConfigs(group);
    bootstrap.Modal.getInstance(document.getElementById("deleteDoseConfigModal"))?.hide();
    await loadDoseConfigs();
  } catch (err) {
    window.AdminUI.toast(err.message || "ဖျက်၍ မရပါ။", null, "bi-exclamation-triangle-fill");
  } finally {
    pendingDeleteKey = null;
  }
}

function deleteGroupDoseConfigs(group) {
  const targets = [
    group.startDay, group.endDay, group.dosage, group.water, group.note,
    group.legacyDosagePerBird, group.legacyUnit, group.legacyPrice, group.legacyIntervalDays,
    group.legacyCustomDays,
  ].filter(Boolean);
  return Promise.all(targets.map((cfg) => doseApiFetch(`${DOSE_SYSTEM_CONFIG_API}/${cfg.id}`, "DELETE")));
}

function deleteLegacyDoseConfigs(group) {
  const targets = [group.legacyDosagePerBird, group.legacyUnit, group.legacyPrice,
    group.legacyIntervalDays, group.legacyCustomDays].filter(Boolean);
  if (!targets.length) return Promise.resolve();
  return Promise.all(targets.map((cfg) => doseApiFetch(`${DOSE_SYSTEM_CONFIG_API}/${cfg.id}`, "DELETE")));
}

/* ---------- Shared Helpers ---------- */

async function doseApiFetch(url, method = "GET", body = undefined) {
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

function escapeDoseHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function doseEmptyRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">${text}</td></tr>`;
}
function doseErrorRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--danger);">${text}</td></tr>`;
}

// shared/assets/js/burmese-numerals.js is the single source of truth for
// digit conversion, loaded for every admin page by fragments/scripts.jspf.
function toDoseMya(value) {
  if (value == null) return "—";
  return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
}
