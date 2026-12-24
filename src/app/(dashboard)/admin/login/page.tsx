/**
 * Ported from admin/login.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အက်ဒမင် လော့ဂ်အင် | Broiler Admin",
};

export default function Page() {
  return (
    <>
<div className="login-shell">

  <div className="login-card">
    <div className="login-card-body">
      <div className="login-brand">
        <div className="brand-icon"><i className="bi bi-shield-lock-fill"></i></div>
        <h1 className="i18n" data-my="အက်ဒမင် လော့ဂ်အင်">စီမံခန့်ခွဲသူ အကောင့်ဝင်ရန်</h1>
        <p className="i18n" data-my="ဆက်လက်ရှေ့ဆက်ရန် သင့်အကောင့်ဖြင့် ဝင်ရောက်ပါ">ဆက်လက်ရှေ့ဆက်ရန် သင့်အကောင့်ဖြင့် ဝင်ရောက်ပါ</p>
      </div>

      <div className="login-alert" id="loginAlert">
        <i className="bi bi-exclamation-triangle-fill"></i>
        <span></span>
      </div>

      <form id="loginForm" noValidate>
        <div className="form-group">
          <label className="i18n" data-my="အသုံးပြုသူအမည် / အီးမေးလ်">အသုံးပြုသူအမည် / အီးမေးလ်</label>
          <div className="input-wrap">
            <i className="bi bi-person-fill"></i>
            <input type="text" id="username" autoComplete="username" placeholder="admin@gmail.com" data-my-ph="admin@gmail.com" />
          </div>
        </div>

        <div className="form-group">
          <label className="i18n" data-my="စကားဝှက်">စကားဝှက်</label>
          <div className="input-wrap">
            <i className="bi bi-lock-fill"></i>
            <input type="password" id="password" autoComplete="current-password" placeholder="••••••••" data-my-ph="••••••••" />
          </div>
        </div>

        <button type="submit" className="btn btn-gold login-btn" id="loginBtn">
          <span id="loginBtnLabel">
            <i className="bi bi-box-arrow-in-right"></i>
            <span className="i18n" data-my="ဝင်ရောက်မည်">ဝင်ရောက်မည်</span>
          </span>
        </button>
      </form>

      <p className="login-footnote i18n" data-my="© 2026 ဘရွိုင်လာ ကြက်မွေးမြူရေး စီမံခန့်ခွဲမှုစနစ် — Classic Emerald &amp;amp; Gold Admin">© 2026 ဘရွိုင်လာ ကြက်မွေးမြူရေး စီမံခန့်ခွဲမှုစနစ် — Classic Emerald &amp; Gold Admin</p>
    </div>
  </div>
</div>
      <LegacyScripts urls={[
  "/admin/assets/js/login-page.js"
]} />
    </>
  );
}
