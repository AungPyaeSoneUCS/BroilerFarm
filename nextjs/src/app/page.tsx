import Link from "next/link";
import { Leaf, BarChart3, ShieldCheck, ShoppingBasket, Smartphone, ArrowRight } from "lucide-react";

const features = [
  { icon: Leaf, title: "Farm & Batch Operations", desc: "Track farms, batch lifecycle, daily logs, and live stock in one place." },
  { icon: BarChart3, title: "Estimation & Profit", desc: "Manage cost inputs, medicine planning, variance, and profit visibility." },
  { icon: ShoppingBasket, title: "Marketplace", desc: "Connect farmers and buyers with posts, requests, offers, and orders." },
  { icon: ShieldCheck, title: "License & Payments", desc: "Handle license workflows, payment review, and admin controls safely." },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-emerald-900/10 bg-white/90 backdrop-blur">
        <div className="container-shell flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-emerald-900">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-700 text-white"><Leaf size={18} /></span>
            <span className="leading-tight">Broiler Farming <span className="block text-xs font-medium text-emerald-700">v1.1 Next.js</span></span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-700 md:flex">
            <a href="#features" className="hover:text-emerald-800">Features</a>
            <a href="#roles" className="hover:text-emerald-800">Roles</a>
            <Link href="/login" className="hover:text-emerald-800">Login</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn btn-outline">Login</Link>
            <Link href="/register" className="btn btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      <section className="container-shell grid gap-10 py-14 md:py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="mb-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Version 1.1 • Mobile & desktop ready</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">Modern broiler farm management, rebuilt with Next.js.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">Manage farms, batches, medicine, marketplace orders, licenses, payments, and admin operations with a responsive interface that works on phones, tablets, and desktops.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="btn btn-primary">Create account <ArrowRight size={16} className="ml-2" /></Link>
            <Link href="/login" className="btn btn-outline">Sign in</Link>
          </div>
          <div className="mt-8 flex items-center gap-2 text-sm text-slate-600"><Smartphone size={16} className="text-emerald-700" /> Responsive layout for all device sizes.</div>
        </div>
        <div className="card p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["Active Batches", "Track lifecycle", "bg-emerald-50 text-emerald-900"],
              ["Marketplace", "Buy & sell", "bg-amber-50 text-amber-900"],
              ["Medicine Tasks", "Daily schedule", "bg-sky-50 text-sky-900"],
              ["Admin Review", "License/payments", "bg-rose-50 text-rose-900"],
            ].map(([title, sub, cls]) => (
              <div key={title} className={`rounded-2xl p-5 ${cls}`}>
                <div className="text-sm font-medium opacity-80">{sub}</div>
                <div className="mt-2 text-xl font-bold">{title}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-slate-900 p-5 text-white">
            <div className="text-sm text-slate-300">Platform snapshot</div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[["Farmers", "Ops"], ["Buyers", "Trade"], ["Admins", "Control"]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/10 p-3"><div className="text-lg font-bold">{v}</div><div className="text-xs text-slate-300">{k}</div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="container-shell py-8 md:py-12">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Built for real farm workflows</h2>
        <p className="mt-2 max-w-2xl text-slate-600">Same core features as the original system, redesigned with a clean mobile-first interface.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card p-5">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><f.icon size={20} /></div>
              <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="roles" className="container-shell py-10 md:py-14">
        <div className="card grid gap-6 p-6 md:grid-cols-3 md:p-8">
          {[{role:"Farmer",desc:"Manage farms, batches, medicine, sales, licenses and costs."},{role:"Guest/Buyer",desc:"Browse marketplace, post buy requests, place orders and track history."},{role:"Admin",desc:"Review users, licenses, payments, content and reports."}].map((r) => (
            <div key={r.role}><h3 className="text-lg font-semibold text-emerald-900">{r.role}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{r.desc}</p></div>
          ))}
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 py-8">
        <div className="container-shell flex flex-col gap-2 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Broiler Farming System v1.1</span>
          <span>Next.js + TypeScript + Tailwind</span>
        </div>
      </footer>
    </main>
  );
}
