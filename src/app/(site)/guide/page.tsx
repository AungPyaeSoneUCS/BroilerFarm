/**
 * Ported from templates/site/guide.html — exact legacy markup and styles.
 */
import type { Metadata } from "next";
import { SiteSidebar, SitePageHeader, SiteGuideScripts } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "စနစ်အသုံးပြုမှုလမ်းညွှန်ချက်များ | Broiler Farming System",
};

const ROLE_STYLES = `
.roles-container { display: flex; gap: 30px; justify-content: center; flex-wrap: wrap; margin: 0 0 24px; }
.role-card { flex: 1; min-width: 320px; max-width: 480px; padding: 32px; border-radius: 16px; background: #ffffff; border: 1px solid #efeae6; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
.role-card h3 { color: #5d4037; margin-bottom: 20px; font-family: 'Playfair Display', serif; display: flex; align-items: center; gap: 10px; font-size: 1.25rem; }
.role-card ul { list-style: none; padding: 0; margin: 0; }
.role-card ul li { margin-bottom: 15px; color: #4e4e4e; line-height: 1.6; display: flex; align-items: flex-start; }
.role-card ul li::before { content: "•"; color: #b8860b; font-weight: bold; margin-right: 12px; font-size: 1.2em; }
.role-card ul li:last-child { margin-bottom: 0; }
`;

export default function Page() {
  return (
    <>
      <div className="site-shell">
        <SiteSidebar active="guide" />
        <div className="site-main">
          <SitePageHeader titleMy="လမ်းညွှန်ချက်များ" subMy="" />
          <main className="site-container site-content">
            <div
              className="card p-4 shadow-sm mb-4"
              style={{ borderLeft: "5px solid var(--gold-600, #b8860b)", backgroundColor: "#fdfaf5" }}
            >
              <h4 className="h5 mb-3" style={{ color: "var(--emerald-900, #3b2314)" }}>
                <i className="bi bi-info-circle-fill"></i> သတိပြုရန်အချက်များ
              </h4>
              <ul style={{ listStyle: "none", paddingLeft: "0", color: "#4e4e4e", lineHeight: "1.8" }}>
                <li className="mb-2">
                  <i className="bi bi-check2-circle" style={{ color: "var(--gold-600)" }}></i>{" "}
                  <strong>ဝန်ဆောင်မှုနယ်ပယ်:</strong> BroilerFarm ၏ ဝန်ဆောင်မှုများသည် အသားစားကြက် (အသားတိုးကြက်) မွေးမြူသူများနှင့် အသားစားကြက် ဝယ်ယူလိုသူများအတွက်သာ သီးသန့်ရည်ရွယ်ထားပါသည်။
                </li>
                <li className="mb-2">
                  <i className="bi bi-check2-circle" style={{ color: "var(--gold-600)" }}></i>{" "}
                  <strong>လိုင်စင်လိုအပ်ချက်:</strong> ကြက်မွေးမြူသူများအနေဖြင့် ကျွန်ုပ်တို့စနစ်၏ ဝန်ဆောင်မှုများကို အပြည့်အဝရယူနိုင်ရန် မွေးမြူရေးလိုင်စင် ပူးတွဲတင်ပြရန် လိုအပ်ပါသည်။
                </li>
              </ul>
            </div>

            <style dangerouslySetInnerHTML={{ __html: ROLE_STYLES }} />
            <div className="mb-4">
              <h4 className="h5 mb-3">အသုံးပြုသူအလိုက် ဝန်ဆောင်မှုများ</h4>
              <div className="roles-container">
                <div className="role-card">
                  <h3>
                    <i className="bi bi-shop"></i> ကြက်မွေးမြူသူ
                  </h3>
                  <ul>
                    <li>ကြက်ခြံရှိ ကြက်ကောင်ရေအလိုက် လိုအပ်သော အစားနှင့် ဆေးများ၊ ပမာဏများကို တွက်ချက်ကြည့်ရှုနိုင်မည်။</li>
                    <li>ကြက်ခြံရှိ ကြက်ကောင်ရေအလိုက် နေ့စဉ်တိုက်ရမည့် ဆေးများအား သတိပေးချက် (Notification) ရရှိနိုင်မည်။</li>
                    <li>ရောင်းတန်းဝင်မည့်အချိန်တွင် မိမိခြံရှိကြက်များကို အပင်းဖိတ်တင်၍ ရောင်းချပြီး အရှုံးအမြတ်များကိုပါ စနစ်တကျ တွက်ချက်ကြည့်ရှုနိုင်မည်ဖြစ်ပါသည်။</li>
                  </ul>
                </div>

                <div className="role-card">
                  <h3>
                    <i className="bi bi-cart"></i> ကြက်ဝယ်သူ
                  </h3>
                  <ul>
                    <li>အရောင်းပိုဒ်များတွင် အော်ဒါတင်ခြင်းဖြင့် မိမိလိုချင်သည့် ကြက်များကို အလွယ်တကူ မှာယူနိုင်ပါသည်။</li>
                    <li>အဝယ်ပိုဒ်များ တင်ခြင်းဖြင့်လည်း မိမိလိုချင်သည့် ကြက်အရေအတွက်ကို စိတ်ကြိုက်ရွေးချယ် ဝယ်ယူနိုင်ပါသည်။</li>
                    <li>လိုင်စင်ရှိ ကြက်မွေးမြူသူများသာ ဖြစ်သည့်အတွက် ကြက်များကို ယုံကြည်စိတ်ချစွာ ဝယ်ယူနိုင်မည်ဖြစ်ပါသည်။</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="card p-4 shadow-sm">
              <h4 className="h5 mb-3">စနစ်အသုံးပြုခြင်းဆိုင်ရာ အချက်အလက်များ</h4>
              <p style={{ color: "#4e4e4e" }}>
                ကျွန်ုပ်တို့၏ စနစ်သည် ကြက်မွေးမြူရေးလုပ်ငန်းခွင်အတွင်း လိုအပ်သော အစာတွက်ချက်မှု၊ ဆေးဝါးသတိပေးချက်များနှင့် စျေးကွက်ချိတ်ဆက်မှုများကို စနစ်တကျ လုပ်ဆောင်ပေးနိုင်ပါသည်။ အကောင့်ဖွင့်လှစ်ပြီးနောက် ပိုမိုပြည့်စုံသော လုပ်ဆောင်ချက်များကို ရယူနိုင်ပါသည်။
              </p>
            </div>
          </main>
        </div>
      </div>
      <SiteGuideScripts />
    </>
  );
}
