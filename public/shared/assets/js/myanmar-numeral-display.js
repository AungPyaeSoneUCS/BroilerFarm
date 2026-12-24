/**shared page */
/* ==========================================================================
   Broiler Farming System — Global Myanmar Numeral Display
   Sweeps the DOM and rewrites ASCII digits 0-9 into Myanmar digits ၀-၉ for
   display, then keeps doing it as pages update. Builds on
   burmese-numerals.js (BurmeseNumerals.toBurmeseDigits) -- load that first.

   WHAT IT TOUCHES: text nodes only.
   WHAT IT DOES NOT TOUCH: the value of any form control.

   That second line is the whole design, and it is deliberate:

     * Around forty places in this codebase read a field back with
       parseFloat(el.value) / Number(el.value) to compute totals
       (estimate-page.js, batch-cost-page.js and
       others). Myanmar digits in .value make every one of those NaN, so
       rewriting input values globally would break live cost estimation
       everywhere while looking perfectly fine on screen.
     * <input type="number"> cannot hold non-ASCII digits at all -- browsers
       discard the value, so the field would simply go blank. This is already
       documented at the top of burmese-numerals.js.

   Inputs can still show Myanmar digits where a page genuinely wants it, via
   two opt-in attributes, both of which keep .value readable as ASCII for
   exactly that reason:

     * data-my-digits-input -- a PURELY numeric field (an amount, a
       quantity). Also forces inputmode="numeric" for the mobile keypad,
       and warns if used on type="number" (which would silently blank
       instead of showing Myanmar digits at all).
     * data-my-digits-text-input -- a field whose digits should convert but
       which may ALSO contain letters/punctuation (a transaction reference
       number, which varies by wallet). Same digit-swap, but leaves
       inputmode/type alone so a keyboard that can type letters is never
       taken away.

   OPTING OUT: put data-no-my-digits on any element and its whole subtree is
   skipped. Use it for identifiers that are not quantities -- student IDs,
   invoice references, emails, URLs, version strings.

   Idempotent: toBurmeseDigits only matches [0-9], so a converted node cannot
   be converted twice, and pages that already convert their own values through
   BurmeseNumerals are unaffected.
   ========================================================================== */
(function () {
  if (!window.BurmeseNumerals) {
    // Loud rather than silent: a missing dependency here means the whole app
    // shows Latin digits, which is easy to miss in review.
    console.error('[MyanmarDigits] burmese-numerals.js must be loaded first; numeral display is disabled.');
    return;
  }

  var toBurmese = window.BurmeseNumerals.toBurmeseDigits;
  var toLatin = window.BurmeseNumerals.toLatinDigits;

  // Subtrees we never rewrite. SCRIPT/STYLE would corrupt code; TEXTAREA and
  // contenteditable hold user-editable text that gets submitted; CODE/PRE/KBD
  // and <time datetime> are verbatim by definition.
  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1,
    NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, MATH: 1
  };

  var OPT_OUT_ATTR = 'data-no-my-digits';
  var INPUT_OPT_IN_ATTR = 'data-my-digits-input';
  var TEXT_INPUT_OPT_IN_ATTR = 'data-my-digits-text-input';

  // Guards the MutationObserver against reacting to our own writes, which
  // would otherwise be an infinite characterData loop.
  var applying = false;

  function isSkipped(node) {
    for (var el = node.parentNode; el && el.nodeType === 1; el = el.parentNode) {
      if (SKIP_TAGS[el.tagName]) return true;
      if (el.hasAttribute(OPT_OUT_ATTR)) return true;
      if (el.isContentEditable) return true;
    }
    return false;
  }

  function convertTextNode(node) {
    var original = node.nodeValue;
    if (!original || !/[0-9]/.test(original)) return;
    if (isSkipped(node)) return;
    var converted = toBurmese(original);
    if (converted !== original) {
      node.nodeValue = converted;
    }
  }

  /** Rewrites every text node under `root` (defaults to <body>). */
  function convertTree(root) {
    var start = root || document.body;
    if (!start) return;

    if (start.nodeType === 3) {
      convertTextNode(start);
      return;
    }
    if (start.nodeType !== 1 && start.nodeType !== 9 && start.nodeType !== 11) return;

    var walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT, null, false);
    var pending = [];
    var node;
    // Collected first, then mutated: mutating during traversal is legal but
    // makes the walker's position harder to reason about.
    while ((node = walker.nextNode())) {
      pending.push(node);
    }
    for (var i = 0; i < pending.length; i++) {
      convertTextNode(pending[i]);
    }

    // Placeholders are display text too, and are not part of .value.
    var placeholderHosts = start.querySelectorAll ? start.querySelectorAll('[placeholder]') : [];
    for (var p = 0; p < placeholderHosts.length; p++) {
      var host = placeholderHosts[p];
      if (host.closest('[' + OPT_OUT_ATTR + ']')) continue;
      var ph = host.getAttribute('placeholder');
      if (ph && /[0-9]/.test(ph)) host.setAttribute('placeholder', toBurmese(ph));
    }

    var optInInputs = start.querySelectorAll ? start.querySelectorAll('[' + INPUT_OPT_IN_ATTR + ']') : [];
    for (var q = 0; q < optInInputs.length; q++) {
      enableMyanmarInput(optInInputs[q]);
    }

    var optInTextInputs = start.querySelectorAll ? start.querySelectorAll('[' + TEXT_INPUT_OPT_IN_ATTR + ']') : [];
    for (var s = 0; s < optInTextInputs.length; s++) {
      enableMyanmarTextInput(optInTextInputs[s]);
    }
  }

  // Shared by both opt-in attributes: the per-instance .value override (so
  // JS keeps reading ASCII regardless of what's displayed) plus the
  // live-conversion input listener. `forceNumericKeypad` is the only
  // behavioral difference between the two -- see the two wrapper functions
  // below.
  function wireDigitsInput(el, forceNumericKeypad) {
    if (!el || el.__myDigitsWired) return;
    if (el.tagName !== 'INPUT' && el.tagName !== 'SELECT') return;
    if (el.type === 'number') {
      // Would be silently blanked by the browser; tell the developer rather
      // than half-working.
      console.warn('[MyanmarDigits] needs type="text", not type="number":', el);
      return;
    }
    el.__myDigitsWired = true;

    var proto = Object.getPrototypeOf(el);
    var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (!descriptor || !descriptor.get || !descriptor.set) return;

    Object.defineProperty(el, 'value', {
      configurable: true,
      enumerable: true,
      get: function () { return toLatin(descriptor.get.call(el)); },
      set: function (v) { descriptor.set.call(el, toBurmese(v == null ? '' : String(v))); }
    });

    if (forceNumericKeypad) el.setAttribute('inputmode', 'numeric');
    // Convert what is already in the field, plus anything typed or pasted.
    descriptor.set.call(el, toBurmese(descriptor.get.call(el)));
    el.addEventListener('input', function () {
      var caretAtEnd = el.selectionStart === descriptor.get.call(el).length;
      var display = toBurmese(descriptor.get.call(el));
      if (display !== descriptor.get.call(el)) {
        descriptor.set.call(el, display);
        if (caretAtEnd) {
          try { el.setSelectionRange(display.length, display.length); } catch (e) { /* unsupported type */ }
        }
      }
    });
  }

  /**
   * Opt-in Myanmar digits for a single PURELY NUMERIC field, without
   * breaking the ~40 call sites that read .value as a number.
   *
   * The trick is a per-instance property definition (not a prototype patch, so
   * no other input on the page is affected): what the user SEES is Myanmar
   * digits, while el.value read from JS returns ASCII. Existing
   * parseFloat(el.value) code therefore keeps working untouched.
   *
   * Native form submission sends the displayed Myanmar text -- that is fine,
   * because the backend normalizes inbound numerals (MyanmarNumeralModule /
   * MyanmarNumberConverterFactory). The two halves are what make each other
   * safe.
   */
  function enableMyanmarInput(el) {
    wireDigitsInput(el, true);
  }

  /**
   * Same live digit-swap as enableMyanmarInput, for a field that may ALSO
   * contain letters or punctuation -- a transaction reference number, which
   * varies by wallet/bank (unlike an amount, which is only ever digits).
   * toBurmese/toLatin only ever touch [0-9], so letters pass through
   * untouched either way; the one thing this deliberately skips is forcing
   * inputmode="numeric", which would take away the letter keys on a mobile
   * keyboard for a field that might need them.
   */
  function enableMyanmarTextInput(el) {
    wireDigitsInput(el, false);
  }

  function apply(root) {
    if (applying) return;
    applying = true;
    try {
      convertTree(root);
    } finally {
      applying = false;
    }
  }

  // Re-runs on anything the page's JS renders after load -- table rows,
  // modals, live totals. Batched through requestAnimationFrame so a loop that
  // appends 200 rows triggers one sweep, not 200.
  var queued = null;
  function observe() {
    if (!window.MutationObserver || !document.body) return;
    new MutationObserver(function (records) {
      if (applying) return;
      var roots = [];
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === 'characterData') {
          roots.push(r.target);
        } else {
          for (var j = 0; j < r.addedNodes.length; j++) roots.push(r.addedNodes[j]);
        }
      }
      if (!roots.length) return;
      if (queued) return;
      queued = requestAnimationFrame(function () {
        queued = null;
        applying = true;
        try {
          for (var k = 0; k < roots.length; k++) convertTree(roots[k]);
        } finally {
          applying = false;
        }
      });
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function start() {
    apply(document.body);
    observe();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.MyanmarDigits = {
    /** Manually sweep a subtree (rarely needed -- the observer covers updates). */
    refresh: apply,
    /** Opt a single numeric input into Myanmar-digit display. */
    enableInput: enableMyanmarInput,
    /** Opt a single alphanumeric input (e.g. a transaction reference) into Myanmar-digit display, without forcing a numeric keypad. */
    enableTextInput: enableMyanmarTextInput,
    /** Escape hatch: read ASCII back out of any element's text. */
    toLatin: toLatin
  };
})();
