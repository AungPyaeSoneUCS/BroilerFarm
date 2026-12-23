"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function AdminDashboard() {
  const r = useRouter();
  useEffect(()=>{ const raw=localStorage.getItem("auth"); if(!raw) r.push("/login"); else { const a=JSON.parse(raw); if(a.role!=="ADMIN") r.push(a.accountType==="GUEST"?"/guest/dashboard":"/farmer/dashboard"); } },[r]);
  return <main className="min-h-screen bg-slate-50 p-4"><div className="container-shell"><div className="card p-6"><h1 className="text-2xl font-bold">စီမံခန့်ခွဲသူ ဒက်ရှ်ဘုတ်</h1><p className="mt-2 text-slate-600">မိုဘိုင်းအဆင်ပြေ v1.1 အခြေခံစနစ် အသင့်ဖြစ်ပါသည်။ နောက်အဆင့်များ - အသုံးပြုသူများ၊ လိုင်စင်များ၊ ငွေပေးချေမှုများ၊ ကြော်ငြာများ၊ စာရင်းအင်းများ၊ အစီရင်ခံစာများနှင့် ဆက်တင်များ။</p><div className="mt-4 flex gap-3"><Link className="btn btn-primary" href="/">ပင်မစာမျက်နှာ</Link><button className="btn btn-outline" onClick={async()=>{await fetch('/api/v1/auth/logout?area=admin',{method:'POST'});localStorage.removeItem('auth');location.href='/login';}}>ထွက်ရန်</button></div></div></div></main>;
}
