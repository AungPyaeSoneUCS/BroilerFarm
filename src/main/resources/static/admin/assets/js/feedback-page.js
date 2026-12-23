/**admin page */
/**
 * Admin > Feedback page.
 * Backed by AdminFeedbackController (/api/v1/admin/feedback-tickets).
 */

const FEEDBACK_API_BASE = "/api/v1/admin/feedback-tickets";

let currentFeedbackFilter = "all";
// Only the rows of the page currently on screen -- this is server-paged now, so
// the browser never holds the whole ticket history. onTableAction() looks rows
// up in here, which is sound because the only rows with buttons are visible ones.
let pageTickets = [];
let selectedTicketId = null;

/**
 * SERVER mode (see admin-pagination.js): the endpoint returns a Spring Data
 * Page, so onChange re-fetches instead of re-slicing an in-memory array.
 * 5 per page, matching PageRequest.of(page, 5) on the backend default.
 */
const feedbackPager = window.AdminPagination.create({
  container: "#feedbackPagination",
  pageSize: 5,
  pageSizeOptions: [5, 10, 25],
  scrollTarget: "#feedbackTableCard",
  onChange: () => loadFeedback(),
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("feedbackFilterTabs")?.addEventListener("click", onFilterClick);
  document.getElementById("feedbackTableBody")?.addEventListener("click", onTableAction);
  document.getElementById("saveStatusBtn")?.addEventListener("click", onSaveReply);

  loadFeedback();
});

function onFilterClick(e) {
  const btn = e.target.closest("button[data-filter]");
  if (!btn) return;
  document.querySelectorAll("#feedbackFilterTabs button").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  currentFeedbackFilter = btn.dataset.filter;
  feedbackPager.reset();   // new filter -> back to page 1
  loadFeedback();
}

async function loadFeedback() {
  const tbody = document.getElementById("feedbackTableBody");
  if (tbody) tbody.innerHTML = loadingRow(6);
  try {
    // The status filter goes to the server now. "all" sends no parameter at all
    // rather than status=all, which would fail enum conversion with a 400.
    const params = new URLSearchParams({
      page: feedbackPager.getPage(),
      size: feedbackPager.getPageSize(),
    });
    if (currentFeedbackFilter !== "all") params.set("status", currentFeedbackFilter);

    const page = await apiFetch(`${FEEDBACK_API_BASE}?${params}`);
    renderFeedback(page);
  } catch (err) {
    if (tbody) tbody.innerHTML = errorRow(6, "ဒေတာများ ဆွဲယူခြင်း မအောင်မြင်ပါ။");
    console.error(err);
  }
}

/** @param page a Spring Data Page envelope: { content, totalElements, totalPages, number, size } */
function renderFeedback(page) {
  pageTickets = (page && page.content) || [];

  // Feeding the envelope to the pager first matters: it clamps the page index,
  // so deleting the last row of the last page falls back to the new final page
  // instead of leaving the admin on an empty one.
  feedbackPager.renderPage(page);

  const countEl = document.getElementById("feedbackResultsCount");
  // The pager's own summary already reads "1–5 / 23 ခု", so this shows just the
  // total for the active filter. Digits are converted to Myanmar numerals by the
  // global sweep in myanmar-numeral-display.js.
  if (countEl) countEl.textContent = String((page && page.totalElements) || 0);

  const tbody = document.getElementById("feedbackTableBody");
  if (!tbody) return;

  if (!pageTickets.length) {
    tbody.innerHTML = emptyRow(6, "ဤကဏ္ဍတွင် အကြံပြုချက်မရှိပါ။");
    return;
  }
  tbody.innerHTML = pageTickets.map(renderFeedbackRow).join("");
}

function renderFeedbackRow(ticket) {
  let statusLabel = "ဆိုင်းငံ့ထား";
  let badgeClass = "badge-off";

  if (ticket.status === "RESOLVED" || ticket.status === "ACCEPTED" || ticket.rejectReason) {
    statusLabel = "အကြောင်းပြန်ပြီး";
    badgeClass = "badge-on";
  }

  const statusCell = `<span class="status-badge ${badgeClass}">${statusLabel}</span>`;

  let contentHtml = `<div>${escapeHtml(ticket.content)}</div>`;
  if (ticket.rejectReason) {
    contentHtml += `<div style="font-size:12px;color:var(--gold, #d4af37);margin-top:4px;">
      <strong>အကြောင်းအရာ:</strong> ${escapeHtml(ticket.rejectReason)}
    </div>`;
  }

  const isProcessed = ticket.status !== "PENDING" || !!ticket.rejectReason;

  const actionsCell = `
    <button class="btn btn-sm btn-gold"
            data-action="reply-ticket"
            data-id="${ticket.id}"
            ${isProcessed ? "disabled style='opacity:0.6; cursor:not-allowed;'" : ""}>
      ${isProcessed ? "ဆောင်ရွက်ပြီး" : "အကြောင်းပြန်မည်"}
    </button>
  `;

  return `<tr data-ticket-id="${ticket.id}">
    <td data-label="တင်ပြသူ" style="font-weight:600;">${escapeHtml(ticket.submittedByFullName)}</td>
    <td data-label="အကြောင်းအရာ" style="max-width:320px;">${contentHtml}</td>
    <td data-label="အခြေအနေ">${statusCell}</td>
    <td data-label="တင်ပြသည့်ရက်" style="color:var(--muted);">${formatDate(ticket.createdDate)}</td>
    <td data-label="ဆောင်ရွက်သည့်ရက်" style="color:var(--muted);">${ticket.resolvedDate ? formatDate(ticket.resolvedDate) : "—"}</td>
    <td class="text-end" data-label="">${actionsCell}</td>
  </tr>`;
}

function onTableAction(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn || btn.disabled) return;

  const ticket = pageTickets.find(t => String(t.id) === btn.dataset.id);
  if (!ticket || ticket.status !== "PENDING") return;

  if (btn.dataset.action === "reply-ticket" || btn.dataset.action === "update-status") {
    selectedTicketId = ticket.id;

    const replyInput = document.getElementById("replyMessageInput");
    if (replyInput) replyInput.value = ticket.rejectReason || "";

    const modalEl = document.getElementById("updateStatusModal");
    if (modalEl) new bootstrap.Modal(modalEl).show();
  }
}

async function onSaveReply() {
  if (!selectedTicketId) return;

  const replyMessage = document.getElementById("replyMessageInput")?.value.trim();

  if (!replyMessage) {
    window.AdminUI.toast("ကျေးဇူးပြု၍ အကြောင်းပြန်စာ ဖြည့်စွက်ပေးပါ။", null, "bi-exclamation-triangle-fill");
    return;
  }

  // Backend DTO က မျှော်လင့်ထားသည့် 'rejectReason' key နာမည်အတိုင်း ပေးပို့ခြင်း
  const payload = {
    status: "RESOLVED",
    rejectReason: replyMessage
  };

  try {
    await apiFetch(`${FEEDBACK_API_BASE}/${selectedTicketId}/status`, "POST", payload);
    const modalEl = document.getElementById("updateStatusModal");
    if (modalEl) bootstrap.Modal.getInstance(modalEl)?.hide();
    await loadFeedback();
    window.AdminUI?.refreshFeedbackBadge?.();
  } catch (err) {
    window.AdminUI.toast(err.message || "အကြောင်းပြန်စာ ပေးပို့ခြင်း မအောင်မြင်ပါ။", null, "bi-exclamation-triangle-fill");
  }
}

/* ---------- shared small helpers ---------- */

async function apiFetch(url, method = "GET", body = undefined) {
  const res = await window.AdminUI.authFetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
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

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString([], { year: "numeric", month: "2-digit", day: "2-digit" });
}

function loadingRow(colspan) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>`;
}
function emptyRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--muted);">${text}</td></tr>`;
}
function errorRow(colspan, text) {
  return `<tr><td colspan="${colspan}" class="text-center" style="padding:30px;color:var(--danger);">${text}</td></tr>`;
}