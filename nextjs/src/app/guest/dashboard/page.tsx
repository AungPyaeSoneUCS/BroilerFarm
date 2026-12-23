"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function GuestDashboard() {
  const r = useRouter();
  useEffect(()=>{ const raw=localStorage.getItem("auth"); if(!raw) r.push("/login"); else { const a=JSON.parse(raw); if(a.role==="ADMIN") r.push("/admin/dashboard"); if(a.accountType!=="GUEST") r.push("/farmer/dashboard"); } },[r]);
  return <main className="min-h-screen bg-slate-50 p-4"><div className="container-shell"><div className="card p-6"><h1 className="text-2xl font-bold">ဧည့်သည် / ဝယ်သူ ဒက်ရှ်ဘုတ်</h1><p className="mt-2 text-slate-600">မိုဘိုင်းအဆင်ပြေ v1.1 အခြေခံစနစ် အသင့်ဖြစ်ပါသည်။ နောက်အဆင့်များ - ဈေးကွက်ကြည့်ရှုခြင်း၊ ဝယ်လိုအားများ၊ အော်ဒါများ၊ ပရိုဖိုင်နှင့် အသိပေးချက်များ။</p><div className="mt-4 flex gap-3"><Link className="btn btn-primary" href="/">ပင်မစာမျက်နှာ</Link><button className="btn btn-outline" onClick={async()=>{await fetch('/api/v1/auth/logout?area=guest',{method:'POST'});localStorage.removeItem('auth');location.href='/login';}}>ထွက်ရန်</button></div></div></div></main>;
}
