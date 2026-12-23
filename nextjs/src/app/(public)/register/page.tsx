"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const r = useRouter();
  const [form, setForm] = useState({ fullName:"", username:"", phoneNumber:"", email:"", password:"", location:"", accountType:"FARMER" });
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setLoading(true);
    const res = await fetch("/api/v1/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setErr(data.message || "အကောင့်ဖွင့်မှု မအောင်မြင်ပါ။");
    localStorage.setItem("auth", JSON.stringify(data));
    r.push(data.accountType === "GUEST" ? "/guest/dashboard" : "/farmer/dashboard");
  }
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));
  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-sm sm:p-10">
        <Link href="/" className="text-sm font-semibold text-emerald-800">← ပင်မစာမျက်နှာ</Link>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">အကောင့်ဖွင့်ရန်</h1>
        <p className="mt-1 text-sm text-slate-600">တောင်သူ သို့မဟုတ် ဧည့်သည်/ဝယ်သူ အဖြစ် စတင်နိုင်ပါသည်။</p>
        {err && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">အကောင့်အမျိုးအစား</label><select className="input" value={form.accountType} onChange={e=>set("accountType",e.target.value)}><option value="FARMER">တောင်သူ</option><option value="GUEST">ဧည့်သည် / ဝယ်သူ</option></select></div>
          <div><label className="label">အမည်အပြည့်အစုံ</label><input className="input" value={form.fullName} onChange={e=>set("fullName",e.target.value)} required /></div>
          <div><label className="label">အသုံးပြုသူအမည်</label><input className="input" value={form.username} onChange={e=>set("username",e.target.value)} required /></div>
          <div><label className="label">ဖုန်းနံပါတ်</label><input className="input" value={form.phoneNumber} onChange={e=>set("phoneNumber",e.target.value)} placeholder="09xxxxxxxxx" required /></div>
          <div><label className="label">အီးမေးလ်</label><input className="input" type="email" value={form.email} onChange={e=>set("email",e.target.value)} required /></div>
          <div><label className="label">တည်နေရာ</label><input className="input" value={form.location} onChange={e=>set("location",e.target.value)} /></div>
          <div><label className="label">စကားဝှက်</label><input className="input" type="password" value={form.password} onChange={e=>set("password",e.target.value)} required minLength={8} /></div>
          <div className="sm:col-span-2"><button disabled={loading} className="btn btn-primary w-full">{loading?"အကောင့်ဖွင့်နေသည်...":"အကောင့်ဖွင့်ရန်"}</button></div>
        </form>
        <p className="mt-5 text-sm text-slate-600">အကောင့်ရှိပြီးသားလား? <Link href="/login" className="font-semibold text-emerald-800">ဝင်ရန်</Link></p>
      </div>
    </main>
  );
}
