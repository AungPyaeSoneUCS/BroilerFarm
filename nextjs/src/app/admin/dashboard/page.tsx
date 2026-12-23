"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function AdminDashboard() {
  const r = useRouter();
  useEffect(()=>{ const raw=localStorage.getItem("auth"); if(!raw) r.push("/login"); else { const a=JSON.parse(raw); if(a.role!=="ADMIN") r.push(a.accountType==="GUEST"?"/guest/dashboard":"/farmer/dashboard"); } },[r]);
  return <main className="min-h-screen bg-slate-50 p-4"><div className="container-shell"><div className="card p-6"><h1 className="text-2xl font-bold">Admin Dashboard</h1><p className="mt-2 text-slate-600">Responsive v1.1 shell ready. Next slices: users, licenses, payments, posts, analytics, reports, settings.</p><div className="mt-4 flex gap-3"><Link className="btn btn-primary" href="/">Home</Link><button className="btn btn-outline" onClick={async()=>{await fetch('/api/v1/auth/logout?area=admin',{method:'POST'});localStorage.removeItem('auth');location.href='/login';}}>Logout</button></div></div></div></main>;
}
