<!-- Guest Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="ပိုစ့်နှင့်အော်ဒါများ | Broiler Farming System" />
<c:set var="currentPage" value="order-history" />
<c:set var="topbarTitleMy" value="ပိုစ့်နှင့်အော်ဒါများ" />
<c:set var="topbarSubMy" value="***************************" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
<style>
  .order-table { width:100%; border-collapse:separate; border-spacing:0; font-size:13px; }
  .order-table th, .order-table td { padding:10px 12px; border-bottom:1px solid var(--border,#e5e7eb); vertical-align:middle; white-space:nowrap; }
  .order-table th { background:var(--surface-2,#f8f9fa); font-weight:600; color:var(--muted,#6b7280); text-align:left; position:sticky; top:0; z-index:1; }
  .order-table td.wrap { white-space:normal; min-width:180px; }
  .order-table tbody tr:hover { background:rgba(0,0,0,.02); }

  /* Unread seller answers. The left rule carries the meaning for anyone who
     can't distinguish the tint, and the "အသစ်" pill repeats it in text --
     colour alone is never the only signal here. */
  .order-table tr.unread { background:#fffbeb; }
  .order-table tr.unread td:first-child { border-left:3px solid #f59e0b; }
  .order-table tr.unread.accepted td:first-child { border-left-color:#059669; }
  .order-table tr.unread.rejected td:first-child { border-left-color:#dc2626; }
  .unread-pill { display:inline-block; background:#f59e0b; color:#fff; font-size:10px; font-weight:700;
                 border-radius:999px; padding:2px 7px; margin-left:6px; vertical-align:middle; }

  .order-status { font-size:11px; font-weight:700; padding:3px 10px; border-radius:999px; display:inline-block; }
  .order-status.PENDING  { background:#fef3c7; color:#92400e; }
  .order-status.ACCEPTED { background:#d1fae5; color:#065f46; }
  .order-status.REJECTED { background:#fee2e2; color:#991b1b; }

  /* "ပိုစ့်များ" tab: a FULFILLED buy post stays in the list (a buyer may
     still want to reopen its details) but is visibly done -- faded and
     desaturated rather than removed. The status pill (postStatusPill() in
     buy-posts-section.js) already spells out "Fulfilled" in text, so opacity
     alone isn't the only signal. Set by renderMyPosts() in
     guest/assets/js/buy-posts-section.js. */
  .post-card.post-completed { opacity:.55; filter:grayscale(25%); }
  .post-card.post-completed:hover { opacity:.8; }

  /* Plain dot, no count -- same "you have something to read" convention as
     the sidebar's own #orderHistoryNavBadge bell (see fragments/sidebar.jspf),
     just anchored to the "ပိုစ့်များ" tab button instead of the nav link.
     Toggled by order-history-page.js's pollPostsBadge(). */
  .tab-badge {
    position:absolute; top:2px; right:2px;
    width:9px; height:9px; border-radius:50%;
    background:#f59e0b; box-shadow:0 1px 3px rgba(0,0,0,.3);
  }

  /* ---------------------------------------------------------------
     DETAIL MODAL
     Lifted verbatim from my-sales-orders.jsp so a buyer and a seller
     looking at the same order see the same layout: identical label
     column width, identical group separators, identical total size.
     --------------------------------------------------------------- */
  .order-field { display:flex; gap:8px; align-items:flex-start; font-size:13px; padding:3px 0; }
  .order-field .lbl { color:var(--muted,#6b7280); min-width:132px; flex:0 0 auto; }
  .order-field .val { font-weight:600; word-break:break-word; }
  .order-total { font-size:16px; font-weight:700; }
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



  /* ---------------------------------------------------------------
     VOUCHER BUTTON THEME
     Copied value-for-value from estimation-voucher.jsp's .toolbar so
     every "print / download" control in the app looks the same:
     accent #7a5c1e on a #8a7a5c border, 13px, 4px radius, and a white
     "ghost" variant for the secondary action. Kept as literal hex here
     rather than var(--accent) because estimation-voucher.jsp is a
     standalone page with its own :root block -- this page inherits the
     dashboard theme instead, where --accent means something else.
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


  /* Print-to-PDF: the browser's own print pipeline, deliberately -- the
     server-side openhtmltopdf renderer cannot shape Myanmar script (see
     PdfGenerationService's javadoc) and this voucher is almost entirely
     Myanmar text. Chromium/Firefox ship HarfBuzz and shape it correctly, so
     "Save as PDF" from this dialog produces a correct document. */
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
<body class="guest-ui">
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content">
      <%-- Merged view: placed orders and the buyer's own buy posts, behind one
           tab strip. Same pill-style .filter-tabs markup as
           guest/marketplace.jsp's #marketplaceTabs (admin-theme.css, already
           loaded by fragments/head.jspf) rather than Bootstrap's .nav-tabs,
           so every tab strip in the guest shell looks the same.

           "ပိုစ့်များ" (fragments/buy-posts-section.jspf) is every buy post
           this buyer has created -- a FULFILLED one is dimmed via the
           .post-completed rule below, not hidden, so it stays findable. Each
           post's received offers/bids are viewed inline from there (the
           "Offers (N)" toggle -- see renderMyPosts() in
           guest/assets/js/buy-posts-section.js); there is deliberately no
           separate Offers tab any more -- a post and the offers on it are one
           thing to look at, not two.

           #postsTabBadge is a plain dot (no count, matching the sidebar's own
           bell -- see fragments/sidebar.jspf's #orderHistoryNavBadge), lit
           while this buyer has an unseen BUY_REQUEST_OFFER_RECEIVED /
           BUY_REQUEST_APPROVED / BUY_REQUEST_REJECTED notification, cleared
           the moment this tab is opened -- see order-history-page.js's
           pollPostsBadge()/markPostsSeen(). --%>
      <div class="toolbar">
        <div class="filter-tabs" id="orderHistoryTabs">
          <button type="button" data-tab="orders" class="active">
            <i class="bi bi-receipt"></i>
            <span>အော်ဒါများ</span>
          </button>
          <button type="button" data-tab="posts" style="position:relative;">
            <i class="bi bi-clipboard2-check"></i>
            <span>ပိုစ့်များ</span>
            <span id="postsTabBadge" class="tab-badge" style="display:none;"></span>
          </button>
        </div>
      </div>

      <div class="order-history-pane" data-pane="orders">
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select class="form-select" id="orderStatusFilter" style="max-width:240px;">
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
                  <th>ရောင်းသူ</th>
                  <th>အရေအတွက်</th>
                  <th>ပျမ်းမျှ အလေးချိန်</th>
                  <th>တစ်ပိဿာဈေး</th>
                  <th>စုစုပေါင်း</th>
                  <th>ငွေလွှဲနံပါတ်</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="orderHistoryBody">
                <tr><td colspan="10" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="order-history-pane" data-pane="posts" style="display:none;">
        <%@ include file="fragments/buy-posts-section.jspf" %>
      </div>
    </main>
  </div>
</div>

<%-- Lives at the page level, outside every tab pane, on purpose -- see this
     fragment's own header comment for why. --%>
<%@ include file="fragments/offer-checkout-modal.jspf" %>

<!-- Payment slip modal -->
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

<!-- Printable order voucher, filled in by order-history-page.js -->
<div id="orderPrintSheet"></div>

<%--
  အော်ဒါ အသေးစိတ် modal.

  Structure mirrors my-sales-orders.jsp's #orderDetailModal: same modal-lg
  scrollable dialog, same two-column split with the slip on the right, same
  .detail-group / .order-field classes. The field LABELS differ where the
  perspective differs -- a buyer needs the seller's name and phone where the
  seller's copy shows the buyer's -- but nothing about the layout does.

  This replaces the two-option picker popup that briefly lived here. With both
  buttons sitting in this footer there is nothing left to pick: the choice is
  visible without an extra click, which is also how the estimation voucher page
  presents it.
--%>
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
              <h4 class="detail-heading">ရောင်းသူ</h4>
              <div class="order-field"><span class="lbl">ရောင်းသူအမည်</span><span class="val" id="detailSellerName"></span></div>
              <div class="order-field"><span class="lbl">ဖုန်းနံပါတ်</span><span class="val" id="detailSellerPhone"></span></div>
              <div class="order-field"><span class="lbl">ကြက်ခြံအမည်</span><span class="val" id="detailFarmName"></span></div>
            </div>

            <div class="detail-group">
              <h4 class="detail-heading">အော်ဒါ အချက်အလက်</h4>
              <div class="order-field"><span class="lbl">အော်ဒါတင်သည့်ရက်</span><span class="val" id="detailOrderedAt"></span></div>
              <div class="order-field"><span class="lbl">အရေအတွက်</span><span class="val" id="detailQuantity"></span></div>
              <div class="order-field"><span class="lbl">ပျမ်းမျှ အလေးချိန်</span><span class="val" id="detailWeight"></span></div>
              <div class="order-field"><span class="lbl">တစ်ပိဿာဈေး</span><span class="val" id="detailUnitPrice"></span></div>
            </div>

            <div class="detail-group">
              <h4 class="detail-heading">ငွေပေးချေမှု</h4>
              <div class="order-field"><span class="lbl">ငွေလွှဲထားသည့် ပမာဏ</span><span class="val order-total" id="detailTotal"></span></div>
              <div class="order-field"><span class="lbl">ငွေလွှဲနည်းလမ်း</span><span class="val" id="detailPaymentMethod"></span></div>
              <div class="order-field"><span class="lbl">ရောင်းသူ အတည်ပြုသည့်ရက်</span><span class="val" id="detailRespondedAt"></span></div>
            </div>

            <div id="detailReasonWrap" class="mt-2 p-2"
                 style="display:none;background:#fee2e2;border-radius:8px;font-size:12px;color:#991b1b;">
              ငြင်းပယ်ရသည့် အကြောင်းရင်း: <span id="detailReason"></span>
            </div>
          </div>

          <%-- Hidden entirely when the order has no slip, rather than showing an
               empty grey box the buyer might read as a failed upload.
               order-history-page.js's renderSlipDetail() fills #detailSlipList
               with one row per MarketplaceOrderPaymentSlip -- amount, full
               transaction reference, and a thumbnail -- so a buyer can see
               exactly what they submitted for this order. --%>
          <div class="split-side" id="detailSlipWrap">
            <h4 class="detail-heading">ငွေလွှဲ ပြေစာများ</h4>
            <div id="detailSlipList"></div>
          </div>
        </div>
      </div>
      <div class="modal-footer flex-wrap gap-2">
        <button type="button" class="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
        <%-- ခလုတ်နှစ်ခု တိုက်ရိုက် — my-sales-orders.jsp ၏ detail modal footer
             နှင့် အတိအကျ တူညီသည်: ပိတ်မည် (ghost) ၊ voucher-btn ဖြင့် PDF
             ဒေါင်းလုဒ်ဆွဲမည် ၊ voucher-btn ghost ဖြင့် ပရင့်ထုတ်မည်။

             ရွေးချယ်မှု popup မရှိပါ — ရွေးချယ်မှု နှစ်ခုကို တိုက်ရိုက် ပြသသဖြင့်
             နှိပ်ချက် တစ်ချက် သက်သာသည်။

             #detailOutputWrap သည် ACCEPTED မဟုတ်သော အော်ဒါအတွက် ဝှက်ထားသည်။ --%>
        <span id="detailOutputWrap" class="d-inline-flex gap-2 flex-wrap">
          <button type="button" class="voucher-btn" id="detailDownloadBtn">
            <i class="bi bi-file-earmark-pdf"></i> <span>PDF ဒေါင်းလုဒ်ဆွဲမည်</span>
          </button>
          <button type="button" class="voucher-btn ghost" id="detailPrintBtn">
            <i class="bi bi-printer"></i> <span>ပရင့်ထုတ်မည်</span>
          </button>
        </span>
      </div>
    </div>
  </div>
</div>


<%@ include file="fragments/scripts.jspf" %>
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
<%-- voucher-output.js MUST load before order-history-page.js, which calls
     window.VoucherOutput.deliver() from the two footer buttons in the detail
     modal. The picker (VoucherOutput.ask) is not used on this page. --%>
<script src="<c:url value='/shared/assets/js/voucher-output.js'/>"></script>
<script src="<c:url value='/guest/assets/js/order-history-page.js'/>"></script>
<%-- Offers pane content (fragments/buy-posts-section.jspf) -- self-initializing,
     see its header comment. Every helper it needs (BurmeseNumerals, Avatar,
     PhoneValidation, ImageFileValidation, AdminPagination, PostDate, GuestUI)
     is already loaded by fragments/scripts.jspf above. --%>
<script src="<c:url value='/guest/assets/js/buy-posts-section.js'/>"></script>
</body>
</html>
