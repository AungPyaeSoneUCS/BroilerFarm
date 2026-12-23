/**public page */
/* ==========================================================================
   Broiler Farming System — Public Login (Guest / Farmer)
   Authenticates against POST /api/v1/auth/login and stores the returned JWT
   in localStorage under a prefix scoped to the account's actual area
   (admin_* / farmer_* / guest_*) so independent sessions never collide.
   ========================================================================== */

(function () {
  // အမြဲတမ်း မြန်မာလိုဘဲ ပေါ်ရန် 'my' ကို သတ်မှတ်သည်
  function lang() {
    return 'my';
  }

  function areaPrefixFor(auth) {
    if (auth.role === 'ADMIN') return 'admin';
    return auth.accountType === 'FARMER' ? 'farmer' : 'guest';
  }

  function storeSession(auth) {
    var prefix = areaPrefixFor(auth);
    localStorage.setItem(prefix + '_token', auth.accessToken);
    localStorage.setItem(prefix + '_token_type', auth.tokenType || 'Bearer');
    localStorage.setItem(prefix + '_token_expires_at', String(Date.now() + auth.expiresInSeconds * 1000));
    localStorage.setItem(prefix + '_user', JSON.stringify({
      userId: auth.userId,
      username: auth.username,
      role: auth.role,
      accountType: auth.accountType
    }));
  }

  function redirectPathFor(auth) {
    var prefix = areaPrefixFor(auth);
    if (prefix === 'admin') return '/admin/dashboard';
    return prefix === 'farmer' ? '/farmer' : '/guest';
  }

  function errorText(status, serverMessage) {
    if (status === 401) {
      return 'အသုံးပြုသူအမည်/အီးမေးလ် (သို့) စကားဝှက် မှားနေပါသည်။';
    }
    if (status === 403) {
      return 'ဤအကောင့်ကို ပိတ်ထားပါသည်။';
    }
    if (status === 0) {
      return 'ထပ်မံကြိုးစားပါ။';
    }
    return serverMessage || 'ဝင်ရောက်ခြင်း မအောင်မြင်ပါ။';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('loginForm');
    var btn = document.getElementById('loginBtn');
    var btnLabel = document.getElementById('loginBtnLabel');
    var alertBox = document.getElementById('loginAlert');

    function showAlert(text, isSuccess) {
      alertBox.classList.toggle('success', !!isSuccess);
      alertBox.querySelector('i').className = isSuccess ? 'bi bi-check-circle-fill' : 'bi bi-exclamation-triangle-fill';
      alertBox.querySelector('span').textContent = text;
      alertBox.classList.add('show');
    }

    function resetButton() {
      btn.disabled = false;
      btnLabel.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> ' +
        '<span class="i18n" data-my="ဝင်ရောက်မည်">ဝင်ရောက်မည်</span>';
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var username = document.getElementById('username').value.trim();
      var password = document.getElementById('password').value.trim();

      if (!username || !password) {
        showAlert('အသုံးပြုသူအမည်/အီးမေးလ်နှင့် စကားဝှက်ကို ဖြည့်စွက်ပါ။', false);
        return;
      }

      alertBox.classList.remove('show');
      btn.disabled = true;
      btnLabel.innerHTML = '<span class="spinner"></span> ဝင်ရောက်နေသည်...';

      fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail: username, password: password })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, status: response.status, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            showAlert(errorText(result.status, result.body && result.body.message), false);
            resetButton();
            return;
          }

          var auth = result.body;
          storeSession(auth);

          form.reset();
          btnLabel.innerHTML = '<i class="bi bi-check-circle-fill"></i> အောင်မြင်ပါသည်!';
          showAlert('ပြန်လည်ကြိုဆိုပါသည်, ' + auth.username + '!', true);
          setTimeout(function () {
            window.location.href = redirectPathFor(auth);
          }, 500);
        })
        .catch(function () {
          showAlert(errorText(0), false);
          resetButton();
        });
    });

    // ဘာသာစကားပြောင်းလဲသည့် ခလုတ်များနှိပ်သော်လည်း အမြဲ မြန်မာစာဘဲ ပြသရန် ပြင်ဆင်ခြင်း
    document.querySelectorAll('.login-lang button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.login-lang button').forEach(function (x) {
          x.classList.toggle('active', x === b);
        });
        document.documentElement.setAttribute('data-lang', 'my');
        document.querySelectorAll('.i18n').forEach(function (el) {
          var text = el.getAttribute('data-my');
          if (text !== null) el.textContent = text;
        });
        var userInput = document.getElementById('username');
        userInput.placeholder = userInput.getAttribute('data-my-ph');
        var passInput = document.getElementById('password');
        passInput.placeholder = passInput.getAttribute('data-my-ph');
      });
    });
  });
})();