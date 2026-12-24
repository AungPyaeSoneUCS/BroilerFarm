/**
 * voucher-output.js
 * Destination: src/main/resources/static/shared/assets/js/voucher-output.js
 *
 * Shared "print or download" behaviour for every printable document in the app:
 * the cost-estimate voucher, the seller's order voucher and sales record, and
 * the buyer's order receipt.
 *
 * Every page presents the two choices as two visible buttons, so there is no
 * picker popup here any more -- deliver() is the whole API. If you reintroduce a
 * picker somewhere, build it in that page rather than adding markup dependencies
 * back into this module.
 *
 * REQUIRES, loaded before this file:
 *   html2canvas  (window.html2canvas)
 *   jsPDF UMD    (window.jspdf.jsPDF)
 * Both are added by the three JSPs that use this module. Without them the
 * download button reports an error instead of silently falling back to a print
 * dialog -- see downloadPdf() for why that is now the deliberate behaviour.
 *
 * ===========================================================================
 * HOW THE DOWNLOAD ACTUALLY WORKS
 * ===========================================================================
 * A page cannot ask the browser to write a PDF; window.print() only opens a
 * dialog, and script cannot skip it or set its destination. The only way to
 * produce a real file is to BUILD the PDF in the page and hand it to the normal
 * download mechanism, which is what happens here.
 *
 * The obstacle for this app is Myanmar script. Any library that lays out text
 * itself -- jsPDF's text API, pdf-lib, openhtmltopdf on the server -- performs
 * no OpenType complex-script shaping, so Myanmar comes out with vowel signs on
 * the wrong side of their consonants. That is the failure documented at length
 * in PdfGenerationService's javadoc and the reason these documents became
 * browser-rendered JSPs.
 *
 * So the browser does the shaping and we capture the result: html2canvas
 * rasterises the already-correctly-rendered DOM (Chrome shaped it with
 * HarfBuzz), and jsPDF wraps that bitmap. The glyphs are right because they are
 * never re-laid-out. jsPDF's save() then triggers a genuine file download --
 * no dialog, no "Save as PDF", no instructions for the user to follow.
 *
 * Consequence to be aware of: the PDF holds a picture of the document, so its
 * text is not selectable or searchable and the file runs a few hundred KB. For
 * a receipt that gets printed or forwarded that is normally fine. If selectable
 * text is ever required, the answer is headless Chromium server-side
 * (Playwright/Puppeteer against the same JSP), not a different JS library.
 *
 * ===========================================================================
 * THE CAPTURE STYLESHEET -- do not remove
 * ===========================================================================
 * The order pages keep their voucher in a hidden #orderPrintSheet whose table
 * borders, padding and header shading live inside @media print. html2canvas
 * rasterises the SCREEN view, where none of those rules apply, so a naive
 * capture produces an unstyled borderless slab of text.
 *
 * Each of those pages therefore also defines the same rules under
 * `#orderPrintSheet.vo-capture`, outside any media query, and this module adds
 * the `vo-capture` class for the duration of the capture. If you change the
 * @media print block, change the .vo-capture block to match or the downloaded
 * PDF and the printed page will drift apart.
 */
(function () {
  'use strict';

  var LOG = 'voucher-output.js:';
  var OVERLAY_ID = 'voucherOutputOverlay';

  function librariesReady() {
    return !!(window.html2canvas && window.jspdf && window.jspdf.jsPDF);
  }

  // ---- progress / error surface -------------------------------------------
  // Self-contained rather than routed through DashboardUI.toast, because
  // estimation-voucher.jsp is a standalone page that loads none of the
  // dashboard shell -- it has no toast to call.

  function overlay(message, isError) {
    var node = document.getElementById(OVERLAY_ID);
    if (!node) {
      node = document.createElement('div');
      node.id = OVERLAY_ID;
      node.setAttribute('role', 'status');
      node.style.cssText =
        'position:fixed;inset:0;z-index:20000;display:flex;align-items:center;' +
        'justify-content:center;background:rgba(255,255,255,.82);' +
        'font-family:inherit;font-size:14px;text-align:center;padding:24px;';
      document.body.appendChild(node);
    }
    node.innerHTML = '<div style="background:#fff;border:1px solid ' +
      (isError ? '#dc2626' : '#8a7a5c') + ';border-radius:6px;padding:16px 22px;' +
      'max-width:420px;line-height:1.8;color:' + (isError ? '#991b1b' : '#1b1b1b') + ';">' +
      message + '</div>';
    return node;
  }

  function clearOverlay() {
    var node = document.getElementById(OVERLAY_ID);
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function showError(message) {
    overlay(message, true);
    // Dismiss on click as well as on the timer: a farmer should never be stuck
    // behind this if the timer somehow does not fire.
    var node = document.getElementById(OVERLAY_ID);
    if (node) node.addEventListener('click', clearOverlay);
    setTimeout(clearOverlay, 6000);
  }

  // ---- capture -------------------------------------------------------------

  /**
   * Makes `node` measurable and paintable for html2canvas without the user
   * seeing it, and returns a function restoring it exactly as it was.
   *
   * The order pages' print sheet is display:none on screen and html2canvas
   * cannot rasterise a node with no layout box. Moving it far off-screen rather
   * than un-hiding it in place is the standard approach: it gets real
   * dimensions without appearing or shifting the page.
   *
   * `vo-capture` is what applies the on-screen equivalent of the @media print
   * rules -- see the header note.
   */
  function makeCapturable(node) {
    var saved = {
      display: node.style.display,
      position: node.style.position,
      left: node.style.left,
      top: node.style.top,
      width: node.style.width,
      zIndex: node.style.zIndex,
      visibility: node.style.visibility
    };
    var hadCaptureClass = node.classList.contains('vo-capture');

    node.classList.add('vo-capture');
    node.style.display = 'block';
    node.style.visibility = 'visible';
    node.style.position = 'fixed';
    node.style.left = '-10000px';
    node.style.top = '0';
    node.style.zIndex = '-1';
    // A definite width matters: off-screen the node would otherwise collapse or
    // stretch to the viewport and the captured document would not match the
    // printed one. ~A4 at 96dpi less margins.
    if (!node.style.width) node.style.width = '800px';

    return function restore() {
      if (!hadCaptureClass) node.classList.remove('vo-capture');
      node.style.display = saved.display;
      node.style.position = saved.position;
      node.style.left = saved.left;
      node.style.top = saved.top;
      node.style.width = saved.width;
      node.style.zIndex = saved.zIndex;
      node.style.visibility = saved.visibility;
    };
  }

  /** Waits for every <img> inside `node` to decode (or fail, or time out). */
  function imagesReady(node) {
    var pending = Array.prototype.slice.call(node.querySelectorAll('img'))
      .filter(function (img) { return !img.complete; });
    if (!pending.length) return Promise.resolve();
    return Promise.all(pending.map(function (img) {
      return new Promise(function (resolve) {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
        // Never let one stuck payment slip block the whole export.
        setTimeout(resolve, 5000);
      });
    }));
  }

  /**
   * Rasterises `node` and saves it as a real PDF file.
   *
   * On failure it reports the problem and does NOT open a print dialog. Falling
   * back to printing was the previous behaviour and it was actively confusing:
   * pressing "PDF ဒေါင်းလုဒ်" produced a printer dialog with instructions to
   * hunt for "Save as PDF". The print button sits right next to the download
   * one, so a user who wants that dialog can ask for it directly.
   */
  function downloadPdf(node, filename) {
    if (!librariesReady()) {
      console.error(LOG + ' html2canvas / jsPDF are not loaded. Check the two' +
        ' <script> tags above voucher-output.js in this page, and that the CDN' +
        ' is reachable.');
      showError('PDF ဖိုင် ပြင်ဆင်ရန် လိုအပ်သော ဖိုင်များ ရယူ၍ မရပါ။<br>' +
        'အင်တာနက် ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ပြန်လည် ကြိုးစားပါ။');
      return;
    }

    overlay('PDF ဖိုင် ပြင်ဆင်နေပါသည် ...', false);

    var restore = makeCapturable(node);

    // Yield one frame so the overlay actually paints and the off-screen node
    // has been laid out before html2canvas measures it.
    return new Promise(function (resolve) { requestAnimationFrame(function () { resolve(); }); })
      .then(function () { return imagesReady(node); })
      .then(function () {
        return window.html2canvas(node, {
          scale: 2,               // 2x so Myanmar diacritics stay legible in print
          backgroundColor: '#ffffff',
          useCORS: true,          // payment slips are same-origin; harmless here
          logging: false,
          windowWidth: node.scrollWidth || 800
        });
      })
      .then(function (canvas) {
        restore();

        var JsPDF = window.jspdf.jsPDF;
        var pdf = new JsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });

        var margin = 24;
        var pageWidth = pdf.internal.pageSize.getWidth();
        var pageHeight = pdf.internal.pageSize.getHeight();
        var usableWidth = pageWidth - margin * 2;
        var usableHeight = pageHeight - margin * 2;

        var imgHeight = (canvas.height * usableWidth) / canvas.width;
        var dataUrl = canvas.toDataURL('image/jpeg', 0.92);

        // Walk down the bitmap a page at a time. A voucher carrying a payment
        // slip genuinely exceeds one A4 page, and a single addImage would crop
        // it without saying so.
        var offset = 0;
        var page = 0;
        while (offset < imgHeight && page < 40) {
          if (page > 0) pdf.addPage();
          pdf.addImage(dataUrl, 'JPEG', margin, margin - offset, usableWidth, imgHeight);
          offset += usableHeight;
          page++;
        }

        pdf.save(String(filename || 'voucher').replace(/\.pdf$/i, '') + '.pdf');
        clearOverlay();
        return true;
      })
      .catch(function (error) {
        restore();
        console.error(LOG + ' PDF export failed:', error);
        showError('PDF ဖိုင် ပြင်ဆင်ရာတွင် အမှားရှိပါသည်။<br>' +
          '“ပရင့်ထုတ်မည်” ကို အသုံးပြု၍ ထုတ်ယူနိုင်ပါသည်။');
        return false;
      });
  }

  // ---- public API ----------------------------------------------------------

  /**
   * @param node       element holding the document (the print sheet, or the
   *                   voucher .sheet).
   * @param filename   ASCII name WITHOUT extension. ASCII on purpose: Myanmar
   *                   filenames survive modern browsers but get mangled by some
   *                   Windows tools and email clients, and these documents get
   *                   forwarded.
   * @param asDownload true -> save a real file. false -> the print dialog.
   */
  function deliver(node, filename, asDownload) {
    if (!node) {
      console.error(LOG + ' deliver() called with no node.');
      return;
    }
    if (!asDownload) {
      // Paper. Nothing to rasterise, and no title juggling: the user asked for
      // the dialog, so they get it immediately.
      window.print();
      return;
    }
    downloadPdf(node, filename);
  }

  window.VoucherOutput = {
    deliver: deliver,
    librariesReady: librariesReady
  };
})();
