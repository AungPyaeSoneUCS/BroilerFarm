/**
 * Ported from public/login.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Login | Broiler Farming System",
};

export default function Page() {
  return (
    <>
<div className="login-shell">

  <div className="login-card">
    <div className="login-card-body">
      <div className="login-brand">
        <div className="brand-icon"><img src="/uploads/logo/logo4.png" alt="BoilerFarm logo" /></div>
        <h1>ဝင်ရောက်မည်</h1>
      </div>

      <div className="login-alert" id="loginAlert">
        <i className="bi bi-exclamation-triangle-fill"></i>
        <span></span>
      </div>

      <form id="loginForm" noValidate>
        <div className="form-group">
          <label>အသုံးပြုသူအမည် / အီးမေးလ်</label>
          <div className="input-wrap">
            <i className="bi bi-person-fill"></i>
            <input type="text" id="username" autoComplete="username" />
          </div>
        </div>

        <div className="form-group">
          <label>စကားဝှက်</label>
          <div className="input-wrap">
            <i className="bi bi-lock-fill"></i>
            <input type="password" id="password" autoComplete="current-password" />
          </div>
        </div>

        <button type="submit" className="pbtn pbtn-primary pbtn-block btn btn-gold login-btn" id="loginBtn">
          <span id="loginBtnLabel">
            <i className="bi bi-box-arrow-in-right"></i>
            <span>ဝင်ရောက်မည်</span>
          </span>
        </button>
      </form>

      <p className="login-footnote">
        <span>အကောင့်မရှိသေးဘူးလား?</span>
        <a className="pbtn pbtn-quiet" href="/register">အကောင့်ဖွင့်ရန်</a>
      </p>
    </div>
  </div>
</div>
      <LegacyScripts urls={[
  "/shared/assets/js/burmese-numerals.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/public_assets/js/login-page.js"
]} />
    </>
  );
}
