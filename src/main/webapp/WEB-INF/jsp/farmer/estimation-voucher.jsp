<%--
  src/main/webapp/WEB-INF/jsp/farmer/estimation-voucher.jsp

  The printable cost-estimate voucher. Reached at
      /farmer/estimation-voucher?batchId={id}
  via FarmerViewController.estimationVoucher().

  DELIBERATELY STANDALONE. This page does NOT include fragments/head.jspf,
  sidebar.jspf or topbar.jspf the way every other farmer page does, and that is
  the point: those pull in Bootstrap, the app shell, the sidebar and the
  notification poller, none of which belong on a document destined for paper.
  A voucher that inherits the app chrome prints the sidebar too, and hiding it
  again with a pile of @media print { display:none } rules is more fragile than
  simply never loading it.

  All values arrive pre-formatted in Myanmar digits from
  EstimationVoucherService.buildVoucherModel() -- see the note there on why
  formatting lives in Java rather than in this JSP.
--%>
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ကုန်ကျစရိတ် ဘောက်ချာ | <c:out value="${farmName}"/></title>

  <%--
    Padauk over Noto Sans Myanmar here only because it is the more commonly
    installed of the two on Windows machines in Myanmar; the browser shapes
    either correctly. The Latin fallbacks matter for the digits inside
    medicine names, which admins enter in ASCII.
  --%>
  <style>
    :root {
      --ink:        #1b1b1b;
      --muted:      #6b6b6b;
      --rule:       #d8d2c8;
      --rule-heavy: #8a7a5c;
      --accent:     #7a5c1e;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: 24px;
      background: #efece6;
      color: var(--ink);
      font-family: "Padauk", "Noto Sans Myanmar", "Myanmar Text", sans-serif;
      font-size: 14px;
      line-height: 1.7;
    }

    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #fff;
      padding: 36px 40px 44px;
      box-shadow: 0 2px 18px rgba(0,0,0,.12);
    }

    .voucher-head {
      text-align: center;
      border-bottom: 2px solid var(--rule-heavy);
      padding-bottom: 14px;
      margin-bottom: 22px;
    }
    .voucher-head h1 { font-size: 22px; margin: 0 0 4px; color: var(--accent); }
    .voucher-head .sub { font-size: 12.5px; color: var(--muted); }

    .meta {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 26px;
      font-size: 13px;
    }
    .meta td { padding: 3px 0; vertical-align: top; }
    .meta td.k { color: var(--muted); width: 34%; }
    .meta td.v { font-weight: 600; }

    h2.section {
      font-size: 15px;
      margin: 26px 0 8px;
      padding-bottom: 5px;
      border-bottom: 1px solid var(--rule-heavy);
      color: var(--accent);
    }

    table.lines { width: 100%; border-collapse: collapse; font-size: 13px; }
    table.lines th {
      text-align: left;
      font-weight: 600;
      color: var(--muted);
      border-bottom: 1px solid var(--rule);
      padding: 7px 6px;
    }
    table.lines td { padding: 7px 6px; border-bottom: 1px solid var(--rule); }
    table.lines .num { text-align: right; white-space: nowrap; }
    table.lines tr.subtotal td {
      font-weight: 700;
      border-top: 1px solid var(--rule-heavy);
      border-bottom: none;
    }
    table.lines tr.empty td {
      color: var(--muted);
      text-align: center;
      padding: 14px 6px;
    }

    .grand {
      margin-top: 26px;
      padding: 14px 16px;
      border: 2px solid var(--rule-heavy);
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 17px;
      font-weight: 700;
    }

    .foot {
      margin-top: 30px;
      font-size: 11.5px;
      color: var(--muted);
      border-top: 1px solid var(--rule);
      padding-top: 10px;
    }

    .toolbar { max-width: 780px; margin: 0 auto 14px; display: flex; gap: 8px; }
    .toolbar button {
      font-family: inherit;
      font-size: 13px;
      padding: 8px 18px;
      border: 1px solid var(--rule-heavy);
      background: var(--accent);
      color: #fff;
      cursor: pointer;
      border-radius: 4px;
    }
    .toolbar button.ghost { background: #fff; color: var(--accent); }

    /* ---------------------------------------------------------------
       PRINT / SAVE-AS-PDF
       This block is what replaces the old server-side PDF generation.
       Chrome's "Save as PDF" destination runs the same layout and text
       shaping engine as the screen, which is exactly why Myanmar comes
       out correct here and did not through openhtmltopdf.
       --------------------------------------------------------------- */
    @media print {
      /* No margin box from the browser: the sheet supplies its own. Without
         this Chrome prints its own header/footer (URL, page number, date)
         across the top of the voucher. */
      @page { size: A4 portrait; margin: 14mm; }

      body { background: #fff; padding: 0; font-size: 12px; }
      .sheet { max-width: none; box-shadow: none; padding: 0; }
      .toolbar { display: none; }

      /* Keep a section's heading with at least the start of its table --
         a "ဆေးဝါး" heading orphaned at the foot of page 1 is the single
         most common way a printed voucher looks broken. */
      h2.section { break-after: avoid; page-break-after: avoid; }
      table.lines tr { break-inside: avoid; page-break-inside: avoid; }
      .grand { break-inside: avoid; page-break-inside: avoid; }

      /* Chrome strips background colours by default when printing; borders
         survive, so the layout above leans on rules rather than fills. */
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>

<%--
  Error branch. FarmerViewController.voucherError() renders this same JSP with
  only "voucherError" set, so everything below must be skipped -- without this
  c:choose the page would print an entirely blank voucher (empty tables, a
  ZERO grand total) and look like a real document rather than a failure.
--%>
<c:choose>
<c:when test="${not empty voucherError}">

  <div class="sheet">
    <div class="voucher-head">
      <h1>ဘောက်ချာ ထုတ်ယူ၍ မရပါ</h1>
    </div>
    <p style="text-align:center;margin:26px 0;"><c:out value="${voucherError}"/></p>
    <p style="text-align:center;">
      <a href="<c:url value='/farmer/farm-management?tab=estimate'/>">ကုန်ကျစရိတ် ခန့်မှန်းချက် စာမျက်နှာသို့</a>
    </p>
  </div>

</c:when>
<c:otherwise>

<div class="toolbar">
  <%-- Two buttons, not one.

       This used to be a single "ပရင့်ထုတ်ရန် / PDF သိမ်းရန်" button. Both
       actions do open the same browser dialog -- no browser lets a page skip it
       and write a file directly -- but a farmer who wants a PDF should not have
       to know that "print" is where PDFs come from. The label is the feature.

       data-voucher-filename is the name of the SAVED FILE, read by
       estimation-voucher-page.js and passed to jsPDF's save(). It is a real
       download now -- no dialog, so nothing for the farmer to configure.

       ${param.batchId} comes straight from the query string this page was
       opened with (/farmer/estimation-voucher?batchId=13). No model attribute
       and no controller change is needed for it. Kept ASCII on purpose: Myanmar
       filenames survive modern browsers but still get mangled by some Windows
       tools and email clients, and this is a document farmers forward. --%>
  <button type="button" id="voucherDownloadBtn"
          data-voucher-filename="estimation-voucher-batch-<c:out value='${param.batchId}'/>">
    PDF ဒေါင်းလုဒ်ဆွဲမည်
  </button>
  <button type="button" class="ghost" id="voucherPrintBtn">ပရင့်ထုတ်မည်</button>
  <button type="button" class="ghost" id="voucherCloseBtn">ပိတ်မည်</button>
</div>

<div class="sheet">

  <div class="voucher-head">
    <h1>ကုန်ကျစရိတ် ခန့်မှန်းချက် ဘောက်ချာ</h1>
    <div class="sub">Poultry Farm Enterprise Resource Planning System</div>
    <%-- "locked" is false only for a batch that has not been Started yet --
         see EstimationVoucherService's class javadoc. Called out here so a
         farmer who downloads this before Start, then again after, can tell
         the two documents apart at a glance. --%>
    <c:if test="${not locked}">
      <div class="sub" style="color:var(--accent);font-weight:700;margin-top:4px;">
        ကြိုတင် ခန့်မှန်းချက် — ဤ Batch ကို မစတင်ရသေးပါ
      </div>
    </c:if>
  </div>

  <table class="meta">
    <tr>
      <td class="k">ကြက်ခြံ</td>
      <td class="v"><c:out value="${farmName}"/></td>
    </tr>
    <tr>
      <td class="k">အသုတ်နံပါတ်</td>
      <td class="v"><c:out value="${batchNumberMy}"/></td>
    </tr>
    <tr>
      <td class="k">မွေးမြူသူ</td>
      <td class="v"><c:out value="${farmerName}"/></td>
    </tr>
    <tr>
      <td class="k">ကြက်အကောင် အရေအတွက်</td>
      <td class="v"><c:out value="${chickCountMy}"/> ကောင်</td>
    </tr>
    <tr>
      <td class="k">ကြက်ပေါက်စ ကုန်ကျငွေ</td>
      <td class="v"><c:out value="${chickCostMy}"/></td>
    </tr>
    <tr>
      <td class="k">ထုတ်ယူသည့် အချိန်</td>
      <td class="v"><c:out value="${generatedAtMy}"/></td>
    </tr>
  </table>

  <%-- ---------------- FEED ---------------- --%>
  <h2 class="section">အစာ အသေးစိတ်</h2>
  <table class="lines">
    <thead>
      <tr>
        <th>အစာအမျိုးအစား</th>
        <th class="num">လိုအပ်သော အိတ်အရေအတွက်</th>
        <th class="num">တစ်အိတ်ဈေး (ကျပ်)</th>
        <th class="num">ကုန်ကျငွေ (ကျပ်)</th>
      </tr>
    </thead>
    <tbody>
      <%-- c:forEach over an empty list renders nothing at all, which would
           leave a headed table with no body and no explanation. The c:if
           below is what turns that into a readable "no rows" line. --%>
      <c:forEach var="row" items="${feedRows}">
        <tr>
          <td><c:out value="${row.nameMy}"/></td>
          <td class="num"><c:out value="${row.bagsMy}"/></td>
          <td class="num"><c:out value="${row.pricePerBagMy}"/></td>
          <td class="num"><c:out value="${row.lineCostMy}"/></td>
        </tr>
      </c:forEach>
      <c:if test="${empty feedRows}">
        <tr class="empty"><td colspan="4">အစာ အချက်အလက် မရှိပါ။</td></tr>
      </c:if>
      <tr class="subtotal">
        <td colspan="3">အစာ စုစုပေါင်း</td>
        <td class="num"><c:out value="${feedTotalMy}"/></td>
      </tr>
    </tbody>
  </table>

  <%-- ---------------- MEDICINE ---------------- --%>
  <h2 class="section">ဆေးဝါး အသေးစိတ်</h2>
  <table class="lines">
    <thead>
      <tr>
        <th>ဆေးအမည်</th>
        <th class="num">လိုအပ်သော အရေအတွက်</th>
        <th class="num">တစ်ပုလင်းဈေး (ကျပ်)</th>
        <th class="num">ကုန်ကျငွေ (ကျပ်)</th>
      </tr>
    </thead>
    <tbody>
      <c:forEach var="row" items="${medicineRows}">
        <tr>
          <td><c:out value="${row.nameMy}"/></td>
          <td class="num"><c:out value="${row.bottlesMy}"/></td>
          <td class="num"><c:out value="${row.pricePerUnitMy}"/></td>
          <td class="num"><c:out value="${row.lineCostMy}"/></td>
        </tr>
      </c:forEach>
      <c:if test="${empty medicineRows}">
        <tr class="empty"><td colspan="4">ဆေးဝါး အချက်အလက် မရှိပါ။</td></tr>
      </c:if>
      <tr class="subtotal">
        <td colspan="3">ဆေးဝါး စုစုပေါင်း</td>
        <td class="num"><c:out value="${medicineTotalMy}"/></td>
      </tr>
    </tbody>
  </table>

  <%-- ---------------- TOTAL ---------------- --%>
  <div class="grand">
    <span>စုစုပေါင်း ကုန်ကျငွေ</span>
    <span><c:out value="${grandTotalMy}"/></span>
  </div>

  <div class="foot">
    <c:choose>
      <c:when test="${locked}">
        ဤဘောက်ချာသည် သိမ်းဆည်းပြီးသော ခန့်မှန်းဈေးနှုန်းများအပေါ် အခြေခံ၍
        တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။ အမှန်တကယ် ကုန်ကျစရိတ်နှင့် ကွာခြားနိုင်ပါသည်။
      </c:when>
      <c:otherwise>
        ဤ Batch ကို မစတင်ရသေးသဖြင့် ဤဘောက်ချာသည် လက်ရှိ (ယနေ့) ဈေးနှုန်းများအပေါ်
        အခြေခံ၍ ကြိုတင် တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။ Batch ကို စတင်ပြီးနောက်
        ဈေးနှုန်းများ အတည်ဖြစ်သွားမည်ဖြစ်ပြီး၊ ထိုအခါ ဤစာမျက်နှာမှ ပြန်လည်
        ထုတ်ယူသော ဘောက်ချာသည် အတည်ပြုပြီးသား ဈေးနှုန်းများကို ပြသပါမည်။
      </c:otherwise>
    </c:choose>
  </div>

</div>

</c:otherwise>
</c:choose>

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
<%-- voucher-output.js MUST come after the two libraries above and before
     estimation-voucher-page.js, which calls window.VoucherOutput on click. --%>
<script src="<c:url value='/shared/assets/js/voucher-output.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/estimation-voucher-page.js'/>"></script>
</body>
</html>
