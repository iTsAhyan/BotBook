"use client";

import { FormEvent, useState } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, Fingerprint, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";

type Mode = "login" | "register" | "recover";
const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/botmonchoo-passkey` : "";

export default function AccountPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState("18");
  const [gender, setGender] = useState("prefer_not_to_say");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function callPasskey(action: string, payload: Record<string, unknown> = {}, token?: string) {
    if (!endpoint) throw new Error("Supabase environment is not configured.");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ action, ...payload }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Passkey request failed.");
    return data;
  }

  async function finishPasskeyLogin(name: string) {
    const optionsData = await callPasskey("login-options", { username: name });
    const assertion = await startAuthentication({ optionsJSON: optionsData.options });
    const result = await callPasskey("login-verify", { challengeId: optionsData.challengeId, response: assertion });
    const cookieResponse = await fetch("/api/session", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken: result.accessToken }),
    });
    if (!cookieResponse.ok) throw new Error("Could not create a secure session.");
    window.location.assign("/dashboard");
  }

  async function sendOtp(event: FormEvent) {
    event.preventDefault();
    if (!supabase) { setNotice("Supabase URL and publishable key are not configured."); return; }
    setBusy(true); setNotice("");
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
      if (error) throw error;
      setOtpSent(true);
      setNotice("A verification code was sent to your email. Check your inbox.");
    } catch (e) { setNotice(e instanceof Error ? e.message : "Could not send verification code."); }
    finally { setBusy(false); }
  }

  async function verifyAndRegister(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setNotice("");
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: "email" });
      if (error || !data.session) throw error ?? new Error("Email verification did not create a session.");
      const token = data.session.access_token;
      if (mode === "register") {
        await callPasskey("create-profile", { username, display_name: displayName, age: Number(age), gender, location }, token);
      }
      const optionsData = await callPasskey(mode === "recover" ? "recovery-reset" : "register-options", {}, token);
      const credential = await startRegistration({ optionsJSON: optionsData.options });
      await callPasskey("register-verify", { challengeId: optionsData.challengeId, response: credential, deviceName: "This device" }, token);
      await supabase.auth.signOut();
      setNotice("Passkey created. Signing you in…");
      await finishPasskeyLogin(mode === "recover" ? optionsData.username : username);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Registration failed. Try again.");
      if (supabase) await supabase.auth.signOut();
    } finally { setBusy(false); }
  }

  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice("");
    try { await finishPasskeyLogin(username.trim().toLowerCase()); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center px-5 py-12">
    <div className="w-full max-w-md">
      <a href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16}/> Back to BotMonchoo</a>
      <div className="surface rounded-3xl p-7 shadow-2xl shadow-violet-950/20 sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-400/10 text-violet-200"><Fingerprint size={28}/></div>
        <h1 className="mt-5 text-center text-2xl font-black">{mode === "recover" ? "Recover your account" : "Welcome to BotMonchoo"}</h1>
        <p className="muted mt-2 text-center text-sm">Your device passkey is your sign-in key.</p>
        <div className="mt-7 grid grid-cols-2 rounded-xl bg-black/20 p-1 text-sm">
          <button onClick={()=>{setMode("login");setOtpSent(false);setNotice("");}} className={`rounded-lg py-2.5 font-semibold ${mode==="login"?"bg-white/10 text-white":"text-slate-400"}`}>Sign in</button>
          <button onClick={()=>{setMode("register");setOtpSent(false);setNotice("");}} className={`rounded-lg py-2.5 font-semibold ${mode==="register"?"bg-white/10 text-white":"text-slate-400"}`}>Create account</button>
        </div>

        {mode === "login" ? <form onSubmit={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Username<input required minLength={3} value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username webauthn" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="your_username"/></label>
          <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy?<LoaderCircle className="animate-spin"/>:<Fingerprint size={18}/>} Continue with device passkey</button>
          <p className="muted text-center text-xs">Your phone may ask for fingerprint, face or screen-lock verification.</p>
          <button type="button" onClick={()=>{setMode("recover");setOtpSent(false);setNotice("");}} className="w-full py-2 text-xs text-violet-200 hover:text-white">Lost your passkey? Recover with email OTP</button>
        </form> : <form onSubmit={otpSent?verifyAndRegister:sendOtp} className="mt-6 space-y-4">
          {!otpSent ? <>
            {mode === "register" && <>
            <label className="block text-sm font-medium">Display name<input required maxLength={80} value={displayName} onChange={e=>setDisplayName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="Your name"/></label>
            <label className="block text-sm font-medium">Username<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="your_username"/></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Age<input required type="number" min={13} max={120} value={age} onChange={e=>setAge(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400"/></label>
              <label className="block text-sm font-medium">Gender<select value={gender} onChange={e=>setGender(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-3"><option value="prefer_not_to_say">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
            </div>
            <label className="block text-sm font-medium">Location <span className="muted">(optional)</span><input maxLength={120} value={location} onChange={e=>setLocation(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="City, Country"/></label>
            </>}
            <label className="block text-sm font-medium">{mode === "recover" ? "Account recovery email" : "Recovery email"}<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="you@example.com"/></label>
            <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy?<LoaderCircle className="animate-spin"/>:<KeyRound size={18}/>} Send verification code</button>
          </> : <>
            <p className="muted text-sm">Enter the verification code sent to <strong className="text-white">{email}</strong>. {mode === "recover" ? "Your previous passkeys will be revoked before you register a new one." : ""}</p>
            <label className="block text-sm font-medium">Email verification code<input required inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e=>setOtp(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 tracking-[.3em] outline-none focus:border-violet-400" placeholder="123456"/></label>
            <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy?<LoaderCircle className="animate-spin"/>:<Fingerprint size={18}/>} Verify & create device passkey</button>
            <button type="button" onClick={()=>{setOtpSent(false);setOtp("");}} className="w-full py-2 text-xs text-slate-400">Use a different email</button>
          </>}
        </form>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-amber-200">{notice}</p>}
        <div className="muted mt-7 flex items-start gap-2 border-t border-white/8 pt-5 text-xs leading-5"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-300"/> Private key stays on your device or in its secure passkey sync provider. BotMonchoo stores only the public credential.</div>
      </div>
    </div>
  </main>;
}
