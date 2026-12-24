/**admin page */
/**
 * Admin > Payments page.
 * Path: src/main/resources/static/admin/assets/js/payments-page.js
 */

const PAYMENTS_LIST_API = "/api/v1/admin/payment-transactions";
const PAYMENTS_REVIEW_API = "/api/v1/payment-transactions";

let currentPaymentsFilter = "all";
let allPayments = [];

let pendingRejectId = null;
let rejectModalInstance = null;
let detailsModalInstance = null;

// Fixed at 8 rows per page: the ninth payment is what starts the pager.
// No pageSizeOptions on purpose -- an admin-selectable size would let the
// table show more than the 8 the page is specified to cap at.
const PAYMENTS_PAGE_SIZE = 8;

const paymentsPager = window.AdminPagination.create({
  container: "#paymentsPagination",
  pageSize: PAYMENTS_PAGE_SIZE,
  scrollTarget: "#paymentsTableCard",
  onChange: () => renderPayments(),
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("paymentsFilterTabs").addEventListener("click", onFilterClick);
  document.getElementById("paymentsTableBody").addEventListener("click", onTableAction);
  document.getElementById("confirmRejectPaymentBtn").addEventListener("click", onConfirmReject);

  loadPayments(true);

  setInterval(() => {
    if (document.hidden) return;
    loadPayments(false);
  }, 3000);
});

function onFilterClick(e) {
  const btn = e.target.closest("button[data-filter]");
  if (!btn) return;
  document.querySelectorAll("#paymentsFilterTabs button").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  currentPaymentsFilter = btn.dataset.filter;
  paymentsPager.reset();
  renderPayments();
}

async function loadPayments(isInitialLoad) {
  const tbody = document.getElementById("paymentsTableBody");
  if (isInitialLoad) tbody.innerHTML = loadingRow(5);
  try {
    allPayments = await apiFetch(PAYMENTS_LIST_API);
    renderPayments();
  } catch (err) {
    if (isInitialLoad) tbody.innerHTML = errorRow(5, "ငွေလွှဲမှတ်တမ်းများကို မရယူနိုင်ပါ။");
    console.error(err);
  }
}

function renderPayments() {
  const rows = allPayments.filter(p => currentPaymentsFilter === "all" || p.status === currentPaymentsFilter);
  const tbody = document.getElementById("paymentsTableBody");
  document.getElementById("paymentsResultsCount").textContent = `${rows.length} / ${allPayments.length}`;

  const pageRows = paymentsPager.paginate(rows);

  if (!rows.length) {
    tbody.innerHTML = emptyRow(5, "ဤကဏ္ဍတွင် ငွေလွှဲမှတ်တမ်းများ မရှိပါ။");
    return;
  }
  tbody.innerHTML = pageRows.map(renderPaymentRow).join("");
}

function renderPaymentRow(txn) {
  const formattedAmount = txn.amount != null ? `${Number(txn.amount).toLocaleString()} ကျပ်` : "-";

  return `<tr data-txn-id="${txn.id}">
    <td data-label="ကြက်မွေးသူ">${renderFarmerCell(txn)}</td>
    <td data-label="ငွေပမာဏ" class="fw-bold" style="color:var(--emerald,#10b981);">${formattedAmount}</td>
    <td data-label="ရက်စွဲ" style="color:var(--muted);">${formatDate(txn.transactionTimestamp)}</td>
    <td data-label="အခြေအနေ">${statusBadge(txn.status)}</td>
    <td class="text-end" data-label="လုပ်ဆောင်ချက်">
      <button class="btn btn-sm btn-gold" data-action="view-details" data-id="${txn.id}">
        <i class="bi bi-receipt"></i> အသေးစိတ်ကြည့်မည်
      </button>
    </td>
  </tr>`;
}

function renderFarmerCell(txn) {
  const displayName = txn.userFullName || txn.userUsername;
  // One container for both branches so window.Avatar's onerror fallback has
  // somewhere to write the fallback -- the photo branch used to be a bare
  // <img> with the URL interpolated unescaped, and a missing file drew the
  // browser's broken-image icon in the payments table. These are all Premium
  // payments, i.e. always a farmer, so a user with no uploaded photo at all
  // gets the farmer default rather than bare initials.
  const avatar = `<span style="width:32px;height:32px;border-radius:50%;background:var(--muted-bg,#e2e2e2);
       color:var(--muted,#666);display:flex;align-items:center;justify-content:center;overflow:hidden;
       font-weight:600;font-size:13px;flex-shrink:0;">${window.Avatar.html(txn.userProfileImageUrl, displayName, 'FARMER')}</span>`;

  return `<div style="display:flex;align-items:center;gap:8px;">
    ${avatar}
    <div style="line-height:1.3;">
      <div style="font-weight:600;">${escapeHtml(displayName)}</div>
      ${txn.userFullName ? `<div style="font-size:12px;color:var(--muted);">@${escapeHtml(txn.userUsername)}</div>` : ""}
    </div>
  </div>`;
}

function statusBadge(status) {
  if (status === "APPROVED") return '<span class="badge badge-emerald">အတည်ပြုပြီး</span>';
  if (status === "REJECTED") return '<span class="badge badge-danger-soft">ငြင်းပယ်ထားသည်</span>';
  return '<span class="badge badge-gold">ဆိုင်းငံ့ထား</span>';
}

function onTableAction(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const txn = allPayments.find(p => String(p.id) === String(id));

  if (action === "view-details" && txn) {
    openDetailsModal(txn);
  }
}

// 🧾 Compact Voucher Modal သို့ ဒေတာများ ဖြည့်ပေးခြင်း
function openDetailsModal(txn) {
  const isPending = txn.status === "PENDING";

  const bannerEl = document.getElementById("modalStatusBanner");
  const statusTextEl = document.getElementById("modalStatusText");
  if (txn.status === "APPROVED") {
    bannerEl.className = "text-center py-1 px-2 mb-2 rounded-2 bg-success-subtle text-success";
    statusTextEl.textContent = "အတည်ပြုပြီး (APPROVED)";
  } else if (txn.status === "REJECTED") {
    bannerEl.className = "text-center py-1 px-2 mb-2 rounded-2 bg-danger-subtle text-danger";
    statusTextEl.textContent = "ငြင်းပယ်ထားသည် (REJECTED)";
  } else {
    bannerEl.className = "text-center py-1 px-2 mb-2 rounded-2 bg-warning-subtle text-warning";
    statusTextEl.textContent = "ဆိုင်းငံ့ထား (PENDING)";
  }

  document.getElementById("modalFarmerName").textContent = txn.userFullName || txn.userUsername;
  document.getElementById("modalBatchName").textContent = txn.batchId != null ? txn.batchName : "အကောင့်တစ်ခုလုံး (Post Fee)";
  document.getElementById("modalPaymentMethod").textContent = txn.paymentMethod || "-";
  // "-" for the rows that predate the transaction_last6 column.
  document.getElementById("modalTransactionLast6").textContent = txn.transactionLast6 || "-";
  document.getElementById("modalTransactionDate").textContent = formatDate(txn.transactionTimestamp);
  document.getElementById("modalAmountText").textContent = txn.amount != null ? `${Number(txn.amount).toLocaleString()} MMK` : "-";

  const imgEl = document.getElementById("modalSlipImage");
  const imgLinkEl = document.getElementById("modalSlipImageLink");
  const downloadEl = document.getElementById("modalDownloadBtn");

  imgEl.src = txn.screenshotUrl || "";
  imgLinkEl.href = txn.screenshotUrl || "#";
  downloadEl.href = txn.screenshotUrl || "#";

  const footerEl = document.getElementById("modalActionFooter");
  if (isPending) {
    footerEl.innerHTML = `
      <button type="button" class="btn btn-sm btn-ghost w-100 py-1" data-bs-dismiss="modal">ပိတ်မည်</button>
      <button type="button" class="btn btn-sm btn-danger w-100 py-1" onclick="handleModalAction(${txn.id}, 'reject')">
        <i class="bi bi-x-lg"></i> ငြင်းပယ်မည်
      </button>
      <button type="button" class="btn btn-sm btn-gold w-100 py-1" onclick="handleModalAction(${txn.id}, 'approve')">
        <i class="bi bi-check-lg"></i> အတည်ပြုမည်
      </button>
    `;
  } else {
    footerEl.innerHTML = `
      <button type="button" class="btn btn-sm btn-ghost w-100 py-1" data-bs-dismiss="modal">ပိတ်မည်</button>
    `;
  }

  const modalEl = document.getElementById("paymentDetailsModal");
  detailsModalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
  detailsModalInstance.show();
}

async function handleModalAction(id, action) {
  if (action === "approve") {
    const confirmed = await window.AdminUI.confirmAction({
      title: "ဤငွေလွှဲမှုကို အတည်ပြုရန် သေချာပါသလား။",
      confirmLabel: "အတည်ပြုမည်",
      danger: false
    });
    if (!confirmed) return;
    try {
      await submitReview(id, "APPROVED");
      detailsModalInstance?.hide();
    } catch (err) {
      window.AdminUI.toast(err.message || "အတည်ပြုခြင်း မအောင်မြင်ပါ။", null, "bi-exclamation-triangle-fill");
    }
  } else if (action === "reject") {
    detailsModalInstance?.hide();
    openRejectModal(id);
  }
}

function openRejectModal(id) {
  pendingRejectId = id;
  const input = document.getElementById("rejectPaymentReasonInput");
  input.value = "";
  input.classList.remove("is-invalid");

  const modalEl = document.getElementById("rejectPaymentModal");
  rejectModalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
  rejectModalInstance.show();
  modalEl.addEventListener("shown.bs.modal", () => input.focus(), { once: true });
}

async function onConfirmReject() {
  const input = document.getElementById("rejectPaymentReasonInput");
  const reason = input.value.trim();
  if (!reason) {
    input.classList.add("is-invalid");
    input.focus();
    return;
  }

  try {
    await submitReview(pendingRejectId, "REJECTED", reason);
    rejectModalInstance?.hide();
    pendingRejectId = null;
  } catch (err) {
    window.AdminUI.toast(err.message || "ငြင်းပယ်ခြင်း မအောင်မြင်ပါ။", null, "bi-exclamation-triangle-fill");
  }
}

async function submitReview(id, decision, reason) {
  const body = reason !== undefined ? { decision, reason } : { decision };
  await apiFetch(`${PAYMENTS_REVIEW_API}/${id}/review`, "POST", body);
  await loadPayments(false);
  // Approving or rejecting just took one row out of the pending queue --
  // update the sidebar badge now rather than letting it lag behind by up to
  // a full poll interval.
  window.AdminUI?.refreshPendingPaymentsBadge?.();
}

/* ---------- shared small helpers ---------- */

async function apiFetch(url, method = "GET", body = undefined) {
  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let message = `လုပ်ဆောင်ချက် မအောင်မြင်ပါ (${res.status})`;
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

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString([], { year: "numeric", month: "2-digit", day: "2-digit" });
}

function loadingRow(colspan) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">ဒေတာများ ရယူနေသည်...</td></tr>`;
}
function emptyRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">${text}</td></tr>`;
}
function errorRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--danger);">${text}</td></tr>`;
}