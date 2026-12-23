"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const r = useRouter();
  const [form, setForm] = useState({ usernameOrEmail: "", password: "" });
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setLoading(true);
    const res = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setErr(data.message || "ဝင်ရောက်မှု မအောင်မြင်ပါ။");
    localStorage.setItem("auth", JSON.stringify(data));
    const role = data.role, type = data.accountType;
    if (role === "ADMIN") r.push("/admin/dashboard");
    else if (type === "GUEST") r.push("/guest/dashboard");
    else r.push("/farmer/dashboard");
  }
  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-sm lg:grid-cols-2">
        <div className="hidden bg-emerald-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <Link href="/" className="text-xl font-bold">🐔 ဘရိုဒါးကြက်မွေးမြူရေး v1.1</Link>
          <div><h2 className="text-3xl font-bold">ပြန်လည်ကြိုဆိုပါတယ်။</h2><p className="mt-3 text-emerald-100">ခြံ၊ ဈေးကွက်၊ လိုင်စင်နှင့် လုပ်ငန်းဆောင်တာများကို မည်သည့်စက်မှမဆို စီမံနိုင်ပါသည်။</p></div>
          <p className="text-sm text-emerald-200">မိုဘိုင်း၊ တက်ဘလက်၊ ကွန်ပျူတာ အားလုံးအတွက် အဆင်ပြေသည်။</p>
        </div>
        <div className="p-6 sm:p-10">
          <Link href="/" className="text-sm font-semibold text-emerald-800 lg:hidden">← ပင်မစာမျက်နှာ</Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">အကောင့်ဝင်ရန်</h1>
          <p className="mt-1 text-sm text-slate-600">အသုံးပြုသူအမည်/အီးမေးလ် နှင့် စကားဝှက် ဖြည့်ပါ။</p>
          {err && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label className="label">အသုံးပြုသူအမည် သို့မဟုတ် အီးမေးလ်</label><input className="input" value={form.usernameOrEmail} onChange={e=>setForm({...form,usernameOrEmail:e.target.value})} required /></div>
            <div><label className="label">စကားဝှက်</label><input className="input" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required /></div>
            <button disabled={loading} className="btn btn-primary w-full">{loading?"ဝင်နေသည်...":"ဝင်ရန်"}</button>
          </form>
          <p className="mt-5 text-sm text-slate-600">အကောင့်မရှိသေးဘူးလား? <Link href="/register" className="font-semibold text-emerald-800">အကောင့်ဖွင့်ရန်</Link></p>
        </div>
      </div>
    </main>
  );
}
