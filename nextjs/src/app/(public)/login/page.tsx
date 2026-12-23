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
    if (!res.ok) return setErr(data.message || "Login failed");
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
          <Link href="/" className="text-xl font-bold">🐔 Broiler Farming v1.1</Link>
          <div><h2 className="text-3xl font-bold">Welcome back.</h2><p className="mt-3 text-emerald-100">Manage farms, marketplace, licenses, and operations from any device.</p></div>
          <p className="text-sm text-emerald-200">Responsive for mobile, tablet, and desktop.</p>
        </div>
        <div className="p-6 sm:p-10">
          <Link href="/" className="text-sm font-semibold text-emerald-800 lg:hidden">← Back home</Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-600">Use your username/email and password.</p>
          {err && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label className="label">Username or Email</label><input className="input" value={form.usernameOrEmail} onChange={e=>setForm({...form,usernameOrEmail:e.target.value})} required /></div>
            <div><label className="label">Password</label><input className="input" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required /></div>
            <button disabled={loading} className="btn btn-primary w-full">{loading?"Signing in...":"Sign in"}</button>
          </form>
          <p className="mt-5 text-sm text-slate-600">No account? <Link href="/register" className="font-semibold text-emerald-800">Create one</Link></p>
        </div>
      </div>
    </main>
  );
}
