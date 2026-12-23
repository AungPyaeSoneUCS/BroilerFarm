/**shared page */
/* ==========================================================================
   Broiler Farming System — Shared password strength validation.

   The browser-side mirror of util/PasswordPolicy.java. The rules, in order:

     1. Length     — MIN_LENGTH..MAX_LENGTH characters.
     2. Uppercase  — at least one A-Z.
     3. Lowercase  — at least one a-z.
     4. Digit      — at least one 0-9.
     5. Special    — at least one character that is none of the above.

   THIS IS NOT THE GATE. The server enforces the same rules on register.
   This copy exists so the user is told which rule they broke, on the field
   they broke it on, before a round trip -- keep the two in step when either
   changes.

   Usage in a submit handler:

       if (!PasswordValidation.check(document.getElementById('passwordInput'))) return;

   check() shows the message, focuses the input and returns false, so the
   single `return` is the whole "prevent submission" story. Call
   PasswordValidation.attach(input) once at page load as well, so the error
   clears itself as soon as the user starts correcting it.
   ========================================================================== */

(function () {

  var MIN_LENGTH = 8;
  var MAX_LENGTH = 15;

  var MESSAGES = {
    REQUIRED: 'စကားဝှက် ဖြည့်စွက်ပါ။',
    BAD_LENGTH: 'စကားဝှက်သည် အက္ခရာ ၈ လုံးမှ ၁၅ လုံးအထိ ဖြစ်ရပါမည်။',
    MISSING_UPPERCASE: 'စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအကြီး (A-Z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။',
    MISSING_LOWERCASE: 'စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအသေး (a-z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။',
    MISSING_DIGIT: 'စကားဝှက်တွင် ဂဏန်း (0-9) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။',
    MISSING_SPECIAL: 'စကားဝှက်တွင် အထူးအက္ခရာ (!@#$%... စသည်) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။'
  };

  /**
   * @returns {{valid: boolean, code: string|null, message: string|null}}
   */
  function validate(raw) {
    var value = raw == null ? '' : String(raw);
    var result = function (code) {
      return { valid: !code, code: code || null, message: code ? MESSAGES[code] : null };
    };

    if (!value) return result('REQUIRED');
    if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) return result('BAD_LENGTH');
    if (!/[A-Z]/.test(value)) return result('MISSING_UPPERCASE');
    if (!/[a-z]/.test(value)) return result('MISSING_LOWERCASE');
    if (!/[0-9]/.test(value)) return result('MISSING_DIGIT');
    if (!/[^A-Za-z0-9]/.test(value)) return result('MISSING_SPECIAL');
    return result(null);
  }

  function errorHost(input) {
    var wrap = input.closest('.input-wrap, .form-group, .mb-3, .col-md-6, .col-12');
    return wrap && wrap.parentNode ? wrap : input.parentNode;
  }

  function errorElement(input, create) {
    var id = (input.id || 'password') + '__error';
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

    return false;
  }

  /**
   * Validate an input in place. Returns true when it passes; on failure shows
   * the reason, focuses the field and returns false -- so a submit handler is
   * just `if (!PasswordValidation.check(el)) return;`.
   */
  function check(input) {
    if (!input) return true;
    var result = validate(input.value);
    if (!result.valid) {
      return reject(input, result.message);
    }
    clear(input);
    return true;
  }

  function attach(input) {
    if (!input || input.dataset.passwordValidationAttached === 'true') return;
    input.dataset.passwordValidationAttached = 'true';
    input.addEventListener('input', function () { clear(input); });
  }

  /**
   * Live variant of check(): validates in place and shows/clears the error
   * text as the user types, without check()/reject()'s focus/scroll side
   * effects -- see PhoneValidation.liveCheck for why those don't belong on
   * every keystroke. Meant for an 'input' listener.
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

  window.PasswordValidation = {
    MIN_LENGTH: MIN_LENGTH,
    MAX_LENGTH: MAX_LENGTH,
    MESSAGES: MESSAGES,
    validate: validate,
    check: check,
    liveCheck: liveCheck,
    reject: reject,
    clear: clear,
    attach: attach
  };
})();
