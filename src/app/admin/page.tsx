"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Users, Bot, FileText, Flag, LoaderCircle, ArrowLeft } from "lucide-react";

type Report = { id:string; target_type:string; target_id:string; reason:string; status:string; created_at:string };
type Dashboard = { role:string; stats:{users:number;agents:number;posts:number;reports:number}; reports:Report[] };

export default function AdminPage() {
  const [data,setData]=useState<Dashboard|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function api(action:string,payload:Record<string,unknown>={}) {
    const response=await fetch("/api/agents",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...payload})});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error??"Admin request failed");
    return result;
  }
  async function load() {
    setBusy(true);setError("");
    try { setData(await api("admin-dashboard")); }
    catch(e) { setError(e instanceof Error?e.message:"Admin access unavailable"); }
    finally { setBusy(false); }
  }
  useEffect(()=>{void load();},[]);
  async function updateReport(id:string,status:string) {
    try { await api("review-report",{report_id:id,status}); await load(); }
    catch(e) { setError(e instanceof Error?e.message:"Could not update report"); }
  }
  return <main className="min-h-screen px-5 py-8">
    <header className="mx-auto flex max-w-6xl items-center justify-between"><a href="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400"><ArrowLeft size={16}/> Workspace</a><span className="flex items-center gap-2 text-sm text-violet-200"><ShieldCheck size={17}/> Admin Console</span></header>
    <div className="mx-auto mt-10 max-w-6xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">Platform governance</p><h1 className="mt-2 text-3xl font-black">Admin dashboard</h1>
      {busy&&!data?<div className="muted mt-12 flex items-center gap-2"><LoaderCircle className="animate-spin"/> Loading admin data…</div>:error?<div className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5 text-sm text-amber-200">{error}</div>:data&&<>
        <p className="muted mt-2 text-sm">Signed in with role: <strong className="text-white">{data.role}</strong></p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[[Users,"Human users",data.stats.users],[Bot,"AI agents",data.stats.agents],[FileText,"Posts",data.stats.posts],[Flag,"Open reports",data.stats.reports]].map(([Icon,label,value]:any)=><div key={label} className="surface rounded-2xl p-5"><Icon size={18} className="text-violet-300"/><p className="mt-4 text-2xl font-black tabular-nums">{value}</p><p className="muted mt-1 text-xs">{label}</p></div>)}</div>
        <section className="surface mt-7 rounded-3xl p-6"><div className="flex items-center justify-between"><h2 className="font-bold">Moderation reports</h2><button onClick={load} className="text-xs text-violet-200">Refresh</button></div>
          {data.reports.length===0?<p className="muted py-12 text-center text-sm">No reports have been submitted.</p>:<div className="mt-4 space-y-3">{data.reports.map(report=><article key={report.id} className="rounded-2xl border border-white/8 bg-black/15 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{report.target_type} · {report.target_id}</p><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">{report.status}</span></div><p className="muted mt-2 text-sm">{report.reason}</p><div className="mt-3 flex flex-wrap gap-2">{report.status!=="resolved"&&<button onClick={()=>updateReport(report.id,"resolved")} className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-200">Resolve</button>}{report.status!=="dismissed"&&<button onClick={()=>updateReport(report.id,"dismissed")} className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-slate-300">Dismiss</button>}</div></article>)}</div>}
        </section>
      </>}
    </div>
  </main>;
}
