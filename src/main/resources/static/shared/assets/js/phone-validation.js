/**shared page */
/* ==========================================================================
   Broiler Farming System — Shared phone number validation.

   The browser-side mirror of util/PhoneNumbers.java. The rules, in order:

     1. Prefix    — must start with "09".
     2. Digits    — nothing but 0-9 once formatting is stripped.
     3. Length    — exactly SHORT_LENGTH or exactly LONG_LENGTH digits in
                    total (09 + 7 or 9 more) -- NOT a range, so e.g. 10
                    digits is rejected same as any other in-between count.
     4. No runs   — the digits after "09" must not contain a run of
                    MIN_FORBIDDEN_RUN or more that ascend by one (123456),
                    descend by one (987654), or repeat (111111).

   Only 1-3 fit in a regex (SHAPE below); rule 4 needs the scan in
   hasForbiddenRun, which is why this is a module and not a pattern attribute.

   THIS IS NOT THE GATE. The server enforces the same rules on register,
   profile update, sales posts and buy requests. This copy exists so the user
   is told which rule they broke, on the field they broke it on, before a
   round trip -- keep the two in step when either changes.

   Usage in a submit handler:

       if (!PhoneValidation.check(document.getElementById('phoneInput'))) return;

   check() shows the message, focuses the input and returns false, so the
   single `return` is the whole "prevent submission" story. Call
   PhoneValidation.attach(input) once at page load as well, so the error
   clears itself as soon as the user starts correcting it.
   ========================================================================== */

(function () {

  var REQUIRED_PREFIX = '09';
  // The only two total lengths a phone number may have -- NOT a range. 10
  // digits (or any other count) is rejected exactly like 5 or 20 would be.
  var SHORT_LENGTH = 9;
  var LONG_LENGTH = 11;
  var MIN_FORBIDDEN_RUN = 6;

  // Shape only -- says nothing about rule 4. Kept alongside validate() because
  // it is the honest answer to "what's the regex", not because it is enough.
  var SHAPE = new RegExp('^09(\\d{' + (SHORT_LENGTH - 2) + '}|\\d{' + (LONG_LENGTH - 2) + '})$');

  var MESSAGES = {
    REQUIRED: 'ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။',
    NOT_DIGITS: 'ဖုန်းနံပါတ်တွင် ဂဏန်းများသာ ပါဝင်ရပါမည်။',
    BAD_PREFIX: 'ဖုန်းနံပါတ်သည် ၀၉ ဖြင့် စတင်ရပါမည်။',
    BAD_LENGTH: 'ဖုန်းနံပါတ်သည် ဂဏန်း ၉ လုံး (သို့မဟုတ်) ၁၁ လုံး အတိအကျ ဖြစ်ရပါမည်။',
    SEQUENTIAL: 'ဖုန်းနံပါတ်တွင် ဆက်တိုက်ဂဏန်းစဉ် (ဥပမာ ၁၂၃၄၅၆ သို့မဟုတ် ၁၁၁၁၁၁) ပါဝင်၍ မရပါ။'
  };

  // Formatting only, exactly like PhoneNumbers.normalize on the server:
  // Myanmar digits fold to Latin, separators are dropped. Deliberately does
  // NOT rewrite +959 into 09 -- the prefix rule is meant to be literal.
  function normalize(raw) {
    if (raw == null) return '';
    return String(raw)
      .replace(/[၀-၉]/g, function (d) {
        return String.fromCharCode(48 + (d.charCodeAt(0) - 0x1040));
      })
      .replace(/[\s\-(). ]/g, '');
  }

  function isForbiddenStep(step) {
    return step === 0 || step === 1 || step === -1;
  }

  // True when `digits` holds minRun+ consecutive characters whose step is a
  // constant 0, +1 or -1. Plain subtraction, not modulo 10, so "8901" is not
  // treated as ascending -- see the note in PhoneNumbers.java.
  function hasForbiddenRun(digits, minRun) {
    if (digits.length < minRun) return false;

    var runLength = 1;
    var runStep = null;

    for (var i = 1; i < digits.length; i++) {
      var step = digits.charCodeAt(i) - digits.charCodeAt(i - 1);
      if (!isForbiddenStep(step)) {
        runStep = null;
        runLength = 1;
      } else if (step === runStep) {
        runLength++;
      } else {
        runStep = step;
        runLength = 2;
      }
      if (runLength >= minRun) return true;
    }
    return false;
  }

  /**
   * @returns {{valid: boolean, code: string|null, message: string|null, normalized: string}}
   */
  function validate(raw) {
    var value = normalize(raw);
    var result = function (code) {
      return {
        valid: !code,
        code: code || null,
        message: code ? MESSAGES[code] : null,
        normalized: value
      };
    };

    if (!value) return result('REQUIRED');
    if (!/^\d+$/.test(value)) return result('NOT_DIGITS');
    // Prefix before length so "0812345678" is told about the prefix rather
    // than sent off to fix a length that is already right.
    if (value.indexOf(REQUIRED_PREFIX) !== 0) return result('BAD_PREFIX');
    if (value.length !== SHORT_LENGTH && value.length !== LONG_LENGTH) return result('BAD_LENGTH');
    if (hasForbiddenRun(value.slice(REQUIRED_PREFIX.length), MIN_FORBIDDEN_RUN)) return result('SEQUENTIAL');
    return result(null);
  }

  // The message element sits after the input's wrapper when there is one (the
  // register form wraps its inputs in .input-wrap for the leading icon), so it
  // lands under the whole control rather than inside it.
  function errorHost(input) {
    var wrap = input.closest('.input-wrap, .form-group, .mb-3, .col-md-6, .col-12');
    return wrap && wrap.parentNode ? wrap : input.parentNode;
  }

  function errorElement(input, create) {
    var id = (input.id || 'phone') + '__error';
    var existing = document.getElementById(id);
    if (existing || !create) return existing;

    var el = document.createElement('p');
    el.id = id;
    el.className = 'field-error';
    el.setAttribute('role', 'alert');

    var host = errorHost(input);
    if (host.parentNode) {
      host.parentNode.insertBefore(el, host.nextSibling);
    } else {
      host.appendChild(el);
    }
    return el;
  }

  function clear(input) {
    if (!input) return;
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    var el = errorElement(input, false);
    if (el) el.remove();
  }

  /**
   * Marks the field invalid and hands the user back to it: message shown,
   * scrolled into view, focused, and its contents selected so a correction is
   * one keystroke away. Scrolling matters because on the register form the
   * phone field can easily be off-screen when the button at the bottom is
   * pressed -- a bare focus() there moves the caret somewhere the user cannot
   * see and looks like nothing happened.
   */
  function reject(input, message) {
    if (!input) return false;

    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');

    var el = errorElement(input, true);
    el.textContent = message;
    input.setAttribute('aria-describedby', el.id);

    if (typeof input.scrollIntoView === 'function') {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // focus() after the scroll so the browser does not fight it, and select()
    // so retyping replaces the bad number instead of appending to it.
    input.focus({ preventScroll: true });
    if (typeof input.select === 'function') input.select();

    return false;
  }

  /**
   * Validate an input in place. Returns true when it passes; on failure shows
   * the reason, focuses the field and returns false -- so a submit handler is
   * just `if (!PhoneValidation.check(el)) return;`.
   *
   * Pass { required: false } for an optional field: an empty value then
   * passes, while a filled-in one is still held to every rule.
   */
  function check(input, options) {
    if (!input) return true;
    var settings = options || {};
    var raw = input.value;

    if (settings.required === false && !normalize(raw)) {
      clear(input);
      return true;
    }

    var result = validate(raw);
    if (!result.valid) {
      return reject(input, result.message);
    }

    // Write the canonical form back so what the user sees is what gets sent
    // (and stored) -- "09-770 123 456" becomes "09770123456".
    input.value = result.normalized;
    clear(input);
    return true;
  }

  /**
   * Live variant of check(): validates in place and shows/clears the error
   * text as the user types. Unlike check()/reject(), it never steals focus,
   * selects the field's contents or scrolls the page -- that is right for a
   * submit-time rejection, but on every keystroke it would fight the typing
   * it's reacting to (select() in particular would replace the whole value
   * with the very next character). Meant for an 'input' listener:
   *
   *     phoneInput.addEventListener('input', function () {
   *       PhoneValidation.liveCheck(phoneInput);
   *     });
   */
  function liveCheck(input, options) {
    if (!input) return true;
    var settings = options || {};
    var raw = input.value;

    if (settings.required === false && !normalize(raw)) {
      clear(input);
      return true;
    }

    var result = validate(raw);
    if (!result.valid) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      var el = errorElement(input, true);
      el.textContent = result.message;
      input.setAttribute('aria-describedby', el.id);
      return false;
    }

    clear(input);
    return true;
  }

  /**
   * Clears the error as soon as the user edits the field. Without this the
   * message stays on screen while they are fixing the number, which reads as
   * "still wrong" when it may already be right. Safe to call more than once.
   */
  function attach(input) {
    if (!input || input.dataset.phoneValidationAttached === 'true') return;
    input.dataset.phoneValidationAttached = 'true';
    input.addEventListener('input', function () { clear(input); });
  }

  /** Convenience for pages that have exactly one phone field. */
  function attachById(id) {
    attach(document.getElementById(id));
  }

  window.PhoneValidation = {
    SHAPE: SHAPE,
    SHORT_LENGTH: SHORT_LENGTH,
    LONG_LENGTH: LONG_LENGTH,
    MIN_FORBIDDEN_RUN: MIN_FORBIDDEN_RUN,
    MESSAGES: MESSAGES,
    normalize: normalize,
    validate: validate,
    check: check,
    liveCheck: liveCheck,
    reject: reject,
    clear: clear,
    attach: attach,
    attachById: attachById
  };
})();
