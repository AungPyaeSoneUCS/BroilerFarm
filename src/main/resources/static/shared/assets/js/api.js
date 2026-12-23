/**shared page */
/* ==========================================================================
   Broiler Farming System — Shared API Client
   One apiFetch implementation, parameterized per app area (admin vs
   dashboard) by token-storage prefix, login redirect path, and toast
   element id.
   ========================================================================== */
(function () {
  function create(config) {
    var TOKEN_KEY = config.prefix + '_token';
    var TOKEN_TYPE_KEY = config.prefix + '_token_type';
    var TOKEN_EXPIRES_KEY = config.prefix + '_token_expires_at';
    var USER_KEY = config.prefix + '_user';
    var loginPath = config.loginPath;
    var toastId = config.toastId;

    // အမြဲတမ်း မြန်မာလိုဘဲ ပေါ်ရန် 'my' ကို သတ်မှတ်သည်
    function lang() {
      return 'my';
    }

    function getSession() {
      var token = localStorage.getItem(TOKEN_KEY);
      var expiresAt = Number(localStorage.getItem(TOKEN_EXPIRES_KEY) || 0);
      if (!token || !expiresAt || Date.now() >= expiresAt) {
        return null;
      }
      var user = null;
      try {
        user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      } catch (e) {
        user = null;
      }
      return { token: token, tokenType: localStorage.getItem(TOKEN_TYPE_KEY) || 'Bearer', user: user };
    }

    function storeSession(auth) {
      localStorage.setItem(TOKEN_KEY, auth.accessToken);
      localStorage.setItem(TOKEN_TYPE_KEY, auth.tokenType || 'Bearer');
      localStorage.setItem(TOKEN_EXPIRES_KEY, String(Date.now() + auth.expiresInSeconds * 1000));
      localStorage.setItem(USER_KEY, JSON.stringify({
        userId: auth.userId,
        username: auth.username,
        role: auth.role,
        accountType: auth.accountType
      }));
    }

    /**
     * Patch the cached user WITHOUT touching the token.
     *
     * storeSession() only ever runs at login, so anything that changes about the
     * account afterwards never reaches localStorage. The case that bites: an
     * admin approves a premium payment, the server sets role FREE -> PAID, but
     * the browser keeps saying FREE until the farmer logs out and back in. Every
     * client-side role check then disagrees with the server -- premium UI stays
     * hidden for someone who has paid.
     *
     * Authorization itself is never affected: the server re-reads the user from
     * the database on every request (JwtAuthenticationFilter ->
     * loadUserByUsername), so the token's stale claims cannot grant or deny
     * anything. This is purely about the UI telling the truth.
     */
    function updateCachedUser(patch) {
      if (!patch) return;
      var raw = localStorage.getItem(USER_KEY);
      if (!raw) return;                       // not logged in; nothing to patch
      var user;
      try { user = JSON.parse(raw) || {}; } catch (e) { return; }
      var changed = false;
      Object.keys(patch).forEach(function (k) {
        if (patch[k] !== undefined && patch[k] !== null && user[k] !== patch[k]) {
          user[k] = patch[k];
          changed = true;
        }
      });
      if (changed) localStorage.setItem(USER_KEY, JSON.stringify(user));
      return changed;
    }

    function clearSession() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_TYPE_KEY);
      localStorage.removeItem(TOKEN_EXPIRES_KEY);
      localStorage.removeItem(USER_KEY);
      fetch('/api/v1/auth/logout?area=' + encodeURIComponent(config.prefix), { method: 'POST', keepalive: true }).catch(function () {});
    }

    function requireSession() {
      var session = getSession();
      if (!session) {
        clearSession();
        window.location.href = loginPath;
        return null;
      }
      return session;
    }

    function toast(myText, enText, icon) {
      var el = document.getElementById(toastId);
      if (!el) {
        el = document.createElement('div');
        el.id = toastId;
        el.className = 'toast';
        document.body.appendChild(el);
      }
      // enText ကို လစ်လျူရှုပြီး myText (မြန်မာစာ) ကိုသာ ပြသရန် ပြင်ဆင်သည်
      el.innerHTML = '<i class="bi ' + (icon || 'bi-check-circle-fill') + '"></i><span>' + myText + '</span>';
      el.classList.add('show');
      clearTimeout(el._timer);
      el._timer = setTimeout(function () { el.classList.remove('show'); }, 2600);
    }

    function apiFetch(url, options) {
      var session = getSession();
      options = options || {};
      options.headers = Object.assign({}, options.headers, session
        ? { Authorization: session.tokenType + ' ' + session.token }
        : {});
      return fetch(url, options).then(function (response) {
        if (response.status === 401) {
          clearSession();
          window.location.href = loginPath;
          return response;
        }
        // options.quiet suppresses the toast. For a BACKGROUND request -- a poll
        // the user never asked for -- a permission error is not actionable: they
        // did nothing, and there is nothing to do about it. Toasting it turns a
        // harmless 403 into a notification that reappears on every tick.
        // User-initiated calls omit `quiet` and still surface the message.
        if (response.status === 403 && !options.quiet) {
          response.clone().json().catch(function () { return {}; }).then(function (body) {
            var message = body && body.message;
            toast(
              message || 'သင့်တွင် ဤလုပ်ဆောင်ချက်အတွက် ခွင့်ပြုချက်မရှိပါ။',
              message || 'You do not have permission to do this.',
              'bi-shield-lock-fill'
            );
          });
        }
        return response;
      });
    }

    function readJson(response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        return { ok: response.ok, status: response.status, body: body };
      });
    }

    return {
      getSession: getSession,
      storeSession: storeSession,
      updateCachedUser: updateCachedUser,
      clearSession: clearSession,
      requireSession: requireSession,
      apiFetch: apiFetch,
      readJson: readJson,
      toast: toast,
      lang: lang
    };
  }

  window.ApiClient = { create: create };
})();