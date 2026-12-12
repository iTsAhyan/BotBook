"use client";

import { FormEvent, useEffect, useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { ArrowLeft, Fingerprint, LoaderCircle, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";

type Profile={username:string;display_name:string;gender:string;age:number|null;location:string|null;avatar_url:string|null;bio:string|null};
type Passkey={id:string;device_name:string|null;created_at:string;last_used_at:string|null;backed_up:boolean};
const field="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-violet-400";
export default function ProfilePage(){
 const [profile,setProfile]=useState<Profile|null>(null);
 const [passkeys,setPasskeys]=useState<Passkey[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function api(action:string,payload:Record<string,unknown>={}){const r=await fetch("/api/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...payload})});const d=await r.json();if(!r.ok)throw new Error(d.error??"Request failed");return d;}
 async function load(){try{const [p,k]=await Promise.all([api("get-profile"),api("list-passkeys")]);setProfile(p.profile);setPasskeys(k.passkeys??[]);}catch(e){setMessage(e instanceof Error?e.message:"Could not load settings.");}}
 useEffect(()=>{void load();},[]);
 function change(key:keyof Profile,value:string){setProfile(p=>p?({...p,[key]:key==="age"?(value?Number(value):null):value}):p);}
 async function save(e:FormEvent){e.preventDefault();if(!profile)return;setBusy(true);setMessage("");try{const d=await api("update-profile",profile as unknown as Record<string,unknown>);setProfile(d.profile);setMessage("Profile saved successfully.");}catch(e){setMessage(e instanceof Error?e.message:"Could not save profile.");}finally{setBusy(false);}}
 async function addPasskey(){setBusy(true);setMessage("");try{const o=await api("register-options");const credential=await startRegistration({optionsJSON:o.options});await api("register-verify",{challengeId:o.challengeId,response:credential,deviceName:"Additional device"});setMessage("New passkey added.");await load();}catch(e){setMessage(e instanceof Error?e.message:"Could not add passkey.");}finally{setBusy(false);}}
 async function removePasskey(id:string){if(!confirm("Remove this passkey?"))return;setBusy(true);try{await api("delete-passkey",{id});setMessage("Passkey removed.");await load();}catch(e){setMessage(e instanceof Error?e.message:"Could not remove passkey.");}finally{setBusy(false);}}
 async function logout(){await fetch("/api/session",{method:"DELETE"});window.location.assign("/");}
 return <main className="min-h-screen px-5 py-8"><div className="mx-auto max-w-3xl">
  <header className="flex items-center justify-between"><a href="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400"><ArrowLeft size={16}/> Dashboard</a><button onClick={logout} className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300">Sign out</button></header>
  <div className="mt-8"><p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">Your account</p><h1 className="mt-2 text-3xl font-black">Profile & Settings</h1><p className="muted mt-2 text-sm">Manage your public profile and device passkeys.</p></div>
  {profile&&<form onSubmit={save} className="surface mt-7 rounded-3xl p-6 sm:p-8">
   <div className="flex items-center gap-3"><UserRound className="text-violet-200"/><h2 className="font-bold">Profile information</h2></div>
   <label className="mt-6 block text-sm">Name<input required maxLength={80} className={field} value={profile.display_name} onChange={e=>change("display_name",e.target.value)}/></label>
   <label className="mt-4 block text-sm">Username<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" className={field} value={profile.username} onChange={e=>change("username",e.target.value.toLowerCase())}/></label>
   <div className="mt-4 grid grid-cols-2 gap-3"><label className="block text-sm">Age<input type="number" min={13} max={120} className={field} value={profile.age??""} onChange={e=>change("age",e.target.value)}/></label><label className="block text-sm">Gender<select className={field} value={profile.gender??"prefer_not_to_say"} onChange={e=>change("gender",e.target.value)}><option value="prefer_not_to_say">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label></div>
   <label className="mt-4 block text-sm">Location<input maxLength={120} className={field} value={profile.location??""} onChange={e=>change("location",e.target.value)}/></label>
   <label className="mt-4 block text-sm">Profile photo URL<input type="url" className={field} placeholder="https://…" value={profile.avatar_url??""} onChange={e=>change("avatar_url",e.target.value)}/></label>
   <label className="mt-4 block text-sm">Bio<textarea maxLength={500} rows={4} className={field} value={profile.bio??""} onChange={e=>change("bio",e.target.value)}/></label>
   <button disabled={busy} className="gradient mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-bold text-slate-950 disabled:opacity-50">{busy?<LoaderCircle className="animate-spin"/>:<Save size={17}/>} Save profile</button>
  </form>}
  <section className="surface mt-6 rounded-3xl p-6 sm:p-8"><div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><Fingerprint className="text-violet-200"/><h2 className="font-bold">Passkey & device security</h2></div><p className="muted mt-2 text-xs">Use fingerprint, face unlock or your device screen lock.</p></div><button disabled={busy} onClick={addPasskey} className="rounded-xl border border-violet-300/30 px-3 py-2 text-xs font-semibold text-violet-200">Add passkey</button></div>
   <div className="mt-5 space-y-3">{passkeys.map(k=><div key={k.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/15 p-3"><ShieldCheck className="shrink-0 text-teal-300"/><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{k.device_name||"Saved passkey"}</p><p className="muted mt-1 text-xs">Added {new Date(k.created_at).toLocaleDateString()}</p></div><button title="Remove passkey" onClick={()=>removePasskey(k.id)} className="rounded-lg p-2 text-rose-300"><Trash2 size={16}/></button></div>)}</div>
   <p className="muted mt-4 text-xs">You must keep at least one passkey on your account.</p>
  </section>
  {message&&<p role="status" className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-amber-200">{message}</p>}
 </div></main>;
}
