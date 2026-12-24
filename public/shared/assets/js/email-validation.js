/**shared page */
/* ==========================================================================
   Broiler Farming System — Shared email validation.

   The browser-side mirror of AuthServiceImpl.EMAIL_PATTERN / the @Email
   constraint on RegisterRequest: one @, no whitespace, a dot-separated
   domain with a 2+ letter TLD. Structural only -- it does not try to prove
   the address is deliverable, which no synchronous check can.

   THIS IS NOT THE GATE. The server re-checks the same shape on register.
   This copy exists so the user is told the field is wrong, on the field
   they broke it on, before a round trip -- keep the two in step when
   either changes.

   Usage in a submit handler:

       if (!EmailValidation.check(document.getElementById('emailInput'))) return;

   check() shows the message, focuses the input and returns false, so the
   single `return` is the whole "prevent submission" story. Call
   EmailValidation.attach(input) once at page load as well, so the error
   clears itself as soon as the user starts correcting it.
   ========================================================================== */

(function () {

  var PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;

  var MESSAGES = {
    REQUIRED: 'အီးမေးလ် ဖြည့်စွက်ပါ။',
    INVALID: 'အီးမေးလ်လိပ်စာ မှန်ကန်စွာ ဖြည့်စွက်ပါ။'
  };

  function normalize(raw) {
    return raw == null ? '' : String(raw).trim();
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
    if (!PATTERN.test(value)) return result('INVALID');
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
    var id = (input.id || 'email') + '__error';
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
    input.focus({ preventScroll: true });
    if (typeof input.select === 'function') input.select();

    return false;
  }

  /**
   * Validate an input in place. Returns true when it passes; on failure shows
   * the reason, focuses the field and returns false -- so a submit handler is
   * just `if (!EmailValidation.check(el)) return;`.
   */
  function check(input) {
    if (!input) return true;
    var result = validate(input.value);
    if (!result.valid) {
      return reject(input, result.message);
    }
    input.value = result.normalized;
    clear(input);
    return true;
  }

  function attach(input) {
    if (!input || input.dataset.emailValidationAttached === 'true') return;
    input.dataset.emailValidationAttached = 'true';
    input.addEventListener('input', function () { clear(input); });
  }

  /**
   * Live variant of check(): validates in place and shows/clears the error
   * text as the user types, without check()/reject()'s focus/select/scroll
   * side effects -- see PhoneValidation.liveCheck for why those don't belong
   * on every keystroke. Meant for an 'input' listener.
   */
  function liveCheck(input) {
    if (!input) return true;
    var result = validate(input.value);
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

  window.EmailValidation = {
    PATTERN: PATTERN,
    MESSAGES: MESSAGES,
    normalize: normalize,
    validate: validate,
    check: check,
    liveCheck: liveCheck,
    reject: reject,
    clear: clear,
    attach: attach
  };
})();
