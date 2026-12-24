/**public page */
(function () {
  console.log("JS Loaded Successfully!");

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('registerForm');
    if (!form) {
      console.error("Error: 'registerForm' ကို မတွေ့ရှိပါ။");
      return;
    }
    console.log("Form initialized successfully.");

    var btn = document.getElementById('registerBtn');
    var btnLabel = document.getElementById('registerBtnLabel');
    var accountTypeGroup = document.getElementById('accountTypeGroup');
    var phoneInput = document.getElementById('phoneNumber');
    var emailInput = document.getElementById('email');
    var passwordInput = document.getElementById('password');
    var confirmPasswordInput = document.getElementById('confirmPassword');
    var selectedAccountType = 'FARMER';
    // #registerAlert already sits in register.jsp, unused until now -- same
    // inline alert box login-page.js uses instead of window.alert(), so a
    // validation/server error reads as part of this card instead of a native
    // browser dialog (which prefixes itself with the page's own origin).
    var alertBox = document.getElementById('registerAlert');

    function showAlert(text, isSuccess) {
      alertBox.classList.toggle('success', !!isSuccess);
      alertBox.querySelector('i').className = isSuccess ? 'bi bi-check-circle-fill' : 'bi bi-exclamation-triangle-fill';
      alertBox.querySelector('span').textContent = text;
      alertBox.classList.add('show');
    }

    // Real-time validation: a warning appears right under the field on the
    // very keystroke that makes it invalid, and clears itself the moment it
    // becomes valid again -- liveCheck() does both (it never steals focus or
    // selects text the way the submit-time check()/reject() do, which would
    // otherwise fight the user's typing on every character).
    phoneInput.addEventListener('input', function () {
      window.PhoneValidation.liveCheck(phoneInput);
    });
    emailInput.addEventListener('input', function () {
      window.EmailValidation.liveCheck(emailInput);
    });
    passwordInput.addEventListener('input', function () {
      window.PasswordValidation.liveCheck(passwordInput);
      // Password strength changing can flip whether it matches the
      // confirmation field too, so re-check that side in step.
      if (confirmPasswordInput.value) validateConfirmPassword();
    });
    confirmPasswordInput.addEventListener('input', validateConfirmPassword);

    var CONFIRM_REQUIRED = 'စကားဝှက် အတည်ပြုရန် ဖြည့်စွက်ပါ။';
    var CONFIRM_MISMATCH = 'စကားဝှက်နှစ်ခု မတူညီပါ။ ပြန်စစ်ပေးပါ။';

    // Mirrors the DOM conventions the shared *-validation.js modules use
    // (id + "__error" <p class="field-error">, .is-invalid on the input) so
    // this field's warning is styled identically to its neighbours even
    // though there is no shared ConfirmPasswordValidation module for a check
    // this specific to one form (equality against another field on the page).
    function confirmPasswordErrorElement(create) {
      var id = 'confirmPassword__error';
      var existing = document.getElementById(id);
      if (existing || !create) return existing;

      var el = document.createElement('p');
      el.id = id;
      el.className = 'field-error';
      el.setAttribute('role', 'alert');

      var wrap = confirmPasswordInput.closest('.input-wrap, .form-group');
      var host = wrap && wrap.parentNode ? wrap : confirmPasswordInput.parentNode;
      host.parentNode.insertBefore(el, host.nextSibling);
      return el;
    }

    function clearConfirmPasswordError() {
      confirmPasswordInput.classList.remove('is-invalid');
      confirmPasswordInput.removeAttribute('aria-invalid');
      var el = confirmPasswordErrorElement(false);
      if (el) el.remove();
    }

    function showConfirmPasswordError(message) {
      confirmPasswordInput.classList.add('is-invalid');
      confirmPasswordInput.setAttribute('aria-invalid', 'true');
      var el = confirmPasswordErrorElement(true);
      el.textContent = message;
      confirmPasswordInput.setAttribute('aria-describedby', el.id);
    }

    // Used both live (on every keystroke in either password field) and at
    // submit time, so "empty" and "doesn't match" are held to the same rule
    // everywhere instead of submit having its own separate check.
    function validateConfirmPassword() {
      var confirmValue = confirmPasswordInput.value;
      if (!confirmValue) {
        showConfirmPasswordError(CONFIRM_REQUIRED);
        return false;
      }
      if (confirmValue !== passwordInput.value) {
        showConfirmPasswordError(CONFIRM_MISMATCH);
        return false;
      }
      clearConfirmPasswordError();
      return true;
    }

    // Account Type ရွေးခြင်း
    if (accountTypeGroup) {
      accountTypeGroup.querySelectorAll('.account-type-option').forEach(function (option) {
        option.addEventListener('click', function () {
          var type = option.getAttribute('data-account-type');
          accountTypeGroup.querySelectorAll('.account-type-option').forEach(function (o) {
            o.classList.toggle('active', o === option);
          });
          selectedAccountType = type;
        });
      });
    }

    // Form Submit လုပ်ခြင်း
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var password = document.getElementById('password').value;
      var confirmPassword = document.getElementById('confirmPassword').value;
      var locationValue = document.getElementById('location').value;

      // အီးမေးလ် ပုံစံမှန်ကန်မှု စစ်ဆေးခြင်း -- rewrites the box to the
      // trimmed form, which is why it runs before `data` is built below.
      if (!window.EmailValidation.check(emailInput)) {
        return;
      }

      // စကားဝှက် ခိုင်မာမှု စစ်ဆေးခြင်း -- အက္ခရာ ၈-၁၅ လုံး၊ စာလုံးအကြီး/
      // အသေး/ဂဏန်း/အထူးအက္ခရာ အနည်းဆုံးတစ်လုံးစီ ပါဝင်ရမည်။
      if (!window.PasswordValidation.check(passwordInput)) {
        return;
      }

      // စကားဝှက်နှစ်ခု တူမတူ စစ်ဆေးခြင်း -- warning shows under the field
      // itself (same as the other three), not as a top-of-form alert.
      if (!validateConfirmPassword()) {
        return;
      }

      // တည်နေရာရွေးချယ်ထားခြင်း ရှိမရှိ စစ်ဆေးခြင်း
      if (!locationValue) {
        showAlert("ကျေးဇူးပြု၍ သင်၏ တည်နေရာကို ရွေးချယ်ပေးပါ။", false);
        return;
      }

      // ဖုန်းနံပါတ် စစ်ဆေးခြင်း -- ၀၉ ဖြင့်စတင်ရမည်၊ ဆက်တိုက်ဂဏန်းစဉ် မဖြစ်ရ။
      // check() shows the reason under the field and focuses it, so failing
      // here is the whole "block the submit and send them back" behaviour.
      // It also rewrites the box to the canonical digits, which is why it runs
      // before `data` is built below.
      if (!window.PhoneValidation.check(phoneInput)) {
        return;
      }

      var data = {
        fullName: document.getElementById('fullName').value.trim(),
        username: document.getElementById('username').value.trim(),
        phoneNumber: document.getElementById('phoneNumber').value.trim(),
        email: document.getElementById('email').value.trim(),
        location: locationValue,
        password: password,
        preferredLanguage: 'my',
        accountType: selectedAccountType
      };

      if (!data.fullName || !data.username || !data.password) {
        showAlert("လိုအပ်သော အချက်အလက်များအားလုံးကို ဖြည့်စွက်ပါ။", false);
        return;
      }

      alertBox.classList.remove('show');
      btn.disabled = true;
      btnLabel.textContent = "အကောင့်ဖွင့်နေသည်...";

      fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      .then(async response => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw { status: response.status, message: body.message || "Server Error" };
        }
        return body;
      })
      .then(result => {
        btnLabel.textContent = "အောင်မြင်ပါသည်!";
        showAlert("အောင်မြင်ပါသည်။", true);
        // showAlert doesn't block like window.alert() did, so the redirect
        // needs its own short delay -- otherwise the success message would
        // never actually be seen before the page navigates away.
        setTimeout(function () {
          window.location.href = '/login';
        }, 800);
      })
      .catch(error => {
        console.error("Error Details:", error);
        btn.disabled = false;
        btnLabel.textContent = "အကောင့်ဖွင့်မည်";

        // The server re-checks the phone/email/password rules, so a 400 can
        // still be about one of these fields (JS off, or an older tab).
        // Surface it on the input rather than as a generic retry message the
        // user can't act on.
        var message = error && error.message;
        var phoneMessages = Object.keys(window.PhoneValidation.MESSAGES)
          .map(function (key) { return window.PhoneValidation.MESSAGES[key]; });
        if (message && phoneMessages.indexOf(message) !== -1) {
          window.PhoneValidation.reject(phoneInput, message);
          return;
        }
        var emailMessages = Object.keys(window.EmailValidation.MESSAGES)
          .map(function (key) { return window.EmailValidation.MESSAGES[key]; });
        if (message && emailMessages.indexOf(message) !== -1) {
          window.EmailValidation.reject(emailInput, message);
          return;
        }
        var passwordMessages = Object.keys(window.PasswordValidation.MESSAGES)
          .map(function (key) { return window.PasswordValidation.MESSAGES[key]; });
        if (message && passwordMessages.indexOf(message) !== -1) {
          window.PasswordValidation.reject(passwordInput, message);
          return;
        }
        showAlert(message || "ထပ်မံကြိုးစားပါ။", false);
      });
    });
  });
})();