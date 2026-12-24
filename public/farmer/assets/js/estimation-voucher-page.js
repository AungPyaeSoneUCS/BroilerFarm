/**
 * estimation-voucher-page.js
 * Destination: src/main/resources/static/farmer/assets/js/
 *
 * Backs WEB-INF/jsp/farmer/estimation-voucher.jsp.
 *
 * Deliberately tiny, and deliberately NOT built on DashboardUI/authFetch like
 * every other farmer page script. The voucher's rows are already in the DOM --
 * FarmerViewController resolves the model server-side and the JSP renders it
 * with JSTL -- so there is nothing to fetch, no token to carry, and no loading
 * state to manage.
 *
 * That split is the whole reason this page prints reliably: a fetch-then-render
 * voucher can have the print dialog open over a half-drawn table, because there
 * is no dependable "the last row has painted" signal to wait on.
 *
 * ---------------------------------------------------------------------------
 * WHY THE DOWNLOAD BUTTON DID NOTHING
 * ---------------------------------------------------------------------------
 * The JSP gained a #voucherDownloadBtn, but the deployed copy of THIS file only
 * ever wired #voucherPrintBtn and #voucherCloseBtn. A button with no listener is
 * completely inert -- no error, no console warning, nothing to notice -- which
 * is why print and close worked while download appeared dead.
 *
 * Two things stop that recurring. The handler exists now, obviously; and the
 * startup check below logs a specific complaint if the markup and this script
 * ever disagree again, so the next mismatch announces itself instead of
 * presenting as a broken feature.
 *
 * Actual PDF generation lives in shared/assets/js/voucher-output.js, which must
 * be loaded BEFORE this file, itself after html2canvas and jsPDF. Read the
 * header there for how the Myanmar-safe capture works.
 *
 * The download button performs a REAL file download -- jsPDF save(), no dialog.
 * It no longer falls back to window.print() when something goes wrong: pressing
 * "PDF ဒေါင်းလုဒ်" and getting a printer dialog was the confusing behaviour this
 * replaces. Failures are reported instead, and the print button is right there
 * for anyone who does want paper.
 */
(function () {
  'use strict';

  var LOG = 'estimation-voucher-page.js:';

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  // This page deliberately carries none of the shared dashboard chrome (see
  // header), so there is no DashboardUI.toast to reach for here -- just a
  // small self-dismissing notice, built inline rather than pulling in a
  // shared stylesheet for one rare fallback path (voucher-output.js failing
  // to load). Replaces the window.alert() that used to fire here, which
  // Chrome prefixes with the page's own origin ("localhost:8083 says").
  function showNotice(text) {
    var el = document.getElementById('voucherFallbackNotice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'voucherFallbackNotice';
      el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);' +
        'max-width:90vw;background:#2A1710;color:#fff;padding:12px 20px;border-radius:8px;' +
        'font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.3);z-index:9999;text-align:center;';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.style.display = 'none'; }, 4000);
  }

  onReady(function () {
    var downloadBtn = document.getElementById('voucherDownloadBtn');
    var printBtn = document.getElementById('voucherPrintBtn');
    var closeBtn = document.getElementById('voucherCloseBtn');
    var sheet = document.querySelector('.sheet');

    // Announce a markup/script mismatch instead of shipping a dead button.
    [['voucherDownloadBtn', downloadBtn], ['voucherPrintBtn', printBtn],
     ['voucherCloseBtn', closeBtn]].forEach(function (pair) {
      if (!pair[1]) {
        console.error(LOG + ' #' + pair[0] + ' is missing from estimation-voucher.jsp' +
          ' -- the JSP and this script are out of sync. Replace the JSP and hard-reload' +
          ' (Ctrl+Shift+R); if it looks right on disk, Jasper may be serving a cached' +
          ' compile, so restart with mvn clean.');
      }
    });
    if (!window.VoucherOutput) {
      console.warn(LOG + ' shared/assets/js/voucher-output.js did not load.' +
        ' Falling back to the print dialog for both buttons.');
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', function () {
        // Supplied by the JSP from ${param.batchId}. The fallback keeps the
        // button useful if the attribute is ever dropped from the markup.
        var filename = downloadBtn.getAttribute('data-voucher-filename') ||
          'estimation-voucher';

        // The whole page IS the document here, so .sheet is what gets
        // rasterised -- unlike the order pages, which build a hidden print
        // sheet. It is already on screen and already correctly shaped by the
        // browser, which is exactly what makes the capture safe for Myanmar.
        if (window.VoucherOutput) {
          window.VoucherOutput.deliver(sheet, filename, true);
        } else {
          // Deliberately NOT window.print() here. A download button that opens
          // a printer dialog is the confusing behaviour being removed; say what
          // is wrong instead.
          showNotice('PDF ဖိုင် ပြင်ဆင်ရန် လိုအပ်သော ဖိုင်များ ရယူ၍ မရပါ။' +
            ' “ပရင့်ထုတ်မည်” ကို အသုံးပြု၍ ထုတ်ယူနိုင်ပါသည်။');
        }
      });
    }

    if (printBtn) {
      // No filename swap: a farmer sending this to paper has no file to name.
      printBtn.addEventListener('click', function () {
        if (window.VoucherOutput) {
          window.VoucherOutput.deliver(sheet, null, false);
        } else {
          window.print();
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        // The voucher opens via target="_blank", so this tab has no history to
        // go back through and window.close() succeeds. When it does not -- the
        // farmer pasted the URL directly, and a script cannot close a tab it
        // did not open -- fall back to the estimate page rather than leaving a
        // dead button.
        window.close();
        setTimeout(function () {
          if (!window.closed) {
            window.location.href = '/farmer/farm-management?tab=estimate';
          }
        }, 150);
      });
    }

    // NO window.print() on load. It is tempting -- one less click -- but it
    // hands the farmer a modal dialog over a page they have not read yet, and
    // Chrome blocks it outright when the tab was opened without a user
    // gesture. Printing stays an explicit action.
  });
})();
