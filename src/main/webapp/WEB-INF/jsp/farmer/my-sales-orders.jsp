<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ | Broiler Farming System" />
<c:set var="currentPage" value="my-sales-orders" />
<c:set var="topbarTitleMy" value="အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ" />
<c:set var="topbarSubMy" value="*********************************************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  /* Compact one-row-per-record tables. Same rules the buyer's Order History
     page already uses, so a seller and a buyer looking at the same order see
     it laid out identically. Everything beyond these columns lives in the
     detail modal. */
  .order-table { width:100%; border-collapse:separate; border-spacing:0; font-size:13px; }
  .order-table th, .order-table td { padding:10px 12px; border-bottom:1px solid var(--border,#e5e7eb); vertical-align:middle; white-space:nowrap; }
  .order-table th { background:var(--surface-2,#f8f9fa); font-weight:600; color:var(--muted,#6b7280); text-align:left; position:sticky; top:0; z-index:1; }
  /* Free text (post titles, farm names, buyer names) is the one thing allowed
     to wrap -- truncating it would hide the very field the row is found by. */
  .order-table td.wrap { white-space:normal; min-width:180px; }
  .order-table tbody tr:hover { background:rgba(0,0,0,.02); }
  .order-table td.num { text-align:right; font-variant-numeric:tabular-nums; }

  /* Orders the seller has not opened yet. The left rule carries the meaning
     for anyone who cannot distinguish the tint, and the "အသစ်" pill repeats
     it in text -- colour alone is never the only signal. */
  .order-table tr.order-unseen { background:#fffbeb; }
  .order-table tr.order-unseen td:first-child { border-left:3px solid #f59e0b; }
  .unread-pill { display:inline-block; background:#f59e0b; color:#fff; font-size:10px; font-weight:700;
                 border-radius:999px; padding:2px 7px; margin-left:6px; vertical-align:middle; }

  .order-field { display:flex; gap:8px; align-items:flex-start; font-size:13px; padding:3px 0; }
  .order-field .lbl { color:var(--muted,#6b7280); min-width:132px; flex:0 0 auto; }
  .order-field .val { font-weight:600; word-break:break-word; }
  .order-total { font-size:16px; font-weight:700; }
  .order-status { font-size:11px; font-weight:700; padding:3px 10px; border-radius:999px; display:inline-block; }
  .order-status.PENDING   { background:#fef3c7; color:#92400e; }
  .order-status.ACCEPTED  { background:#d1fae5; color:#065f46; }
  .order-status.REJECTED  { background:#fee2e2; color:#991b1b; }
  /* Offers tab only: DECLINED (the buyer's call) and WITHDRAWN (the farmer's
     own) are both "not going forward", but kept visually distinct from each
     other -- a farmer scanning the list needs to tell "they said no" apart
     from "I changed my mind" at a glance. */
  .order-status.DECLINED  { background:#fee2e2; color:#991b1b; }
  .order-status.WITHDRAWN { background:#e5e7eb; color:#374151; }

  .detail-group + .detail-group { margin-top:14px; padding-top:12px; border-top:1px solid var(--border,#e5e7eb); }
  .detail-heading { font-size:12px; font-weight:700; color:var(--muted,#6b7280); text-transform:none; margin:0 0 6px; }

  /* ---------------------------------------------------------------
     DETAIL MODAL SPLIT -- details left, screenshot/photo right.

     Deliberately NOT Bootstrap's `row` + `col-md-*`. Those breakpoints
     respond to the VIEWPORT, not to the element, so a modal-lg roughly
     800px wide would still stack its two columns the moment the viewport
     fell under 768px -- which happens at 125% browser zoom on a ~950px
     window even though the modal itself has ample room. That is why this
     modal appeared stacked on one machine and side-by-side on another
     with identical markup.

     Flex with a flex-basis wraps on ACTUAL available width instead:
     side-by-side whenever the modal can fit ~340px + ~240px, stacked
     only when it genuinely cannot (a real phone). No breakpoint, no
     zoom sensitivity.

     min-width:0 on both children stops a long unbroken value (a payment
     reference, a URL) from forcing the flex item wider than its share
     and pushing the screenshot off the edge.
     --------------------------------------------------------------- */
  .detail-split { display:flex; flex-wrap:wrap; gap:16px; }
  .detail-split > .split-main { flex:1 1 340px; min-width:0; }
  .detail-split > .split-side { flex:1 1 240px; min-width:0; max-width:340px; }


  /* Print-to-PDF: the browser's own print pipeline is what turns the order
     into a PDF here, deliberately. The server-side openhtmltopdf renderer
     (PdfGenerationService) cannot shape Myanmar script -- its own javadoc
     documents that every Myanmar sentence renders with reordered glyphs --
     and this voucher is almost entirely Myanmar labels and buyer names.
     Chromium/Firefox ship HarfBuzz and shape it correctly, so "Save as PDF"
     from this dialog produces a correct document with no font bundling and
     no headless-browser dependency on the server. */
  #orderPrintSheet { display:none; }
  @media print {
    body * { visibility:hidden !important; }
    #orderPrintSheet, #orderPrintSheet * { visibility:visible !important; }
    #orderPrintSheet { display:block !important; position:absolute; inset:0; width:100%; padding:24px; background:#fff; color:#000; }
    #orderPrintSheet table { width:100%; border-collapse:collapse; }
    #orderPrintSheet th, #orderPrintSheet td { border:1px solid #999; padding:7px 10px; font-size:12px; text-align:left; vertical-align:top; }
    #orderPrintSheet th { width:38%; background:#f3f4f6; font-weight:600; }
    #orderPrintSheet img { max-width:280px; max-height:340px; object-fit:contain; }
    .modal, .modal-backdrop { display:none !important; }
    @page { margin:12mm; }
  }

  /* ---------------------------------------------------------------
     VOUCHER BUTTON THEME
     Identical values to estimation-voucher.jsp's .toolbar and to
     order-history.jsp, so every print/download control in the app
     matches: accent #7a5c1e on a #8a7a5c border, 13px, 4px radius,
     with a white "ghost" variant for the secondary action. Literal hex
     rather than var(--accent) because estimation-voucher.jsp is a
     standalone page with its own :root, while this page inherits the
     dashboard theme where --accent differs.
     --------------------------------------------------------------- */
  .voucher-btn {
    font-family: inherit;
    font-size: 13px;
    padding: 8px 18px;
    border: 1px solid #8a7a5c;
    background: #7a5c1e;
    color: #fff;
    cursor: pointer;
    border-radius: 4px;
    line-height: 1.4;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .voucher-btn:hover { background:#6a4f1a; color:#fff; }
  .voucher-btn.ghost { background:#fff; color:#7a5c1e; }
  .voucher-btn.ghost:hover { background:#f7f3ea; color:#7a5c1e; }

  /* ---------------------------------------------------------------
     CAPTURE STYLESHEET -- keep in sync with the @media print block above.

     html2canvas rasterises the SCREEN view, where none of the @media
     print rules apply, so without these the downloaded PDF would be an
     unstyled borderless slab of text while the printed page looked
     correct. voucher-output.js adds .vo-capture for the duration of the
     capture and removes it afterwards.

     Any change to the print block above must be mirrored here, or the
     downloaded file and the printed page will drift apart.
     --------------------------------------------------------------- */
  #orderPrintSheet.vo-capture {
    display:block; width:800px; padding:24px; background:#fff; color:#000;
  }
  #orderPrintSheet.vo-capture table { width:100%; border-collapse:collapse; }
  #orderPrintSheet.vo-capture th,
  #orderPrintSheet.vo-capture td { border:1px solid #999; padding:7px 10px; font-size:12px; text-align:left; vertical-align:top; }
  #orderPrintSheet.vo-capture th { width:38%; background:#f3f4f6; font-weight:600; }
  #orderPrintSheet.vo-capture img { max-width:280px; max-height:340px; object-fit:contain; }
  #orderPrintSheet.vo-capture h2 { margin:0 0 4px; font-size:18px; }
</style>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <div class="toolbar">
        <div class="filter-tabs" id="salesOrdersTabs">
          <button type="button" data-tab="orders" class="active">
            <i class="bi bi-receipt"></i>
            <span>အော်ဒါများ</span>
            <span class="tab-count" id="ordersTabCount" style="display:none;"></span>
          </button>
          <button type="button" data-tab="offers">
            <i class="bi bi-send"></i>
            <span>ကမ်းလှမ်းချက်များ</span>
          </button>
        </div>
      </div>

      <div class="sales-orders-pane" data-pane="orders">
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select class="form-control" id="orderStatusFilter" style="max-width:240px;">
            <option value="">အခြေအနေ အားလုံး</option>
            <option value="PENDING">စိစစ်ရန် စောင့်ဆိုင်းဆဲ</option>
            <option value="ACCEPTED">လက်ခံပြီး</option>
            <option value="REJECTED">ငြင်းပယ်ပြီး</option>
          </select>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;max-height:70vh;">
            <table class="order-table">
              <thead>
                <tr>
                  <th>အော်ဒါတင်သည့်ရက်</th>
                  <th>ရောင်းရန်ပို့စ်</th>
                  <th>ကြက်ခြံ</th>
                  <th>ဝယ်သူအမည်</th>
                  <th>အရေအတွက်</th>
                  <th>စုစုပေါင်း</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="ordersList">
                <tr><td colspan="8" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <%-- Offers this farmer has submitted on buyers' Buy Requests -- read via
           GET /api/v1/buy-requests/offers/me, withdrawn (while still PENDING)
           via POST /api/v1/buy-requests/offers/{id}/withdraw. Both endpoints
           already existed; this pane is the first UI to call either for a
           farmer. --%>
      <div class="sales-orders-pane" data-pane="offers" style="display:none;">
        <div class="card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;max-height:70vh;">
            <table class="order-table">
              <thead>
                <tr>
                  <th>ပေးပို့သည့်ရက်</th>
                  <th>ဝယ်လိုမှု</th>
                  <th>ကြက်ခြံ</th>
                  <th>အရေအတွက်</th>
                  <th>စုစုပေါင်း</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="offersList">
                <tr><td colspan="7" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>

<!-- Full order detail, opened by the row's "အသေးစိတ်ကြည့်ရန်" button. Accept/
     Reject no longer sit on the row itself -- both live only in this modal's
     footer (#detailAcceptBtn/#detailRejectBtn below), shown while the order
     is still PENDING; see my-sales-orders-page.js's showOrderDetail(). -->
<div class="modal fade" id="orderDetailModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-body p-4">
        <div class="d-flex justify-content-between align-items-start gap-2 mb-3 flex-wrap">
          <div>
            <h3 class="h5 mb-1" id="detailPostTitle"></h3>
            <div style="font-size:12px;color:var(--muted);">
              အော်ဒါနံပါတ် <span id="detailOrderId"></span>
            </div>
          </div>
          <span class="order-status" id="detailStatus"></span>
        </div>

        <div class="detail-split">
          <div class="split-main">
            <div class="detail-group">
              <h4 class="detail-heading">အော်ဒါတင်သူ</h4>
              <div class="order-field"><span class="lbl">အော်ဒါတင်သည့်ရက်</span><span class="val" id="detailOrderedAt"></span></div>
              <div class="order-field"><span class="lbl">နာမည်</span><span class="val" id="detailBuyerName"></span></div>
              <div class="order-field"><span class="lbl">ဖုန်းနံပါတ်</span><span class="val" id="detailBuyerPhone"></span></div>
              <div class="order-field"><span class="lbl">တည်နေရာ</span><span class="val" id="detailBuyerLocation"></span></div>
            </div>

            <div class="detail-group">
              <h4 class="detail-heading">အော်ဒါ အချက်အလက်</h4>
              <div class="order-field"><span class="lbl">ကြက်ခြံအမည်</span><span class="val" id="detailFarmName"></span></div>
              <div class="order-field"><span class="lbl">လိုချင်သော အကောင်ရေ</span><span class="val" id="detailQuantity"></span></div>
              <div class="order-field"><span class="lbl">ပျမ်းမျှ ပိဿာ</span><span class="val" id="detailWeight"></span></div>
              <div class="order-field"><span class="lbl">တစ်ပိဿာဈေး</span><span class="val" id="detailUnitPrice"></span></div>
            </div>

            <div class="detail-group">
              <h4 class="detail-heading">ငွေပေးချေမှု</h4>
              <div class="order-field"><span class="lbl">ငွေလွှဲထားသည့် ပမာဏ</span><span class="val order-total" id="detailTotal"></span></div>
              <div class="order-field"><span class="lbl">ငွေလွှဲနည်းလမ်း</span><span class="val" id="detailPaymentMethod"></span></div>
            </div>

            <div id="detailReasonWrap" class="mt-2 p-2"
                 style="display:none;background:#fee2e2;border-radius:8px;font-size:12px;color:#991b1b;">
              ငြင်းပယ်ရသည့် အကြောင်းရင်း: <span id="detailReason"></span>
            </div>
          </div>

          <%-- id so the whole panel can be hidden when the order carries no
               slip at all. Hiding just the contents leaves this heading
               stranded, which read as merely odd while the panel sat at the
               bottom of the modal but reads as a broken empty column beside
               the details.

               my-sales-orders-page.js's renderSlipDetail() fills #detailSlipList
               with one row per MarketplaceOrderPaymentSlip (KPay's 10-lakh
               per-transfer cap is why an order can have several) -- amount,
               full transaction reference, and a thumbnail the seller clicks to
               verify against their own KPay statement, same enlarge-in-#slipModal
               behaviour as the old single-screenshot view. Falls back to the
               legacy single paymentScreenshotUrl/transactionLast6 pair for an
               order placed before the multi-slip workflow shipped. --%>
          <div class="split-side" id="detailSlipWrap">
            <h4 class="detail-heading">ငွေလွှဲ ပြေစာများ</h4>
            <div id="detailSlipList"></div>
          </div>
        </div>
      </div>
      <div class="modal-footer flex-wrap gap-2">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
        <%-- ခလုတ်နှစ်ခု တိုက်ရိုက် — order-history.jsp ၏ detail modal footer နှင့်
             အတိအကျ တူညီသည်: ပိတ်မည် (ghost) ၊ ထို့နောက် voucher-btn ဖြင့် PDF
             ဒေါင်းလုဒ်ဆွဲမည် ၊ voucher-btn ghost ဖြင့် ပရင့်ထုတ်မည်။

             ယခင်တွင် ခလုတ်တစ်ခုတည်း (#detailOutputBtn) ဖြစ်ပြီး နှိပ်ပါက
             ရွေးချယ်မှု popup ပေါ်လာခဲ့သည်။ ယခု ရွေးချယ်မှု နှစ်ခုကို တိုက်ရိုက်
             ပြသသဖြင့် popup မလိုအပ်တော့ပါ — နှိပ်ချက် တစ်ချက် သက်သာသည်။ --%>
        <span id="detailOutputWrap" class="d-inline-flex gap-2 flex-wrap">
          <button type="button" class="voucher-btn" id="detailDownloadBtn">
            <i class="bi bi-file-earmark-pdf"></i> <span>PDF ဒေါင်းလုဒ်ဆွဲမည်</span>
          </button>
          <button type="button" class="voucher-btn ghost" id="detailPrintBtn">
            <i class="bi bi-printer"></i> <span>ပရင့်ထုတ်မည်</span>
          </button>
        </span>
        <button type="button" class="btn btn-sm btn-danger" id="detailRejectBtn">
          <i class="bi bi-x-lg"></i> <span>ငြင်းပယ်မည်</span>
        </button>
        <button type="button" class="btn btn-sm btn-primary" id="detailAcceptBtn">
          <i class="bi bi-check-lg"></i> <span>လက်ခံမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Payment slip modal -- same shape as the admin payments voucher view. -->
<div class="modal fade" id="slipModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-3 text-center">
        <h3 class="h6 mb-2">ငွေလွှဲ ပြေစာ</h3>
        <p class="text-muted mb-2" id="slipModalCaption" style="font-size:12px;"></p>
        <a id="slipModalLink" href="#" target="_blank" rel="noopener">
          <img id="slipModalImage" src="" alt="Payment slip"
               class="img-fluid rounded" style="max-height:70vh;object-fit:contain;">
        </a>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
        <a class="btn btn-primary" id="slipModalDownload" href="#" download>
          <i class="bi bi-download"></i> <span>ပုံ ဒေါင်းလုပ်ဆွဲမည်</span>
        </a>
      </div>
    </div>
  </div>
</div>

<!-- Reject-order modal -->
<div class="modal fade" id="rejectOrderModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-body p-4">
        <h3 class="h5 mb-3">အော်ဒါ ငြင်းပယ်ရန်</h3>
        <input type="hidden" id="rejectOrderId">
        <label class="form-label" for="rejectOrderReason">အကြောင်းရင်း (မဖြစ်မနေ မဟုတ်)</label>
        <textarea class="form-control" id="rejectOrderReason" rows="3"
                  placeholder="ဥပမာ - ကြက်အရေအတွက် မလုံလောက်ပါ"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" class="btn btn-danger" id="confirmRejectOrderBtn">
          <i class="bi bi-x-lg"></i> <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Printable order voucher, filled in by my-sales-orders-page.js -->
<div id="orderPrintSheet"></div>


<%@ include file="fragments/scripts.jspf" %>
<script src="<c:url value='/shared/assets/js/burmese-numerals.js'/>"></script>
<%-- html2canvas + jsPDF power the real one-click PDF download in
     shared/assets/js/voucher-output.js: the browser shapes the Myanmar text,
     html2canvas captures the shaped result, jsPDF wraps it and save() writes
     the file. No print dialog is involved.

     Same CDN this project already uses for Bootstrap, Bootstrap Icons and the
     Google fonts (see fragments/head.jspf), so this adds no new external host.
     For an offline deployment, download both files to
     /shared/assets/vendor/ and point these tags there instead.

     No integrity= attribute deliberately: a hash that does not match the file
     the CDN serves blocks the script outright, which would silently break the
     download. Add SRI hashes only if you generate them from the exact files
     you pin. --%>
<script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
<%-- voucher-output.js MUST load before my-sales-orders-page.js, which calls
     window.VoucherOutput.deliver() from the two footer buttons in each detail
     modal. The picker (VoucherOutput.ask) is not used here any more: both
     choices are visible, so there is nothing to pick. --%>
<script src="<c:url value='/shared/assets/js/voucher-output.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/my-sales-orders-page.js'/>"></script>
</body>
</html>
