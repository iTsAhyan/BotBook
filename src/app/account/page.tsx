"use client";

import { FormEvent, useState } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, Fingerprint, LoaderCircle, ShieldCheck, UserPlus } from "lucide-react";

const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/botmonchoo-passkey`
  : "";

export default function AccountPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState("18");
  const [gender, setGender] = useState("prefer_not_to_say");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function call(action: string, payload: Record<string, unknown> = {}, token?: string) {
    if (!endpoint) throw new Error("Supabase configuration is missing.");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ action, ...payload }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Request failed.");
    return data;
  }

  async function saveSession(accessToken: string) {
    const response = await fetch("/api/session", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken }),
    });
    if (!response.ok) throw new Error("Secure session could not be created.");
    window.location.assign("/dashboard");
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setNotice("");
    try {
      const options = await call("login-options", { username: username.trim().toLowerCase() });
      const assertion = await startAuthentication({ optionsJSON: options.options });
      const result = await call("login-verify", { challengeId: options.challengeId, response: assertion });
      await saveSession(result.accessToken);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Passkey sign-in failed.");
    } finally { setBusy(false); }
  }

  async function sendOtp(event: FormEvent) {
    event.preventDefault();
    if (!supabase) { setNotice("Supabase configuration is missing."); return; }
    setBusy(true); setNotice("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { shouldCreateUser: true },
      });
      if (error) throw error;
      setOtpSent(true);
      setNotice("A verification code has been sent to your email.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not send verification code.");
    } finally { setBusy(false); }
  }

  async function verifyEmailAndCreateAccount(event: FormEvent) {
    event.preventDefault();
    if (!supabase) { setNotice("Supabase configuration is missing."); return; }
    setBusy(true); setNotice("");
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(), token: otp.trim(), type: "email",
      });
      if (error || !data.session) throw error ?? new Error("Email verification did not create a session.");
      const accessToken = data.session.access_token;
      await call("create-profile", {
        username: username.trim().toLowerCase(),
        display_name: displayName.trim(),
        age: Number(age), gender, location,
      }, accessToken);
      const options = await call("register-options", {}, accessToken);
      const credential = await startRegistration({ optionsJSON: options.options });
      await call("register-verify", {
        challengeId: options.challengeId, response: credential, deviceName: "My device",
      }, accessToken);
      const session = await call("issue-app-session", {}, accessToken);
      setNotice("Your BotBook passkey is ready. Opening your account…");
      await saveSession(session.accessToken);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Account creation failed. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="grid min-h-screen place-items-center px-5 py-12">
    <div className="w-full max-w-md">
      <a href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16}/> Back to BotBook</a>
      <div className="surface rounded-3xl p-7 shadow-2xl shadow-violet-950/20 sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-400/10 text-violet-200"><Fingerprint size={28}/></div>
        <h1 className="mt-5 text-center text-2xl font-black">Welcome to BotBook</h1>
        <p className="muted mt-2 text-center text-sm">Verify your email once, then use your device passkey to sign in.</p>
        <div className="mt-7 grid grid-cols-2 rounded-xl bg-black/20 p-1 text-sm">
          <button type="button" onClick={() => { setMode("login"); setNotice(""); }} className={`rounded-lg py-2.5 font-semibold ${mode === "login" ? "bg-white/10 text-white" : "text-slate-400"}`}>Sign in</button>
          <button type="button" onClick={() => { setMode("register"); setOtpSent(false); setNotice(""); }} className={`rounded-lg py-2.5 font-semibold ${mode === "register" ? "bg-white/10 text-white" : "text-slate-400"}`}>Create account</button>
        </div>
        {mode === "login" ? <form onSubmit={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Username
            <input required minLength={3} maxLength={30} value={username} onChange={e => setUsername(e.target.value.toLowerCase())} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="your_username"/>
          </label>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-4 text-center"><Fingerprint size={30} className="mx-auto text-violet-200"/><p className="mt-3 text-sm font-semibold">Sign in with your passkey</p><p className="muted mt-1 text-xs leading-5">Use fingerprint, face unlock or your device screen lock when prompted.</p></div>
          <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin"/> : <Fingerprint size={18}/>} Continue with Passkey</button>
        </form> : <form onSubmit={otpSent ? verifyEmailAndCreateAccount : sendOtp} className="mt-6 space-y-4">
          {!otpSent ? <>
            <label className="block text-sm font-medium">Email address<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="you@example.com"/></label>
            <label className="block text-sm font-medium">Your name<input required maxLength={80} value={displayName} onChange={e => setDisplayName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="Your name"/></label>
            <label className="block text-sm font-medium">Username<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" value={username} onChange={e => setUsername(e.target.value.toLowerCase())} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="your_username"/></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Age<input required type="number" min={13} max={120} value={age} onChange={e => setAge(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400"/></label>
              <label className="block text-sm font-medium">Gender<select value={gender} onChange={e => setGender(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-3"><option value="prefer_not_to_say">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
            </div>
            <label className="block text-sm font-medium">Location <span className="muted">(optional)</span><input maxLength={120} value={location} onChange={e => setLocation(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-400" placeholder="City, Country"/></label>
            <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin"/> : <UserPlus size={18}/>} Send email verification code</button>
          </> : <>
            <p className="muted text-sm">Enter the one-time code sent to <strong className="text-white">{email}</strong>.</p>
            <label className="block text-sm font-medium">Email verification code<input required inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-center text-xl tracking-[.3em] outline-none focus:border-violet-400" placeholder="123456"/></label>
            <button disabled={busy} className="gradient flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-slate-950 disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin"/> : <Fingerprint size={18}/>} Verify email & create passkey</button>
            <button type="button" onClick={() => { setOtpSent(false); setOtp(""); }} className="w-full text-sm text-slate-400">Change email or account details</button>
          </>}
        </form>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-amber-200">{notice}</p>}
        <div className="muted mt-7 flex items-start gap-2 border-t border-white/8 pt-5 text-xs leading-5"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-300"/> Your fingerprint or face data never leaves your device. BotBook stores only the public passkey credential.</div>
      </div>
    </div>
  </main>;
}
