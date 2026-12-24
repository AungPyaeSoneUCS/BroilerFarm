/**
 * Ported from farmer/estimation-voucher.jsp — exact printable markup, styles,
 * Myanmar-digit voucher values and script order.
 */
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { prisma } from "@/server/db/prisma";
import { verifyAuthToken } from "@/server/auth/jwt";
import { buildVoucherModelForFarmer } from "@/server/services/estimation-voucher";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ကုန်ကျစရိတ် ဘောက်ချာ",
};

const VOUCHER_CSS = `
    :root {
      --ink:        #1b1b1b;
      --muted:      #6b6b6b;
      --rule:       #d8d2c8;
      --rule-heavy: #8a7a5c;
      --accent:     #7a5c1e;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: 24px;
      background: #efece6;
      color: var(--ink);
      font-family: "Padauk", "Noto Sans Myanmar", "Myanmar Text", sans-serif;
      font-size: 14px;
      line-height: 1.7;
    }

    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #fff;
      padding: 36px 40px 44px;
      box-shadow: 0 2px 18px rgba(0,0,0,.12);
    }

    .voucher-head {
      text-align: center;
      border-bottom: 2px solid var(--rule-heavy);
      padding-bottom: 14px;
      margin-bottom: 22px;
    }
    .voucher-head h1 { font-size: 22px; margin: 0 0 4px; color: var(--accent); }
    .voucher-head .sub { font-size: 12.5px; color: var(--muted); }

    .meta {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 26px;
      font-size: 13px;
    }
    .meta td { padding: 3px 0; vertical-align: top; }
    .meta td.k { color: var(--muted); width: 34%; }
    .meta td.v { font-weight: 600; }

    h2.section {
      font-size: 15px;
      margin: 26px 0 8px;
      padding-bottom: 5px;
      border-bottom: 1px solid var(--rule-heavy);
      color: var(--accent);
    }

    table.lines { width: 100%; border-collapse: collapse; font-size: 13px; }
    table.lines th {
      text-align: left;
      font-weight: 600;
      color: var(--muted);
      border-bottom: 1px solid var(--rule);
      padding: 7px 6px;
    }
    table.lines td { padding: 7px 6px; border-bottom: 1px solid var(--rule); }
    table.lines .num { text-align: right; white-space: nowrap; }
    table.lines tr.subtotal td {
      font-weight: 700;
      border-top: 1px solid var(--rule-heavy);
      border-bottom: none;
    }
    table.lines tr.empty td {
      color: var(--muted);
      text-align: center;
      padding: 14px 6px;
    }

    .grand {
      margin-top: 26px;
      padding: 14px 16px;
      border: 2px solid var(--rule-heavy);
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 17px;
      font-weight: 700;
    }

    .foot {
      margin-top: 30px;
      font-size: 11.5px;
      color: var(--muted);
      border-top: 1px solid var(--rule);
      padding-top: 10px;
    }

    .toolbar { max-width: 780px; margin: 0 auto 14px; display: flex; gap: 8px; }
    .toolbar button {
      font-family: inherit;
      font-size: 13px;
      padding: 8px 18px;
      border: 1px solid var(--rule-heavy);
      background: var(--accent);
      color: #fff;
      cursor: pointer;
      border-radius: 4px;
    }
    .toolbar button.ghost { background: #fff; color: var(--accent); }

    @media print {
      @page { size: A4 portrait; margin: 14mm; }
      body { background: #fff; padding: 0; font-size: 12px; }
      .sheet { max-width: none; box-shadow: none; padding: 0; }
      .toolbar { display: none; }
      h2.section { break-after: avoid; page-break-after: avoid; }
      table.lines tr { break-inside: avoid; page-break-inside: avoid; }
      .grand { break-inside: avoid; page-break-inside: avoid; }
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
`;

export default async function EstimationVoucherPage({
  searchParams,
}: {
  searchParams: Promise<{ batchId?: string }>;
}) {
  const { batchId } = await searchParams;
  const jar = await cookies();
  const token = jar.get("farmer_auth_token")?.value;
  const claims = token ? await verifyAuthToken(token) : null;
  const user = claims
    ? await prisma.user.findUnique({ where: { id: BigInt(claims.userId) } })
    : null;

  let voucher = null;
  let voucherError = "";
  if (!user || user.isBanned || user.accountType !== "FARMER") {
    voucherError = "ဤဘောက်ချာကို ကြည့်ရှုရန် ခွင့်ပြုချက် မရှိပါ။";
  } else if (!batchId || !/^\d+$/.test(batchId)) {
    voucherError = "အသုတ်နံပါတ် မတွေ့ပါ။";
  } else {
    try {
      voucher = await buildVoucherModelForFarmer(BigInt(batchId), user.id);
      if (!voucher) voucherError = "ဘောက်ချာ ထုတ်ယူ၍ မရပါ။ အသုတ် ဒေတာ မရှိပါ။";
    } catch {
      voucherError = "ဘောက်ချာ ထုတ်ယူ၍ မရပါ။";
    }
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: VOUCHER_CSS }} />

      {voucherError || !voucher ? (
        <div className="sheet">
          <div className="voucher-head">
            <h1>ဘောက်ချာ ထုတ်ယူ၍ မရပါ</h1>
          </div>
          <p style={{ textAlign: "center", margin: "26px 0" }}>{voucherError}</p>
          <p style={{ textAlign: "center" }}>
            <a href="/farmer/farm-management?tab=estimate">
              ကုန်ကျစရိတ် ခန့်မှန်းချက် စာမျက်နှာသို့
            </a>
          </p>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <button
              type="button"
              id="voucherDownloadBtn"
              data-voucher-filename={`estimation-voucher-batch-${batchId ?? ""}`}
            >
              PDF ဒေါင်းလုဒ်ဆွဲမည်
            </button>
            <button type="button" className="ghost" id="voucherPrintBtn">
              ပရင့်ထုတ်မည်
            </button>
            <button type="button" className="ghost" id="voucherCloseBtn">
              ပိတ်မည်
            </button>
          </div>

          <div className="sheet">
            <div className="voucher-head">
              <h1>ကုန်ကျစရိတ် ခန့်မှန်းချက် ဘောက်ချာ</h1>
              <div className="sub">Poultry Farm Enterprise Resource Planning System</div>
              {!voucher.locked ? (
                <div className="sub" style={{ color: "var(--accent)", fontWeight: 700, marginTop: "4px" }}>
                  ကြိုတင် ခန့်မှန်းချက် — ဤ Batch ကို မစတင်ရသေးပါ
                </div>
              ) : null}
            </div>

            <table className="meta">
              <tbody>
                <tr>
                  <td className="k">ကြက်ခြံ</td>
                  <td className="v">{voucher.farmName}</td>
                </tr>
                <tr>
                  <td className="k">အသုတ်နံပါတ်</td>
                  <td className="v">{voucher.batchNumberMy}</td>
                </tr>
                <tr>
                  <td className="k">မွေးမြူသူ</td>
                  <td className="v">{voucher.farmerName}</td>
                </tr>
                <tr>
                  <td className="k">ကြက်အကောင် အရေအတွက်</td>
                  <td className="v">{voucher.chickCountMy} ကောင်</td>
                </tr>
                <tr>
                  <td className="k">ကြက်ပေါက်စ ကုန်ကျငွေ</td>
                  <td className="v">{voucher.chickCostMy}</td>
                </tr>
                <tr>
                  <td className="k">ထုတ်ယူသည့် အချိန်</td>
                  <td className="v">{voucher.generatedAtMy}</td>
                </tr>
              </tbody>
            </table>

            <h2 className="section">အစာ အသေးစိတ်</h2>
            <table className="lines">
              <thead>
                <tr>
                  <th>အစာအမျိုးအစား</th>
                  <th className="num">လိုအပ်သော အိတ်အရေအတွက်</th>
                  <th className="num">တစ်အိတ်ဈေး (ကျပ်)</th>
                  <th className="num">ကုန်ကျငွေ (ကျပ်)</th>
                </tr>
              </thead>
              <tbody>
                {voucher.feedRows.map((row, i) => (
                  <tr key={i}>
                    <td>{row.nameMy}</td>
                    <td className="num">{row.qtyMy}</td>
                    <td className="num">{row.priceMy}</td>
                    <td className="num">{row.lineCostMy}</td>
                  </tr>
                ))}
                {voucher.feedRows.length === 0 ? (
                  <tr className="empty">
                    <td colSpan={4}>အစာ အချက်အလက် မရှိပါ။</td>
                  </tr>
                ) : null}
                <tr className="subtotal">
                  <td colSpan={3}>အစာ စုစုပေါင်း</td>
                  <td className="num">{voucher.feedTotalMy}</td>
                </tr>
              </tbody>
            </table>

            <h2 className="section">ဆေးဝါး အသေးစိတ်</h2>
            <table className="lines">
              <thead>
                <tr>
                  <th>ဆေးအမည်</th>
                  <th className="num">လိုအပ်သော အရေအတွက်</th>
                  <th className="num">တစ်ပုလင်းဈေး (ကျပ်)</th>
                  <th className="num">ကုန်ကျငွေ (ကျပ်)</th>
                </tr>
              </thead>
              <tbody>
                {voucher.medicineRows.map((row, i) => (
                  <tr key={i}>
                    <td>{row.nameMy}</td>
                    <td className="num">{row.qtyMy}</td>
                    <td className="num">{row.priceMy}</td>
                    <td className="num">{row.lineCostMy}</td>
                  </tr>
                ))}
                {voucher.medicineRows.length === 0 ? (
                  <tr className="empty">
                    <td colSpan={4}>ဆေးဝါး အချက်အလက် မရှိပါ။</td>
                  </tr>
                ) : null}
                <tr className="subtotal">
                  <td colSpan={3}>ဆေးဝါး စုစုပေါင်း</td>
                  <td className="num">{voucher.medicineTotalMy}</td>
                </tr>
              </tbody>
            </table>

            <div className="grand">
              <span>စုစုပေါင်း ကုန်ကျငွေ</span>
              <span>{voucher.grandTotalMy}</span>
            </div>

            <div className="foot">
              {voucher.locked
                ? "ဤဘောက်ချာသည် သိမ်းဆည်းပြီးသော ခန့်မှန်းဈေးနှုန်းများအပေါ် အခြေခံ၍ တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။ အမှန်တကယ် ကုန်ကျစရိတ်နှင့် ကွာခြားနိုင်ပါသည်။"
                : "ဤ Batch ကို မစတင်ရသေးသဖြင့် ဤဘောက်ချာသည် လက်ရှိ (ယနေ့) ဈေးနှုန်းများအပေါ် အခြေခံ၍ ကြိုတင် တွက်ချက်ထားခြင်း ဖြစ်ပါသည်။ Batch ကို စတင်ပြီးနောက် ဈေးနှုန်းများ အတည်ဖြစ်သွားမည်ဖြစ်ပြီး၊ ထိုအခါ ဤစာမျက်နှာမှ ပြန်လည် ထုတ်ယူသော ဘောက်ချာသည် အတည်ပြုပြီးသား ဈေးနှုန်းများကို ပြသပါမည်။"}
            </div>
          </div>
        </>
      )}

      <LegacyScripts
        urls={[
          "/shared/assets/js/legacy-form-guard.js",
          "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
          "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
          "/shared/assets/js/voucher-output.js",
          "/farmer/assets/js/estimation-voucher-page.js",
        ]}
      />
    </>
  );
}
