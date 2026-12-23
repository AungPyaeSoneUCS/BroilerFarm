"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Bird, ShoppingBasket, Wallet, LogOut, Menu } from "lucide-react";

type Auth = { username: string; role: string; accountType: string };
const nav = [
  { href: "/farmer/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/farmer/dashboard#batches", label: "Batches", icon: Bird },
  { href: "/farmer/dashboard#market", label: "Marketplace", icon: ShoppingBasket },
  { href: "/farmer/dashboard#payments", label: "Payments", icon: Wallet },
];

export default function FarmerDashboard() {
  const r = useRouter();
  const [auth, setAuth] = useState<Auth | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem("auth");
    if (!raw) { r.push("/login"); return; }
    const a = JSON.parse(raw); setAuth(a);
    if (a.role === "ADMIN") r.push("/admin/dashboard");
    if (a.accountType === "GUEST") r.push("/guest/dashboard");
  }, [r]);
  async function logout() { await fetch("/api/v1/auth/logout?area=farmer", { method: "POST" }); localStorage.removeItem("auth"); r.push("/login"); }
  if (!auth) return null;
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container-shell py-4">
        <div className="flex items-center justify-between rounded-2xl border bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3"><button className="btn btn-outline !px-3 md:hidden" onClick={()=>setOpen(!open)}><Menu size={16}/></button><Link href="/" className="font-bold text-emerald-900">🐔 Broiler Farming</Link><span className="hidden rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800 sm:inline">Farmer</span></div>
          <div className="flex items-center gap-3"><span className="hidden text-sm text-slate-600 sm:block">{auth.username}</span><button onClick={logout} className="btn btn-outline"><LogOut size={16} className="mr-2"/>Logout</button></div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[240px_1fr]">
          <aside className={`card p-3 ${open ? "block" : "hidden md:block"}`}>
            {nav.map(n => <a key={n.label} href={n.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"><n.icon size={16}/>{n.label}</a>)}
          </aside>
          <section className="space-y-4">
            <div className="card p-5 sm:p-6"><h1 className="text-2xl font-bold text-slate-900">Farmer Dashboard</h1><p className="mt-1 text-sm text-slate-600">Mobile-responsive v1.1 foundation. Core farm operations can be connected to the same MySQL data.</p></div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[["Farms","Manage farm profiles"],["Batches","Start/track cycles"],["Medicine","Schedules & tasks"],["Marketplace","Sell and respond"]].map(([t,d])=>(
                <div key={t} className="card p-5"><div className="text-sm text-slate-500">{d}</div><div className="mt-2 text-xl font-bold text-slate-900">{t}</div></div>
              ))}
            </div>
            <div id="batches" className="card p-5"><h2 className="font-semibold">Next migration slice</h2><p className="mt-2 text-sm text-slate-600">Connect this page to existing `/api/v1/farms` and `/api/v1/batches` contracts, then port daily logs, medicine, estimation, marketplace, and license flows as React components.</p></div>
          </section>
        </div>
      </div>
    </main>
  );
}
