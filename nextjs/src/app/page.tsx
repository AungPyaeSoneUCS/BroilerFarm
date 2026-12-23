import Link from "next/link";

const features = [
  { title: "ခြံလုပ်ငန်း စီမံခန့်ခွဲမှု", text: "ခြံများ၊ အသုတ်များ၊ နေ့စဉ်မှတ်တမ်းများ၊ ပစ္စည်းစာရင်းနှင့် ဆေးဝါးများကို တစ်နေရာတည်းတွင် စောင့်ကြည့်နိုင်သည်။" },
  { title: "ဈေးကွက်", text: "တောင်သူနှင့် ဝယ်သူများကို ကြော်ငြာ၊ ဝယ်လိုအား၊ အော်ဒါနှင့် ငွေပေးချေမှုများဖြင့် ချိတ်ဆက်ပေးသည်။" },
  { title: "စီမံခန့်ခွဲသူ ထိန်းချုပ်မှု", text: "လိုင်စင်၊ ငွေပေးချေမှု၊ အသုံးပြုသူနှင့် အစီရင်ခံစာများကို လုံခြုံသော အခန်းကဏ္ဍခွဲခြားမှုဖြင့် စီမံနိုင်သည်။" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#e8f7ee,_#f7faf8_45%,_#eef5f1)] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-white/80 px-4 py-3 shadow-sm backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-700 text-lg font-bold text-white">BF</div>
            <div>
              <p className="text-sm font-semibold text-emerald-800">ဘရိုဒါးကြက်မွေးမြူရေးစနစ်</p>
              <p className="text-xs text-slate-500">ဗားရှင်း ၁.၁ • Next.js</p>
            </div>
          </div>
          <nav className="flex items-center gap-2 text-sm">
            <Link className="rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-emerald-50" href="/login">ဝင်ရန်</Link>
            <Link className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800" href="/register">စတင်အသုံးပြုရန်</Link>
          </nav>
        </header>

        <section className="grid gap-8 py-12 md:grid-cols-2 md:items-center md:py-20">
          <div>
            <p className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">မိုဘိုင်းအဆင်ပြေ • လုံခြုံ • ခေတ်မီ</p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              ကြက်မွေးမြူရေးလုပ်ငန်းကို ယုံကြည်စိတ်ချစွာ စီမံခန့်ခွဲပါ။
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              တောင်သူ၊ ဧည့်သည် (ဝယ်သူ) နှင့် စီမံခန့်ခွဲသူများအတွက် တစ်နေရာတည်းတွင် အသုံးပြုနိုင်သော တုံ့ပြန်မှုမြန် ဝက်ဘ်စနစ် — Next.js၊ MySQL နှင့် JWT လုံခြုံရေးဖြင့် တည်ဆောက်ထားသည်။
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800" href="/register">အကောင့်ဖွင့်ရန်</Link>
              <Link className="rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50" href="/login">ဝင်ရန်</Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md text-center">
              {[["ခြံများ", "စောင့်ကြည့်"], ["ဈေးကွက်", "ရောင်းချ"], ["စီမံခန့်ခွဲ", "ထိန်းချုပ်"]].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-emerald-100 bg-white/70 p-3">
                  <div className="text-lg font-bold text-emerald-800" suppressHydrationWarning>{v}</div>
                  <div className="text-xs text-slate-500">{k}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-lg sm:p-7">
            <div className="rounded-2xl bg-emerald-900 p-5 text-emerald-50">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">v1.1 အခြေခံစနစ်</p>
              <h2 className="mt-2 text-2xl font-bold">ခြံလုပ်ငန်းအတွက် အသင့်ဖြစ်သော စနစ်</h2>
              <ul className="mt-4 space-y-3 text-sm text-emerald-50/90">
                <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-lime-300" /> အခန်းကဏ္ဍအလိုက် ဝင်ရောက်ခွင့် (Admin / Farmer / Guest)</li>
                <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-lime-300" /> JWT + HTTP-only cookie လုံခြုံရေး</li>
                <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-lime-300" /> ရှိပြီးသား MySQL ဇယားများနှင့် Prisma schema ကိုက်ညီမှု</li>
                <li className="flex gap-2"><span className="mt-1 h-2 w-2 rounded-full bg-lime-300" /> မိုဘိုင်း၊ တက်ဘလက်၊ ကွန်ပျူတာ အားလုံးအဆင်ပြေ</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="grid gap-4 pb-10 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <article key={f.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{f.text}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
